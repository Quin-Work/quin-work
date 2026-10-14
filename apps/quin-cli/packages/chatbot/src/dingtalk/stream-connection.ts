import {
  callDingTalk,
  DINGTALK_BOT_MESSAGE_TOPIC,
  DINGTALK_GATEWAY_PATH,
  type DingTalkBotConfig,
  type DingTalkHttpRequest,
} from "./client.js";
import type { DingTalkEventMessage, DingTalkEventSource } from "./adapter.js";

/**
 * 钉钉 **Stream 模式**长连接（PRD-Quin-Work.md FR-16）。
 *
 * 协议对着官方 SDK（`dingtalk-stream` 的 Node/Python/Go/Java 四份实现）核对过，这里手写等价逻辑：
 *
 * 1. `POST /v1.0/gateway/connections/open`（`{clientId, clientSecret, ua, subscriptions}`）拿
 *    `{endpoint, ticket}`，连 `endpoint?ticket=…`。**ticket 一次性**，所以每次重连都要重新取；
 * 2. 帧是**纯 JSON 文本帧**（不是 protobuf）：`{specVersion, type, headers, data}`，
 *    `type` ∈ SYSTEM / EVENT / CALLBACK，`data` 是**字符串**；
 * 3. 服务端会下发 `SYSTEM/ping`，**必须原样回包**（`code:200` + 原 headers + `data` 原样回传），
 *    不回就会被判为不可达；`SYSTEM/disconnect` 则是被踢/要求换连，回包后重连；
 * 4. 收到 CALLBACK 帧要**立刻回执**（`{code:200, headers:{contentType, messageId}, message:"OK", data:"{\"response\":…}"}`）——
 *    不回执平台约 60s 后重投；
 * 5. 重连退避 `min(1s × 2ⁿ + 抖动, 60s)`（与官方 Node SDK 同口径）。
 *
 * 一切外部依赖（HTTP、socket、定时器、时钟）都可注入，因此上面每条都能在测试里推时间验证。
 */

export interface DingTalkSocketHandlers {
  onClose(event?: { code?: number; reason?: string }): void;
  onError(error: unknown): void;
  onMessage(payload: string): void;
  onOpen(): void;
}

export interface DingTalkSocketLike {
  close(code?: number, reason?: string): void;
  send(payload: string): void;
}

export type DingTalkSocketFactory = (
  url: string,
  handlers: DingTalkSocketHandlers,
) => DingTalkSocketLike;

export interface DingTalkStreamLogger {
  info?(message: string): void;
  warn?(message: string): void;
}

export interface DingTalkStreamOptions {
  clearTimeoutFn?: (handle: unknown) => void;
  config: DingTalkBotConfig;
  logger?: DingTalkStreamLogger;
  now?: () => number;
  request: DingTalkHttpRequest;
  setTimeoutFn?: (run: () => void, delayMs: number) => unknown;
  socketFactory?: DingTalkSocketFactory;
  /** 用户代理（平台侧用它做统计，缺省给一个中性值）。 */
  userAgent?: string;
}

/** 帧类型与系统 topic（官方四份 SDK 一致的取值）。 */
const FRAME_TYPE = { callback: "CALLBACK", event: "EVENT", system: "SYSTEM" } as const;
const SYSTEM_TOPIC = { disconnected: "disconnect", ping: "ping" } as const;

const RECONNECT_BASE_MS = 1_000;
const RECONNECT_MAX_MS = 60_000;
/** 多久没收到任何帧就判定连接已死（平台会周期性下发 KEEPALIVE / ping）。 */
const LIVENESS_TIMEOUT_MS = 120_000;
const DEFAULT_UA = "quin-work-chatbot/1.0";

interface DingTalkFrame {
  data?: string;
  headers?: Record<string, string>;
  specVersion?: string;
  type?: string;
}

export class DingTalkStreamConnection implements DingTalkEventSource {
  private handlers: { onMessage(message: DingTalkEventMessage): void } | null = null;
  private livenessHandle: unknown = null;
  private reconnectAttempts = 0;
  private reconnectHandle: unknown = null;
  private socket: DingTalkSocketLike | null = null;
  private started = false;

  constructor(private readonly options: DingTalkStreamOptions) {}

  start(handlers: { onMessage(message: DingTalkEventMessage): void }): void {
    if (this.started) return;
    this.started = true;
    this.handlers = handlers;
    void this.connectLoop();
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    this.handlers = null;
    this.clearTimer("liveness");
    this.clearTimer("reconnect");
    this.teardownSocket("client stop");
  }

  currentStatus(): { connected: boolean; reconnectAttempts: number } {
    return { connected: this.socket !== null, reconnectAttempts: this.reconnectAttempts };
  }

  private now(): number {
    return this.options.now ? this.options.now() : Date.now();
  }

  private setTimer(run: () => void, delayMs: number): unknown {
    return this.options.setTimeoutFn
      ? this.options.setTimeoutFn(run, delayMs)
      : setTimeout(run, delayMs);
  }

  private clearTimer(which: "liveness" | "reconnect"): void {
    const handle = which === "reconnect" ? this.reconnectHandle : this.livenessHandle;
    if (handle === null || handle === undefined) return;
    if (this.options.clearTimeoutFn) this.options.clearTimeoutFn(handle);
    else clearTimeout(handle as ReturnType<typeof setTimeout>);
    if (which === "reconnect") this.reconnectHandle = null;
    else this.livenessHandle = null;
  }

  private async connectLoop(): Promise<void> {
    if (!this.started) return;
    const pulled = await this.pullEndpoint();
    if (!this.started) return;
    if (!pulled.ok) {
      this.options.logger?.warn?.(`钉钉长连接取接入点失败：${pulled.error ?? "未知原因"}`);
      this.scheduleReconnect();
      return;
    }
    this.openSocket(pulled.url!);
  }

  /** 取接入点：ticket 一次性，所以每次（重）连都要走一遍。 */
  private async pullEndpoint(): Promise<{ ok: boolean; error?: string; url?: string }> {
    this.options.logger?.info?.("钉钉长连接：正在获取接入点");
    const result = await callDingTalk<{ endpoint?: string; ticket?: string }>(
      this.options.config,
      DINGTALK_GATEWAY_PATH,
      {
        body: {
          clientId: this.options.config.appKey,
          clientSecret: this.options.config.appSecret,
          subscriptions: [
            { topic: "*", type: "EVENT" },
            { topic: DINGTALK_BOT_MESSAGE_TOPIC, type: "CALLBACK" },
          ],
          ua: this.options.userAgent ?? DEFAULT_UA,
        },
        // 官方 SDK 的注释：这个接口不加 Accept: application/json 会返回 XML。
        headers: { accept: "application/json" },
        method: "POST",
        request: this.options.request,
      },
    );
    if (!result.ok) return { error: result.error, ok: false };
    const endpoint = result.data?.endpoint;
    const ticket = result.data?.ticket;
    if (typeof endpoint !== "string" || endpoint.length === 0 || typeof ticket !== "string") {
      return { error: "钉钉未返回可用的接入点", ok: false };
    }
    const separator = endpoint.includes("?") ? "&" : "?";
    return { ok: true, url: `${endpoint}${separator}ticket=${encodeURIComponent(ticket)}` };
  }

  private openSocket(url: string): void {
    const factory = this.options.socketFactory ?? defaultDingTalkSocketFactory;
    const isCurrent = (candidate: DingTalkSocketLike) => this.socket === candidate;
    let socket: DingTalkSocketLike;
    try {
      socket = factory(url, {
        onClose: (event) => {
          if (isCurrent(socket)) this.handleClose(event);
        },
        onError: (error) => {
          if (isCurrent(socket)) this.options.logger?.warn?.(`钉钉长连接出错：${describe(error)}`);
        },
        onMessage: (payload) => {
          if (isCurrent(socket)) this.handleFrame(payload);
        },
        onOpen: () => {
          if (isCurrent(socket)) this.handleOpen();
        },
      });
    } catch (error) {
      this.options.logger?.warn?.(`钉钉长连接无法建立：${describe(error)}`);
      this.scheduleReconnect();
      return;
    }
    this.socket = socket;
  }

  private handleOpen(): void {
    this.reconnectAttempts = 0;
    this.options.logger?.info?.("钉钉长连接已建立");
    this.armLiveness();
  }

  /** 任何入站帧都算"连接还活着"——平台会周期性下发 KEEPALIVE / ping。 */
  private armLiveness(): void {
    this.clearTimer("liveness");
    this.livenessHandle = this.setTimer(() => {
      this.livenessHandle = null;
      this.options.logger?.warn?.("钉钉长连接长时间没有收到任何帧，主动断开以触发重连");
      this.teardownSocket("no inbound");
      this.scheduleReconnect();
    }, LIVENESS_TIMEOUT_MS);
  }

  private handleFrame(payload: string): void {
    this.armLiveness();
    let frame: DingTalkFrame;
    try {
      frame = JSON.parse(payload) as DingTalkFrame;
    } catch {
      this.options.logger?.warn?.("钉钉长连接收到非 JSON 帧，已忽略");
      return;
    }
    const headers = frame.headers ?? {};
    const topic = headers.topic ?? "";

    if (frame.type === FRAME_TYPE.system) {
      this.handleSystemFrame(frame, topic);
      return;
    }
    if (frame.type === FRAME_TYPE.callback && topic === DINGTALK_BOT_MESSAGE_TOPIC) {
      // 先回执再派发：平台约 60s 内收不到回执就会重投；我们自己的去重负责"不重复处理"。
      this.acknowledgeCallback(headers.messageId ?? "", { status: "SUCCESS" });
      const message = parseCallbackData(frame.data);
      if (message) this.handlers?.onMessage(message);
      return;
    }
    if (frame.type === FRAME_TYPE.event) {
      this.acknowledgeEvent(headers.messageId ?? "", "SUCCESS");
    }
  }

  private handleSystemFrame(frame: DingTalkFrame, topic: string): void {
    if (topic === SYSTEM_TOPIC.ping) {
      // 原样回包：code + 原 headers + data 原样（官方各语言 SDK 都是这么回的）。
      this.sendFrame({
        code: 200,
        data: frame.data ?? "",
        headers: frame.headers ?? {},
        message: "OK",
      });
      return;
    }
    if (topic === SYSTEM_TOPIC.disconnected) {
      this.sendFrame({
        code: 200,
        data: frame.data ?? "",
        headers: frame.headers ?? {},
        message: "OK",
      });
      this.options.logger?.warn?.("钉钉要求断开（disconnect），回包后重连");
      this.teardownSocket("server disconnect");
      this.scheduleReconnect();
      return;
    }
    // CONNECTED / REGISTERED / KEEPALIVE 只要记活；不额外回包。
  }

  private acknowledgeCallback(messageId: string, response: unknown): void {
    if (messageId.length === 0) return;
    this.sendFrame({
      code: 200,
      data: JSON.stringify({ response }),
      headers: { contentType: "application/json", messageId },
      message: "OK",
    });
  }

  private acknowledgeEvent(messageId: string, status: "LATER" | "SUCCESS"): void {
    if (messageId.length === 0) return;
    this.sendFrame({
      code: 200,
      data: JSON.stringify({ status }),
      headers: { contentType: "application/json", messageId },
      message: "OK",
    });
  }

  private sendFrame(frame: Record<string, unknown>): void {
    const socket = this.socket;
    if (!socket) return;
    try {
      socket.send(JSON.stringify(frame));
    } catch (error) {
      this.options.logger?.warn?.(`钉钉长连接发送失败：${describe(error)}`);
    }
  }

  private handleClose(event?: { code?: number; reason?: string }): void {
    if (!this.started) return;
    this.socket = null;
    this.clearTimer("liveness");
    this.options.logger?.warn?.(`钉钉长连接已断开（code=${event?.code ?? "-"}），准备重连`);
    this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    if (!this.started) return;
    this.clearTimer("reconnect");
    this.teardownSocket("reconnect");
    this.reconnectAttempts += 1;
    const backoff = Math.min(
      RECONNECT_BASE_MS * 2 ** Math.min(this.reconnectAttempts - 1, 6),
      RECONNECT_MAX_MS,
    );
    const delay = Math.round(backoff + Math.random() * 1_000);
    this.options.logger?.warn?.(
      `钉钉长连接将在 ${delay}ms 后重连（第 ${this.reconnectAttempts} 次）`,
    );
    this.reconnectHandle = this.setTimer(() => {
      this.reconnectHandle = null;
      void this.connectLoop();
    }, delay);
  }

  private teardownSocket(reason: string): void {
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;
    try {
      socket.close(1000, reason);
    } catch {
      // 关闭失败无所谓：socket 已丢弃，旧回调会被 isCurrent 拦掉。
    }
  }
}

/** CALLBACK 的 `data` 是一段 JSON 字符串，解出来就是机器人消息。 */
export function parseCallbackData(data: string | undefined): DingTalkEventMessage | null {
  if (typeof data !== "string" || data.trim().length === 0) return null;
  try {
    const parsed = JSON.parse(data) as DingTalkEventMessage;
    return typeof parsed === "object" && parsed !== null && parsed.msgId ? parsed : null;
  } catch {
    return null;
  }
}

/** 默认 socket：用运行环境的全局 `WebSocket`，文本帧。 */
const defaultDingTalkSocketFactory: DingTalkSocketFactory = (url, handlers) => {
  const Ctor = (globalThis as { WebSocket?: new (url: string) => unknown }).WebSocket;
  if (!Ctor) throw new Error("当前环境没有 WebSocket；请注入 socketFactory");
  const socket = new Ctor(url) as {
    close(code?: number, reason?: string): void;
    send(payload: string): void;
    addEventListener?(type: string, listener: (event: unknown) => void): void;
    on?(type: string, listener: (event: unknown) => void): void;
  };
  const listen = (type: string, listener: (event: unknown) => void): void => {
    if (socket.addEventListener) socket.addEventListener(type, listener);
    else socket.on?.(type, listener);
  };
  listen("open", () => handlers.onOpen());
  listen("error", (event) => handlers.onError(event));
  listen("close", (event) => handlers.onClose(event as { code?: number; reason?: string }));
  listen("message", (event) => {
    const data = (event as { data?: unknown }).data;
    if (typeof data === "string") handlers.onMessage(data);
  });
  return {
    close: (code, reason) => socket.close(code, reason),
    send: (payload) => socket.send(payload),
  };
};

function describe(error: unknown): string {
  if (error instanceof Error) return error.message;
  return typeof error === "string" ? error : JSON.stringify(error);
}
