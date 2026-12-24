/**
 * Codex「定时任务」类目 provider：读取 `~/.codex/sqlite/codex.db`（含 dev 库）的
 * automations / automation_runs 表，归一化为 Quin 可导入的定时任务。
 *
 * 只做只读查询；打不开库或表不存在时 `readSqliteRows` 返回空数组，不拖垮整页检测。
 */
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportAutomationItem } from "@quin/shared";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { mapCodexAutomationRow } from "./rruleSchedule.js";
import { readSqliteRows } from "./sqliteReadOnly.js";

/**
 * 扫描 Codex 定时任务库。
 *
 * - 同一个 id 在两个库里都出现时只保留首个（按 dbPaths 顺序去重）；
 * - 无 prompt / rrule 不支持的行计入 skipped；
 * - automation_runs 只统计条数进 breakdown.runs，不产生导入条目。
 */
export async function scanCodexAutomations(input: {
  home: string;
  nowMs: number;
}): Promise<{ items: ExternalImportAutomationItem[]; skipped: number; breakdown?: Record<string, number> }> {
  const dbPaths = [
    join(input.home, ".codex", "sqlite", "codex.db"),
    join(input.home, ".codex", "sqlite", "codex-dev.db"),
  ];
  const items: ExternalImportAutomationItem[] = [];
  const seenIds = new Set<string>();
  let skipped = 0;
  let runs = 0;
  for (const dbPath of dbPaths) {
    const rows = await readSqliteRows<Record<string, unknown>>(
      dbPath,
      "SELECT id, name, prompt, cwds, rrule FROM automations",
    );
    for (const row of rows) {
      const mapped = mapCodexAutomationRow(row);
      if (mapped.item) {
        if (seenIds.has(mapped.item.key)) continue;
        seenIds.add(mapped.item.key);
        items.push(mapped.item);
      } else {
        skipped += 1;
      }
    }
    const runRows = await readSqliteRows<{ count?: unknown }>(dbPath, "SELECT COUNT(*) AS count FROM automation_runs");
    const count = typeof runRows[0]?.count === "number" ? runRows[0].count : Number(runRows[0]?.count ?? 0);
    if (Number.isFinite(count)) runs += count;
  }
  return { items, skipped, breakdown: { runs } };
}

export const codexAutomationsProvider: ExternalImportCategoryProvider = {
  sourceId: "codex",
  category: "automations",
  async scan(context) {
    return scanCodexAutomations({ home: homedir(), nowMs: context.nowMs });
  },
};
