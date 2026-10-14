// 沙箱工作副本的"按需供给"（PRD-Quin-Work.md FR-6.2 / FR-6.8）
// ==========================================================
// `createSandboxWorkspace` 只负责"造副本 + 递归打标签"；本模块决定**放在哪、要不要复用、失败怎么办**。
//
// 三条口径：
//
// 1. **按工作区复用**（`<rootDir>/<工作区标识>`）：副本跨会话保留，agent 上一轮的改动还在。
//    如果不复用，每次开会话都重造一份，用户看到的是"我的修改不见了"。
//    代价要写清楚：副本会与真实工作区**逐渐分叉**——合并回去是另一件事（本期不做）。
// 2. **失败一律抛**（源不存在、打标签全失败、后端不可用）。开启沙箱是用户的显式选择，
//    这时悄悄退回非沙箱执行等于把隔离承诺吞掉；**宁可拒绝启动**。
// 3. **后端不可用时报出原因**：低完整性沙箱依赖 Windows + koffi；在别的平台/缺原生桥时，
//    调用方需要拿到"为什么开不起来"而不是一句"失败了"。
//
// 不做的事：不做增量同步、不监听源变化、不清理旧副本（它们是用户数据，删除得由用户决定）。

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import {
  createSandboxWorkspace,
  type LabelLowFn,
  type SandboxWorkspaceResult,
} from "./sandbox-workspace.js";

/** 副本目录名：工作区名 + 路径哈希（同名不同目录的工作区不能共用一份副本）。 */
export function sandboxWorkspaceDirName(workspacePath: string): string {
  const digest = createHash("sha256").update(workspacePath).digest("hex").slice(0, 8);
  const readable = basename(workspacePath).replace(/[^\w.-]+/gu, "_").slice(0, 40) || "workspace";
  return `${readable}-${digest}`;
}

export interface ProvisionSandboxWorkspaceInput {
  /** 是否丢掉已有副本重建（默认 `false`：复用已有副本，保留里面的改动）。 */
  readonly refresh?: boolean | undefined;
  /** 副本根目录（例如 `<storageRoot>/cli/sandbox`）。 */
  readonly rootDir: string;
  /** 目标工作区。 */
  readonly workspacePath: string;
  /** 打低标签的实现（来自沙箱后端）。 */
  readonly labelLow: LabelLowFn;
  /** 沙箱后端是否可用；不可用时**不造副本**，直接抛（口径 2、3）。 */
  readonly backendAvailable: boolean;
  /** 不可用原因（用于报错）。 */
  readonly backendUnavailableReason?: string | undefined;
  readonly skipDirectories?: readonly string[] | undefined;
}

export interface ProvisionedSandboxWorkspace extends SandboxWorkspaceResult {
  /** 本次是否**重建**了副本（`false` = 复用了已有副本，里面的改动还在）。 */
  readonly recreated: boolean;
}

/**
 * 造（或复用）沙箱工作副本。**失败即抛**，绝不在沙箱不可用时给出一条"看起来正常"的路径。
 */
export function provisionSandboxWorkspace(
  input: ProvisionSandboxWorkspaceInput,
): ProvisionedSandboxWorkspace {
  if (!input.backendAvailable) {
    throw new Error(
      `无法开启 OS 沙箱：后端不可用（${input.backendUnavailableReason ?? "未知原因"}）。` +
        "沙箱需要 Windows 上的原生绑定（koffi）；关掉该设置可继续在非沙箱模式下工作。",
    );
  }

  const target = join(input.rootDir, sandboxWorkspaceDirName(input.workspacePath));
  if (input.refresh !== true && existsSync(target)) {
    // 复用：**不重新复制**。重建会把沙箱里已有的改动冲掉，而用户上一轮的成果就在里面。
    // 代价是副本会与真实工作区分叉——那是"沙箱工作区"这个模式的固有语义，写进设置说明里。
    return {
      labelFailures: [],
      labeledEntries: 0,
      recreated: false,
      skippedDirectories: [],
      target,
    };
  }
  const result = createSandboxWorkspace({
    labelLow: input.labelLow,
    source: input.workspacePath,
    target,
    ...(input.skipDirectories === undefined ? {} : { skipDirectories: input.skipDirectories }),
  });
  return { ...result, recreated: true };
}
