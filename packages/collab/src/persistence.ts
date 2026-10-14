import type * as Y from "yjs";
import type { CollabRoom } from "./room.js";
import { toBase64 } from "./base64.js";

/**
 * 磁盘**单一序列化器**（PRD-Quin-Work.md FR-5.13 / FR-5.17）。
 *
 * 要解决的问题：agent 与人都在改同一份 `Y.Doc`，如果两边各自落盘，磁盘就有两条写入路径
 * （`AGENTS.md:41` 明令禁止"多条写入路径"）。所以这里规定：**只有本模块写盘**——
 * 房间只产出增量，序列化器把它合并、排程、原子落盘。
 *
 * 三个刻意的设计：
 * 1. **合并写**：协同编辑每秒可能产生几十次更新，逐次写盘既慢又费寿命。
 *    这里按 `debounceMs` 合并成一次，但**每次写的都是完整快照**（不是增量追加），
 *    因为"最后一份快照就是全部真相"比"追加重放"更容易在崩溃后恢复正确；
 * 2. **写队列串行**：flush 与定时写可能同时发生，必须排队——
 *    两个并发写会让"后启动的先完成"，磁盘上留下旧数据（最经典的静默数据损坏）；
 * 3. **失败不丢数据**：写失败时保留"仍有待写"标记，下一次 flush 会重试；
 *    错误向上抛给调用方（谁有能力处理谁处理），而不是在这里吞掉。
 */

export interface CollabPersistenceWriter {
  /** 读回上次的快照（冷启动恢复用）；没有就返回 null。 */
  load(): Promise<Uint8Array | null>;
  /** 原子写（实现方负责临时文件 + rename 之类的原子性）。 */
  write(snapshot: Uint8Array): Promise<void>;
}

export interface CollabSerializerOptions {
  room: CollabRoom;
  writer: CollabPersistenceWriter;
  /** 合并窗口：这段时间内的多次更新合成一次写。 */
  debounceMs?: number;
  /** 测试注入的定时器（返回取消函数）。 */
  schedule?: (run: () => void, delayMs: number) => () => void;
  logger?: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
}

const DEFAULT_DEBOUNCE_MS = 400;

export class CollabDiskSerializer {
  private readonly room: CollabRoom;
  private readonly writer: CollabPersistenceWriter;
  private readonly debounceMs: number;
  private readonly schedule: (run: () => void, delayMs: number) => () => void;
  private readonly logger: {
    info: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
  };

  private cancelScheduled: (() => void) | null = null;
  private unsubscribe: (() => void) | null = null;
  private pending = false;
  private writing: Promise<void> = Promise.resolve();
  private writeCount = 0;
  private lastWrittenAtMs: number | null = null;

  constructor(options: CollabSerializerOptions) {
    this.room = options.room;
    this.writer = options.writer;
    this.debounceMs = options.debounceMs ?? DEFAULT_DEBOUNCE_MS;
    this.schedule = options.schedule ?? defaultSchedule;
    this.logger = options.logger ?? { info: () => {}, warn: () => {} };
  }

  /** 冷启动：把上次快照灌进房间，再开始跟踪后续变更。 */
  async start(autoLoad = true): Promise<void> {
    if (autoLoad) {
      const snapshot = await this.writer.load();
      if (snapshot && snapshot.byteLength > 0) {
        this.room.applyLocal(snapshot);
        this.logger.info("[collab] 已从磁盘快照恢复房间", {
          bytes: snapshot.byteLength,
          roomId: this.room.roomId,
        });
      }
    }
    this.unsubscribe = this.room.onDocumentChange((change) => {
      // 远端增量同样要落盘：磁盘代表"这份文档的当前真相"，而不是"只有本机改过的部分"。
      void change;
      this.markPending();
    });
  }

  /** 立即落盘。返回的 Promise 在**本次排队的所有写**完成后才 resolve。 */
  async flush(): Promise<void> {
    this.cancelScheduledWrite();
    if (!this.pending) {
      // 没有待写内容时也要等正在进行的写完成，否则调用方以为"已落盘"其实还在写。
      await this.writing;
      return;
    }
    this.pending = false;
    const snapshot = this.room.snapshot();
    // 队列链本身必须**在失败后恢复**：否则 `this.writing` 会永久停留在 rejected，
    // 之后每次 flush 都会重放同一次旧错误，把"重试"变成"永远失败"。
    // 做法：本次调用等待 `attempt`（拿到真实错误），队列链记 `attempt.catch(...)` 的已恢复版本。
    const attempt = this.writing.then(async () => {
      try {
        await this.writer.write(snapshot);
        this.writeCount += 1;
        this.lastWrittenAtMs = Date.now();
      } catch (error) {
        // 失败恢复：把待写标记放回去，让下一次 flush 重试；再把错误抛给调用方。
        this.pending = true;
        this.logger.warn("[collab] 快照落盘失败，保留待写标记等待重试", {
          error: error instanceof Error ? error.message : String(error),
          roomId: this.room.roomId,
        });
        throw error;
      }
    });
    this.writing = attempt.catch(() => undefined);
    await attempt;
  }

  /** 停止跟踪并做最后一次落盘（关窗/退出路径调用）。 */
  async stop(): Promise<void> {
    this.unsubscribe?.();
    this.unsubscribe = null;
    try {
      await this.flush();
    } finally {
      this.cancelScheduledWrite();
    }
  }

  /** 观测用：落盘次数与最后一次落盘时间。 */
  stats(): { lastWrittenAtMs: number | null; pendingWrite: boolean; writeCount: number } {
    return {
      lastWrittenAtMs: this.lastWrittenAtMs,
      pendingWrite: this.pending,
      writeCount: this.writeCount,
    };
  }

  private markPending(): void {
    this.pending = true;
    if (this.cancelScheduled) return;
    this.cancelScheduled = this.schedule(() => {
      this.cancelScheduled = null;
      // 定时写失败不抛出：这里没有调用方能接（定时器上下文），错误在下一次 flush 时暴露。
      void this.flush().catch(() => undefined);
    }, this.debounceMs);
  }

  private cancelScheduledWrite(): void {
    this.cancelScheduled?.();
    this.cancelScheduled = null;
  }
}

function defaultSchedule(run: () => void, delayMs: number): () => void {
  const timer = setTimeout(run, delayMs);
  timer.unref?.();
  return () => clearTimeout(timer);
}

/** 供测试与调试：把文档状态编码成可读的 base64（不含敏感内容，仅用于日志关联）。 */
export function describeSnapshot(snapshot: Uint8Array): { base64: string; bytes: number } {
  return { base64: toBase64(snapshot), bytes: snapshot.byteLength };
}

export type { Y };
