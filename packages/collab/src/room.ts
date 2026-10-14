import * as Y from "yjs";
import * as decoding from "lib0/decoding";
import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate } from "y-protocols/awareness";
import { collabRoomIdSchema, parseCollabFrame, type CollabFrame } from "./protocol.js";
// 编解码实现只有一个（base64.ts，浏览器安全）；这里同时是本地依赖与对外的再导出，
// 让既有 `./room.js` 导入路径（persistence、测试）保持不变。
import { fromBase64, toBase64 } from "./base64.js";

export { fromBase64, toBase64 };

/**
 * 协同房间（PRD-Quin-Work.md FR-5）：Y.Doc + awareness + 增量同步。
 *
 * 这一层只做"文档与在线状态"，**不碰 UI、不碰磁盘**：
 * - UI 通过订阅（{@link CollabRoom.onDocumentChange}）渲染，绝不把 `Y.Doc` 塞进 React 状态
 *   （`AGENTS.md:54` 禁止把 UI 局部状态当服务端事实）；
 * - 落盘由唯一的序列化器负责（见 `persistence.ts`，FR-5.13），房间本身不写文件。
 *
 * 四条被测试钉住的语义：
 * 1. **接入即对齐**（FR-5.17）：新加入者用 state vector 换增量，而不是拿整份文档；
 * 2. **离线可编辑**：本地更新在没有对端时照常生效，重连后用 state vector 合并；
 * 3. **非法帧不得进房间**：协议校验失败就当没收到，避免脏数据污染所有人的文档；
 * 4. **在线状态会过期**：awareness 协议本身没有 TTL，崩溃/断网的 peer 会永远留在状态表里，
 *    所以用**帧到达时间**（不是对端自报的时间——那不可信）过滤过期者。
 */

export interface CollabRoomOptions {
  roomId: string;
  /** 文档初始内容（服务端从快照恢复时用）。 */
  initialStateVector?: Uint8Array;
  /** 本地 presence 的用户标识。 */
  user: { id: string; name?: string };
  /** 测试注入：确定性 clientId，便于断言。 */
  clientId?: number;
}

export interface CollabPeerState {
  clientId: number;
  name?: string;
  /** 正在看的资源（如文件路径），服务端据此实现 FR-5.5 的"正在看的会话"。 */
  viewing?: string;
  /** 最近一次收到该 peer 心跳的毫秒时间（按本机时钟记录）。 */
  updatedAtMs: number;
  userId: string;
}

export type CollabDocumentChange = { origin: "local" | "remote"; update: Uint8Array };

/** 在线状态的有效期：超过这个时间没心跳就不算"在线"。 */
export const PEER_STALE_AFTER_MS = 30_000;

export class CollabRoom {
  readonly roomId: string;
  readonly doc: Y.Doc;
  readonly awareness: Awareness;

  private readonly listeners = new Set<(change: CollabDocumentChange) => void>();
  private readonly peerListeners = new Set<(peers: CollabPeerState[]) => void>();
  private readonly lastSeenMs = new Map<number, number>();

  constructor(options: CollabRoomOptions) {
    this.roomId = collabRoomIdSchema.parse(options.roomId);
    this.doc = new Y.Doc();
    if (options.clientId !== undefined) {
      this.doc.clientID = options.clientId;
    }
    this.awareness = new Awareness(this.doc);
    this.awareness.setLocalState({
      user: { id: options.user.id, name: options.user.name ?? options.user.id },
    });
    this.lastSeenMs.set(this.doc.clientID, Date.now());
    if (options.initialStateVector) {
      Y.applyUpdate(this.doc, Y.encodeStateAsUpdate(this.doc, options.initialStateVector), "init");
    }

    this.doc.on("update", (update: Uint8Array, origin: unknown) => {
      const change: CollabDocumentChange = {
        origin: origin === "remote" ? "remote" : "local",
        update,
      };
      for (const listener of this.listeners) listener(change);
    });
    this.awareness.on("change", () => {
      const peers = this.peers();
      for (const listener of this.peerListeners) listener(peers);
    });
  }

  /** 本地更新（人编辑、或 agent 的原子事务）→ 要广播出去的帧。 */
  onDocumentChange(listener: (change: CollabDocumentChange) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onPeersChange(listener: (peers: CollabPeerState[]) => void): () => void {
    this.peerListeners.add(listener);
    return () => this.peerListeners.delete(listener);
  }

  /** 我这边"已经有什么"（FR-5.17 的增量对齐起点）。 */
  stateVector(): Uint8Array {
    return Y.encodeStateVector(this.doc);
  }

  /** 对端声明 state vector 后，我该回给它的增量。 */
  encodeUpdateSince(stateVector: Uint8Array): Uint8Array {
    return Y.encodeStateAsUpdate(this.doc, stateVector);
  }

  /** 整份文档（新房间冷启动/快照用；日常同步不要用这个）。 */
  snapshot(): Uint8Array {
    return Y.encodeStateAsUpdate(this.doc);
  }

  /**
   * 应用远端帧。返回是否被接受：
   * - `sync-request` / `unsubscribe` 不需要"应用内容"，由调用方处理，这里返回 false；
   * - 非法帧返回 false 且**不触碰文档**。
   */
  applyFrame(raw: unknown): boolean {
    const parsed = parseCollabFrame(raw);
    if (!parsed.ok) return false;
    const frame = parsed.frame;
    if (frame.roomId !== this.roomId) return false;
    switch (frame.type) {
      case "update":
      case "sync-response":
        this.applyRemote(fromBase64(frame.update));
        return true;
      case "awareness":
        this.applyRemoteAwareness(fromBase64(frame.awareness));
        return true;
      case "sync-request":
      case "unsubscribe":
        return false;
    }
  }

  applyRemote(update: Uint8Array): void {
    Y.applyUpdate(this.doc, update, "remote");
  }

  /** 本地编辑的增量（agent 事务与人类编辑都走这里，进同一份文档）。 */
  applyLocal(update: Uint8Array): void {
    Y.applyUpdate(this.doc, update, "local");
  }

  /** 远端 awareness：记下帧到达时间，供 {@link peers} 做过期过滤。 */
  applyRemoteAwareness(update: Uint8Array): void {
    const now = Date.now();
    for (const clientId of readAwarenessClientIds(update)) {
      this.lastSeenMs.set(clientId, now);
    }
    applyAwarenessUpdate(this.awareness, update, "remote");
  }

  /** awareness 增量：不落盘，断线即失效（在线状态没有"历史"的意义）。 */
  encodeLocalAwareness(): Uint8Array {
    return encodeAwarenessUpdate(this.awareness, [this.doc.clientID]);
  }

  updateLocalPresence(patch: { viewing?: string }): void {
    const current = (this.awareness.getLocalState() ?? {}) as Record<string, unknown>;
    this.awareness.setLocalState({
      ...current,
      ...(patch.viewing !== undefined ? { viewing: patch.viewing } : {}),
    });
    this.lastSeenMs.set(this.doc.clientID, Date.now());
  }

  /**
   * 当前在线者（**含自己**：UI 需要渲染"我在看什么/我的光标"；要不要排除自己由调用方决定）。
   * 过期者不算在线（见类注释第 4 条）。
   */
  peers(nowMs = Date.now()): CollabPeerState[] {
    const peers: CollabPeerState[] = [];
    for (const [clientId, state] of this.awareness.getStates()) {
      const record = (state ?? {}) as Record<string, unknown>;
      const user = (record.user ?? {}) as { id?: unknown; name?: unknown };
      if (typeof user.id !== "string" || user.id.length === 0) continue;
      const updatedAtMs = this.lastSeenMs.get(clientId) ?? nowMs;
      if (nowMs - updatedAtMs > PEER_STALE_AFTER_MS) continue;
      peers.push({
        clientId,
        ...(typeof user.name === "string" && user.name.length > 0 ? { name: user.name } : {}),
        ...(typeof record.viewing === "string" ? { viewing: record.viewing } : {}),
        updatedAtMs,
        userId: user.id,
      });
    }
    return peers;
  }

  destroy(): void {
    this.listeners.clear();
    this.peerListeners.clear();
    this.lastSeenMs.clear();
    this.awareness.destroy();
    this.doc.destroy();
  }
}

/**
 * 读出一个 awareness 更新里涉及的 clientId。
 *
 * 为什么要自己解：`y-protocols` 只导出编解码函数，没有"给我这批更新是谁的"这种查询，
 * 而做过期过滤必须知道**这一帧是谁发的**（否则只能把状态表里所有人都刷新一遍，
 * 断网的 peer 就永远不会过期）。encode 侧的格式是稳定的：varUint(count) + 每项
 * (clientId, clock, stateJson)。解不出来就返回空数组——宁可不过滤，也不因为一帧脏数据抛异常。
 */
export function readAwarenessClientIds(update: Uint8Array): number[] {
  try {
    const decoder = decoding.createDecoder(update);
    const count = decoding.readVarUint(decoder);
    const clientIds: number[] = [];
    for (let index = 0; index < count; index += 1) {
      clientIds.push(decoding.readVarUint(decoder));
      decoding.readVarUint(decoder);
      decoding.readVarString(decoder);
    }
    return clientIds;
  } catch {
    return [];
  }
}

export function updateFrame(roomId: string, update: Uint8Array): CollabFrame {
  return { roomId, type: "update", update: toBase64(update) };
}

export function syncRequestFrame(roomId: string, stateVector: Uint8Array): CollabFrame {
  return { roomId, stateVector: toBase64(stateVector), type: "sync-request" };
}

export function syncResponseFrame(roomId: string, update: Uint8Array): CollabFrame {
  return { roomId, type: "sync-response", update: toBase64(update) };
}

export function awarenessFrame(roomId: string, awareness: Uint8Array): CollabFrame {
  return { awareness: toBase64(awareness), roomId, type: "awareness" };
}
