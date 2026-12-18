import { resolveRemoteWorkspaceExecutionPath } from "@quin/core";
import { resolve } from "node:path";
import { parseManagedWorktreePath } from "@quin/shared/managed-worktree";
import { parseRemoteWorkspaceIdentity, type QuinWorkspaceRef } from "@quin/shared";

/**
 * 把 workspace 的执行路径换成受管 worktree 的 cwd。
 *
 * 身份（workspaceKey / 远程 identity）保持不变——worktree 不是新 workspace，只是会话的 cwd
 * （docs/git/worktree.md §1.1、§2.1）。本地与远程规则相同（§3.13）：CLI 运行在仓库所在的机器上，
 * cwd 是这台机器上的路径。
 */
export function workspaceRefWithCwd(workspace: QuinWorkspaceRef, cwd: string): QuinWorkspaceRef {
  return { ...workspace, workspacePath: cwd };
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
 * 远程 workspace 只在持久化目录位于受管 worktree 布局（managedRoots 下）时才换成它（§3.13）。
 * 原因：旧 Agent 曾把 Bash `cd` 之后的目录写成远程会话的目录，这些会话一直按请求路径恢复，
 * 并靠父链证明归属；把它们也换成存储目录会让归属校验失败。
 */
export function resolveResumeWorkspaceRef(
  requested: QuinWorkspaceRef | undefined,
  stored: { workspaceID?: string; path?: string; directory: string },
  options: { managedRoots?: readonly string[] } = {},
): QuinWorkspaceRef {
  const storedPath = stored.path ?? stored.directory;
  if (!requested) {
    return buildWorkspaceRef({
      ...(stored.workspaceID ? { workspaceIdentity: stored.workspaceID } : {}),
      workspacePath: storedPath,
    });
  }
  if (resolve(requested.workspacePath) === resolve(storedPath)) return requested;
  if (
    requested.workspaceIdentity?.trim() &&
    !(options.managedRoots ?? []).some((root) => parseManagedWorktreePath(root, storedPath))
  )
    return requested;
  return { ...requested, workspacePath: storedPath };
}

/**
 * 将 V4 workspaceId 的本地路径/远程 identity 双形态统一还原为 workspace ref。
 */
export function resolveWorkspaceRefFromId(
  workspaceId: string,
  platform: NodeJS.Platform = process.platform,
): QuinWorkspaceRef {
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
    // 身份键强制以 / 开头；Windows 把 /C:/ 当作当前盘根相对路径，resolve 后会变成 C:\C:\。
    // 只在执行端解码盘符路径，保留跨端 identity 和 POSIX 路径原义。
    workspacePath: resolveRemoteWorkspaceExecutionPath(parsedRemote.workspacePath, platform),
  });
}

/** 旧 Windows 记录使用 identity 内的目录；只在当前执行端需要转换时附加精确旧值。 */
export function resolveStoredWorkspaceDirectories(workspaceId: string): string[] {
  const directory = resolveWorkspaceRefFromId(workspaceId).workspacePath;
  const remote = parseRemoteWorkspaceIdentity(workspaceId);
  return remote && directory !== remote.workspacePath
    ? [directory, remote.workspacePath]
    : [directory];
}
