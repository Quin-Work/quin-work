import {
  CollabRoomRegistry,
  encodeCollabFrame,
  parseCollabFrame,
  type CollabFrame,
} from "@quin/collab";
import { createHostCollabPersistence } from "./hostPersistence.js";

/**
 * `quin:collab:*` 的 WebSocket 路由（PRD-Quin-Work.md FR-4.17 / FR-5）。
 *
 * 这一层只做"传输 ↔ 注册表"的搬运，且刻意保持三件事：
 * - **身份不来自客户端**：连接 id 由服务端分配，房间由**第一帧**声明（此前的帧一律拒绝），
 *   避免"客户端自报身份"这种最容易被绕过的授权形态；
 * - **一帧错就回错**：非法帧回一条 `{type:"error"}` 并保持连接（协同里断连的代价远大于报错），
 *   但错误细节不回显房间以外的东西；
 * - **空闲回收有独立定时器**：房间回收不能依赖"下一条消息到来"（没消息正是回收的前提）。
 *
 * 路由的挂载方式与依赖都通过结构类型注入，因此这个模块不依赖 Hono 的具体泛型，
 * 也不会把 Hono 带进 `@quin/collab` 的依赖图。
 */

export interface CollabSocketLike {
  close(code?: number, reason?: string): void;
  send(data: string): void;
}

export interface CollabRouteOptions {
  /** 快照根目录（不传则不落盘）。 */
  storageDir?: string;
  /** 空闲房间回收 TTL。 */
  idleTtlMs?: number;
  /** 回收定时器间隔。 */
  sweepIntervalMs?: number;
  maxConnectionsPerRoom?: number;
  maxRooms?: number;
  logger?: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
}

export interface CollabRouteHandle {
  /** 当前房间与连接数（观测用）。 */
  stats(): { connections: number; rooms: number };
  /** 立刻跑一次回收（测试与关停路径用）。 */
  sweep(): Promise<string[]>;
  /** 停掉定时器并落盘销毁所有房间。 */
  stop(): Promise<void>;
}

interface ConnectionState {
  connectionId: string;
  roomId: string | null;
  socket: CollabSocketLike;
}

const DEFAULT_SWEEP_INTERVAL_MS = 60_000;

export function createCollabRoute(options: CollabRouteOptions = {}): {
  handle: CollabRouteHandle;
  /** Hono 的 upgradeWebSocket 回调形状（结构类型，避免引入 Hono 泛型）。 */
  websocketHandler: () => {
    onClose(_event: unknown, ws: CollabSocketLike): void;
    onMessage(event: { data: unknown }, ws: CollabSocketLike): void;
    onOpen(_event: unknown, ws: CollabSocketLike): void;
  };
} {
  let nextConnectionId = 0;
  const sockets = new Map<string, ConnectionState>();

  const registry = new CollabRoomRegistry({
    ...(options.logger ? { logger: options.logger } : {}),
    ...(options.idleTtlMs !== undefined ? { roomIdleTtlMs: options.idleTtlMs } : {}),
    ...(options.maxConnectionsPerRoom !== undefined
      ? { maxConnectionsPerRoom: options.maxConnectionsPerRoom }
      : {}),
    ...(options.maxRooms !== undefined ? { maxRooms: options.maxRooms } : {}),
    ...(options.storageDir
      ? { persistenceFactory: createHostCollabPersistence({ rootDir: options.storageDir }) }
      : {}),
  });

  const sweepTimer = setInterval(() => {
    void registry.sweep().catch(() => undefined);
  }, options.sweepIntervalMs ?? DEFAULT_SWEEP_INTERVAL_MS);
  sweepTimer.unref?.();

  function sendFrame(socket: CollabSocketLike, frame: CollabFrame): void {
    socket.send(encodeCollabFrame(frame));
  }

  function sendError(socket: CollabSocketLike, message: string): void {
    socket.send(JSON.stringify({ error: message, type: "error" }));
  }

  function broadcast(roomId: string, fromConnectionId: string, frame: CollabFrame): void {
    for (const connection of sockets.values()) {
      if (connection.roomId !== roomId) continue;
      if (connection.connectionId === fromConnectionId) continue;
      sendFrame(connection.socket, frame);
    }
  }

  return {
    handle: {
      stats: () => registry.stats(),
      stop: async () => {
        clearInterval(sweepTimer);
        await registry.close();
      },
      sweep: () => registry.sweep(),
    },
    websocketHandler: () => {
      const state: ConnectionState = {
        connectionId: `collab-${(nextConnectionId += 1)}`,
        roomId: null,
        socket: { close: () => {}, send: () => {} },
      };
      return {
        onClose() {
          if (state.roomId) registry.leave(state.roomId, state.connectionId);
          sockets.delete(state.connectionId);
        },
        onMessage(event, ws) {
          state.socket = ws;
          sockets.set(state.connectionId, state);
          void handleMessage(event.data, state, ws);
        },
        onOpen() {
          // 不做任何"欢迎帧"：房间要等第一帧声明，服务端不猜测客户端意图。
        },
      };

      async function handleMessage(
        raw: unknown,
        connection: ConnectionState,
        ws: CollabSocketLike,
      ): Promise<void> {
        let payload: unknown;
        try {
          payload = JSON.parse(typeof raw === "string" ? raw : String(raw)) as unknown;
        } catch {
          sendError(ws, "帧不是合法 JSON");
          return;
        }
        const parsed = parseCollabFrame(payload);
        if (!parsed.ok) {
          sendError(ws, parsed.error);
          return;
        }
        const frame = parsed.frame;

        if (connection.roomId === null) {
          const joined = await registry.join(frame.roomId, {
            id: connection.connectionId,
            userId: "anonymous",
          });
          if (!joined.ok) {
            sendError(ws, joined.error);
            return;
          }
          connection.roomId = frame.roomId;
          // 加入后先把自己已有的状态发回：客户端不需要额外一次往返就能对齐。
          // 例外：首帧就是 sync-request 时不再补发——那一帧马上会得到更准的 sync-response，
          // 重复发只是把整份状态多传一次。
          if (frame.type !== "sync-request") sendFrame(ws, joined.response);
        }
        if (connection.roomId !== frame.roomId) {
          sendError(ws, "同一连接不得切换房间");
          return;
        }

        const outcome = registry.handleFrame(frame.roomId, frame, connection.connectionId);
        if (outcome.kind === "rejected") {
          sendError(ws, outcome.reason);
          return;
        }
        if (outcome.response) sendFrame(ws, outcome.response);
        for (const target of outcome.broadcast ?? []) {
          broadcast(frame.roomId, connection.connectionId, target);
        }
      }
    },
  };
}
