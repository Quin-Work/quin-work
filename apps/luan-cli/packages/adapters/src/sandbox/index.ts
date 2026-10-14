/**
 * OS 沙箱的对外入口（PRD-Luan-Work.md FR-6.2）。
 *
 * 单独一个子路径导出（`@luan/adapters/sandbox`）而不是挤在根入口：沙箱模块依赖 `koffi`（原生桥）
 * 与 Win32 绑定，把它们混进"什么都导出"的根入口，会让只用一小块能力的调用方（例如引导层）
 * 顺带把原生桥拖进依赖图。
 */

export {
  spawnSandboxChildProcess,
  type SandboxChildProcess,
  type SandboxChildProcessOptions,
} from "./sandbox-child-process.js";
export { isPathInside } from "./sandbox-paths.js";
export { buildWindowsCommandLine } from "./windows-command-line.js";
export {
  createWindowsLowIntegritySandbox,
  type WindowsLowIntegritySandbox,
} from "./windows-sandbox.js";
export {
  createWindowsSandboxSpawner,
  type WindowsSandboxProcess,
  type WindowsSandboxSpawner,
} from "./windows-sandbox-process.js";
export {
  createSandboxWorkspace,
  type SandboxWorkspaceResult,
} from "./sandbox-workspace.js";
export {
  provisionSandboxWorkspace,
  sandboxWorkspaceDirName,
  type ProvisionedSandboxWorkspace,
} from "./sandbox-workspace-provisioning.js";
export {
  SANDBOX_WORKSPACE_DEFAULT_TOTAL_BYTES,
  SANDBOX_WORKSPACE_DEFAULT_TTL_MS,
  SANDBOX_WORKSPACE_KEEP_FILE,
  isSandboxWorkspaceDirName,
  listSandboxWorkspaces,
  pinSandboxWorkspace,
  planSandboxWorkspaceGc,
  pruneSandboxWorkspaces,
  readSandboxWorkspaceKeepList,
  summarizeSandboxWorkspaces,
  unpinSandboxWorkspace,
  writeSandboxWorkspaceKeepList,
  type ListSandboxWorkspacesInput,
  type PlanSandboxWorkspaceGcInput,
  type PruneSandboxWorkspacesInput,
  type PruneSandboxWorkspacesResult,
  type SandboxWorkspaceEntry,
  type SandboxWorkspaceGcDecision,
  type SandboxWorkspaceGcPlan,
  type SandboxWorkspaceGcReason,
  type SandboxWorkspaceSummary,
} from "./sandbox-workspace-lifecycle.js";

export {
  buildBubblewrapArgs,
  buildBubblewrapCommand,
  buildSeatbeltCommand,
  buildSeatbeltProfile,
  selectPosixSandboxBackend,
  type PosixSandboxPolicy,
  type SandboxCommand,
} from "./posix-sandbox-command.js";
