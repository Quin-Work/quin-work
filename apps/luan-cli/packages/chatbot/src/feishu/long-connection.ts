import { callFeishu, type FeishuBotConfig, type FeishuHttpRequest } from "./client.js";
import type { FeishuEventMessage, FeishuEventSource } from "./adapter.js";
import { FeishuFragmentAssembler } from "./fragments.js";
import {
  decodeFeishuFrame,
  encodeFeishuFrame,
  frameHeadersToMap,
  readFramePayloadText,
  FEISHU_FRAME_METHOD,
  FEISHU_FRAME_TYPE,
  type FeishuFrame,
} from "./protobuf.js";
import {
  defaultFeishuSocketFactory,
  type FeishuSocketFactory,
  type FeishuSocketLike,
} from "./socket.js";

export type { FeishuSocketFactory, FeishuSocketHandlers, FeishuSocketLike } from "./socket.js";

/**
 * 飞书 / Lark 长连接（事件订阅的 WebSocket 通道，PRD-Luan-Work.md FR-16）。
 *
 * 协议要点全部对着官方 SDK（`@larksuiteoapi/node-sdk`）核对过，这里手写等价逻辑：
 *
 * 1. `POST /callback/ws/endpoint`（body `{AppID, AppSecret}`）拿到 WSS 地址与
 *    `ClientConfig`（心跳间隔/重连次数/重连间隔/抖动，单位都是秒）；
 * 2. 连上之后**不需要**握手帧：客户端按间隔发**控制帧 ping**，服务端回 **pong**，
 *    pong 的 payload 带新的 ClientConfig，要采纳（平台会动态调整）；
 * 3. 事件是**数据帧**（`method: 1`，头里 `type: event`），可能**分片**（`sum`/`seq`），
 *    要拼回完整 JSON 再交给上层（拼装在 `fragments.ts`）；
 * 4. 数据帧必须**回执**：把同一帧原样发回、payload 换成 `{"code":200}`——
 *    不回执平台会重发同一条消息；
 * 5. **存活判定**：发过 ping 之后若一段时间内没有任何入站帧，就主动断开重连。
 *    只发心跳而不检查回执，会让连接"看着活着"却收不到消息。
 *
 * 重连节奏**用平台给的值**（`ReconnectInterval` + `ReconnectNonce` 抖动），
 * 不做指数放大：这份策略是平台下发的，擅自拉长/缩短只会换来限流。
 *
 * 一切外部依赖（HTTP、socket、定时器、时钟）都可注入，因此上面每条规则都能在测试里推时间验证。
 */

export interface FeishuConnectConfig {
  pingIntervalMs: number;
  reconnectCount: number;
  reconnectIntervalMs: number;
  reconnectNonceMs: number;
  serviceId: number;
  url: string;
}

export interface FeishuLongConnectionLogger {
  info?(message: string): void;
  warn?(message: string): void;
}

export interface FeishuLongConnectionOptions {
  clearTimeoutFn?: (handle: unknown) => void;
  config: FeishuBotConfig;
  logger?: FeishuLongConnectionLogger;
  now?: () => number;
  request: FeishuHttpRequest;
  setTimeoutFn?: (run: () => void, delayMs: number) => unknown;
  socketFactory?: FeishuSocketFactory;
}

/** 平台没给配置时的兜底（与官方 SDK 的默认量级一致，单位毫秒）。 */
const DEFAULT_PING_INTERVAL_MS = 120_000;
const DEFAULT_RECONNECT_INTERVAL_MS = 120_000;
const DEFAULT_RECONNECT_NONCE_MS = 30_000;
/** 发 ping 后多久没收到任何入站帧就判定连接已死。 */
const LIVENESS_TIMEOUT_MS = 60_000;

export class FeishuLongConnection implements FeishuEventSource {
  private connectConfig: FeishuConnectConfig = {
    pingIntervalMs: DEFAULT_PING_INTERVAL_MS,
    reconnectCount: -1,
    reconnectIntervalMs: DEFAULT_RECONNECT_INTERVAL_MS,
    reconnectNonceMs: DEFAULT_RECONNECT_NONCE_MS,
    serviceId: 0,
    url: "",
  };
  private readonly fragments: FeishuFragmentAssembler;
  private handlers: { onMessage(message: FeishuEventMessage): void } | null = null;
  private livenessHandle: unknown = null;
  private pingHandle: unknown = null;
  private reconnectAttempts = 0;
  private reconnectHandle: unknown = null;
  private socket: FeishuSocketLike | null = null;
  private started = false;

  constructor(private readonly options: FeishuLongConnectionOptions) {
    // 在构造体里建拼装器：字段初始化阶段 `this.options` 还没赋值（参数属性在构造体开头才写入）。
    this.fragments = new FeishuFragmentAssembler(options.now ? { now: options.now } : {});
  }

  start(handlers: { onMessage(message: FeishuEventMessage): void }): void {
    if (this.started) return;
    this.started = true;
    this.handlers = handlers;
    void this.connectLoop();
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    this.handlers = null;
    this.fragments.clear();
    this.clearTimer("ping");
    this.clearTimer("reconnect");
    this.clearTimer("liveness");
    this.teardownSocket("client stop");
  }

  /** 连接状态供宿主观察（心跳间隔会随平台的 pong 变化）。 */
  currentStatus(): { connected: boolean; pingIntervalMs: number; reconnectAttempts: number } {
    return {
      connected: this.socket !== null,
      pingIntervalMs: this.connectConfig.pingIntervalMs,
      reconnectAttempts: this.reconnectAttempts,
    };
  }

  private now(): number {
    return this.options.now ? this.options.now() : Date.now();
  }

  private setTimer(run: () => void, delayMs: number): unknown {
    return this.options.setTimeoutFn
      ? this.options.setTimeoutFn(run, delayMs)
      : setTimeout(run, delayMs);
  }

  private clearTimer(which: "liveness" | "ping" | "reconnect"): void {
    const handle =
      which === "ping"
        ? this.pingHandle
        : which === "reconnect"
          ? this.reconnectHandle
          : this.livenessHandle;
    if (handle === null || handle === undefined) return;
    if (this.options.clearTimeoutFn) this.options.clearTimeoutFn(handle);
    else clearTimeout(handle as ReturnType<typeof setTimeout>);
    if (which === "ping") this.pingHandle = null;
    else if (which === "reconnect") this.reconnectHandle = null;
    else this.livenessHandle = null;
  }

  /** 取连接配置再连；失败就按重连策略排下一次（连接问题不该杀死 bot 进程）。 */
  private async connectLoop(): Promise<void> {
    if (!this.started) return;
    const pulled = await this.pullConnectConfig();
    if (!this.started) return;
    if (!pulled.ok) {
      this.options.logger?.warn?.(`飞书长连接取配置失败：${pulled.error ?? "未知原因"}`);
      this.scheduleReconnect();
      return;
    }
    this.openSocket();
  }

  private async pullConnectConfig(): Promise<{ ok: boolean; error?: string }> {
    this.options.logger?.info?.("飞书长连接：正在获取连接配置");
    const result = await callFeishu<{ URL?: string; ClientConfig?: Record<string, unknown> }>(
      this.options.config,
      "/callback/ws/endpoint",
      {
        body: { AppID: this.options.config.appId, AppSecret: this.options.config.appSecret },
        method: "POST",
        request: this.options.request,
        timeoutMs: 15_000,
      },
    );
    if (!result.ok) return { error: result.error, ok: false };
    const url = result.envelope?.data?.URL;
    if (typeof url !== "string" || !url.startsWith("ws")) {
      return { error: "飞书未返回可用的长连接地址", ok: false };
    }
    this.applyClientConfig(result.envelope?.data?.ClientConfig ?? {});
    this.connectConfig.url = url;
    this.connectConfig.serviceId = readServiceId(url);
    return { ok: true };
  }

  /** ClientConfig 的键来自平台（秒）；缺项保持上一份配置——平台只给变化的部分也不算错。 */
  private applyClientConfig(config: Record<string, unknown>): void {
    const seconds = (value: unknown, allowZero = false): number | undefined =>
      typeof value === "number" && Number.isFinite(value) && (allowZero ? value >= 0 : value > 0)
        ? Math.round(value * 1000)
        : undefined;
    const pingIntervalMs = seconds(config.PingInterval);
    if (pingIntervalMs !== undefined) this.connectConfig.pingIntervalMs = pingIntervalMs;
    const reconnectIntervalMs = seconds(config.ReconnectInterval);
    if (reconnectIntervalMs !== undefined) {
      this.connectConfig.reconnectIntervalMs = reconnectIntervalMs;
    }
    // 抖动允许为 0：平台说"不要抖动"时就得真的不抖（否则重连节奏无法预测、也没法测）。
    const reconnectNonceMs = seconds(config.ReconnectNonce, true);
    if (reconnectNonceMs !== undefined) this.connectConfig.reconnectNonceMs = reconnectNonceMs;
    if (typeof config.ReconnectCount === "number" && Number.isFinite(config.ReconnectCount)) {
      this.connectConfig.reconnectCount = config.ReconnectCount;
    }
  }

  private openSocket(): void {
    const factory = this.options.socketFactory ?? defaultFeishuSocketFactory;
    // 事件闭包里绑的是**这一只** socket：被换掉之后旧 socket 的 close/message 一律忽略，
    // 否则一次"换连"会被旧连接的回调当成断线，又排一次重连。
    const isCurrent = (candidate: FeishuSocketLike) => this.socket === candidate;
    let socket: FeishuSocketLike;
    try {
      socket = factory(this.connectConfig.url, {
        onClose: (event) => {
          if (isCurrent(socket)) this.handleClose(event);
        },
        onError: (error) => {
          if (isCurrent(socket)) this.options.logger?.warn?.(`飞书长连接出错：${describe(error)}`);
        },
        onMessage: (data) => {
          if (isCurrent(socket)) this.handleFrame(data);
        },
        onOpen: () => {
          if (isCurrent(socket)) this.handleOpen();
        },
      });
    } catch (error) {
      this.options.logger?.warn?.(`飞书长连接无法建立：${describe(error)}`);
      this.scheduleReconnect();
      return;
    }
    this.socket = socket;
  }

  private handleOpen(): void {
    this.reconnectAttempts = 0;
    this.options.logger?.info?.("飞书长连接已建立");
    this.sendPing();
  }

  private sendPing(): void {
    this.clearTimer("ping");
    if (!this.started) return;
    this.sendFrame({
      LogID: 0,
      SeqID: 0,
      headers: [{ key: "type", value: FEISHU_FRAME_TYPE.ping }],
      method: FEISHU_FRAME_METHOD.control,
      service: this.connectConfig.serviceId,
    });
    // 发过 ping 就上保险：一段时间内没有任何入站帧就断开重连。
    this.armLiveness();
    this.pingHandle = this.setTimer(() => this.sendPing(), this.connectConfig.pingIntervalMs);
  }

  private armLiveness(): void {
    this.clearTimer("liveness");
    this.livenessHandle = this.setTimer(() => {
      this.livenessHandle = null;
      this.options.logger?.warn?.("飞书长连接在心跳后未收到任何回帧，主动断开以触发重连");
      this.teardownSocket("no inbound after ping");
      this.scheduleReconnect();
    }, LIVENESS_TIMEOUT_MS);
  }

  private handleFrame(data: ArrayBuffer | Uint8Array): void {
    // 任何入站帧都算"连接还活着"。
    this.clearTimer("liveness");
    let frame: FeishuFrame;
    try {
      frame = decodeFeishuFrame(data);
    } catch (error) {
      this.options.logger?.warn?.(`飞书长连接收到无法解析的帧：${describe(error)}`);
      return;
    }
    if (frame.method === FEISHU_FRAME_METHOD.control) {
      this.handleControlFrame(frame);
      return;
    }
    this.handleDataFrame(frame);
  }

  private handleControlFrame(frame: FeishuFrame): void {
    if (frameHeadersToMap(frame.headers).type !== FEISHU_FRAME_TYPE.pong) return;
    const text = readFramePayloadText(frame);
    if (text.length === 0) return;
    try {
      this.applyClientConfig(JSON.parse(text) as Record<string, unknown>);
    } catch {
      // pong 的 payload 解析失败不该中断连接：心跳本身已经证明链路是通的。
      this.options.logger?.warn?.("飞书长连接的 pong payload 不是 JSON，忽略这次配置更新");
    }
  }

  private handleDataFrame(frame: FeishuFrame): void {
    if (frameHeadersToMap(frame.headers).type !== FEISHU_FRAME_TYPE.event) return;
    let payload: unknown;
    try {
      payload = this.mergePayload(frame);
    } catch (error) {
      this.options.logger?.warn?.(`飞书事件分片合并失败：${describe(error)}`);
      return;
    }
    // 回执与"我们是否处理"无关：平台只关心这条消息有没有被收到，不回执就会重发。
    this.acknowledge(frame);
    if (payload === null) return;
    this.dispatch(payload);
  }

  /**
   * 分片合并：`sum`/`seq` 都在帧头里，齐了才拼成一个 JSON。
   * 元数据非法就直接抛错——宁可丢这一条并留日志，也不要把半截 JSON 当事件派发出去。
   */
  private mergePayload(frame: FeishuFrame): unknown {
    const headers = frameHeadersToMap(frame.headers);
    const merged = this.fragments.accept({
      messageId: headers.message_id ?? "",
      ...(frame.payload ? { payload: frame.payload } : {}),
      seq: Number(headers.seq ?? "0"),
      sum: Number(headers.sum ?? "1"),
    });
    if (merged === null) return null;
    return JSON.parse(new TextDecoder().decode(merged)) as unknown;
  }

  /** 事件信封：`{header:{event_type}, event:{message, sender}}`。目前只收消息事件。 */
  private dispatch(payload: unknown): void {
    const envelope = payload as { event?: FeishuEventMessage; header?: { event_type?: string } };
    if (envelope.header?.event_type !== "im.message.receive_v1") return;
    if (!envelope.event?.message?.message_id) return;
    this.handlers?.onMessage(envelope.event);
  }

  private acknowledge(frame: FeishuFrame): void {
    const body = new TextEncoder().encode(JSON.stringify({ code: 200 }));
    this.sendFrame({ ...frame, payload: body });
  }

  private sendFrame(frame: FeishuFrame): void {
    const socket = this.socket;
    if (!socket) return;
    try {
      socket.send(encodeFeishuFrame(frame));
    } catch (error) {
      this.options.logger?.warn?.(`飞书长连接发送失败：${describe(error)}`);
    }
  }

  private handleClose(event?: { code?: number; reason?: string }): void {
    if (!this.started) return;
    this.socket = null;
    this.clearTimer("ping");
    this.clearTimer("liveness");
    this.options.logger?.warn?.(`飞书长连接已断开（code=${event?.code ?? "-"}），准备重连`);
    this.scheduleReconnect();
  }

  /** 重连节奏用平台下发的间隔 + 抖动；次数用尽（`ReconnectCount >= 0`）就如实停下。 */
  private scheduleReconnect(): void {
    if (!this.started) return;
    this.clearTimer("reconnect");
    this.teardownSocket("reconnect");
    this.reconnectAttempts += 1;
    const { reconnectCount, reconnectIntervalMs, reconnectNonceMs } = this.connectConfig;
    if (reconnectCount >= 0 && this.reconnectAttempts > reconnectCount) {
      this.options.logger?.warn?.("飞书长连接重连次数已用尽，停止重连");
      return;
    }
    const jitter = reconnectNonceMs > 0 ? Math.random() * reconnectNonceMs : 0;
    const delay = Math.round(reconnectIntervalMs + jitter);
    this.options.logger?.warn?.(
      `飞书长连接将在 ${delay}ms 后重连（第 ${this.reconnectAttempts} 次）`,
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
      // 关闭失败无所谓：socket 已经被丢弃，旧回调也会被 isCurrent 拦掉。
    }
  }
}

function readServiceId(url: string): number {
  try {
    const parsed = Number(new URL(url).searchParams.get("service_id") ?? "0");
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function describe(error: unknown): string {
  if (error instanceof Error) return error.message;
  return typeof error === "string" ? error : JSON.stringify(error);
}
