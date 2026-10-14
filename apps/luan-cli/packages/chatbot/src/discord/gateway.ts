import type { DiscordGateway, DiscordGatewayMessage } from "./adapter.js";

/**
 * Discord Gateway 连接（PRD-Luan-Work.md FR-16）。
 *
 * Gateway 是 Discord 的 WebSocket 协议，**握手顺序不能错**，这也是这个文件存在的理由：
 *   1. 连上后服务端先发 `HELLO`（op 10，带 `heartbeat_interval`）；
 *   2. 客户端按该间隔发心跳（op 1，带最近一次 `s`），并检查是否收到 `HEARTBEAT_ACK`；
 *   3. 未握手过 → 发 `IDENTIFY`（op 2，含 token 与 intents）；已握手过 → 优先 `RESUME`（op 6，
 *      带 `session_id` + `seq`）以补齐断线期间的消息；
 *   4. `RECONNECT`（op 7）与 `INVALID_SESSION`（op 9，`d=false`）分别对应"重连"与"重新握手"。
 *
 * 三处最容易写错、因此被测试钉住的点：
 * - **心跳漏 ACK 必须主动重连**：只是继续发心跳会让连接"看着活着、其实收不到消息"；
 * - **RESUME 与 IDENTIFY 不能混**：用错会让断开期间的消息永久丢失；
 * - **心跳要带 `s`（最后序号）**：不带等于告诉服务端"我什么都没收到"。
 *
 * socket 由外部注入（浏览器 `WebSocket` / Node 的 `ws` / 测试假 socket），因此本模块不绑定运行环境。
 */

export interface DiscordGatewaySocketHandlers {
  onClose(event?: { code?: number; reason?: string }): void;
  onError(error: unknown): void;
  onMessage(payload: string): void;
  onOpen(): void;
}

export interface DiscordGatewaySocketLike {
  close(code?: number, reason?: string): void;
  send(payload: string): void;
}

export type DiscordGatewaySocketFactory = (
  url: string,
  handlers: DiscordGatewaySocketHandlers,
) => DiscordGatewaySocketLike;

export interface DiscordGatewayOptions {
  token: string;
  socketFactory?: DiscordGatewaySocketFactory;
  /** 覆盖 Gateway URL（自建反代/测试用）。 */
  gatewayUrl?: string;
  /** 订阅的 intents：默认只订阅"读消息"所需的最小集合。 */
  intents?: number;
  backoff?: { baseMs?: number; capMs?: number; jitter?: number };
  setTimeoutFn?: (run: () => void, delayMs: number) => unknown;
  clearTimeoutFn?: (handle: unknown) => void;
  logger?: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
}

export const DISCORD_GATEWAY_URL = "wss://gateway.discord.gg/?v=10&encoding=json";

/** Guilds + GuildMessages + DirectMessages + MessageContent（读内容必须带 MessageContent）。 */
export const DISCORD_DEFAULT_INTENTS = (1 << 0) | (1 << 9) | (1 << 12) | (1 << 15);

const OP = {
  DISPATCH: 0,
  HEARTBEAT: 1,
  IDENTIFY: 2,
  RESUME: 6,
  RECONNECT: 7,
  INVALID_SESSION: 9,
  HELLO: 10,
  HEARTBEAT_ACK: 11,
} as const;

interface ResolvedDiscordGatewayOptions {
  backoff: { baseMs: number; capMs: number; jitter: number };
  clearTimeoutFn: (handle: unknown) => void;
  gatewayUrl: string;
  intents: number;
  logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
  setTimeoutFn: (run: () => void, delayMs: number) => unknown;
  socketFactory: DiscordGatewaySocketFactory;
  token: string;
}

export class DiscordGatewayClient implements DiscordGateway {
  private readonly options: ResolvedDiscordGatewayOptions;
  private socket: DiscordGatewaySocketLike | null = null;
  private handlers: { onMessage(message: DiscordGatewayMessage): void } | null = null;
  private heartbeatHandle: unknown = null;
  private reconnectHandle: unknown = null;
  private sessionId: string | null = null;
  private sequence: number | null = null;
  private heartbeatAcked = true;
  private attempt = 0;
  private started = false;
  /** 已派发过的消息 id：断线重连后服务端可能重发，适配器那层也会去重，这里是第二道。 */
  private readonly dispatched = new Set<string>();

  constructor(options: DiscordGatewayOptions) {
    this.options = {
      backoff: { baseMs: 1_000, capMs: 60_000, jitter: 0.2, ...options.backoff },
      clearTimeoutFn:
        options.clearTimeoutFn ??
        ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>)),
      gatewayUrl: options.gatewayUrl ?? DISCORD_GATEWAY_URL,
      intents: options.intents ?? DISCORD_DEFAULT_INTENTS,
      logger: options.logger ?? { info: () => {}, warn: () => {} },
      setTimeoutFn: options.setTimeoutFn ?? ((run, delayMs) => setTimeout(run, delayMs)),
      socketFactory: options.socketFactory ?? defaultDiscordSocketFactory,
      token: options.token,
    };
  }

  start(handlers: { onMessage(message: DiscordGatewayMessage): void }): void {
    if (this.started) return;
    this.started = true;
    this.handlers = handlers;
    this.connect();
  }

  stop(): void {
    this.started = false;
    this.cancelTimers();
    this.socket?.close(1000, "client stop");
    this.socket = null;
    this.sessionId = null;
    this.sequence = null;
  }

  currentStatus(): { sessionId: string | null; sequence: number | null } {
    return { sequence: this.sequence, sessionId: this.sessionId };
  }

  private connect(): void {
    if (!this.started) return;
    const socket = this.options.socketFactory(this.options.gatewayUrl, {
      onClose: (event) => this.handleClose(event),
      onError: (error) =>
        this.options.logger.warn("[discord-gateway] socket 错误", {
          error: error instanceof Error ? error.message : String(error),
        }),
      onMessage: (payload) => this.handlePayload(payload),
      onOpen: () => this.options.logger.info("[discord-gateway] 已连接，等待 HELLO"),
    });
    this.socket = socket;
  }

  private handlePayload(payload: string): void {
    let frame: { d?: unknown; op?: number; s?: number | null; t?: string | null };
    try {
      frame = JSON.parse(payload) as typeof frame;
    } catch {
      this.options.logger.warn("[discord-gateway] 收到非 JSON 帧");
      return;
    }
    if (typeof frame.s === "number") this.sequence = frame.s;

    switch (frame.op) {
      case OP.HELLO: {
        const interval = readHeartbeatInterval(frame.d);
        this.startHeartbeat(interval);
        this.handshake();
        return;
      }
      case OP.HEARTBEAT_ACK:
        this.heartbeatAcked = true;
        return;
      case OP.HEARTBEAT:
        // 服务端要求立刻补一次心跳。
        this.sendHeartbeat();
        return;
      case OP.RECONNECT:
        this.reconnect("服务端要求重连（op 7）");
        return;
      case OP.INVALID_SESSION: {
        // d=false 表示会话不可恢复：必须清掉 session 再重新握手，否则会一直 RESUME 失败。
        if (frame.d !== true) {
          this.sessionId = null;
          this.sequence = null;
        }
        this.reconnect("会话无效（op 9）");
        return;
      }
      case OP.DISPATCH: {
        if (frame.t === "READY") {
          const data = (frame.d ?? {}) as { session_id?: unknown };
          if (typeof data.session_id === "string") this.sessionId = data.session_id;
          this.attempt = 0;
          return;
        }
        if (frame.t === "RESUMED") {
          this.attempt = 0;
          return;
        }
        if (frame.t === "MESSAGE_CREATE") {
          const message = frame.d as DiscordGatewayMessage | undefined;
          if (!message?.id) return;
          if (this.dispatched.has(message.id)) return;
          this.dispatched.add(message.id);
          if (this.dispatched.size > 500) {
            // 只保留最近一段：这只是"重发"的第二道闸，不是长期历史。
            const oldest = this.dispatched.values().next().value;
            if (oldest !== undefined) this.dispatched.delete(oldest);
          }
          this.handlers?.onMessage(message);
        }
        return;
      }
      default:
        return;
    }
  }

  private handshake(): void {
    if (this.sessionId) {
      this.socket?.send(
        JSON.stringify({
          d: { seq: this.sequence, session_id: this.sessionId, token: this.options.token },
          op: OP.RESUME,
        }),
      );
      return;
    }
    this.socket?.send(
      JSON.stringify({
        d: {
          intents: this.options.intents,
          properties: { browser: "luan", device: "luan", os: process.platform },
          token: this.options.token,
        },
        op: OP.IDENTIFY,
      }),
    );
  }

  private startHeartbeat(intervalMs: number): void {
    this.cancelHeartbeat();
    this.heartbeatAcked = true;
    const beat = () => {
      if (!this.started) return;
      if (!this.heartbeatAcked) {
        // 上一次心跳没有 ACK：连接"看着活着、其实收不到消息"，必须主动重连。
        this.reconnect("心跳未收到 ACK");
        return;
      }
      this.heartbeatAcked = false;
      this.sendHeartbeat();
      this.heartbeatHandle = this.options.setTimeoutFn(beat, intervalMs);
    };
    // 首次心跳按协议要求带抖动：全体客户端同刻发心跳会打爆 Gateway。
    const jitterMs = Math.round(intervalMs * Math.random());
    this.heartbeatHandle = this.options.setTimeoutFn(beat, jitterMs);
  }

  private sendHeartbeat(): void {
    this.socket?.send(JSON.stringify({ d: this.sequence, op: OP.HEARTBEAT }));
  }

  private handleClose(event?: { code?: number; reason?: string }): void {
    this.socket = null;
    this.cancelHeartbeat();
    if (!this.started) return;
    this.options.logger.warn("[discord-gateway] 连接关闭", {
      code: event?.code,
      reason: event?.reason,
    });
    this.scheduleReconnect();
  }

  private reconnect(reason: string): void {
    this.options.logger.info("[discord-gateway] 主动重连", { reason });
    this.cancelHeartbeat();
    this.socket?.close(4000, reason);
    this.socket = null;
    if (this.started) this.scheduleReconnect();
  }

  private scheduleReconnect(): void {
    if (!this.started || this.reconnectHandle !== null) return;
    const { baseMs, capMs, jitter } = this.options.backoff;
    const exponential = Math.min(capMs, baseMs * 2 ** this.attempt);
    const delayMs = Math.min(capMs, exponential * (1 - jitter + Math.random() * jitter * 2));
    this.attempt += 1;
    this.reconnectHandle = this.options.setTimeoutFn(() => {
      this.reconnectHandle = null;
      this.connect();
    }, Math.round(delayMs));
  }

  private cancelHeartbeat(): void {
    if (this.heartbeatHandle === null) return;
    this.options.clearTimeoutFn(this.heartbeatHandle);
    this.heartbeatHandle = null;
  }

  private cancelTimers(): void {
    this.cancelHeartbeat();
    if (this.reconnectHandle !== null) {
      this.options.clearTimeoutFn(this.reconnectHandle);
      this.reconnectHandle = null;
    }
  }
}

function readHeartbeatInterval(data: unknown): number {
  if (typeof data === "object" && data !== null) {
    const value = (data as { heartbeat_interval?: unknown }).heartbeat_interval;
    if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
  }
  return 41_250;
}

/** 默认 socket 工厂：用运行环境的全局 `WebSocket`（Node 22+ 与浏览器都有）。 */
export const defaultDiscordSocketFactory: DiscordGatewaySocketFactory = (url, handlers) => {
  const globalWebSocket = (globalThis as { WebSocket?: new (url: string) => WebSocketLike })
    .WebSocket;
  if (!globalWebSocket) throw new Error("当前环境没有 WebSocket；请注入 socketFactory");
  const socket = new globalWebSocket(url);
  socket.addEventListener?.("open", () => handlers.onOpen());
  socket.addEventListener?.("message", (event: { data?: unknown }) =>
    handlers.onMessage(typeof event.data === "string" ? event.data : String(event.data)),
  );
  socket.addEventListener?.("close", (event: { code?: number; reason?: string }) =>
    handlers.onClose({ code: event.code, reason: event.reason }),
  );
  socket.addEventListener?.("error", (error: unknown) => handlers.onError(error));
  return {
    close: (code, reason) => socket.close(code, reason),
    send: (payload) => socket.send(payload),
  };
};

interface WebSocketLike {
  addEventListener?(type: string, listener: (event: never) => void): void;
  close(code?: number, reason?: string): void;
  send(payload: string): void;
}
