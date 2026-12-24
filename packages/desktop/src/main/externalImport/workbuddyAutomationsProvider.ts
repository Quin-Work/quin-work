/**
 * WorkBuddy「定时任务」类目 provider：读取 `~/.workbuddy/workbuddy.db` 的
 * automations / automation_runs 表，归一化为 Quin 可导入的定时任务。
 *
 * 触发规则优先取 rrule（走 Task 13 的 RRULE 子集解析）；无 rrule 时退回
 * scheduled_at 映射为一次性任务（已过期则跳过）。只读查询，打不开库或
 * 表不存在时 `readSqliteRows` 返回空数组，不拖垮整页检测。
 */
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportAutomationItem } from "@quin/shared";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { parseCwds, parseRruleTrigger } from "./rruleSchedule.js";
import { readTrimmedString, toTimestampMs } from "./sessionImportUtils.js";
import { readSqliteRows } from "./sqliteReadOnly.js";

/**
 * 把一行 WorkBuddy automation 映射为导入条目；无法映射时返回跳过原因。
 * - rrule 可解析时优先（未知 FREQ 不近似，继续尝试 scheduled_at）；
 * - scheduled_at 早于或等于 nowMs 视为过期；
 * - 两者都不成立则记为 `unsupported_schedule`。
 */
export function mapWorkBuddyAutomationRow(
  row: Record<string, unknown>,
  nowMs: number,
): { item?: ExternalImportAutomationItem; skipReason?: string } {
  const id = readTrimmedString(row.id);
  if (!id) return { skipReason: "missing_id" };
  const prompt = readTrimmedString(row.prompt);
  if (!prompt) return { skipReason: "missing_prompt" };
  const rrule = readTrimmedString(row.rrule);
  let trigger = rrule ? parseRruleTrigger(rrule) : null;
  if (!trigger) {
    const atMs = toTimestampMs(row.scheduled_at);
    if (atMs !== undefined) {
      if (atMs <= nowMs) return { skipReason: "expired" };
      trigger = { kind: "once", atMs };
    }
  }
  if (!trigger) return { skipReason: "unsupported_schedule" };
  const workspacePath = parseCwds(row.cwds)[0];
  // 无名称时退回到 prompt 首行，再不行才用通用标题
  const title =
    readTrimmedString(row.name) ?? prompt.split(/\r?\n/u)[0]?.trim() ?? "WorkBuddy automation";
  return {
    item: {
      kind: "automation",
      key: `workbuddy-automations:${id}`,
      title,
      prompt,
      ...(workspacePath ? { workspacePath } : {}),
      trigger,
    },
  };
}

/** 扫描 WorkBuddy 定时任务库：automations 逐行映射，automation_runs 只计数进 breakdown.runs。 */
export async function scanWorkBuddyAutomations(input: {
  home: string;
  nowMs: number;
}): Promise<{
  items: ExternalImportAutomationItem[];
  skipped: number;
  breakdown?: Record<string, number>;
}> {
  const dbPath = join(input.home, ".workbuddy", "workbuddy.db");
  const rows = await readSqliteRows<Record<string, unknown>>(
    dbPath,
    "SELECT id, name, prompt, cwds, rrule, schedule_type, scheduled_at FROM automations",
  );
  const items: ExternalImportAutomationItem[] = [];
  let skipped = 0;
  for (const row of rows) {
    const mapped = mapWorkBuddyAutomationRow(row, input.nowMs);
    if (mapped.item) items.push(mapped.item);
    else skipped += 1;
  }
  const runRows = await readSqliteRows<{ count?: unknown }>(
    dbPath,
    "SELECT COUNT(*) AS count FROM automation_runs",
  );
  const count =
    typeof runRows[0]?.count === "number" ? runRows[0].count : Number(runRows[0]?.count ?? 0);
  return { items, skipped, breakdown: { runs: Number.isFinite(count) ? count : 0 } };
}

export const workbuddyAutomationsProvider: ExternalImportCategoryProvider = {
  sourceId: "workbuddy",
  category: "automations",
  async scan(context) {
    return scanWorkBuddyAutomations({ home: homedir(), nowMs: context.nowMs });
  },
};
