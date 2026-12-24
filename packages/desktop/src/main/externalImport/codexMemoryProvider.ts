/**
 * Codex 记忆类目 provider：读取 `~/.codex/memories_1.sqlite` 的 `stage1_outputs`，
 * 并用 `~/.codex/state_5.sqlite` 的 `threads.cwd` 判定归属：
 * - cwd 非空且是已存在目录 → 项目记忆（workspaceId 由 `resolveProjectMemoryWorkspaceId` 计算）；
 * - 否则（无 cwd 或目录不存在）→ 全局记忆。
 * 空正文条目跳过并计数。只读查询，库缺失/损坏时 `readSqliteRows` 返回空数组。
 * 只导出扫描逻辑与 provider 对象，注册统一由 categoryRegistry.ts 完成。
 */
import { stat } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportMemoryItem } from "@quin/shared";
import { resolveProjectMemoryWorkspaceId } from "@quin/services/node";
import type { ExternalImportCategoryProvider } from "./categoryRegistry.js";
import { readSqliteRows } from "./sqliteReadOnly.js";
import { readTrimmedString } from "./sessionImportUtils.js";

/** 把 slug/线程 id 清理为仅含小写字母、数字与 `._-` 的文件名，非法时退回 memory.md。 */
function sanitizeFileName(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 60);
  return `${cleaned || "memory"}.md`;
}

/** 判断路径是否为已存在的目录；不存在或无权限一律视为 false。 */
async function isExistingDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

/** 扫描 Codex 记忆，返回可导入条目与跳过计数。 */
export async function scanCodexMemory(input: {
  home: string;
}): Promise<{ items: ExternalImportMemoryItem[]; skipped: number }> {
  const rows = await readSqliteRows<Record<string, unknown>>(
    join(input.home, ".codex", "memories_1.sqlite"),
    "SELECT thread_id, raw_memory, rollout_summary, rollout_slug FROM stage1_outputs",
  );
  const threadRows = await readSqliteRows<{ id?: unknown; cwd?: unknown }>(
    join(input.home, ".codex", "state_5.sqlite"),
    "SELECT id, cwd FROM threads",
  );
  const cwdByThread = new Map<string, string>();
  for (const row of threadRows) {
    const id = readTrimmedString(row.id);
    const cwd = readTrimmedString(row.cwd);
    if (id && cwd) cwdByThread.set(id, cwd);
  }
  const items: ExternalImportMemoryItem[] = [];
  let skipped = 0;
  for (const row of rows) {
    const threadId = readTrimmedString(row.thread_id);
    if (!threadId) {
      skipped += 1;
      continue;
    }
    const body = readTrimmedString(row.raw_memory) ?? readTrimmedString(row.rollout_summary);
    if (!body) {
      skipped += 1;
      continue;
    }
    const summary = readTrimmedString(row.rollout_summary);
    const slug = readTrimmedString(row.rollout_slug);
    // 标题取摘要首行，其次 slug，最后退回线程 id
    const title = summary?.split(/\r?\n/u)[0]?.trim() || slug || threadId;
    const description = summary?.split(/\r?\n/u)[0]?.trim() || title;
    const cwd = cwdByThread.get(threadId);
    const fileName = sanitizeFileName(slug ?? threadId);
    const key = `codex-memory:${threadId}`;
    if (cwd && (await isExistingDirectory(cwd))) {
      const content = `---\nmetadata:\n  type: project\n  description: ${JSON.stringify(description)}\n---\n\n${body}\n`;
      items.push({
        kind: "memory",
        key,
        title,
        description,
        memoryType: "project",
        scope: "project",
        workspacePath: cwd,
        workspaceId: resolveProjectMemoryWorkspaceId({ workspacePath: cwd }),
        fileName,
        content,
      });
    } else {
      items.push({
        kind: "memory",
        key,
        title,
        description,
        memoryType: "project",
        scope: "global",
        fileName,
        content: `## ${title}\n\n${body}`,
      });
    }
  }
  return { items, skipped };
}

/** Codex 记忆类目 provider：以当前用户 home 作为根目录扫描。 */
export const codexMemoryProvider: ExternalImportCategoryProvider = {
  sourceId: "codex",
  category: "memory",
  scan: () => scanCodexMemory({ home: homedir() }),
};
