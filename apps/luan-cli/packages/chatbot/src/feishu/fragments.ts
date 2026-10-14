/**
 * 飞书事件分片的拼装器（PRD-Luan-Work.md FR-16）。
 *
 * 为什么要有这一层：飞书的长连接会把一个事件拆成若干帧（帧头带 `sum`/`seq`），
 * 拼错的表现是"事件偶尔丢了"——很难查。规则只有三条，但都必须硬：
 *
 * 1. **元数据不合法就抛**（`sum <= 0`、`seq` 越界、同一 `message_id` 的 `sum` 前后不一致）：
 *    宁可丢这一条并留下日志，也不要把半截 JSON 当事件派发出去；
 * 2. **不齐就返回 null**（还没到的那片还没来）；
 * 3. **缓存必须有界**：既按条数（上限）也按时间（TTL）——一条永远凑不齐的分片
 *    就是一条内存泄漏路径。
 */

export const FEISHU_FRAGMENT_CACHE_LIMIT = 20;
export const FEISHU_FRAGMENT_TTL_MS = 30_000;

interface FragmentEntry {
  at: number;
  parts: Array<Uint8Array | undefined>;
}

export class FeishuFragmentAssembler {
  private readonly entries = new Map<string, FragmentEntry>();

  constructor(
    private readonly options: { limit?: number; now?: () => number; ttlMs?: number } = {},
  ) {}

  get size(): number {
    return this.entries.size;
  }

  clear(): void {
    this.entries.clear();
  }

  /** 收一片。返回拼好的字节（齐了）或 `null`（还差）；元数据非法则抛错。 */
  accept(params: {
    messageId: string;
    payload?: Uint8Array;
    seq: number;
    sum: number;
  }): Uint8Array | null {
    const { messageId, payload, seq, sum } = params;
    if (!Number.isInteger(sum) || sum <= 0) throw new Error(`sum 非法：${sum}`);
    if (!Number.isInteger(seq) || seq < 0 || seq >= sum) throw new Error(`seq 非法：${seq}`);
    if (sum === 1) return payload ?? new Uint8Array();

    this.evict();
    const entry = this.entries.get(messageId) ?? {
      at: this.now(),
      parts: Array.from<Uint8Array | undefined>({ length: sum }),
    };
    if (entry.parts.length !== sum) {
      throw new Error(`分片长度不一致：${entry.parts.length} vs ${sum}`);
    }
    if (payload) entry.parts[seq] = payload;
    this.entries.set(messageId, entry);
    if (entry.parts.some((part) => part === undefined)) return null;

    this.entries.delete(messageId);
    return concat(entry.parts);
  }

  private now(): number {
    return this.options.now ? this.options.now() : Date.now();
  }

  private evict(): void {
    const now = this.now();
    const ttlMs = this.options.ttlMs ?? FEISHU_FRAGMENT_TTL_MS;
    for (const [key, entry] of this.entries) {
      if (now - entry.at > ttlMs) this.entries.delete(key);
    }
    const limit = this.options.limit ?? FEISHU_FRAGMENT_CACHE_LIMIT;
    while (this.entries.size > limit) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.entries.delete(oldest.value);
    }
  }
}

function concat(parts: readonly (Uint8Array | undefined)[]): Uint8Array {
  const total = parts.reduce((acc, part) => acc + (part?.byteLength ?? 0), 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    if (!part) continue;
    merged.set(part, offset);
    offset += part.byteLength;
  }
  return merged;
}
