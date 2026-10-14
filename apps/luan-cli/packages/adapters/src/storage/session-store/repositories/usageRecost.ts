import type { DatabaseSync } from "node:sqlite";
import type {
  ModelUsageCostUpdateInput,
  ModelUsageRecostQueryInput,
  ModelUsageRecostRow,
} from "@luan/contracts";

/**
 * 历史成本重算的读写面（PRD-Luan-Work.md FR-10.4）。
 *
 * 为什么需要它：价格表是**用户随时会改**的东西（换了币种、发现单价填错、provider 调价）。
 * 改完之后历史账本上的旧金额就错了，而 token 用量并没有变——
 * 重算是"用同一份 `raw_usage_json` 重跑一遍算术"，不是把账本清掉重记。
 *
 * 两条纪律：
 *
 * 1. **只读行、只写金额**：重算绝不碰 token 列与时间戳（它们是事实，不是派生值）；
 * 2. **写入幂等**：同一次重算跑两次结果一致；调用方按 `id` 覆盖写即可。
 */

/** 取一段窗口内、**记过 token** 的行：没记 token 的行谈不上定价，重算也改变不了它们。 */
export async function listModelUsageForRecost(
  db: DatabaseSync,
  input: ModelUsageRecostQueryInput,
): Promise<ModelUsageRecostRow[]> {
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
  // 只挑"有成本语义"的行：这是 FR-10.10 里"未计价"的同一判据。
  where.push(
    "(input_tokens > 0 or output_tokens > 0 or cache_read_input_tokens > 0 or cache_creation_input_tokens > 0)",
  );

  const limit = input.limit ?? 10_000;
  const rows = db
    .prepare(
      `select id, provider_id as providerId, model_id as modelId,
              input_tokens as inputTokens, output_tokens as outputTokens,
              cache_read_input_tokens as cacheReadInputTokens,
              cache_creation_input_tokens as cacheCreationInputTokens,
              cost_total as costTotal
       from model_usage
       ${where.length > 0 ? `where ${where.join(" and ")}` : ""}
       order by started_at desc
       limit ?`,
    )
    .all(...params, limit) as unknown as ModelUsageRecostRow[];

  return rows.map((row) => ({ ...row }));
}

/**
 * 按 id 覆盖写金额（幂等：同一次重算跑两次结果一致）。
 *
 * `currency` 用 `coalesce`：价格表目前不带币种，重算时拿不到就**保留账本上原有的币种**，
 * 不能因为"这次没带"就把已经记下的口径抹成 null——那是把一次金额刷新升级成语义破坏。
 */
export async function updateModelUsageCost(
  db: DatabaseSync,
  input: ModelUsageCostUpdateInput,
): Promise<void> {
  db.prepare(
    `update model_usage
     set cost_input = ?, cost_output = ?, cost_cache_read = ?, cost_cache_write = ?,
         cost_total = ?, currency = coalesce(?, currency)
     where id = ?`,
  ).run(
    input.costInput,
    input.costOutput,
    input.costCacheRead,
    input.costCacheWrite,
    input.costTotal,
    input.currency ?? null,
    input.id,
  );
}
