// cwd / worktreeCreation / targetCwd 只允许 Host 的受管 worktree 服务设置。
// 渲染进程与手机经 RPC 传来的 JSON 无法携带 Symbol 键，因此不能伪造。
import type { CommandEnvelope } from "@quin/shared/quin-protocol-v4";
import { HOST_WORKTREE_COMMAND } from "./quinAgent.js";

export function isHostWorktreeCommand(params: object): boolean {
  return (params as { [HOST_WORKTREE_COMMAND]?: unknown })[HOST_WORKTREE_COMMAND] === true;
}

export function assertNoHostOnlyWorktreeFields(envelope: CommandEnvelope): void {
  const payload = (envelope.payload ?? {}) as Record<string, unknown>;
  const forbidden =
    envelope.type === "createSession"
      ? payload.cwd !== undefined || payload.worktreeCreation !== undefined
      : envelope.type === "forkAssistant" && payload.targetCwd !== undefined;
  if (forbidden) throw new Error("worktree.host-only-field");
}
