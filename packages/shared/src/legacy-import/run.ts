// @brand-check-exempt: 本模块以 ZCode 数据目录为输入源，必须提到 ZCode 才能工作（PRD 3.8）。
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import {
  buildPlan,
  describeError,
  isTextFile,
  pathExists,
  TEXT_SUBSTITUTIONS,
  TOP_LEVEL_ALLOWLIST,
} from "./plan.js";

/**
 * 一次性导入（PRD-Quin-Work.md 3.8）的「执行层」。设计约束逐条对应 PRD：
 * - **源目录只读**：整条链路只读源，不做原地修改，失败也不动源。
 * - **会话标识保持原值**：会话 id / traceId / workspaceIdentity 不重算；二进制存储
 *   （SQLite 等）原样复制、不做内容替换——只有文本文件做标识替换。
 * - **冲突默认跳过并报告**：`merge` 补齐缺失项、`overwrite` 覆盖。
 * - **可回滚**：导入前对目标做快照，`restoreSnapshot` 恢复。
 * - **幂等**：重复执行时已存在的项按冲突策略处理，默认全部跳过。
 *
 * 这一层不带任何 CLI 概念（不碰 stdout/exit code），以便 CLI 与应用内入口共用同一实现。
 */

export const IMPORT_CONFLICT_MODES = ["skip", "merge", "overwrite"] as const;
export type ImportConflictMode = (typeof IMPORT_CONFLICT_MODES)[number];

/** 目标路径下的快照根目录名；rollback 通过它识别有效快照。 */
export const IMPORT_SNAPSHOT_DIRNAME = ".import-snapshots";

export interface ImportReport {
  readonly dryRun: boolean;
  readonly sourceDir: string;
  readonly targetDir: string;
  readonly conflictMode: ImportConflictMode;
  readonly credentialsIncluded: boolean;
  readonly snapshotDir: string | null;
  readonly copiedCount: number;
  readonly skippedCount: number;
  readonly failedCount: number;
  readonly totalBytes: number;
  readonly copied: readonly string[];
  readonly skipped: readonly string[];
  readonly failed: readonly { path: string; reason: string }[];
}

export interface RunImportParams {
  sourceDir: string;
  targetDir: string;
  conflictMode: ImportConflictMode;
  includeCredentials: boolean;
  dryRun: boolean;
  now: () => Date;
}

/** 宽松读取环境变量：CLI 与桌面端各自的环境对象都能直接传入。 */
export interface QuinDataDirEnv {
  QUIN_DATA_BASE_DIR?: string | undefined;
  QUIN_HOME?: string | undefined;
}

export function resolveImportConflictMode(value: string | undefined): ImportConflictMode | null {
  if (value === undefined || value.length === 0) return "skip";
  return (IMPORT_CONFLICT_MODES as readonly string[]).includes(value)
    ? (value as ImportConflictMode)
    : null;
}

export function resolveQuinDataDir(env: QuinDataDirEnv, home: string): string {
  const configured = env.QUIN_DATA_BASE_DIR?.trim();
  if (configured && configured.length > 0) return configured;
  const quinHome = env.QUIN_HOME?.trim();
  if (quinHome && quinHome.length > 0) return quinHome;
  return join(home, ".quin");
}

/**
 * 旧数据目录的默认名（PRD 3.8 的输入源）。常量放在本模块——它已带品牌检查豁免——
 * 于是 CLI 与应用内入口都不必再出现该字样。
 */
export const LEGACY_DATA_DIRNAME = ".zcode";

/** 解析待导入的源目录：显式环境变量优先，否则家目录下的默认位置。 */
export function resolveLegacyImportSourceDir(
  env: { QUIN_IMPORT_SOURCE?: string | undefined },
  home: string,
): string {
  return resolve(env.QUIN_IMPORT_SOURCE ?? join(home, LEGACY_DATA_DIRNAME));
}

/** 源目录是否像一个可导入的数据目录；返回 null 表示通过，否则返回给用户看的原因。 */
export async function validateImportSource(sourceDir: string): Promise<string | null> {
  if (!(await pathExists(sourceDir))) {
    return `Source data directory not found: ${sourceDir}`;
  }
  const markers = ["v2", "cli", "skills"];
  for (const marker of markers) {
    if (await pathExists(join(sourceDir, marker))) return null;
  }
  return `Source directory does not look like a ZCode data directory (expected one of: ${markers.join(", ")}): ${sourceDir}`;
}

export async function runImport(params: RunImportParams): Promise<ImportReport> {
  const { sourceDir, targetDir, conflictMode, includeCredentials, dryRun, now } = params;

  const plan = await buildPlan(sourceDir, includeCredentials);
  const snapshotDir = dryRun ? null : await createSnapshot(targetDir, now);

  const copied: string[] = [];
  const skipped: string[] = [];
  const failed: { path: string; reason: string }[] = [];
  let totalBytes = 0;

  for (const entry of plan) {
    const destination = join(targetDir, entry.relativePath);
    try {
      const existing = await pathExists(destination);
      if (existing && conflictMode === "skip") {
        skipped.push(entry.relativePath);
        continue;
      }
      // merge 对文件整体跳过；对目录要递归补齐，因此不在此处跳过。
      if (existing && conflictMode === "merge" && entry.kind === "file") {
        skipped.push(entry.relativePath);
        continue;
      }
      if (dryRun) {
        copied.push(entry.relativePath);
        totalBytes += entry.bytes;
        continue;
      }
      await mkdir(dirname(destination), { recursive: true });
      if (entry.kind === "dir") {
        await copyDirectory(entry.absolutePath, destination, conflictMode);
      } else if (isTextFile(entry.absolutePath)) {
        await copyTextWithSubstitution(entry.absolutePath, destination);
      } else {
        await cp(entry.absolutePath, destination, { force: true });
      }
      copied.push(entry.relativePath);
      totalBytes += entry.bytes;
    } catch (error) {
      failed.push({ path: entry.relativePath, reason: describeError(error) });
    }
  }

  return {
    dryRun,
    sourceDir,
    targetDir,
    conflictMode,
    credentialsIncluded: includeCredentials,
    snapshotDir,
    copiedCount: copied.length,
    skippedCount: skipped.length,
    failedCount: failed.length,
    totalBytes,
    copied,
    skipped,
    failed,
  };
}

/**
 * 递归复制目录。
 * `overwrite` 覆盖同名文件；其余模式（含 `merge`）保留目标已有文件——
 * `merge` 的语义是「补齐缺失项」，不能让导入把用户已在用的数据改掉。
 */
async function copyDirectory(
  source: string,
  destination: string,
  conflictMode: ImportConflictMode,
): Promise<void> {
  const entries = await readdir(source, { withFileTypes: true });
  await mkdir(destination, { recursive: true });
  for (const entry of entries) {
    const from = join(source, entry.name);
    const to = join(destination, entry.name);
    if (entry.isDirectory()) {
      await copyDirectory(from, to, conflictMode);
      continue;
    }
    if (!entry.isFile()) continue;
    if (conflictMode !== "overwrite" && (await pathExists(to))) continue;
    if (isTextFile(from)) {
      await copyTextWithSubstitution(from, to);
    } else {
      await cp(from, to, { force: true });
    }
  }
}

/**
 * 文本文件按替换表改写后落盘。读写都用 UTF-8；非 UTF-8 文本（罕见）按二进制原样复制，
 * 避免解码失败后写出乱码覆盖用户数据。
 */
async function copyTextWithSubstitution(source: string, destination: string): Promise<void> {
  const raw = await readFile(source);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
  } catch {
    await cp(source, destination, { force: true });
    return;
  }
  let next = text;
  for (const [from, to] of TEXT_SUBSTITUTIONS) {
    next = next.split(from).join(to);
  }
  await writeFile(destination, next, "utf8");
}

export async function createSnapshot(targetDir: string, now: () => Date): Promise<string | null> {
  if (!(await pathExists(targetDir))) return null;
  const stamp = now().toISOString().replace(/[:.]/g, "-");
  const snapshotDir = join(targetDir, IMPORT_SNAPSHOT_DIRNAME, stamp);
  await mkdir(dirname(snapshotDir), { recursive: true });
  // 只快照导入会触及的顶层目录，避免把无关数据（另一套应用的 tasks/、quin.db 等）拖进快照。
  await mkdir(snapshotDir, { recursive: true });
  for (const targetName of new Set(Object.values(TOP_LEVEL_ALLOWLIST))) {
    const abs = join(targetDir, targetName);
    if (await pathExists(abs)) {
      await cp(abs, join(snapshotDir, targetName), { recursive: true, force: true });
    }
  }
  const cliTarget = join(targetDir, "cli");
  if (await pathExists(cliTarget)) {
    await cp(cliTarget, join(snapshotDir, "cli"), { recursive: true, force: true });
  }
  return snapshotDir;
}

/**
 * 用快照覆盖回目标。快照目录形如 `<target>/.import-snapshots/<stamp>`，
 * 因此目标目录由快照路径上溯两级得到。失败时抛出，由调用方决定怎么呈现。
 */
export async function restoreSnapshot(
  snapshotDir: string,
): Promise<{ snapshotDir: string; targetDir: string }> {
  const resolved = resolve(snapshotDir);
  if (!(await pathExists(resolved))) {
    throw new Error(`Snapshot not found: ${resolved}`);
  }
  const targetDir = dirname(dirname(resolved));
  for (const name of await readdir(resolved)) {
    const from = join(resolved, name);
    const to = join(targetDir, name);
    await rm(to, { recursive: true, force: true });
    await cp(from, to, { recursive: true, force: true });
  }
  return { snapshotDir: resolved, targetDir };
}
