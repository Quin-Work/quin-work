import type { DatabaseSync } from "node:sqlite";
import type { UsageMediaExportRow } from "@luan/shared";
import type { ModelUsageRecostQueryInput } from "@luan/contracts";

/**
 * 媒体用量明细的导出读面（PRD-Luan-Work.md FR-10.12）。
 *
 * 只取**有媒体用量**的行（`usage_capability` 非空）：工具账本里绝大多数行是普通工具
 * （读文件、跑命令），它们没有"张/秒/分钟"这种计量，混进来只会让明细表充满空列。
 *
 * 三条与文本导出一致的纪律：按时间倒序、**金额未知留空**（`cost_amount` 为 null
 * 表示那一次没算出价）、数量与单位一起取出（`quantity` 离开 `unit` 无法解释）。
 */
export async function listToolUsageForExport(
  db: DatabaseSync,
  input: ModelUsageRecostQueryInput,
): Promise<UsageMediaExportRow[]> {
  const where: string[] = ["usage_capability is not null"];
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
      `select id, session_id as sessionId, turn_id as turnId, tool_call_id as toolCallId,
              tool_name as toolName, status, started_at as startedAt,
              duration_ms as durationMs,
              usage_capability as capability, usage_unit as unit, usage_quantity as quantity,
              cost_amount as costAmount
       from tool_usage
       where ${where.join(" and ")}
       order by started_at desc
       limit ?`,
    )
    .all(...params, limit) as unknown as UsageMediaExportRow[];

  // `node:sqlite` 返回无原型对象：摊平后再交出。
  return rows.map((row) => ({ ...row }));
}
