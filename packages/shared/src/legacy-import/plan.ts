// @brand-check-exempt: 本模块以 ZCode 数据目录为输入源，必须提到 ZCode 才能工作（PRD 3.8）。
import { readdir, stat } from "node:fs/promises";
import { basename, join } from "node:path";

/**
 * 一次性导入（PRD-Quin-Work.md 3.8）的「计划层」：白名单、替换表，以及
 * 「源目录里有哪些条目要导入、各自多大」的计算。不碰目标目录，纯只读源。
 *
 * 与 `run.ts` 的分工：本文件决定「导入什么」，`run.ts` 决定「怎么落盘」。
 */

/** 允许导入的顶层条目 → 目标相对路径。白名单而非黑名单：未列出的目录一律不导入。 */
export const TOP_LEVEL_ALLOWLIST: Record<string, string> = {
  v2: "v2",
  skills: "skills",
  workflows: "workflows",
  workspace: "workspace",
};

/** `cli/` 下的白名单子路径：只导入用户数据，不导入日志、模型 I/O 记录与缓存。 */
export const CLI_SUBPATH_ALLOWLIST = [
  "config.json",
  "db",
  "memories",
  "agents",
  "plugins",
  "artifacts",
];

/** 需要显式 `--include-credentials` 才导入的源相对路径（前缀匹配）。 */
export const CREDENTIAL_PREFIXES = ["security", "cli/security", "cli/auth"];

/** 二进制扩展名：原样复制，不做内容替换（SQLite / 图片 / 归档等）。 */
export const BINARY_EXTENSIONS = new Set([
  ".sqlite",
  ".sqlite3",
  ".db",
  ".db-wal",
  ".db-shm",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".icns",
  ".pdf",
  ".zip",
  ".gz",
  ".tar",
  ".wasm",
  ".node",
  ".dll",
  ".so",
  ".dylib",
  ".exe",
  ".bin",
  ".blob",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
]);

/** 文本文件内的标识替换表，顺序敏感（长 token 在前）。 */
export const TEXT_SUBSTITUTIONS: ReadonlyArray<readonly [string, string]> = [
  // 官方市场 id 已与 ZCode 对齐为同一字面量（用户要求保留该源标识），导入内容里的
  // <name>@zcode-plugins-official 引用就是 Quin 的在用 id：先用占位符保护，
  // 避免被下方通用 zcode→quin 规则改写成失效链接，最后再还原。
  ["zcode-plugins-official", "\u0000QUIN_OFFICIAL_MKT\u0000"],
  ["zcode-plugin-seed", "quin-plugin-seed"],
  ["zcode-artifact://", "quin-artifact://"],
  ["zcodejwttoken", "quinjwttoken"],
  [".zcode-plugin", ".quin-plugin"],
  ["ZCODE_", "QUIN_"],
  ["ZCode Protocol", "Quin Protocol"],
  ["zcode://", "quin://"],
  ["zcode", "quin"],
  ["ZCode", "Quin"],
  ["ZCODE", "QUIN"],
  ["\u0000QUIN_OFFICIAL_MKT\u0000", "zcode-plugins-official"],
];

export interface PlanEntry {
  kind: "dir" | "file";
  absolutePath: string;
  relativePath: string;
  bytes: number;
}

export async function pathExists(target: string): Promise<boolean> {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function isCredentialPath(relativePath: string): boolean {
  const normalized = relativePath.replace(/\\/g, "/");
  return CREDENTIAL_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

export function isTextFile(filePath: string): boolean {
  const lower = basename(filePath).toLowerCase();
  if (lower.endsWith("-wal") || lower.endsWith("-shm")) return false;
  const dot = lower.lastIndexOf(".");
  if (dot < 0) return true;
  return !BINARY_EXTENSIONS.has(lower.slice(dot));
}

export async function directorySize(dir: string): Promise<number> {
  let total = 0;
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) total += await directorySize(abs);
    else if (entry.isFile()) total += (await stat(abs)).size;
  }
  return total;
}

export async function describeEntry(
  absolutePath: string,
  relativePath: string,
): Promise<PlanEntry> {
  const info = await stat(absolutePath);
  if (info.isDirectory()) {
    return { kind: "dir", absolutePath, relativePath, bytes: await directorySize(absolutePath) };
  }
  return { kind: "file", absolutePath, relativePath, bytes: info.size };
}

export async function buildPlan(
  sourceDir: string,
  includeCredentials: boolean,
): Promise<PlanEntry[]> {
  const plan: PlanEntry[] = [];

  for (const [sourceName, targetName] of Object.entries(TOP_LEVEL_ALLOWLIST)) {
    const abs = join(sourceDir, sourceName);
    if (!(await pathExists(abs))) continue;
    if (includeCredentials || !isCredentialPath(sourceName)) {
      plan.push(await describeEntry(abs, targetName));
    }
  }

  const cliRoot = join(sourceDir, "cli");
  if (await pathExists(cliRoot)) {
    for (const sub of CLI_SUBPATH_ALLOWLIST) {
      const abs = join(cliRoot, sub);
      if (!(await pathExists(abs))) continue;
      const rel = `cli/${sub}`;
      if (!includeCredentials && isCredentialPath(rel)) continue;
      plan.push(await describeEntry(abs, rel));
    }
  }

  if (includeCredentials) {
    for (const prefix of CREDENTIAL_PREFIXES) {
      const abs = join(sourceDir, ...prefix.split("/"));
      if (!(await pathExists(abs))) continue;
      if (
        plan.some(
          (entry) => entry.relativePath === prefix || entry.relativePath.startsWith(`${prefix}/`),
        )
      ) {
        continue;
      }
      plan.push(await describeEntry(abs, prefix));
    }
  }

  return plan;
}
