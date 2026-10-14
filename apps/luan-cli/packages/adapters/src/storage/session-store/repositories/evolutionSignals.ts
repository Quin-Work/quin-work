import type { DatabaseSync } from "node:sqlite";

/**
 * 进化信号采集（PRD-Luan-Work.md FR-18.E1）——**只读聚合**，不产生任何副作用。
 *
 * 进化的第一步不是"改东西"，而是"知道哪里反复出问题"。这一层把已有的三张用量表
 * （`turn_usage` / `model_usage` / `tool_usage`）读成一组**带样本的可分析数据**：
 * 失败按错误码归类、重试按来源分别计数、权限拒绝按工具归类，并保留少量样本 id
 * 让人（或下一环的候选生成）能回看现场。
 *
 * 三条刻意的取舍：
 *
 * 1. **只采样少量样本**：信号是给人看的"线索"，不是把整段历史搬过来。
 *    样本按窗口聚合后前端截断，SQL 里用 `limit` 挡住爆炸。
 * 2. **窗口由调用方给**：进化是周期性任务，"最近 N 天"必须由调度决定，
 *    这里不接受隐式默认值——否则同一份数据在不同调用点会得出不同结论。
 * 3. **类型/错误码允许为 null**：真实数据里确实有既没 type 也没 code 的失败
 *    （进程被杀、网络中断）。把它们合成一类 `null` 而不是丢掉，
 *    否则"最大的那类失败"会从报表上消失。
 *
 * 已知缺口（本轮明确不做，写在这里免得被当成"已经覆盖"）：
 * - **用户纠正**（后续消息否定上一轮）：需要读消息正文，属于消息层而不是用量层；
 * - **重复的人工相同修改**：`tool_usage` 不记录目标文件，`part.data` 是编解码后的 blob，
 *   要可靠地算出"同一个文件被改了几次"得先有文件变更表（或把 part 解码器接进来）。
 */

export interface EvolutionSignalWindow {
  /** 窗口起点（含），毫秒时间戳。 */
  since: number;
  /** 窗口终点（含），毫秒时间戳。 */
  until: number;
}

export interface EvolutionFailurePattern {
  errorType: string | null;
  errorCode: string | null;
  count: number;
  /** 少量样本 turn id，用于回看现场。 */
  sampleTurnIds: readonly string[];
}

export interface EvolutionToolFailurePattern {
  toolName: string;
  errorType: string | null;
  errorCode: string | null;
  count: number;
  /** 截断后的错误信息样本，可能为空串（原始记录没写 message）。 */
  sampleMessages: readonly string[];
}

export interface EvolutionPermissionDenialPattern {
  toolName: string;
  /** `denied` 是常态；其它值原样保留，避免把新状态悄悄归进拒绝。 */
  approvalStatus: string;
  count: number;
}

export interface EvolutionSignals {
  window: EvolutionSignalWindow;
  turns: {
    total: number;
    failed: number;
    cancelled: number;
    /** 发生过模型重试的 turn 数（`model_retry_count > 0`）。 */
    retried: number;
    contextExceeded: number;
  };
  modelRequests: { total: number; errored: number; retried: number };
  tools: { total: number; errored: number; truncated: number };
  failurePatterns: readonly EvolutionFailurePattern[];
  toolFailurePatterns: readonly EvolutionToolFailurePattern[];
  permissionDenials: readonly EvolutionPermissionDenialPattern[];
}

const PATTERN_LIMIT = 20;
const SAMPLE_LIMIT = 3;
const SAMPLE_MESSAGE_CHARS = 160;

export function queryEvolutionSignals(
  db: DatabaseSync,
  window: EvolutionSignalWindow,
): EvolutionSignals {
  const { since, until } = window;
  const range: [number, number] = [since, until];

  const turnRow = db
    .prepare(
      `select
         count(*) as total,
         coalesce(sum(case when status = 'error' then 1 else 0 end), 0) as failed,
         coalesce(sum(case when status = 'cancelled' then 1 else 0 end), 0) as cancelled,
         coalesce(sum(case when model_retry_count > 0 then 1 else 0 end), 0) as retried,
         coalesce(sum(context_exceeded), 0) as contextExceeded
       from turn_usage
       where started_at >= ? and started_at <= ?`,
    )
    .get(...range) as Record<string, number>;

  const modelRow = db
    .prepare(
      `select
         count(*) as total,
         coalesce(sum(case when status = 'error' then 1 else 0 end), 0) as errored,
         coalesce(sum(case when retry_count > 0 then 1 else 0 end), 0) as retried
       from model_usage
       where started_at >= ? and started_at <= ?`,
    )
    .get(...range) as Record<string, number>;

  const toolRow = db
    .prepare(
      `select
         count(*) as total,
         coalesce(sum(case when status = 'error' then 1 else 0 end), 0) as errored,
         coalesce(sum(truncated), 0) as truncated
       from tool_usage
       where started_at >= ? and started_at <= ?`,
    )
    .get(...range) as Record<string, number>;

  const failureRows = db
    .prepare(
      `select
         error_type as errorType,
         error_code as errorCode,
         count(*) as count,
         group_concat(turn_id) as turnIds
       from turn_usage
       where started_at >= ? and started_at <= ? and status = 'error'
       group by error_type, error_code
       order by count desc, errorType, errorCode
       limit ?`,
    )
    .all(...range, PATTERN_LIMIT) as unknown as Array<{
    errorType: string | null;
    errorCode: string | null;
    count: number;
    turnIds: string | null;
  }>;

  const toolFailureRows = db
    .prepare(
      `select
         tool_name as toolName,
         error_type as errorType,
         error_code as errorCode,
         count(*) as count,
         group_concat(substr(coalesce(error_message, ''), 1, ?)) as messages
       from tool_usage
       where started_at >= ? and started_at <= ? and status = 'error'
       group by tool_name, error_type, error_code
       order by count desc, toolName
       limit ?`,
    )
    .all(SAMPLE_MESSAGE_CHARS, ...range, PATTERN_LIMIT) as unknown as Array<{
    toolName: string;
    errorType: string | null;
    errorCode: string | null;
    count: number;
    messages: string | null;
  }>;

  const denialRows = db
    .prepare(
      `select
         tool_name as toolName,
         coalesce(approval_status, 'unknown') as approvalStatus,
         count(*) as count
       from tool_usage
       where started_at >= ? and started_at <= ? and approval_status in ('denied', 'requested')
       group by tool_name, approvalStatus
       order by count desc, toolName
       limit ?`,
    )
    .all(...range, PATTERN_LIMIT) as unknown as Array<{
    toolName: string;
    approvalStatus: string;
    count: number;
  }>;

  return {
    window,
    turns: {
      total: turnRow.total ?? 0,
      failed: turnRow.failed ?? 0,
      cancelled: turnRow.cancelled ?? 0,
      retried: turnRow.retried ?? 0,
      contextExceeded: turnRow.contextExceeded ?? 0,
    },
    modelRequests: {
      total: modelRow.total ?? 0,
      errored: modelRow.errored ?? 0,
      retried: modelRow.retried ?? 0,
    },
    tools: {
      total: toolRow.total ?? 0,
      errored: toolRow.errored ?? 0,
      truncated: toolRow.truncated ?? 0,
    },
    failurePatterns: failureRows.map((row) => ({
      errorType: row.errorType,
      errorCode: row.errorCode,
      count: row.count,
      sampleTurnIds: splitSamples(row.turnIds, SAMPLE_LIMIT),
    })),
    toolFailurePatterns: toolFailureRows.map((row) => ({
      toolName: row.toolName,
      errorType: row.errorType,
      errorCode: row.errorCode,
      count: row.count,
      sampleMessages: splitSamples(row.messages, SAMPLE_LIMIT),
    })),
    permissionDenials: denialRows.map((row) => ({
      toolName: row.toolName,
      approvalStatus: row.approvalStatus,
      count: row.count,
    })),
  };
}

/** `group_concat` 的空值处理：`null` 与空串都不该变成一个"样本"。 */
function splitSamples(joined: string | null, limit: number): string[] {
  if (!joined) return [];
  return joined
    .split(",")
    .map((value) => value.trim())
    .filter((value) => value.length > 0)
    .slice(0, limit);
}
