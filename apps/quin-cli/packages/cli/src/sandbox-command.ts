import { parseArgs } from "node:util";
import { join } from "node:path";
// 从沙箱子路径取：这一组能力与沙箱后端同属一个领域，走 `@quin/adapters/sandbox` 与
// `selectPosixSandboxBackend` 一致，也不用把每个新函数都往根入口堆。
import {
  SANDBOX_WORKSPACE_DEFAULT_TOTAL_BYTES,
  SANDBOX_WORKSPACE_DEFAULT_TTL_MS,
  listSandboxWorkspaces,
  pinSandboxWorkspace,
  pruneSandboxWorkspaces,
  readSandboxWorkspaceKeepList,
  unpinSandboxWorkspace,
} from "@quin/adapters/sandbox";
import { createConfig, resolvePath } from "@quin/adapters/config";
import { SANDBOX_COPIES_RELATIVE_DIRECTORY } from "@quin/shared";
import { formatJson } from "@quin/core";
import type { RunContext } from "@quin/shared-types";
import { formatBytes } from "./format-bytes.js";
import type { RunDependencies } from "./cli-types.js";

/**
 * `quin sandbox copies`（PRD-Quin-Work.md FR-6.2 的命令层）。
 *
 * 沙箱工作副本按工作区落盘、每份是整棵源码树，所以"看得见 + 能释放"必须有一个用户入口。
 * 这一层守三件事：
 *
 *   ① 默认**只清点不删除**（`prune` 是显式子命令，还得再给 `--dry-run` 才能先看后做）；
 *   ② 删除走 `pruneSandboxWorkspaces`（那里面有三道闸：命名规则 / 根目录直接子项 / 非符号链接），
 *      命令层**不自己拼路径去 rm**——两处删除逻辑必然漂移，而漂移的那处会删错东西；
 *   ③ 参数错误在读盘之前就失败：`--max-age-days abc` 不该先扫一遍几 GB 的目录再报错。
 */

const USAGE = `用法:
  quin sandbox copies [--json]
  quin sandbox copies prune [--dry-run] [--max-age-days <n>] [--max-total-mb <n>] [--json]
  quin sandbox copies pin <目录名>
  quin sandbox copies unpin <目录名>
`;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const BYTES_PER_MB = 1024 * 1024;

export type SandboxCommandDependencies = RunDependencies;

/**
 * 副本根目录：与 `create-app` 造副本时用的是**同一个推导**（`<storage.dir>/cli/sandbox`）。
 * 抽出来是为了让 doctor 与命令层共用一份——两处写法不一致的表现是"命令说没有副本、磁盘却在涨"。
 */
export function resolveSandboxCopiesRootDir(workingDirectory: string): string {
  // 只借它算存储目录（读一个路径），因此跳过策略合并：策略坏掉时"清理沙箱副本"这个动作
  // 反而更需要能用（磁盘满与策略错配常常一起出现）。
  const storageRoot = resolvePath(
    createConfig({ skipManagedPolicy: true, workingDirectory }).config.storage.dir,
  );
  // 相对目录来自 `@quin/shared`：界面进程读同一批副本时用的是同一份字符串。
  return join(storageRoot, ...SANDBOX_COPIES_RELATIVE_DIRECTORY.split("/"));
}

interface ParsedOptions {
  readonly dryRun: boolean;
  readonly json: boolean;
  readonly maxAgeMs: number | undefined;
  readonly maxTotalBytes: number | undefined;
}

function fail(ctx: RunContext, message: string): number {
  ctx.stderr.write(`${message}\n`);
  return 1;
}

/** 命令行参数 → 策略值。任何非法值都在这里失败，**不修成默认值**（猜错方向的代价不对称）。 */
function parsePolicy(values: Record<string, unknown>): ParsedOptions | string {
  const rawDays = values["max-age-days"];
  let maxAgeMs: number | undefined;
  if (typeof rawDays === "string") {
    const days = Number(rawDays);
    if (!Number.isFinite(days) || days < 0) return `--max-age-days 必须是非负数字（收到：${rawDays}）`;
    maxAgeMs = days * MS_PER_DAY;
  }

  const rawMb = values["max-total-mb"];
  let maxTotalBytes: number | undefined;
  if (typeof rawMb === "string") {
    const megabytes = Number(rawMb);
    if (!Number.isFinite(megabytes) || megabytes < 0) return `--max-total-mb 必须是非负数字（收到：${rawMb}）`;
    maxTotalBytes = megabytes * BYTES_PER_MB;
  }

  return {
    dryRun: values["dry-run"] === true,
    json: values.json === true,
    maxAgeMs,
    maxTotalBytes,
  };
}

function describeCopiesLine(input: { readonly keep: readonly string[]; readonly stale: number; readonly totalBytes: number; readonly count: number }): string {
  return `${input.count} 份副本，共 ${formatBytes(input.totalBytes)}（${input.stale} 份已过期，${input.keep.length} 份已钉住）`;
}

export async function runSandboxCommand(
  ctx: RunContext,
  deps: SandboxCommandDependencies,
  args: readonly string[],
): Promise<number> {
  if (args[0] !== "copies") {
    ctx.stdout.write(USAGE);
    return args.length === 0 || args[0] === "--help" ? 0 : fail(ctx, `未知的 sandbox 子命令：${args[0]}`);
  }

  let parsed: ReturnType<typeof parseArgs<{ allowPositionals: true; options: typeof OPTIONS }>>;
  try {
    parsed = parseArgs({ allowPositionals: true, args: [...args.slice(1)], options: OPTIONS });
  } catch (error) {
    return fail(ctx, error instanceof Error ? error.message : String(error));
  }
  if (parsed.values.help === true) {
    ctx.stdout.write(USAGE);
    return 0;
  }

  const action = parsed.positionals[0] ?? "list";
  const workingDirectory = (deps.cwd ?? process.cwd)();
  const rootDir = deps.sandboxCopiesRootDir ?? resolveSandboxCopiesRootDir(workingDirectory);

  if (action === "pin" || action === "unpin") {
    const dirName = parsed.positionals[1];
    if (!dirName || parsed.positionals.length > 2) return fail(ctx, `用法：quin sandbox copies ${action} <目录名>`);
    const named = action === "pin";
    const changed = named
      ? pinSandboxWorkspace({ dirName, rootDir })
      : unpinSandboxWorkspace({ dirName, rootDir });
    if (!changed) {
      // 名字不合规（pin）或本来就不在名单里（unpin）：如实说明，而不是回一个"成功"。
      return fail(ctx, named ? `不是合法的副本目录名：${dirName}` : `该副本不在保留名单里：${dirName}`);
    }
    ctx.stdout.write(`${named ? "已钉住" : "已取消钉住"}：${dirName}\n`);
    return 0;
  }

  if (action !== "prune" && action !== "list") return fail(ctx, `未知的 sandbox copies 子命令：${action}`);

  const policy = parsePolicy(parsed.values as Record<string, unknown>);
  if (typeof policy === "string") return fail(ctx, policy);

  const now = deps.sandboxCopiesNow ?? Date.now;
  const pruneOptions = {
    rootDir,
    now: now(),
    ...(policy.maxAgeMs === undefined ? {} : { maxAgeMs: policy.maxAgeMs }),
    ...(policy.maxTotalBytes === undefined ? {} : { maxTotalBytes: policy.maxTotalBytes }),
  };

  if (action === "list") {
    const entries = listSandboxWorkspaces({ rootDir });
    const keep = readSandboxWorkspaceKeepList({ rootDir });
    const maxAgeMs = policy.maxAgeMs ?? SANDBOX_WORKSPACE_DEFAULT_TTL_MS;
    const stale = entries.filter((entry) => now() - entry.lastUsedAt >= maxAgeMs && !keep.includes(entry.dirName));
    const totalBytes = entries.reduce((sum, entry) => sum + entry.bytes, 0);

    if (policy.json) {
      ctx.stdout.write(
        `${formatJson({
          entries: entries.map((entry) => ({
            bytes: entry.bytes,
            dirName: entry.dirName,
            lastUsedAt: new Date(entry.lastUsedAt).toISOString(),
            pinned: keep.includes(entry.dirName),
            stale: now() - entry.lastUsedAt >= maxAgeMs,
          })),
          keep: [...keep],
          rootDir,
          staleCount: stale.length,
          totalBytes,
        })}\n`,
      );
      return 0;
    }
    ctx.stdout.write(`副本根目录：${rootDir}\n`);
    if (entries.length === 0) {
      ctx.stdout.write("没有沙箱工作副本（开启 OS 沙箱并运行会话后才会产生）。\n");
      return 0;
    }
    ctx.stdout.write(
      `${describeCopiesLine({ count: entries.length, keep, stale: stale.length, totalBytes })}\n`,
    );
    for (const entry of [...entries].sort((a, b) => b.lastUsedAt - a.lastUsedAt)) {
      const pinned = keep.includes(entry.dirName) ? " [已钉住]" : "";
      const expired = now() - entry.lastUsedAt >= maxAgeMs && !keep.includes(entry.dirName) ? " [过期]" : "";
      ctx.stdout.write(
        `  ${entry.dirName}  ${formatBytes(entry.bytes)}  最后使用 ${new Date(entry.lastUsedAt).toISOString()}${pinned}${expired}\n`,
      );
    }
    return 0;
  }

  const result = pruneSandboxWorkspaces({ ...pruneOptions, dryRun: policy.dryRun });
  if (policy.json) {
    ctx.stdout.write(
      `${formatJson({
        deleted: [...result.deleted],
        discard: result.discard.map((entry) => ({ bytes: entry.bytes, dirName: entry.dirName, reason: entry.reason })),
        dryRun: policy.dryRun,
        failed: result.failed.map((entry) => ({ dirName: entry.dirName, reason: entry.reason })),
        keep: result.keep.map((entry) => ({ dirName: entry.dirName, reason: entry.reason })),
        reclaimableBytes: result.reclaimableBytes,
        rootDir,
      })}\n`,
    );
  } else {
    const verb = policy.dryRun ? "将释放" : "已释放";
    if (result.discard.length === 0) {
      ctx.stdout.write("没有需要释放的副本。\n");
    } else {
      ctx.stdout.write(
        `${verb} ${result.discard.length} 份 / ${formatBytes(result.reclaimableBytes)}` +
          `${policy.dryRun ? "（--dry-run，未真正删除）" : ""}\n`,
      );
      for (const entry of result.discard) {
        ctx.stdout.write(`  ${entry.dirName}  ${formatBytes(entry.bytes)}  (${entry.reason})\n`);
      }
    }
  }

  // 删失败必须让命令**非零退出**：脚本/CI 里"以为腾出空间了"比命令报错糟得多。
  if (result.failed.length > 0) {
    for (const entry of result.failed) {
      ctx.stderr.write(`删除失败：${entry.dirName} — ${entry.reason}\n`);
    }
    return 1;
  }
  return 0;
}

const OPTIONS = {
  "dry-run": { type: "boolean" },
  help: { type: "boolean" },
  json: { type: "boolean" },
  "max-age-days": { type: "string" },
  "max-total-mb": { type: "string" },
} as const;

/** 默认策略值对外暴露一次，便于 help 与设置页引用同一个数字。 */
export const SANDBOX_COPIES_DEFAULT_POLICY = {
  maxAgeMs: SANDBOX_WORKSPACE_DEFAULT_TTL_MS,
  maxTotalBytes: SANDBOX_WORKSPACE_DEFAULT_TOTAL_BYTES,
} as const;

export const SANDBOX_COPIES_USAGE = USAGE;
