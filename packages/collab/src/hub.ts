import type { CollabFrame } from "./protocol.js";
import type { CollabConnection } from "./room-registry.js";
import { CollabRoomRegistry, type CollabRoomRegistryOptions } from "./room-registry.js";

/**
 * 进程内协作 hub（PRD-Quin-Work.md FR-5，桌面端多窗口场景）。
 *
 * 桌面端没有服务端进程：多个窗口跑在同一个 Electron 实例里，最自然的拓扑是**主进程当 hub**——
 * 它就是"本机的房间服务"，窗口之间通过主进程转发帧，不需要额外开端口，也就没有新的鉴权面。
 *
 * 与 Web 端的关系：两者共用同一个 `CollabRoomRegistry`（同一套路由/上限/回收/落盘语义），
 * 差别只在传输——Web 走 WebSocket，桌面走主进程的进程内通道。这样"房间语义"只有一份实现。
 */

export interface CollabHubSubscriber {
  /** 订阅标识（窗口 id 之类），用于日志与广播排除。 */
  id: string;
  /** 用户标识（供将来按人限流/审计）。 */
  userId: string;
  /** 收到帧（服务端回应或他人广播）。 */
  onFrame(frame: CollabFrame): void;
}

export interface CollabHubSession {
  /**
   * 发送一帧（首帧声明房间）。
   * 返回 false 表示被拒绝（原因走 `onError`）。
   *
   * 是 async 的：首次发帧要等房间创建（可能要读磁盘快照）。宿主侧本来就是 IPC/事件回调，
   * 异步不增加复杂度；反而让"join 与 send 的先后顺序"有明确的等待点。
   */
  send(frame: CollabFrame): Promise<boolean>;
  close(): void;
}

export interface CollabHubOptions extends CollabRoomRegistryOptions {
  onError?: (subscriberId: string, message: string) => void;
}

export class CollabHub {
  private readonly registry: CollabRoomRegistry;
  private readonly subscribers = new Map<
    string,
    { roomId: string | null; subscriber: CollabHubSubscriber }
  >();
  private readonly onError: (subscriberId: string, message: string) => void;

  constructor(options: CollabHubOptions = {}) {
    this.registry = new CollabRoomRegistry(options);
    this.onError = options.onError ?? (() => {});
  }

  /** 注册一个订阅者（一个窗口）。返回会话句柄：`send` 发帧，`close` 退订并离开房间。 */
  subscribe(subscriber: CollabHubSubscriber): CollabHubSession {
    const entry = { roomId: null as string | null, subscriber };
    this.subscribers.set(subscriber.id, entry);

    return {
      close: () => {
        if (entry.roomId) this.registry.leave(entry.roomId, subscriber.id);
        this.subscribers.delete(subscriber.id);
      },
      send: async (frame) => {
        // 首帧声明房间；之后必须保持一致（同 WS 路由：不让一个连接中途换房间）。
        if (entry.roomId === null) {
          const joined = await this.registry.join(frame.roomId, connectionOf(subscriber));
          if (!joined.ok) {
            this.onError(subscriber.id, joined.error);
            return false;
          }
          entry.roomId = frame.roomId;
          // 首帧是 sync-request 时**不要**再补一份 join 时的全量：那一帧马上会得到更准的
          // sync-response（同一次往返里的最新状态），重复发只是把带宽翻倍。
          if (frame.type !== "sync-request") subscriber.onFrame(joined.response);
        }
        if (entry.roomId !== frame.roomId) {
          this.onError(subscriber.id, "同一订阅不得切换房间");
          return false;
        }

        const outcome = this.registry.handleFrame(frame.roomId, frame, subscriber.id);
        if (outcome.kind === "rejected") {
          this.onError(subscriber.id, outcome.reason);
          return false;
        }
        if (outcome.response) subscriber.onFrame(outcome.response);
        for (const target of outcome.broadcast ?? []) {
          this.broadcast(frame.roomId, subscriber.id, target);
        }
        return true;
      },
    };
  }

  stats(): { connections: number; rooms: number; subscribers: number } {
    return { ...this.registry.stats(), subscribers: this.subscribers.size };
  }

  /** 立刻回收空闲房间（宿主可定时调用，也可在窗口全关时调用）。 */
  sweep(): Promise<string[]> {
    return this.registry.sweep();
  }

  async dispose(): Promise<void> {
    this.subscribers.clear();
    await this.registry.close();
  }

  private broadcast(roomId: string, fromId: string, frame: CollabFrame): void {
    for (const [id, entry] of Array.from(this.subscribers.entries())) {
      if (id === fromId) continue;
      if (entry.roomId !== roomId) continue;
      entry.subscriber.onFrame(frame);
    }
  }
}

function connectionOf(subscriber: CollabHubSubscriber): CollabConnection {
  return { id: subscriber.id, userId: subscriber.userId };
}
