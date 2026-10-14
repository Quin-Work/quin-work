import type { CollabFrame } from "./protocol.js";
import { encodeCollabFrame, parseCollabFrame } from "./protocol.js";
import type { CollabRoom } from "./room.js";
import { awarenessFrame, syncRequestFrame, updateFrame } from "./room.js";
import { emptyStateVector } from "./room-registry.js";

/**
 * 协同客户端（PRD-Luan-Work.md FR-5.17：离线编辑与合并；服务端是 `/ws/collab`）。
 *
 * 这一层要解决的是**弱网/断线**下的正确性，而不是"能连上"：
 * - **离线照常编辑**：断线时本地更新只进本地文档，不做"发不出去就丢"的处理；
 * - **重连后双向对齐**：既拉服务端的增量（`sync-request` + state vector），
 *   也要把本地离线期间的改动送上去。后者用**一次全量 update** 完成——
 *   Yjs 的合并是幂等的，代价是一帧体积，换来的是"不需要自己维护增量队列"，
 *   而自维护队列恰恰是最容易丢数据的地方（真到大文档时再换成增量队列，语义不变）；
 * - **退避重连**：指数退避 + 抖动 + 上限，避免服务端重启时所有客户端同时重连把它再打挂；
 * - **状态可订阅**：UI 要显示"已断线/正在重连"，这属于用户能感知的事实。
 *
 * socket 由外部注入（浏览器 `WebSocket`、Node 的 `ws`、测试用的假 socket 都能接），
 * 因此本模块不绑定运行环境。
 */

export type CollabClientStatus = "idle" | "connecting" | "connected" | "reconnecting" | "closed";

export interface CollabSocketHandlers {
  onClose(event?: { code?: number; reason?: string }): void;
  onError(error: unknown): void;
  onMessage(payload: string): void;
  onOpen(): void;
}

export interface CollabSocketLike {
  close(code?: number, reason?: string): void;
  send(payload: string): void;
}

export type CollabSocketFactory = (url: string, handlers: CollabSocketHandlers) => CollabSocketLike;

export interface CollabClientOptions {
  /** 服务端地址，例如 `ws://127.0.0.1:3030/ws/collab`。 */
  url: string;
  room: CollabRoom;
  socketFactory?: CollabSocketFactory;
  /** 退避参数（测试可调小）。 */
  backoff?: { baseMs?: number; capMs?: number; jitter?: number };
  /** awareness 节流：光标移动是高频事件，不必每次按键都发一帧。 */
  awarenessThrottleMs?: number;
  /** 测试注入定时器。 */
  setTimeoutFn?: (run: () => void, delayMs: number) => unknown;
  clearTimeoutFn?: (handle: unknown) => void;
  logger?: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
}

const DEFAULT_BACKOFF = { baseMs: 500, capMs: 15_000, jitter: 0.2 };
const DEFAULT_AWARENESS_THROTTLE_MS = 200;

export class CollabClient {
  private readonly options: Required<Omit<CollabClientOptions, "backoff" | "logger">> & {
    backoff: { baseMs: number; capMs: number; jitter: number };
    logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
  };
  private socket: CollabSocketLike | null = null;
  private unsubscribeDoc: (() => void) | null = null;
  private status: CollabClientStatus = "idle";
  private attempt = 0;
  private reconnectHandle: unknown = null;
  private awarenessTimer: unknown = null;
  private awarenessDirty = false;
  private readonly statusListeners = new Set<(status: CollabClientStatus) => void>();
  private counters = { received: 0, reconnects: 0, sent: 0 };

  constructor(options: CollabClientOptions) {
    this.options = {
      ...options,
      backoff: { ...DEFAULT_BACKOFF, ...options.backoff },
      logger: options.logger ?? { info: () => {}, warn: () => {} },
      socketFactory: options.socketFactory ?? defaultCollabSocketFactory,
      awarenessThrottleMs: options.awarenessThrottleMs ?? DEFAULT_AWARENESS_THROTTLE_MS,
      setTimeoutFn: options.setTimeoutFn ?? ((run, delayMs) => setTimeout(run, delayMs)),
      clearTimeoutFn:
        options.clearTimeoutFn ??
        ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>)),
    };
  }

  /** 开始连接并跟踪本地改动。重复调用是幂等的。 */
  start(): void {
    if (this.status === "closed") return;
    if (this.unsubscribeDoc === null) {
      this.unsubscribeDoc = this.options.room.onDocumentChange((change) => {
        if (change.origin !== "local") return;
        this.sendFrame(updateFrame(this.options.room.roomId, change.update));
      });
    }
    this.connect();
  }

  /** 主动断开并停止重连（页面卸载/离开房间）。 */
  close(): void {
    this.unsubscribeDoc?.();
    this.unsubscribeDoc = null;
    if (this.reconnectHandle !== null) {
      this.options.clearTimeoutFn(this.reconnectHandle);
      this.reconnectHandle = null;
    }
    if (this.awarenessTimer !== null) {
      this.options.clearTimeoutFn(this.awarenessTimer);
      this.awarenessTimer = null;
    }
    this.socket?.close(1000, "client closed");
    this.socket = null;
    this.setStatus("closed");
  }

  currentStatus(): CollabClientStatus {
    return this.status;
  }

  onStatusChange(listener: (status: CollabClientStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  /** 更新本地在线状态（会节流后发给服务端）。 */
  updatePresence(patch: { viewing?: string }): void {
    this.options.room.updateLocalPresence(patch);
    if (this.status !== "connected") return;
    if (this.awarenessTimer !== null) {
      this.awarenessDirty = true;
      return;
    }
    this.flushAwareness();
    this.awarenessTimer = this.options.setTimeoutFn(() => {
      this.awarenessTimer = null;
      if (this.awarenessDirty) {
        this.awarenessDirty = false;
        this.flushAwareness();
      }
    }, this.options.awarenessThrottleMs);
  }

  stats(): { received: number; reconnects: number; status: CollabClientStatus; sent: number } {
    return { ...this.counters, status: this.status };
  }

  private flushAwareness(): void {
    this.sendFrame(
      awarenessFrame(this.options.room.roomId, this.options.room.encodeLocalAwareness()),
    );
  }

  private connect(): void {
    this.setStatus(this.attempt === 0 ? "connecting" : "reconnecting");
    const socket = this.options.socketFactory(this.options.url, {
      onClose: (event) => {
        this.socket = null;
        if (this.status === "closed") return;
        this.options.logger.warn("[collab-client] 连接关闭", {
          code: event?.code,
          reason: event?.reason,
        });
        this.scheduleReconnect();
      },
      onError: (error) => {
        this.options.logger.warn("[collab-client] 连接错误", {
          error: error instanceof Error ? error.message : String(error),
        });
      },
      onMessage: (payload) => this.handleInbound(payload),
      onOpen: () => this.handleOpen(),
    });
    this.socket = socket;
  }

  private handleOpen(): void {
    if (this.status === "reconnecting") this.counters.reconnects += 1;
    this.attempt = 0;
    this.setStatus("connected");
    const room = this.options.room;
    // 双向对齐：先要对方的增量，再把自己有的整份发上去（离线期间的改动就在这里上去）。
    this.sendFrame(syncRequestFrame(room.roomId, room.stateVector()));
    this.sendFrame(updateFrame(room.roomId, room.encodeUpdateSince(emptyStateVector())));
    this.flushAwareness();
  }

  private handleInbound(payload: string): void {
    let raw: unknown;
    try {
      raw = JSON.parse(payload) as unknown;
    } catch {
      this.options.logger.warn("[collab-client] 服务端帧不是合法 JSON");
      return;
    }
    const parsed = parseCollabFrame(raw);
    if (!parsed.ok) {
      const error = (raw as { error?: unknown }).error;
      this.options.logger.warn("[collab-client] 服务端返回错误帧", {
        error: typeof error === "string" ? error : parsed.error,
      });
      return;
    }
    this.counters.received += 1;
    this.options.room.applyFrame(parsed.frame);
  }

  private sendFrame(frame: CollabFrame): void {
    if (this.status !== "connected" || !this.socket) {
      // 离线：本地文档已经改了，重连时会用"整份 update"补齐；这里不需要排队。
      return;
    }
    try {
      this.socket.send(encodeCollabFrame(frame));
      this.counters.sent += 1;
    } catch (error) {
      this.options.logger.warn("[collab-client] 发送失败，等待重连补齐", {
        error: error instanceof Error ? error.message : String(error),
      });
      this.socket = null;
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.status === "closed") return;
    if (this.reconnectHandle !== null) return;
    const { baseMs, capMs, jitter } = this.options.backoff;
    const exponential = Math.min(capMs, baseMs * 2 ** this.attempt);
    const jittered = exponential * (1 - jitter + Math.random() * jitter * 2);
    // 封顶必须在**抖动之后**：否则抖动会把等待推到上限之上（"最多等 15s"就变成 18s）。
    const delayMs = Math.min(capMs, jittered);
    this.attempt += 1;
    this.setStatus("reconnecting");
    this.reconnectHandle = this.options.setTimeoutFn(() => {
      this.reconnectHandle = null;
      if (this.status !== "closed") this.connect();
    }, Math.round(delayMs));
  }

  private setStatus(next: CollabClientStatus): void {
    if (this.status === next) return;
    this.status = next;
    // 先取快照再通知：监听器里可能会退订（例如 UI 切走），直接迭代集合属于"边遍历边改"。
    const listeners = Array.from(this.statusListeners);
    for (const listener of listeners) listener(next);
  }
}

/** 默认 socket 工厂：用运行环境的全局 `WebSocket`（浏览器与 Node 22+ 都有）。 */
export const defaultCollabSocketFactory: CollabSocketFactory = (url, handlers) => {
  const globalWebSocket = (globalThis as { WebSocket?: new (url: string) => WebSocketLike })
    .WebSocket;
  if (!globalWebSocket) {
    throw new Error("当前环境没有 WebSocket；请注入 socketFactory");
  }
  const socket = new globalWebSocket(url);
  // 事件类型用最小结构声明：浏览器 WebSocket、Node 的 ws、以及各版本的类型定义
  // 在这些字段上并不完全一致，写死其中一种会让另一侧编译不过。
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
