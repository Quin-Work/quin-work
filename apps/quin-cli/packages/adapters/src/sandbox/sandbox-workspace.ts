// 沙箱工作副本（PRD-Quin-Work.md FR-6.2 / FR-6.8）
// =============================================
// 为什么必须有"副本"这一步：低完整性（Low IL）沙箱**写不了中完整性对象**，而用户工作区里的
// 既有文件全是中 IL（由编辑器/Git/用户自己创建）。逃逸用例集已经把这条钉死了：把目录打上低标签
// 之后，**目录里早先由中 IL 创建的文件仍然写不动**（`windowsSandboxEscape.test.ts` 的用例 20）。
//
// 于是"给工作区打标签"这条路是假的——它只能让沙箱**新建**文件，改不了任何已有文件。真正的做法是：
//
//   1. 把工作区**复制**成一个沙箱工作副本（副本里的文件由宿主进程创建，仍是中 IL）；
//   2. 对副本**递归**打低标签（每个文件、每个子目录都要打，目录标签不回溯作用于子对象）；
//   3. 沙箱进程只在副本里干活。
//
// 用户的工作区因此**不被降级**（这是关键：给真实工作区打低标签意味着机器上任何低 IL 进程都能写它）。
//
// 三条明确不做的：
//   - **不做同步回写**：把副本里的改动合并回工作区是另一件事（要处理冲突、忽略规则、删除语义），
//     不能假装"复制一下就好了"。本模块只负责"造一个可写的副本"，回写由调用方决定；
//   - **不跟随符号链接**：跟随会把链接目标（可能在副本外）一起复制进来，既慢又危险；
//   - **不复制忽略目录**：`.git`、`node_modules` 这类目录体积大、且通常不需要在沙箱里改。
//     这是**默认策略**，调用方可以覆盖；不覆盖时也不会复制它们。

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { isPathInside } from "./sandbox-paths.js";

/** 默认跳过的目录名：体积大或与"改代码"无关，复制它们只会让副本准备变慢。 */
const DEFAULT_SKIP_DIRECTORIES: readonly string[] = [".git", "node_modules", ".venv", "dist", "out"];

export interface LabelLowFn {
  /** 给一个路径（文件或目录）打低完整性标签；成功返回 true。 */
  (path: string): boolean;
}

export interface CreateSandboxWorkspaceInput {
  /** 复制完成后对副本递归打标签用的函数（来自沙箱后端的 `labelDirectoryLow`）。 */
  readonly labelLow: LabelLowFn;
  /** 要跳过的目录名（相对任意层级）；缺省 `DEFAULT_SKIP_DIRECTORIES`。 */
  readonly skipDirectories?: readonly string[] | undefined;
  /** 源工作区。 */
  readonly source: string;
  /** 副本位置。**必须与源不同**，且在源之外（否则会自我递归复制）。 */
  readonly target: string;
}

export interface SandboxWorkspaceResult {
  /** 被打标签的条目数（目录 + 文件）。 */
  readonly labeledEntries: number;
  /** 打标签失败的条目（相对副本根的路径）；非空说明副本可能不可写。 */
  readonly labelFailures: readonly string[];
  /** 跳过的目录（相对副本根的路径）。 */
  readonly skippedDirectories: readonly string[];
  readonly target: string;
}

/**
 * 造一个"沙箱可写"的工作副本：复制 + 递归打低标签。
 *
 * 标签失败**不抛**，而是收集起来返回：部分打不上标签是常见情况（只读属性、被占用、权限不足），
 * 调用方（诊断/UI）需要如实告诉用户"这个副本里有 N 个条目沙箱写不了"，而不是直接失败。
 */
export function createSandboxWorkspace(input: CreateSandboxWorkspaceInput): SandboxWorkspaceResult {
  const skipDirectories = input.skipDirectories ?? DEFAULT_SKIP_DIRECTORIES;
  if (input.source === input.target) {
    throw new Error("沙箱副本不能与工作区是同一个目录");
  }
  if (!existsSync(input.source)) {
    throw new Error(`工作区不存在：${input.source}`);
  }
  // 目标在源里面会导致"边复制边发现新文件"的自我递归。
  if (isPathInside(input.source, input.target)) {
    throw new Error("沙箱副本不能放在工作区内部（会自我递归复制）");
  }

  const skipped: string[] = [];
  if (existsSync(input.target)) {
    // 上一次运行的残留：清掉再复制，避免新旧文件混在一起（混在一起比慢更糟）。
    rmSync(input.target, { force: true, recursive: true });
  }
  mkdirSync(input.target, { recursive: true });

  copyFiltered(input.source, input.target, skipDirectories, skipped, "");

  const labelFailures: string[] = [];
  let labeled = 0;
  const walk = (path: string, relative: string): void => {
    // 目录与文件都要打：目录标签**不会**回溯作用于既有子对象（逃逸用例 20 的结论）。
    if (input.labelLow(path)) labeled += 1;
    else labelFailures.push(relative === "" ? "." : relative);

    let entries: string[];
    try {
      entries = readdirSync(path);
    } catch {
      return;
    }
    for (const entry of entries) {
      const child = join(path, entry);
      const childRelative = relative === "" ? entry : `${relative}/${entry}`;
      let stat: ReturnType<typeof lstatSync>;
      try {
        stat = lstatSync(child);
      } catch {
        continue;
      }
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) {
        walk(child, childRelative);
        continue;
      }
      if (input.labelLow(child)) labeled += 1;
      else labelFailures.push(childRelative);
    }
  };
  walk(input.target, "");

  return {
    labelFailures,
    labeledEntries: labeled,
    skippedDirectories: skipped,
    target: input.target,
  };
}

/** 逐层复制，同时跳过忽略目录（`cpSync` 的 filter 只拿到路径，这里用相对路径判断更直白）。 */
function copyFiltered(
  source: string,
  target: string,
  skipDirectories: readonly string[],
  skipped: string[],
  relative: string,
): void {
  let entries: string[];
  try {
    entries = readdirSync(source);
  } catch {
    return;
  }
  for (const entry of entries) {
    const childSource = join(source, entry);
    const childTarget = join(target, entry);
    const childRelative = relative === "" ? entry : `${relative}/${entry}`;

    let stat: ReturnType<typeof lstatSync>;
    try {
      stat = lstatSync(childSource);
    } catch {
      continue;
    }
    if (stat.isSymbolicLink()) continue;
    if (stat.isDirectory()) {
      if (skipDirectories.includes(entry)) {
        skipped.push(childRelative);
        continue;
      }
      mkdirSync(childTarget, { recursive: true });
      copyFiltered(childSource, childTarget, skipDirectories, skipped, childRelative);
      continue;
    }
    cpSync(childSource, childTarget);
  }
}

