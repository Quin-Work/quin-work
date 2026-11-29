import { resolve } from "node:path";
import { parseRemoteWorkspaceIdentity, type QuinWorkspaceRef } from "@quin/shared";

/** 受管 worktree 的 cwd 只允许本地 workspace（docs/git/worktree.md §5.1）。 */
export const WORKTREE_CWD_LOCAL_ONLY = "guard.worktreeCwdLocalOnly";

export class WorktreeCwdLocalOnlyError extends Error {
  readonly code = WORKTREE_CWD_LOCAL_ONLY;

  constructor(workspaceKey: string) {
    super(`Managed worktree cwd is local-only (workspace=${workspaceKey})`);
    this.name = "WorktreeCwdLocalOnlyError";
  }
}

/**
 * 把 workspace 的执行路径换成受管 worktree 的 cwd。
 *
 * 身份（workspaceKey / 远程 identity）保持不变——worktree 不是新 workspace，只是会话的 cwd
 * （docs/git/worktree.md §1.1、§2.1）。远程 workspace 没有本地受管目录，一律拒绝。
 */
export function workspaceRefWithCwd(workspace: QuinWorkspaceRef, cwd: string): QuinWorkspaceRef {
  if (
    workspace.workspaceIdentity?.trim() ||
    workspace.workspaceKey.startsWith("remote:")
  ) {
    throw new WorktreeCwdLocalOnlyError(workspace.workspaceKey);
  }
  return { workspaceKey: workspace.workspaceKey, workspacePath: cwd };
}

export function buildWorkspaceRef(input: {
  workspaceIdentity?: string;
  workspacePath: string;
}): QuinWorkspaceRef {
  const workspaceIdentity = input.workspaceIdentity?.trim() || undefined;
  return {
    workspaceIdentity,
    workspaceKey: workspaceIdentity ?? input.workspacePath,
    workspacePath: input.workspacePath,
  };
}

/**
 * 冷恢复的 workspace 解析（docs/git/worktree.md §5.2）：会话持久化的 cwd 才是权威执行路径。
 *
 * Host 只知道自己创建的 workspace 根；带 cwd 的会话（受管 worktree）若照搬请求里的
 * workspacePath，恢复后 runtime 会回到主仓库，worktree 会话的工作目录被静默改写。
 * 因此：请求没带 identity 且路径与持久化 cwd 不同时，保留身份、执行路径回落到持久化值。
 */
export function resolveResumeWorkspaceRef(
  requested: QuinWorkspaceRef | undefined,
  stored: { workspaceID?: string; path?: string; directory: string },
): QuinWorkspaceRef {
  const storedPath = stored.path ?? stored.directory;
  if (!requested) {
    return buildWorkspaceRef({
      ...(stored.workspaceID ? { workspaceIdentity: stored.workspaceID } : {}),
      workspacePath: storedPath,
    });
  }
  if (requested.workspaceIdentity?.trim()) return requested;
  if (resolve(requested.workspacePath) === resolve(storedPath)) return requested;
  return { ...requested, workspacePath: storedPath };
}

/**
 * 将 V4 workspaceId 的本地路径/远程 identity 双形态统一还原为 workspace ref。
 */
export function resolveWorkspaceRefFromId(workspaceId: string): QuinWorkspaceRef {
  const parsedRemote = parseRemoteWorkspaceIdentity(workspaceId);
  if (!parsedRemote) {
    // 非法 remote identity 若继续按本地路径处理，会再次把 identity 写入
    // directory/path。remote 命名空间必须 fail-closed，本地路径仍保留原 fallback。
    if (workspaceId.startsWith("remote:")) {
      throw new Error(`Invalid remote workspace identity: ${workspaceId}`);
    }
    return buildWorkspaceRef({ workspacePath: workspaceId });
  }

  // 带显式 user 的 WSL identity 以前解析失败后会落入本地路径分支，
  // 使完整 identity 被当成 workingDirectory。这里统一通过 shared parser 拆分身份与路径。
  return buildWorkspaceRef({
    workspaceIdentity: workspaceId,
    workspacePath: parsedRemote.workspacePath,
  });
}
