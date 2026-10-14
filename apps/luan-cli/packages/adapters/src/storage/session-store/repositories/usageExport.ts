import type { DatabaseSync } from "node:sqlite";
import type { UsageExportRow } from "@luan/shared";
import type { ModelUsageRecostQueryInput } from "@luan/contracts";

/**
 * 成本明细导出的读面（PRD-Luan-Work.md FR-10.11）。
 *
 * 与重算读面分开是有意的：重算只关心"要用哪些事实重跑一遍算术"（token + 当前金额），
 * 导出关心的是**给人记账看的一整行**（时间、会话、状态、耗时、四个金额分列与币种）。
 * 把两者塞进同一个查询，会让任何一个新增列都同时影响两条链路。
 *
 * 三条口径：
 * 1. **按时间倒序**：最近的失败/最贵的调用通常在最前面，用户先看到它们；
 * 2. **不筛"有没有 token"**：错误行、零 token 行也要出现在明细里——
 *    台账要能对上"我一共调了多少次"，而不只是"花了多少钱的那几次"；
 * 3. **金额列原样取出**（`null` = 当时没算出价），不在这里补 0。
 */
export async function listModelUsageForExport(
  db: DatabaseSync,
  input: ModelUsageRecostQueryInput,
): Promise<UsageExportRow[]> {
  const where: string[] = [];
  const params: number[] = [];
  if (input.since !== undefined) {
    where.push("started_at >= ?");
    params.push(input.since);
  }
  if (input.until !== undefined) {
    where.push("started_at <= ?");
    params.push(input.until);
  }
  const limit = input.limit ?? 10_000;

  const rows = db
    .prepare(
      `select id, session_id as sessionId, turn_id as turnId, query_source as querySource,
              provider_id as providerId, model_id as modelId, status, started_at as startedAt,
              duration_ms as durationMs, time_to_first_token_ms as timeToFirstTokenMs,
              input_tokens as inputTokens, output_tokens as outputTokens,
              reasoning_tokens as reasoningTokens,
              cache_read_input_tokens as cacheReadInputTokens,
              cache_creation_input_tokens as cacheCreationInputTokens,
              cost_input as costInput, cost_output as costOutput,
              cost_cache_read as costCacheRead, cost_cache_write as costCacheWrite,
              cost_total as costTotal, currency
       from model_usage
       ${where.length > 0 ? `where ${where.join(" and ")}` : ""}
       order by started_at desc
       limit ?`,
    )
    .all(...params, limit) as unknown as UsageExportRow[];

  // `node:sqlite` 返回无原型对象：摊平成普通对象再交出，避免下游 `hasOwn` / 展开行为不同。
  return rows.map((row) => ({ ...row }));
}
