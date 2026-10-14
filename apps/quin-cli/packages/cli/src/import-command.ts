// @brand-check-exempt: 本工具以 ZCode 数据目录为输入源，必须提到 ZCode 才能工作（PRD 3.8）。
import { homedir } from "node:os";
import { formatBytes } from "./format-bytes.js";
import { resolve } from "node:path";
import type { RunContext, GlobalOptions } from "@quin/shared-types";
import {
  IMPORT_CONFLICT_MODES,
  IMPORT_SNAPSHOT_DIRNAME as CORE_IMPORT_SNAPSHOT_DIRNAME,
  describeError,
  isCredentialPath,
  isTextFile,
  resolveImportConflictMode,
  resolveLegacyImportSourceDir,
  resolveQuinDataDir,
  restoreSnapshot,
  runImport,
  validateImportSource,
  type ImportConflictMode,
  type ImportReport,
} from "@quin/shared/legacy-import";
import type { CliEnv } from "./env.js";

/**
 * `quin import` —— 从 ZCode 数据目录的一次性导入（PRD-Quin-Work.md 3.8）的 **CLI 适配层**。
 *
 * 核心实现（白名单、替换表、快照、复制）已收敛到 `@quin/shared/legacy-import`，
 * 供 CLI 与应用内入口共用；本文件只负责参数解析、用法文本、退出码与报告呈现。
 */

const IMPORT_COMMAND_USAGE =
  "Usage: quin import [--from-zcode <zcode-data-dir>] [--target <quin-data-dir>]\n" +
  "                  [--source <zcode-data-dir>]   (与 --from-zcode 等价，旧写法)\n" +
  "                  [--include-credentials] [--on-conflict skip|merge|overwrite]\n" +
  "                  [--dry-run] [--json]\n" +
  "       quin import --rollback <snapshot-dir>";

export interface ImportCommandDependencies {
  env?: CliEnv;
  homedir?: () => string;
  now?: () => Date;
}

interface ImportCommandFlags {
  source?: string;
  dataDir?: string;
  includeCredentials?: boolean;
  onConflict?: string;
  dryRun?: boolean;
  rollback?: string;
  json?: boolean;
}

export const runImportCommand = async (
  ctx: RunContext,
  options: GlobalOptions,
  deps: ImportCommandDependencies,
  flags: ImportCommandFlags,
): Promise<number> => {
  const env = deps.env ?? process.env;
  const home = (deps.homedir ?? homedir)();

  if (flags.rollback !== undefined) {
    return await runRollback(ctx, flags.rollback);
  }

  const conflictMode = resolveImportConflictMode(flags.onConflict);
  if (conflictMode === null) {
    ctx.stderr.write(
      `Invalid --on-conflict value: ${flags.onConflict ?? ""}\nExpected one of: ${IMPORT_CONFLICT_MODES.join(", ")}\n`,
    );
    return 1;
  }

  const sourceDir = resolve(flags.source ?? resolveLegacyImportSourceDir(env, home));
  const targetDir = resolve(flags.dataDir ?? resolveQuinDataDir(env, home));

  if (sourceDir === targetDir) {
    ctx.stderr.write(`Source and target must differ: ${sourceDir}\n`);
    return 1;
  }

  const validation = await validateImportSource(sourceDir);
  if (validation !== null) {
    ctx.stderr.write(`${validation}\n${IMPORT_COMMAND_USAGE}\n`);
    return 1;
  }

  let report: ImportReport;
  try {
    report = await runImport({
      sourceDir,
      targetDir,
      conflictMode,
      includeCredentials: flags.includeCredentials === true,
      dryRun: flags.dryRun === true,
      now: deps.now ?? (() => new Date()),
    });
  } catch (error) {
    ctx.stderr.write(`Import failed: ${describeError(error)}\n`);
    return 1;
  }

  writeReport(ctx, report, flags.json === true || options.json === true);
  return report.failedCount > 0 ? 1 : 0;
};

async function runRollback(ctx: RunContext, snapshotDir: string): Promise<number> {
  try {
    const restored = await restoreSnapshot(snapshotDir);
    ctx.stdout.write(
      `Restored from snapshot: ${restored.snapshotDir}\nTarget: ${restored.targetDir}\n`,
    );
    return 0;
  } catch (error) {
    ctx.stderr.write(`Rollback failed: ${describeError(error)}\n`);
    return 1;
  }
}

function writeReport(ctx: RunContext, report: ImportReport, asJson: boolean): void {
  if (asJson) {
    ctx.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    return;
  }
  const lines = [
    report.dryRun ? "ZCode → Quin Work import (dry run)" : "ZCode → Quin Work import",
    `  source          ${report.sourceDir}`,
    `  target          ${report.targetDir}`,
    `  conflict mode   ${report.conflictMode}`,
    `  credentials     ${report.credentialsIncluded ? "included" : "skipped (use --include-credentials)"}`,
    `  snapshot        ${report.snapshotDir ?? "none"}`,
    `  copied          ${report.copiedCount} (${formatBytes(report.totalBytes)})`,
    `  skipped         ${report.skippedCount}`,
    `  failed          ${report.failedCount}`,
  ];
  if (report.failedCount > 0) {
    lines.push("", "Failures:");
    for (const item of report.failed) lines.push(`  - ${item.path}: ${item.reason}`);
  }
  if (report.snapshotDir) {
    lines.push("", `Rollback: quin import --rollback "${report.snapshotDir}"`);
  }
  ctx.stdout.write(`${lines.join("\n")}\n`);
}

/** 供 help 使用；保持与 run.ts 中的 usage 一致。 */
export const IMPORT_USAGE = IMPORT_COMMAND_USAGE;

/** 目标路径下的快照根目录名；rollback 通过它识别有效快照。 */
export const IMPORT_SNAPSHOT_DIRNAME = CORE_IMPORT_SNAPSHOT_DIRNAME;

/** 核心实现原样转出，便于测试直接驱动核心逻辑、不经过 CLI 参数解析。 */
export { runImport };
export type { ImportConflictMode, ImportReport };

/** 测试可用的内部工具（不导出到 CLI 面）。 */
export const __internal = {
  isTextFile,
  isCredentialPath,
};
