/**
 * 飞书事件分片的拼装器（PRD-Quin-Work.md FR-16）。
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
export declare const FEISHU_FRAGMENT_CACHE_LIMIT = 20;
export declare const FEISHU_FRAGMENT_TTL_MS = 30000;
export declare class FeishuFragmentAssembler {
    private readonly options;
    private readonly entries;
    constructor(options?: {
        limit?: number;
        now?: () => number;
        ttlMs?: number;
    });
    get size(): number;
    clear(): void;
    /** 收一片。返回拼好的字节（齐了）或 `null`（还差）；元数据非法则抛错。 */
    accept(params: {
        messageId: string;
        payload?: Uint8Array;
        seq: number;
        sum: number;
    }): Uint8Array | null;
    private now;
    private evict;
}
//# sourceMappingURL=fragments.d.ts.map