import { join } from "node:path";

import { getCliStorageRoot, getProjectMemoryRoot } from "@luan/bootstrap/app/paths";
import { createConfig, resolvePath } from "@luan/adapters/config";
import {
  clearMemory,
  deleteMemoryFiles,
  exportMemory,
  listMemoryFiles,
  readMemoryFile,
  writeMemoryExport,
} from "@luan/bootstrap";
import { readMemoryLifecycleMetadata } from "@luan/core";
import { planMemorySweep, type MemoryLifecycleEntry } from "@luan/shared";
import { readMemorySweepJournal } from "@luan/shared/memory/sweep-journal";

import type { RunContext } from "@luan/shared-types";

/**
 * `luan memory` —— 项目记忆的查看 / 导出 / 清空（PRD-Luan-Work.md FR-18 / M6）。
 *
 * 三个子命令对应三件用户真正要做的事：
 * - `list`：先看清有什么（文件、大小、更新时间），再决定导出还是清空；
 * - `export`：把全部内容原样拿走（json 给程序，markdown 给人），`--out` 落盘或直接打到 stdout；
 * - `clear`：**必须显式 `--yes`**，否则只提示不动作——破坏性操作不接受"从参数缺失里猜意图"。
 *
 * 记忆根由 workspace（身份优先，其次路径）解析，与运行时注入记忆时用的是同一套逻辑，
 * 不会出现"面板里看到的和命令行删掉的是两处"。
 */

export const MEMORY_COMMAND_USAGE = `Usage:
  luan memory list [--json]
  luan memory export [--format json|markdown] [--out <path>]
  luan memory clear --yes [--json]
  luan memory sweep [--json] [--apply]
  luan memory journal [--json] [--limit <n>]`;

export interface MemoryCommandFlags {
  /** `sweep --apply`：真正删除；缺省只出计划（默认不删）。 */
  apply?: boolean;
  /** 工作目录解析（`--cwd` 在入口层处理，与其它命令一致）。 */
  cwd?: () => string;
  format?: string;
  json: boolean;
  /** `journal --limit`：看最近几次巡检（默认 10）。 */
  limit?: string;
  out?: string;
  workspace?: string;
  yes: boolean;
}

export async function runMemoryCommand(
  ctx: RunContext,
  flags: MemoryCommandFlags,
  rest: readonly string[],
): Promise<number> {
  const subcommand = rest[0];
  try {
    const root = resolveMemoryRoot(flags.workspace ?? (flags.cwd ?? process.cwd)());
    switch (subcommand) {
      case "list":
        return await runList(ctx, flags, root);
      case "export":
        return await runExport(ctx, flags, root);
      case "clear":
        return await runClear(ctx, flags, root);
      case "sweep":
        return await runSweep(ctx, flags, root);
      case "journal":
        // 巡检是**全局**的（跨 workspace），所以留痕不在某个 workspace 的记忆根里，
        // 而是放在所有 workspace 记忆的父目录同级。
        return await runJournal(ctx, flags, flags.workspace ?? (flags.cwd ?? process.cwd)());
      default:
        ctx.stderr.write(
          `${subcommand ? `未知子命令：${subcommand}\n` : ""}${MEMORY_COMMAND_USAGE}\n`,
        );
        return 1;
    }
  } catch (error) {
    ctx.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return 1;
  }
}

async function runList(ctx: RunContext, flags: MemoryCommandFlags, root: string): Promise<number> {
  const files = await listMemoryFiles(root);
  if (flags.json) {
    ctx.stdout.write(`${JSON.stringify({ files, root }, null, 2)}\n`);
    return 0;
  }
  if (files.length === 0) {
    ctx.stdout.write(`这份项目记忆还是空的。\n记忆目录：${root}\n`);
    return 0;
  }
  ctx.stdout.write(`记忆目录：${root}\n共 ${files.length} 份文件：\n`);
  for (const file of files) {
    ctx.stdout.write(
      `  ${file.relativePath}  ${file.bytes} 字节  ${new Date(file.updatedAtMs).toISOString()}\n`,
    );
  }
  return 0;
}

async function runExport(
  ctx: RunContext,
  flags: MemoryCommandFlags,
  root: string,
): Promise<number> {
  const format = flags.format === "markdown" ? "markdown" : flags.format === "json" ? "json" : null;
  if (format === null) {
    // 不给默认值：导出格式决定了"给程序还是给人看"，猜错会让人拿到没法直接用的东西。
    ctx.stderr.write(`需要 --format，可选 json 或 markdown\n${MEMORY_COMMAND_USAGE}\n`);
    return 1;
  }
  const result = await exportMemory({ format, root });
  if (!flags.out || flags.out === "-") {
    ctx.stdout.write(result.content);
    return 0;
  }
  await writeMemoryExport(flags.out, result.content);
  ctx.stdout.write(`已导出 ${result.files} 份文件 → ${flags.out}\n`);
  return 0;
}

async function runClear(ctx: RunContext, flags: MemoryCommandFlags, root: string): Promise<number> {
  if (!flags.yes) {
    const files = await listMemoryFiles(root);
    ctx.stderr.write(`这会删除 ${files.length} 份记忆文件（${root}）。确认请加 --yes。\n`);
    return 1;
  }
  const result = await clearMemory({ confirm: true, root });
  const removedFiles = result.confirmed ? result.removedFiles : 0;
  if (flags.json) {
    ctx.stdout.write(`${JSON.stringify({ removedFiles, root }, null, 2)}\n`);
    return 0;
  }
  ctx.stdout.write(`已清空 ${removedFiles} 份记忆文件。\n`);
  return 0;
}

/** 留痕路径：与桌面端调度器写的同一份文件（`<cliStorageRoot>/memories/sweep-journal.jsonl`）。 */
function resolveMemorySweepJournalPath(workingDirectory: string): string {
  const config = createConfig({ workingDirectory });
  const storageRoot = resolvePath(config.config.storage.dir);
  return join(getCliStorageRoot(storageRoot), "memories", "sweep-journal.jsonl");
}

function resolveMemoryRoot(workingDirectory: string): string {
  const config = createConfig({ workingDirectory });
  const storageRoot = resolvePath(config.config.storage.dir);
  const cliStorageRoot = getCliStorageRoot(storageRoot);
  return getProjectMemoryRoot(cliStorageRoot, workingDirectory);
}

/** 供测试与调试：解析出的记忆根（不读文件）。 */
export function resolveMemoryRootFor(workingDirectory: string): string {
  return resolveMemoryRoot(workingDirectory);
}

/**
 * `sweep`：生命周期淘汰（FR-18.M3）。
 *
 * **默认只出计划**，加 `--apply` 才删除。记忆删除不可恢复，所以"看一遍再动手"
 * 是这条路径的默认行为，而不是需要用户额外小心的选项。
 */
/**
 * 读定时巡检的留痕（PRD-Luan-Work.md FR-18.M3）。
 *
 * 巡检本身由桌面端的常驻调度器按设置里的间隔跑，**只写报告、绝不删除**；
 * 这个子命令让人能随时看"它跑过几次、建议淘汰多少条"——否则后台任务等于不可观测。
 */
async function runJournal(
  ctx: RunContext,
  flags: MemoryCommandFlags,
  workingDirectory: string,
): Promise<number> {
  const limit = flags.limit === undefined ? 10 : Number(flags.limit);
  if (!Number.isInteger(limit) || limit <= 0) {
    ctx.stderr.write(`--limit 必须是正整数，收到 ${String(flags.limit)}
`);
    return 1;
  }
  const reports = await readMemorySweepJournal({
    journalPath: resolveMemorySweepJournalPath(workingDirectory),
    limit,
  });
  if (flags.json) {
    ctx.stdout.write(`${JSON.stringify(reports, null, 2)}\n`);
    return 0;
  }
  if (reports.length === 0) {
    ctx.stdout.write("还没有巡检记录（定时巡检默认每 24 小时一次，可在设置里关掉）。\n");
    return 0;
  }
  ctx.stdout.write(`最近 ${reports.length} 次巡检（只建议、不删除）：\n`);
  for (const report of reports) {
    ctx.stdout.write(
      `  ${report.atIso}  [${report.trigger}]  建议淘汰 ${report.decisionCount} 条，涉及 ${report.workspaces.length} 个工作区
`,
    );
    for (const workspace of report.workspaces) {
      for (const decision of workspace.decisions) {
        ctx.stdout.write(
          `    ${workspace.label}/${decision.id}  [${decision.reason}] ${decision.detail}\n`,
        );
      }
    }
  }
  return 0;
}

async function runSweep(ctx: RunContext, flags: MemoryCommandFlags, root: string): Promise<number> {
  const files = await listMemoryFiles(root);
  const entries: MemoryLifecycleEntry[] = [];
  for (const file of files) {
    const content = await readMemoryFile(root, file.relativePath);
    // 与召回用同一个解析器：两处各写一份，"检索看到的"与"淘汰看到的"迟早不一致。
    entries.push({
      id: file.relativePath,
      metadata: readMemoryLifecycleMetadata(content),
      text: content,
      updatedAtMs: file.updatedAtMs,
    });
  }
  const plan = planMemorySweep(entries, { nowMs: Date.now() });

  if (plan.decisions.length === 0) {
    ctx.stdout.write(
      flags.json ? `${JSON.stringify({ decisions: [] }, null, 2)}\n` : `没有需要淘汰的条目。\n`,
    );
    return 0;
  }

  if (!flags.apply) {
    if (flags.json) {
      ctx.stdout.write(
        `${JSON.stringify({ decisions: plan.decisions, keep: plan.keep }, null, 2)}\n`,
      );
      return 0;
    }
    ctx.stdout.write(`建议淘汰 ${plan.decisions.length} 条（加 --apply 才会删除）：\n`);
    for (const decision of plan.decisions) {
      ctx.stdout.write(`  ${decision.id}  [${decision.reason}] ${decision.detail}\n`);
    }
    return 0;
  }

  const removed = await deleteMemoryFiles(
    root,
    plan.decisions.map((decision) => decision.id),
  );
  if (flags.json) {
    ctx.stdout.write(
      `${JSON.stringify({ decisions: plan.decisions, removedFiles: removed }, null, 2)}\n`,
    );
    return 0;
  }
  ctx.stdout.write(`已淘汰 ${removed} 条。\n`);
  return 0;
}
