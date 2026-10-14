// 沙箱工作副本的生命周期（PRD-Quin-Work.md FR-6.2）
// ===============================================
// `provisionSandboxWorkspace` 的既有注释写着"不清理旧副本（它们是用户数据，删除得由用户决定）"。
// 那句话的问题不在于保守，而在于它**没有给出任何别的出路**：副本按"工作区路径哈希"落盘，
// 工作区改名/移动/临时克隆一次就多一份，而一份副本是整棵源码树（几百 MB）。
// 结果是磁盘被慢慢吃掉，且没有任何界面告诉用户这件事。
//
// 本模块补上出路，但把**删除权**留在人手里：
//
//   1. **清点**（`listSandboxWorkspaces`）：每份副本的大小与最后使用时间；
//   2. **计划**（`planSandboxWorkspaceGc`）：**纯函数**，输入清点结果与策略，输出"留哪些、丢哪些、为什么"。
//      纯函数是刻意的——"哪些副本会被删"必须是可测、可解释、可 dry-run 的，
//      在线执行删除逻辑里判断这件事，等于让用户的数据去承担一个没测过的分支；
//   3. **执行**（`pruneSandboxWorkspaces`）：只删**符合命名规则的直接子目录**，
//      绝不跟随符号链接、绝不碰根目录本身、绝不递归到根之外。
//
// **不会自动发生**：没有"启动时顺手清理"。开启自动清理需要一个显式的策略值（TTL 与总容量），
// 而那属于配置层；本模块只提供能力与两个默认值。标签（pinned）由用户/上层通过 keep 列表表达。

import { lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import {
  SANDBOX_COPIES_DEFAULT_TOTAL_BYTES,
  SANDBOX_COPIES_DEFAULT_TTL_MS,
  SANDBOX_WORKSPACE_KEEP_FILE_NAME,
} from "@quin/shared";

/** 副本目录名形如 `<工作区名>-<8 位十六进制>`（见 `sandboxWorkspaceDirName`）。 */
const SANDBOX_WORKSPACE_DIR_PATTERN = /^[\w.-]{1,60}-[0-9a-f]{8}$/u;

/** 保留名单文件名；放在副本根目录（宿主持有），不放进副本内部——副本里任何东西沙箱都写得到。 */
export const SANDBOX_WORKSPACE_KEEP_FILE = SANDBOX_WORKSPACE_KEEP_FILE_NAME;

/**
 * 默认保留期与容量上限都来自 `@quin/shared`：界面进程要显示"几份过期"，
 * 用的必须是同一个数字——两处各写一份，用户会看到界面说 3 份、CLI 说 1 份。
 */
export {
  SANDBOX_COPIES_DEFAULT_TOTAL_BYTES as SANDBOX_WORKSPACE_DEFAULT_TOTAL_BYTES,
  SANDBOX_COPIES_DEFAULT_TTL_MS as SANDBOX_WORKSPACE_DEFAULT_TTL_MS,
} from "@quin/shared";
export { SANDBOX_WORKSPACE_KEEP_FILE_NAME } from "@quin/shared";

/** 目录名是否是沙箱副本（执行删除前的第一道闸）。 */
export function isSandboxWorkspaceDirName(name: string): boolean {
  return SANDBOX_WORKSPACE_DIR_PATTERN.test(name) && !name.startsWith(".") && !name.includes(sep);
}

export interface SandboxWorkspaceEntry {
  readonly dirName: string;
  /** 递归体积（字节）。算不快，但副本数量是"几个"级。 */
  readonly bytes: number;
  /** 最后使用时间（副本根目录 mtime；打标签与沙箱写入都会更新它）。 */
  readonly lastUsedAt: number;
}

export interface ListSandboxWorkspacesInput {
  /** 副本根目录；不存在时返回空清单（还没开启过沙箱的机器不该报错）。 */
  readonly rootDir: string;
}

function directoryBytes(path: string): number {
  let total = 0;
  const walk = (current: string): void => {
    let entries: string[];
    try {
      entries = readdirSync(current);
    } catch {
      return;
    }
    for (const entry of entries) {
      const child = join(current, entry);
      let stat: ReturnType<typeof lstatSync>;
      try {
        stat = lstatSync(child);
      } catch {
        continue;
      }
      // 符号链接只算链接本身：跟随会把别的目录的体积记到这份副本头上，甚至走出根目录。
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        walk(child);
        continue;
      }
      total += stat.size;
    }
  };
  walk(path);
  return total;
}

export function listSandboxWorkspaces(input: ListSandboxWorkspacesInput): readonly SandboxWorkspaceEntry[] {
  let names: string[];
  try {
    names = readdirSync(input.rootDir);
  } catch {
    return [];
  }
  const entries: SandboxWorkspaceEntry[] = [];
  for (const name of names) {
    if (!isSandboxWorkspaceDirName(name)) continue;
    const path = join(input.rootDir, name);
    let stat: ReturnType<typeof lstatSync>;
    try {
      stat = lstatSync(path);
    } catch {
      continue;
    }
    if (!stat.isDirectory() || stat.isSymbolicLink()) continue;
    entries.push({ bytes: directoryBytes(path), dirName: name, lastUsedAt: stat.mtimeMs });
  }
  return entries;
}

/** 保留名单（用户显式"这份别删"）。损坏或不存在都当作空名单，不抛。 */
export function readSandboxWorkspaceKeepList(input: ListSandboxWorkspacesInput): readonly string[] {
  try {
    const raw: unknown = JSON.parse(readFileSync(join(input.rootDir, SANDBOX_WORKSPACE_KEEP_FILE), "utf8"));
    if (!Array.isArray(raw)) return [];
    return raw.filter((entry): entry is string => typeof entry === "string" && isSandboxWorkspaceDirName(entry));
  } catch {
    return [];
  }
}

export function writeSandboxWorkspaceKeepList(input: ListSandboxWorkspacesInput & { readonly dirNames: readonly string[] }): void {
  // 写之前先过滤：一个手写坏的名单会让"该删的没删"，但绝不该让"不该删的被删"。
  const safe = [...new Set(input.dirNames.filter((name) => isSandboxWorkspaceDirName(name)))];
  mkdirSync(input.rootDir, { recursive: true });
  writeFileSync(join(input.rootDir, SANDBOX_WORKSPACE_KEEP_FILE), `${JSON.stringify(safe, null, 2)}\n`, "utf8");
}

export type SandboxWorkspaceGcReason =
  /** 在保留名单里。 */
  | "pinned"
  /** 还在保留期内。 */
  | "recent"
  /** 超过保留期。 */
  | "stale"
  /** 总容量超预算，按最旧优先丢弃。 */
  | "over_budget";

export interface SandboxWorkspaceGcDecision {
  readonly bytes: number;
  readonly dirName: string;
  /** 最后使用时间：UI 要显示"多少天没用过了"，排序也靠它。 */
  readonly lastUsedAt: number;
  readonly reason: SandboxWorkspaceGcReason;
}

export interface PlanSandboxWorkspaceGcInput {
  readonly entries: readonly SandboxWorkspaceEntry[];
  /** 保留名单；名单里的条目无论多旧都不会被丢弃。 */
  readonly keep?: readonly string[] | undefined;
  readonly maxAgeMs?: number | undefined;
  readonly maxTotalBytes?: number | undefined;
  readonly now: number;
}

export interface SandboxWorkspaceGcPlan {
  readonly discard: readonly SandboxWorkspaceGcDecision[];
  readonly keep: readonly SandboxWorkspaceGcDecision[];
  readonly reclaimableBytes: number;
  readonly totalBytes: number;
}

/**
 * 造一份回收计划。**纯函数**：同样的输入永远得到同样的输出，可 dry-run、可解释。
 *
 * 顺序即优先级：① 保留名单 → ② 保留期 → ③ 总容量预算（从最旧的开始丢）。
 * 先按容量丢还是先按时间丢会得到不同结果，这里选"时间优先"：过期的东西本来就不该留着，
 * 而容量超限只是一个更软的信号（用户可能刚复制了一大棵新树）。
 */
export function planSandboxWorkspaceGc(input: PlanSandboxWorkspaceGcInput): SandboxWorkspaceGcPlan {
  const maxAgeMs = input.maxAgeMs ?? SANDBOX_COPIES_DEFAULT_TTL_MS;
  const maxTotalBytes = input.maxTotalBytes ?? SANDBOX_COPIES_DEFAULT_TOTAL_BYTES;
  const pinned = new Set(input.keep ?? []);

  const keep: SandboxWorkspaceGcDecision[] = [];
  const discard: SandboxWorkspaceGcDecision[] = [];
  let totalBytes = 0;
  let retainedBytes = 0;

  for (const entry of input.entries) {
    totalBytes += entry.bytes;
    if (pinned.has(entry.dirName)) {
      keep.push({ ...entry, reason: "pinned" });
      retainedBytes += entry.bytes;
      continue;
    }
    if (input.now - entry.lastUsedAt < maxAgeMs) {
      keep.push({ ...entry, reason: "recent" });
      retainedBytes += entry.bytes;
      continue;
    }
    discard.push({ ...entry, reason: "stale" });
  }

  // 容量预算：在**已经保留**的条目里从最旧的开始丢，直到不再超限。
  if (retainedBytes > maxTotalBytes) {
    const byAge = [...keep].filter((entry) => entry.reason === "recent").sort((a, b) => a.lastUsedAt - b.lastUsedAt);
    for (const entry of byAge) {
      if (retainedBytes <= maxTotalBytes) break;
      const index = keep.findIndex((candidate) => candidate.dirName === entry.dirName);
      if (index >= 0) keep.splice(index, 1);
      discard.push({ ...entry, reason: "over_budget" });
      retainedBytes -= entry.bytes;
    }
  }

  return {
    discard,
    keep,
    reclaimableBytes: discard.reduce((sum, entry) => sum + entry.bytes, 0),
    totalBytes,
  };
}

export interface PruneSandboxWorkspacesInput extends Omit<PlanSandboxWorkspaceGcInput, "entries"> {
  /** 只算不删。 */
  readonly dryRun?: boolean | undefined;
  readonly rootDir: string;
}

export interface PruneSandboxWorkspacesResult extends SandboxWorkspaceGcPlan {
  readonly deleted: readonly string[];
  /** 计划要删但删失败的（权限、占用）：如实报出来，别让调用方以为磁盘已经腾出来了。 */
  readonly failed: readonly { readonly dirName: string; readonly reason: string }[];
}

/**
 * 执行回收。**每一条删除都要过三道闸**：命名规则 → 是根目录的直接子项 → 不是符号链接。
 *
 * 这三道不是形式主义：删除是**不可逆**的，而这里的输入包含了"目录名"这种可以来自配置/UI 的字符串。
 * 少一道闸，一个拼错的根目录或一个手写的 `..` 就能删掉别的东西。
 */
export function pruneSandboxWorkspaces(input: PruneSandboxWorkspacesInput): PruneSandboxWorkspacesResult {
  const entries = listSandboxWorkspaces({ rootDir: input.rootDir });
  // 缺省从**盘上的保留名单**读，而不是当成"没有名单"：名单就是用户表达的"别删"，
  // 要求每个调用方手动把它传进来，等于这颗钉子随时会被忘掉——而它被忘掉的后果是删掉用户的数据。
  const keep = input.keep ?? readSandboxWorkspaceKeepList({ rootDir: input.rootDir });
  const plan = planSandboxWorkspaceGc({
    entries,
    keep,
    ...(input.maxAgeMs === undefined ? {} : { maxAgeMs: input.maxAgeMs }),
    ...(input.maxTotalBytes === undefined ? {} : { maxTotalBytes: input.maxTotalBytes }),
    now: input.now,
  });
  if (input.dryRun === true) return { ...plan, deleted: [], failed: [] };

  const root = resolve(input.rootDir);
  const deleted: string[] = [];
  const failed: { dirName: string; reason: string }[] = [];
  for (const decision of plan.discard) {
    if (!isSandboxWorkspaceDirName(decision.dirName)) {
      failed.push({ dirName: decision.dirName, reason: "目录名不符合副本命名规则" });
      continue;
    }
    const path = resolve(join(root, decision.dirName));
    // 第二、三道闸：必须在根目录**直接子项**上（`resolve` 之后再比前缀，`..` 已被消解）。
    if (path === root || !path.startsWith(`${root}${sep}`)) {
      failed.push({ dirName: decision.dirName, reason: "路径不在副本根目录内" });
      continue;
    }
    try {
      if (lstatSync(path).isSymbolicLink()) {
        failed.push({ dirName: decision.dirName, reason: "是符号链接，拒绝删除" });
        continue;
      }
      rmSync(path, { force: true, recursive: true });
      deleted.push(decision.dirName);
    } catch (error) {
      failed.push({ dirName: decision.dirName, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  return { ...plan, deleted, failed };
}

/** 把一份副本标成"别删"。用于"这份我还要接着用"的显式表达。 */
export function pinSandboxWorkspace(input: ListSandboxWorkspacesInput & { readonly dirName: string }): boolean {
  if (!isSandboxWorkspaceDirName(input.dirName)) return false;
  const current = readSandboxWorkspaceKeepList(input);
  if (current.includes(input.dirName)) return true;
  writeSandboxWorkspaceKeepList({ dirNames: [...current, input.dirName], rootDir: input.rootDir });
  return true;
}

/** 取消"别删"标记。返回是否确实移除了一个标记。 */
export function unpinSandboxWorkspace(input: ListSandboxWorkspacesInput & { readonly dirName: string }): boolean {
  const current = readSandboxWorkspaceKeepList(input);
  const next = current.filter((name) => name !== input.dirName);
  if (next.length === current.length) return false;
  writeSandboxWorkspaceKeepList({ dirNames: next, rootDir: input.rootDir });
  return true;
}

/** 清点摘要（doctor / 设置页用）。 */
export interface SandboxWorkspaceSummary {
  readonly count: number;
  readonly keepList: readonly string[];
  readonly staleCount: number;
  readonly totalBytes: number;
}

export function summarizeSandboxWorkspaces(input: ListSandboxWorkspacesInput & { readonly now: number; readonly maxAgeMs?: number | undefined }): SandboxWorkspaceSummary {
  const entries = listSandboxWorkspaces(input);
  const maxAgeMs = input.maxAgeMs ?? SANDBOX_COPIES_DEFAULT_TTL_MS;
  const keepList = readSandboxWorkspaceKeepList(input);
  return {
    count: entries.length,
    keepList,
    staleCount: entries.filter((entry) => input.now - entry.lastUsedAt >= maxAgeMs && !keepList.includes(entry.dirName)).length,
    totalBytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
  };
}
