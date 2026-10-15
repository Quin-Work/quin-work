/**
 * 「定时任务」类别的检测。
 *
 * 调研结论（本机取证 + 各来源自身的存储格式）：
 * - **有定时任务概念**：codex（`~/.codex/automations/<id>/automation.toml`）、
 *   zcode（`~/.zcode/v2/tasks-index.sqlite` 的 `automations` 表）、
 *   workbuddy（`~/.workbuddy/workbuddy.db` 的 `automations` 表）、
 *   deepseek-harness（`~/.dsh/task-board/ledger-v2.json` 的 `tasks`）。
 * - **没有这个概念**：claude-code / kimi-code / qoder / minimax-code / trae / pi。
 *
 * 前四者的**导入**目前没有落地：这些来源在本机一条定时任务记录都没有，
 * 端到端写入无法验证；而定时任务会**按计划真实执行**，导错比不导危险得多。
 * 所以这里只如实报数，`supported` 保持 false，UI 据此说明原因而不是渲染一个灰方块。
 */
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import type {
  ExternalImportCategoryBlockReason,
  ExternalImportCategoryStatus,
  ExternalImportSourceId,
} from "@quin/shared";
import { listDirectories, listFiles, pathExists, readJsonFile } from "./sessionImportUtils.js";

// 不能用 `import { DatabaseSync } from "node:sqlite"`：tsup/esbuild 会把它改写成
// `import("sqlite")`，Electron 运行时直接 ERR_MODULE_NOT_FOUND（应用起不来）。
// createRequire 能稳定保留 node: 协议 —— 与 chromeCookieManager.ts 同一处理。
const nodeRequire = createRequire(import.meta.url);
const { DatabaseSync } = nodeRequire("node:sqlite") as typeof import("node:sqlite");

/** 该来源产品里根本没有定时任务这个概念。 */
const SOURCES_WITHOUT_AUTOMATIONS: readonly ExternalImportSourceId[] = [
  "claude-code",
  "kimi-code",
  "qoder",
  "minimax-code",
  "trae",
  "pi",
];

function status(
  count: number,
  supported: boolean,
  reason?: ExternalImportCategoryBlockReason,
): ExternalImportCategoryStatus {
  return { found: count > 0, count, supported, ...(reason ? { reason } : {}) };
}

async function countCodexAutomations(): Promise<number> {
  // `~/.codex/automations/<id>/automation.toml`；目录里还有 `.run-jitter-salt` 这类点文件，不算。
  const root = join(homedir(), ".codex", "automations");
  let count = 0;
  for (const directory of await listDirectories(root)) {
    const files = await listFiles(directory);
    if (files.some((filePath) => filePath.replace(/\\/gu, "/").endsWith("/automation.toml"))) {
      count += 1;
    }
  }
  return count;
}

/**
 * 只读打开另一个应用的 SQLite 统计行数。
 *
 * 目标库多半正被对方以 WAL 模式打开；只读连接在缺 `-shm` 时会直接报错，
 * 这时如实返回 0 而不是抛给 UI——检测失败不等于"该来源没有定时任务"，
 * 调用方拿到 0 后仍然会显示"暂不支持导入"，不会撒谎说"没有"。
 */
async function countSqliteRows(params: {
  databasePath: string;
  table: string;
  where?: string;
}): Promise<number> {
  if (!(await pathExists(params.databasePath))) {
    return 0;
  }
  // 类型位置用 import("node:sqlite")：从 nodeRequire 取出的是**值**，不能当类型标注，
  // 而类型位置的动态 import 不会被 tsup 改写，是安全的。
  let database: import("node:sqlite").DatabaseSync | null = null;
  try {
    database = new DatabaseSync(params.databasePath, { readOnly: true });
    const where = params.where ? ` WHERE ${params.where}` : "";
    const row = database
      .prepare(`SELECT count(*) AS total FROM ${params.table}${where}`)
      .get() as { total?: number } | undefined;
    return typeof row?.total === "number" ? row.total : 0;
  } catch {
    return 0;
  } finally {
    try {
      database?.close();
    } catch {
      // 关闭失败不影响检测结果。
    }
  }
}

async function countDeepseekHarnessAutomations(): Promise<number> {
  // `task-board/ledger-v2.json` 的 `tasks` 是 DSH 自己的计划任务账本。
  const ledger = await readJsonFile(join(homedir(), ".dsh", "task-board", "ledger-v2.json"));
  const tasks = ledger?.tasks;
  return Array.isArray(tasks) ? tasks.length : 0;
}

async function countSourceAutomations(sourceId: ExternalImportSourceId): Promise<number> {
  switch (sourceId) {
    case "codex":
      return countCodexAutomations();
    case "zcode":
      return countSqliteRows({
        databasePath: join(homedir(), ".zcode", "v2", "tasks-index.sqlite"),
        table: "automations",
      });
    case "workbuddy":
      return countSqliteRows({
        databasePath: join(homedir(), ".workbuddy", "workbuddy.db"),
        table: "automations",
        where: "deleted_at IS NULL",
      });
    case "deepseek-harness":
      return countDeepseekHarnessAutomations();
    default:
      return 0;
  }
}

export async function countAutomationRecords(
  sourceId: ExternalImportSourceId,
): Promise<ExternalImportCategoryStatus> {
  if (SOURCES_WITHOUT_AUTOMATIONS.includes(sourceId)) {
    return status(0, false, "noAutomations");
  }
  return status(await countSourceAutomations(sourceId), false, "notImplemented");
}
