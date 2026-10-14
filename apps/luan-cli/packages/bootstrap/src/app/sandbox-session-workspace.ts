/**
 * 会话级沙箱工作区（PRD-Luan-Work.md FR-6.2 / FR-6.8）。
 *
 * 这是把 `sandbox.osEnabled` 落到"**会话在哪个目录里干活**"的那一步，所以逻辑单独放、单独测：
 *
 * - 关闭（默认）：原样返回工作区，`sandboxRoot` 缺席 → 执行适配器走原路径（行为零变化）；
 * - 开启：造（或复用）**沙箱工作副本**，把它作为会话工作目录，同时把同一个路径作为
 *   `sandboxRoot` 交给执行适配器 —— **文件工具与命令看到同一棵树**，否则 agent 会用 Read 看真实
 *   工作区、用 Bash 改副本，两边对不上。
 *
 * 两条 fail-closed：
 * 1. **后端不可用就抛**：开启沙箱是用户的显式选择，这时悄悄退回非沙箱执行等于把隔离承诺吞掉；
 * 2. **源工作区不存在就抛**：`createSandboxWorkspace` 自己会抛，这里不做兜底。
 *
 * 代价写清楚（也写进设置页文案）：改动留在副本里，**不会自动合并回原工作区**。
 */

import {
  provisionSandboxWorkspace,
  type ProvisionSandboxWorkspaceInput,
} from "@luan/adapters";

/** 后端能力的最小面（来自 `createWindowsLowIntegritySandbox()`）。 */
export interface SandboxBackendLike {
  readonly available: boolean;
  readonly unavailableReason?: string | undefined;
  labelDirectoryLow(path: string): boolean;
}

export interface ResolveSandboxSessionWorkspaceInput {
  readonly backend: SandboxBackendLike;
  /** 是否开启 OS 沙箱（`sandbox.osEnabled`）。 */
  readonly osEnabled: boolean;
  /** 丢掉已有副本重建（缺省复用）。 */
  readonly refresh?: boolean | undefined;
  /** 副本根目录（调用方给，例如 `<storageRoot>/cli/sandbox`）。 */
  readonly sandboxRootDir: string;
  readonly workspacePath: string;
}

export interface SandboxSessionWorkspace {
  /** 会话实际使用的目录：开启时是副本，关闭时是原工作区。 */
  readonly workspacePath: string;
  /** 传给执行适配器的沙箱根；关闭时缺席。 */
  readonly sandboxRoot?: string | undefined;
}

export function resolveSandboxSessionWorkspace(
  input: ResolveSandboxSessionWorkspaceInput,
): SandboxSessionWorkspace {
  if (!input.osEnabled) {
    return { workspacePath: input.workspacePath };
  }

  const provisionInput: ProvisionSandboxWorkspaceInput = {
    backendAvailable: input.backend.available,
    labelLow: (path) => input.backend.labelDirectoryLow(path),
    rootDir: input.sandboxRootDir,
    workspacePath: input.workspacePath,
    ...(input.backend.unavailableReason === undefined
      ? {}
      : { backendUnavailableReason: input.backend.unavailableReason }),
    ...(input.refresh === undefined ? {} : { refresh: input.refresh }),
  };
  const provisioned = provisionSandboxWorkspace(provisionInput);
  return { sandboxRoot: provisioned.target, workspacePath: provisioned.target };
}
