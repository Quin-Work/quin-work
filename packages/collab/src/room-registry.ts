import * as Y from "yjs";
import {
  CollabDiskSerializer,
  type CollabPersistenceWriter,
  type CollabSerializerOptions,
} from "./persistence.js";
import { fromBase64 } from "./base64.js";
import { collabRoomIdSchema, type CollabFrame } from "./protocol.js";
import { CollabRoom } from "./room.js";
import { awarenessFrame, syncResponseFrame } from "./room.js";

/**
 * 协同房间服务（PRD-Quin-Work.md FR-4.17 / FR-5）。
 *
 * 这一层是**服务端语义**，与传输无关（WebSocket、本机 IPC、远端 relay 都接同一份实现）：
 * - 房间注册与生命周期：同一 roomId 只有一个权威 `Y.Doc`；
 * - 帧路由：`sync-request` 回 `sync-response`（只回对方缺的增量），`update`/`awareness` 广播；
 * - **上限与回收**：房间数、每房连接数都有硬上限；没人且没有持久化需要的房间必须被回收，
 *   否则一个长跑进程会被"每人开一个 file 房间"慢慢吃满内存；
 * - 可选**落盘**：给某个房间挂上序列化器（FR-5.13 要求磁盘只有一个写者，因此由服务端持有）。
 *
 * 刻意不做的事：
 * - 不校验权限（属于上层：谁有资格进哪个房间是 FR-5.4 共享档位的事）；
 * - 不缓存"最近的帧"（Yjs 自带 state vector 增量，自己再缓存一份就是重复状态）。
 */

export interface CollabConnection {
  /** 连接标识，由调用方分配（WebSocket 可用自增 id）。 */
  id: string;
  /** 用户标识，用于日志与以后按人限流。 */
  userId: string;
}

export interface CollabRoomRegistryOptions {
  /** 房间数上限（超了拒绝创建，避免一个进程被慢慢吃满）。 */
  maxRooms?: number;
  /** 每房连接数上限。 */
  maxConnectionsPerRoom?: number;
  /** 空闲房间保留时长：没人且这段时间没更新就回收。 */
  roomIdleTtlMs?: number;
  /** 允许房间"没人也保留"的判定（例如有未落盘的持久化内容）。 */
  keepAlive?: (roomId: string) => boolean;
  /** 每个房间的落盘 writer 工厂（宿主提供；不返回则不落盘）。 */
  persistenceFactory?: (roomId: string) => CollabPersistenceWriter | null;
  /** 测试注入的定时器，避免真等。 */
  now?: () => number;
  logger?: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
}

/** 一次入站帧的处理结果：要么回一帧给发送者，要么广播给同房其他连接。 */
export type CollabFrameOutcome =
  | { kind: "rejected"; reason: string }
  | { kind: "handled"; broadcast?: CollabFrame[]; response?: CollabFrame };

interface RoomEntry {
  connections: Map<string, CollabConnection>;
  lastActivityMs: number;
  room: CollabRoom;
  serializer: CollabDiskSerializer | null;
}

/**
 * "什么都没有"的 state vector。
 *
 * 不能用 `new Uint8Array(0)`：Yjs 的 state vector 是**编码过的**结构，空数组不是合法编码，
 * `encodeStateAsUpdate` 会在 lib0 解码阶段抛 `Unexpected end of array`（这个坑踩过一次）。
 */
export function emptyStateVector(): Uint8Array {
  return Y.encodeStateVector(new Y.Doc());
}

const DEFAULT_MAX_ROOMS = 256;
const DEFAULT_MAX_CONNECTIONS_PER_ROOM = 32;
const DEFAULT_ROOM_IDLE_TTL_MS = 5 * 60 * 1000;

export class CollabRoomRegistry {
  private readonly rooms = new Map<string, RoomEntry>();
  /**
   * 正在创建中的房间。
   *
   * 为什么必须有：`createRoom` 里 `await serializer.start()`（要读磁盘）会让出事件循环，
   * 两个客户端同时 join 同一房间时第二个会看到 `rooms` 里还没有这个房间，于是**再建一个**，
   * 覆盖掉第一个——先加入的那个连接就留在了"被丢弃的房间"里，之后它的每一帧都会被
   * 判成"连接不在该房间内"。这不是理论问题：桌面端重连与多人同时进入房间都会撞上。
   */
  private readonly pendingRooms = new Map<string, Promise<RoomEntry>>();
  private readonly maxRooms: number;
  private readonly maxConnectionsPerRoom: number;
  private readonly roomIdleTtlMs: number;
  private readonly keepAlive: (roomId: string) => boolean;
  private readonly persistenceFactory?: (roomId: string) => CollabPersistenceWriter | null;
  private readonly now: () => number;
  private readonly logger: {
    info: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
  };

  constructor(options: CollabRoomRegistryOptions = {}) {
    this.maxRooms = options.maxRooms ?? DEFAULT_MAX_ROOMS;
    this.maxConnectionsPerRoom = options.maxConnectionsPerRoom ?? DEFAULT_MAX_CONNECTIONS_PER_ROOM;
    this.roomIdleTtlMs = options.roomIdleTtlMs ?? DEFAULT_ROOM_IDLE_TTL_MS;
    this.keepAlive = options.keepAlive ?? (() => false);
    this.persistenceFactory = options.persistenceFactory;
    this.now = options.now ?? (() => Date.now());
    this.logger = options.logger ?? { info: () => {}, warn: () => {} };
  }

  /**
   * 连接加入房间。返回：
   * - `response`：服务端当前的完整状态（冷启动对齐；随后客户端会发 `sync-request` 拿增量）；
   * - `error`：超上限或不合法时拒绝，连接方不应重试同一房间。
   */
  async join(
    roomId: string,
    connection: CollabConnection,
  ): Promise<{ ok: true; response: CollabFrame } | { ok: false; error: string }> {
    if (!collabRoomIdSchema.safeParse(roomId).success) {
      return { ok: false, error: "房间 id 不合法" };
    }
    let entry = this.rooms.get(roomId);
    if (!entry) {
      if (this.rooms.size >= this.maxRooms) {
        return { ok: false, error: `房间数已达上限 ${this.maxRooms}` };
      }
      // 同房间的并发 join 共享同一次创建（见 pendingRooms 的注释）。
      const creating = this.pendingRooms.get(roomId) ?? this.createRoom(roomId);
      this.pendingRooms.set(roomId, creating);
      try {
        entry = await creating;
      } finally {
        if (this.pendingRooms.get(roomId) === creating) this.pendingRooms.delete(roomId);
      }
    }
    if (entry.connections.size >= this.maxConnectionsPerRoom) {
      return { ok: false, error: `房间 ${roomId} 连接数已达上限 ${this.maxConnectionsPerRoom}` };
    }
    entry.connections.set(connection.id, connection);
    entry.lastActivityMs = this.now();
    this.logger.info("[collab] 连接加入房间", {
      connections: entry.connections.size,
      roomId,
      userId: connection.userId,
    });
    // 冷启动对齐：把服务端已有状态整份发过去，客户端随后用自己的 state vector 请求增量。
    return {
      ok: true,
      response: syncResponseFrame(roomId, entry.room.encodeUpdateSince(emptyStateVector())),
    };
  }

  /** 断开连接；房间空了交给 {@link sweep} 回收。 */
  leave(roomId: string, connectionId: string): void {
    const entry = this.rooms.get(roomId);
    if (!entry) return;
    entry.connections.delete(connectionId);
    entry.lastActivityMs = this.now();
    this.logger.info("[collab] 连接离开房间", { connections: entry.connections.size, roomId });
  }

  /** 处理一帧。传入连接由调用方解析（服务端不信客户端自报的身份）。 */
  handleFrame(roomId: string, frame: CollabFrame, fromConnectionId: string): CollabFrameOutcome {
    const entry = this.rooms.get(roomId);
    if (!entry) return { kind: "rejected", reason: "房间不存在或已回收" };
    if (!entry.connections.has(fromConnectionId)) {
      return { kind: "rejected", reason: "连接不在该房间内" };
    }
    if (frame.roomId !== roomId) return { kind: "rejected", reason: "帧的房间与连接不一致" };
    entry.lastActivityMs = this.now();

    switch (frame.type) {
      case "sync-request": {
        const update = entry.room.encodeUpdateSince(fromBase64(frame.stateVector));
        return { kind: "handled", response: syncResponseFrame(roomId, update) };
      }
      case "update":
      case "sync-response": {
        // 服务端是权威副本：先应用，再把增量广播给**其他人**（不回发，避免自己重复应用）。
        entry.room.applyFrame(frame);
        return { kind: "handled", broadcast: [frame] };
      }
      case "awareness": {
        return { kind: "handled", broadcast: [frame] };
      }
      case "unsubscribe": {
        this.leave(roomId, fromConnectionId);
        return { kind: "handled" };
      }
    }
  }

  /** 当前房间数与连接数（观测用）。 */
  stats(): { connections: number; rooms: number } {
    let connections = 0;
    for (const entry of this.rooms.values()) connections += entry.connections.size;
    return { connections, rooms: this.rooms.size };
  }

  getRoomDoc(roomId: string): Y.Doc | null {
    return this.rooms.get(roomId)?.room.doc ?? null;
  }

  /**
   * 回收空闲房间：没人、且超过 TTL、且不被 keepAlive 保活。
   * 回收前做最后一次落盘（如果有序列化器）——否则最后一段编辑会随房间一起消失。
   */
  async sweep(): Promise<string[]> {
    const now = this.now();
    const evicted: string[] = [];
    // 先取 id 快照再处理：循环里会从 map 删除，直接迭代 map 属于"边遍历边改"。
    for (const roomId of Array.from(this.rooms.keys())) {
      const entry = this.rooms.get(roomId);
      if (!entry) continue;
      if (entry.connections.size > 0) continue;
      if (now - entry.lastActivityMs <= this.roomIdleTtlMs) continue;
      if (this.keepAlive(roomId)) continue;
      this.rooms.delete(roomId);
      try {
        await entry.serializer?.stop();
      } catch (error) {
        // 回收路径不能让异常中断整轮清扫；错误已经由序列化器记录过。
        this.logger.warn("[collab] 回收房间时落盘失败", {
          error: error instanceof Error ? error.message : String(error),
          roomId,
        });
      }
      entry.room.destroy();
      evicted.push(roomId);
    }
    if (evicted.length > 0) this.logger.info("[collab] 已回收空闲房间", { evicted });
    return evicted;
  }

  /** 关停：落盘并销毁所有房间。 */
  async close(): Promise<void> {
    for (const roomId of Array.from(this.rooms.keys())) {
      const entry = this.rooms.get(roomId);
      if (!entry) continue;
      this.rooms.delete(roomId);
      try {
        await entry.serializer?.stop();
      } catch (error) {
        this.logger.warn("[collab] 关停时落盘失败", {
          error: error instanceof Error ? error.message : String(error),
          roomId,
        });
      }
      entry.room.destroy();
    }
  }

  private async createRoom(roomId: string): Promise<RoomEntry> {
    const room = new CollabRoom({ roomId, user: { id: "server" } });
    const entry: RoomEntry = {
      connections: new Map(),
      lastActivityMs: this.now(),
      room,
      serializer: null,
    };
    const writer = this.persistenceFactory?.(roomId) ?? null;
    if (writer) {
      const serializerOptions: CollabSerializerOptions = { room, writer };
      const serializer = new CollabDiskSerializer(serializerOptions);
      await serializer.start();
      entry.serializer = serializer;
    }
    this.rooms.set(roomId, entry);
    this.logger.info("[collab] 创建房间", { persisted: entry.serializer !== null, roomId });
    return entry;
  }
}

/** 广播辅助：把一帧发给同房除发送者外的所有连接。 */
export function broadcastTargets(
  connections: Map<string, CollabConnection>,
  fromConnectionId: string,
): CollabConnection[] {
  return [...connections.values()].filter((connection) => connection.id !== fromConnectionId);
}

export { awarenessFrame };
