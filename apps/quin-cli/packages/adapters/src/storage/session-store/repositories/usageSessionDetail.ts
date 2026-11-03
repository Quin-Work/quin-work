import type { DatabaseSync } from "node:sqlite";
import type {
  SessionUsageDetail,
  SessionUsageDetailQueryInput,
  SessionUsageLastTurn,
} from "@quin/contracts";

/**
 * 状态栏「会话」格的只读聚合（方案 B）。
 *
 * 口径与原插件（zusage.py）一致：
 * 1. 只统计 `status = 'completed'`；请求数 = 行数（重试算多次）；
 * 2. **不按 `query_source` 过滤**（原插件 SQL 同样不过滤）；
 * 3. 时间范围取 `min(started_at)` / `max(completed_at)`，无请求时起点回退 `session.time_created`；
 * 4. 按模型分组取 `computed_total_tokens` 降序前 6 条；
 * 5. 最近一轮 = 最新 `turn_id`（按该轮 `max(completed_at)` 判定）的逐请求测速；
 * 6. 会话级测速 = 全部 completed 请求按同一窗口规则加权（Σ有效 output ÷ Σ有效窗口），
 *    无有效样本时 `tps = 0`。
 */

/** 有效测速窗口下限：与原插件 `_TPS_MIN_GEN_MS` 一致。 */
const TPS_MIN_GEN_MS = 200;
/** 有效测速窗口上限（1 小时）：与原插件 `_TPS_MAX_GEN_MS` 一致。 */
const TPS_MAX_GEN_MS = 3_600_000;
/** 按模型明细最多返回多少条。 */
const MODEL_ROW_LIMIT = 6;

interface AggregatedRow {
  requests: number;
  startedAt: number | null;
  endedAt: number | null;
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  ratedOutputTokens: number;
  genMs: number;
}

interface ModelRow {
  modelId: string | null;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

interface LastTurnUsageRow {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  reasoningTokens: number;
  modelId: string | null;
  startedAt: number;
  firstTokenAt: number | null;
  completedAt: number | null;
}

interface ToolUsageRow {
  toolName: string;
  calls: number;
  errors: number;
  durationMs: number;
}

export async function querySessionUsageDetail(
  db: DatabaseSync,
  input: SessionUsageDetailQueryInput,
): Promise<SessionUsageDetail | null> {
  // 先确认会话存在：不存在返回 null（区别于「存在但还没请求」）。
  const session = db
    .prepare("select time_created as timeCreated from session where id = ?")
    .get(input.sessionID) as { timeCreated: number } | undefined;
  if (!session) {
    return null;
  }

  const aggregate = db
    .prepare(
      // 会话级测速：先在 CTE 里逐行算有效窗口（与 lastTurn 的 rowGenerationMs 同规则），
      // 再一条 SQL 汇总，避免把全部行拉进 JS。
      `with usage_rows as (
         select
           input_tokens,
           output_tokens,
           reasoning_tokens,
           cache_read_input_tokens,
           cache_creation_input_tokens,
           started_at,
           completed_at,
           case
             when first_token_at is null
               or completed_at is null
               or completed_at <= first_token_at
             then null
             when (
               coalesce(reasoning_tokens, 0) > 0
               or instr(lower(coalesce(model_id, '')), 'claude') > 0
             ) and completed_at > started_at
             then completed_at - started_at
             else completed_at - first_token_at
           end as window_ms
         from model_usage
         where session_id = ? and status = 'completed'
       )
       select
         count(*) as requests,
         min(started_at) as startedAt,
         max(completed_at) as endedAt,
         coalesce(sum(input_tokens), 0) as inputTokens,
         coalesce(sum(output_tokens), 0) as outputTokens,
         coalesce(sum(reasoning_tokens), 0) as reasoningTokens,
         coalesce(sum(cache_read_input_tokens), 0) as cacheReadTokens,
         coalesce(sum(cache_creation_input_tokens), 0) as cacheWriteTokens,
         coalesce(sum(case
           when window_ms is not null
             and window_ms >= ? and window_ms < ?
             and coalesce(output_tokens, 0) > 0
           then coalesce(output_tokens, 0)
           else 0
         end), 0) as ratedOutputTokens,
         coalesce(sum(case
           when window_ms is not null
             and window_ms >= ? and window_ms < ?
             and coalesce(output_tokens, 0) > 0
           then window_ms
           else 0
         end), 0) as genMs
       from usage_rows`,
    )
    .get(
      input.sessionID,
      TPS_MIN_GEN_MS,
      TPS_MAX_GEN_MS,
      TPS_MIN_GEN_MS,
      TPS_MAX_GEN_MS,
    ) as unknown as AggregatedRow;

  const models = db
    .prepare(
      `select
         model_id as modelId,
         count(*) as requests,
         coalesce(sum(input_tokens), 0) as inputTokens,
         coalesce(sum(output_tokens), 0) as outputTokens,
         coalesce(sum(computed_total_tokens), 0) as totalTokens
       from model_usage
       where session_id = ? and status = 'completed'
       group by model_id
       order by totalTokens desc
       limit ?`,
    )
    .all(input.sessionID, MODEL_ROW_LIMIT) as unknown as ModelRow[];

  const latestTurn = db
    .prepare(
      `select turn_id as turnID
       from model_usage
       where session_id = ? and status = 'completed' and turn_id is not null
       group by turn_id
       order by max(completed_at) desc, turn_id desc
       limit 1`,
    )
    .get(input.sessionID) as { turnID: string } | undefined;

  // 历史会话冷恢复时 v4 快照是空的：轮次 / 工具 / 子智能体则从 DB 聚合兜底。
  const turnAggregate = db
    .prepare(
      `select count(distinct turn_id) as turns
       from model_usage
       where session_id = ? and status = 'completed' and turn_id is not null`,
    )
    .get(input.sessionID) as { turns: number };

  const toolAggregate = db
    .prepare(
      `select
         count(*) as toolCalls,
         count(case when status = 'error' then 1 end) as toolErrors
       from tool_usage
       where session_id = ?`,
    )
    .get(input.sessionID) as { toolCalls: number; toolErrors: number };

  // 工具面板按类型分组：与原插件一致按调用次数降序，最多展示 8 类。
  const toolGroups = db
    .prepare(
      `select tool_name as toolName,
              count(*) as calls,
              sum(case when status='error' then 1 else 0 end) as errors,
              sum(coalesce(duration_ms, 0)) as durationMs
       from tool_usage where session_id = ?
       group by tool_name order by calls desc limit 8`,
    )
    .all(input.sessionID) as unknown as ToolUsageRow[];

  const subagentAggregate = db
    .prepare("select count(*) as subagents from session where parent_id = ?")
    .get(input.sessionID) as { subagents: number };

  // 子代理用量：只汇总直接子会话（parent_id = 本会话）的 completed 请求。
  // 口径与主会话面板一致：请求数 = 行数（重试算多次），token 为 raw 求和。
  // 没有子会话时返回 null（UI 显示 —），有子会话但还没 completed 请求则是真实的 0。
  const subagentUsage =
    Number(subagentAggregate.subagents) === 0
      ? null
      : (db
          .prepare(
            `select count(*) as requests,
                    coalesce(sum(input_tokens), 0) as inputTokens,
                    coalesce(sum(output_tokens), 0) as outputTokens,
                    coalesce(sum(cache_read_input_tokens), 0) as cacheReadTokens
             from model_usage
             where status = 'completed'
               and session_id in (select id from session where parent_id = ?)`,
          )
          .get(input.sessionID) as {
          requests: number;
          inputTokens: number;
          outputTokens: number;
          cacheReadTokens: number;
        });

  const lastTurn = latestTurn
    ? buildLastTurn(
        latestTurn.turnID as SessionUsageLastTurn["turnID"],
        db
          .prepare(
            `select
               input_tokens as inputTokens,
               output_tokens as outputTokens,
               cache_read_input_tokens as cacheReadTokens,
               reasoning_tokens as reasoningTokens,
               model_id as modelId,
               started_at as startedAt,
               first_token_at as firstTokenAt,
               completed_at as completedAt
             from model_usage
             where session_id = ? and turn_id = ? and status = 'completed'
             order by started_at asc, id asc`,
          )
          .all(input.sessionID, latestTurn.turnID) as unknown as LastTurnUsageRow[],
      )
    : null;

  return {
    sessionID: input.sessionID,
    requests: Number(aggregate.requests),
    turns: Number(turnAggregate.turns),
    toolCalls: Number(toolAggregate.toolCalls),
    toolErrors: Number(toolAggregate.toolErrors),
    tools: toolGroups.map((row) => ({
      toolName: row.toolName,
      calls: Number(row.calls),
      errors: Number(row.errors),
      durationMs: Number(row.durationMs),
    })),
    subagents: Number(subagentAggregate.subagents),
    // 子会话 completed 请求的汇总；无子会话时为 null（UI 保持 —）。
    subagentUsage: subagentUsage
      ? {
          requests: Number(subagentUsage.requests),
          inputTokens: Number(subagentUsage.inputTokens),
          outputTokens: Number(subagentUsage.outputTokens),
          cacheReadTokens: Number(subagentUsage.cacheReadTokens),
        }
      : null,
    // 无 completed 请求时 min(started_at) 为 null：起点回退会话创建时间。
    startedAt: aggregate.startedAt == null ? session.timeCreated : Number(aggregate.startedAt),
    endedAt: aggregate.endedAt == null ? null : Number(aggregate.endedAt),
    inputTokens: Number(aggregate.inputTokens),
    outputTokens: Number(aggregate.outputTokens),
    reasoningTokens: Number(aggregate.reasoningTokens),
    cacheReadTokens: Number(aggregate.cacheReadTokens),
    cacheWriteTokens: Number(aggregate.cacheWriteTokens),
    models: models.map((row) => ({
      modelId: row.modelId ?? null,
      requests: Number(row.requests),
      inputTokens: Number(row.inputTokens),
      outputTokens: Number(row.outputTokens),
      totalTokens: Number(row.totalTokens),
    })),
    lastTurn,
    // 会话级测速：与 lastTurn 同一窗口规则，无有效样本时 tps 记 0（原插件口径）。
    ratedOutputTokens: Number(aggregate.ratedOutputTokens),
    genMs: Number(aggregate.genMs),
    tps: roundTps(Number(aggregate.ratedOutputTokens), Number(aggregate.genMs)),
  };
}

/** 加权速度保留一位小数；无有效生成窗口时记 0（与原插件一致）。 */
function roundTps(ratedOutputTokens: number, genMs: number): number {
  return genMs > 0 ? Math.round((ratedOutputTokens / (genMs / 1000)) * 10) / 10 : 0;
}

/** 汇总一轮内每请求的生成窗口，得到加权速度与「未参与测速」的 output 之和。 */
function buildLastTurn(
  turnID: SessionUsageLastTurn["turnID"],
  rows: LastTurnUsageRow[],
): SessionUsageLastTurn {
  let inputTokens = 0;
  let outputTokens = 0;
  let cacheReadTokens = 0;
  let ratedOutputTokens = 0;
  let unratedOutputTokens = 0;
  let genMs = 0;
  let startedAt: number | null = null;
  let endedAt: number | null = null;

  for (const row of rows) {
    const tokens = Math.max(0, Number(row.outputTokens ?? 0));
    inputTokens += Math.max(0, Number(row.inputTokens ?? 0));
    outputTokens += tokens;
    cacheReadTokens += Math.max(0, Number(row.cacheReadTokens ?? 0));

    const rowStarted = Number(row.startedAt);
    if (startedAt === null || rowStarted < startedAt) startedAt = rowStarted;
    if (row.completedAt != null) {
      const rowCompleted = Number(row.completedAt);
      if (endedAt === null || rowCompleted > endedAt) endedAt = rowCompleted;
    }

    const window = rowGenerationMs(row);
    if (tokens > 0 && window !== null && window >= TPS_MIN_GEN_MS && window < TPS_MAX_GEN_MS) {
      ratedOutputTokens += tokens;
      genMs += window;
    } else {
      unratedOutputTokens += tokens;
    }
  }

  return {
    turnID,
    requests: rows.length,
    startedAt,
    endedAt,
    inputTokens,
    outputTokens,
    cacheReadTokens,
    timeToFirstTokenMs: firstRequestTtftMs(rows),
    ratedOutputTokens,
    unratedOutputTokens,
    genMs,
    // 与原插件一致：无有效样本时 tps 记 0（原插件此处就是 0），不返回 null。
    tps: roundTps(ratedOutputTokens, genMs),
  };
}

/** 该轮首请求（按 started_at 最早）的首字延迟；缺 first_token_at 时为 null。 */
function firstRequestTtftMs(rows: LastTurnUsageRow[]): number | null {
  const first = rows[0];
  if (!first || first.firstTokenAt == null) return null;
  const ttft = Number(first.firstTokenAt) - Number(first.startedAt);
  return Number.isFinite(ttft) && ttft >= 0 ? ttft : null;
}

/**
 * 单请求的有效生成窗口（毫秒）；不可信时返回 null。
 *
 * 默认 `completed_at - first_token_at`；含思考（`reasoning_tokens > 0`）或 Claude 系列
 * 改用 `completed_at - started_at`——思考可能在首字之前流出，按首字窗口会漏出分母。
 * 「首块落章」provider 的最小二乘判定（原插件 `_provider_first_token_covers`）暂不复刻。
 */
function rowGenerationMs(row: LastTurnUsageRow): number | null {
  const firstTokenAt = row.firstTokenAt == null ? null : Number(row.firstTokenAt);
  const completedAt = row.completedAt == null ? null : Number(row.completedAt);
  if (firstTokenAt === null || completedAt === null || completedAt <= firstTokenAt) {
    return null;
  }
  let genMs = completedAt - firstTokenAt;
  const reasoningTokens = Number(row.reasoningTokens ?? 0);
  const startedAt = Number(row.startedAt);
  if (
    (reasoningTokens > 0 || isClaudeModel(row.modelId)) &&
    Number.isFinite(startedAt) &&
    completedAt > startedAt
  ) {
    genMs = completedAt - startedAt;
  }
  return genMs;
}

/** Claude 系列不单独上报思考 token（`hides_reasoning`），窗口恒从 started_at 起算。 */
function isClaudeModel(modelId: string | null): boolean {
  return (modelId ?? "").toLowerCase().includes("claude");
}
