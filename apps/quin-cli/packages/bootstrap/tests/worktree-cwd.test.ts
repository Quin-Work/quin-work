import { describe, expect, it } from "vitest";
import { resolveResumeWorkspaceRef, workspaceRefWithCwd } from "../src/quin-protocol/workspace.js";

describe("受管 worktree 的 workspace 覆盖（docs/git/worktree.md §1.1）", () => {
  it("只替换执行路径，workspaceKey 身份保持不变", () => {
    const workspace = {
      workspaceIdentity: undefined,
      workspaceKey: "/src/quin",
      workspacePath: "/src/quin",
    };
    expect(workspaceRefWithCwd(workspace, "/data/.quin/worktrees/0a1f/quin")).toEqual({
      workspaceKey: "/src/quin",
      workspacePath: "/data/.quin/worktrees/0a1f/quin",
    });
  });

  it("远程 workspace 同样只替换执行路径：CLI 运行在 worktree 所在的机器上（§3.13）", () => {
    expect(
      workspaceRefWithCwd(
        {
          workspaceIdentity: "remote:ssh:dev:/src/quin",
          workspaceKey: "remote:ssh:dev:/src/quin",
          workspacePath: "/src/quin",
        },
        "/data/.quin/worktrees/0a1f/quin",
      ),
    ).toEqual({
      workspaceIdentity: "remote:ssh:dev:/src/quin",
      workspaceKey: "remote:ssh:dev:/src/quin",
      workspacePath: "/data/.quin/worktrees/0a1f/quin",
    });
  });
});

describe("冷恢复的 workspace 解析（docs/git/worktree.md §5.2）", () => {
  const stored = {
    workspaceID: "/src/quin",
    path: "/data/.quin/worktrees/0a1f/quin",
    directory: "/data/.quin/worktrees/0a1f/quin",
  };

  it("请求没带 workspace 时用持久化的 cwd 与 identity 重建", () => {
    expect(resolveResumeWorkspaceRef(undefined, stored)).toEqual({
      workspaceIdentity: "/src/quin",
      workspaceKey: "/src/quin",
      workspacePath: "/data/.quin/worktrees/0a1f/quin",
    });
  });

  it("持久化没有 identity 时按 path 建 key（legacy 会话）", () => {
    expect(
      resolveResumeWorkspaceRef(undefined, {
        path: "/wt/0a1f/quin",
        directory: "/wt/0a1f/quin",
      }),
    ).toEqual({ workspaceIdentity: undefined, workspaceKey: "/wt/0a1f/quin", workspacePath: "/wt/0a1f/quin" });
  });

  it("请求带了 identity 时原样采用（远端/多根 workspace 的身份优先）", () => {
    const requested = {
      workspaceIdentity: "remote:ssh:dev:/src/quin",
      workspaceKey: "remote:ssh:dev:/src/quin",
      workspacePath: "/src/quin",
    };
    expect(resolveResumeWorkspaceRef(requested, stored)).toBe(requested);
  });

  it("请求路径与会话持久化 cwd 不同时，保留请求身份但执行路径回落到持久化 cwd", () => {
    const requested = {
      workspaceIdentity: undefined,
      workspaceKey: "/src/quin",
      workspacePath: "/src/quin",
    };
    expect(resolveResumeWorkspaceRef(requested, stored)).toEqual({
      workspaceIdentity: undefined,
      workspaceKey: "/src/quin",
      workspacePath: "/data/.quin/worktrees/0a1f/quin",
    });
  });

  it("请求路径与持久化 cwd 等价（斜杠/大小写归一）时不改写", () => {
    const requested = {
      workspaceIdentity: undefined,
      workspaceKey: "/wt/0a1f/quin",
      workspacePath: "/wt/0a1f/quin",
    };
    expect(
      resolveResumeWorkspaceRef(requested, { path: "/wt/0a1f/quin/", directory: "/wt/0a1f/quin/" }),
    ).toBe(requested);
  });

  it("远程 workspace 的持久化目录在受管 worktree 布局内时，执行路径回落到它（§3.13）", () => {
    const requested = {
      workspaceIdentity: "remote:ssh:dev:/src/quin",
      workspaceKey: "remote:ssh:dev:/src/quin",
      workspacePath: "/src/quin",
    };
    expect(
      resolveResumeWorkspaceRef(requested, stored, { managedRoots: ["/data/.quin/worktrees"] }),
    ).toEqual({ ...requested, workspacePath: "/data/.quin/worktrees/0a1f/quin" });
  });

  it("远程 workspace 的持久化目录不在受管布局内时保持请求路径（旧 Bash cd 记录）", () => {
    const requested = {
      workspaceIdentity: "remote:ssh:dev:/src/quin",
      workspaceKey: "remote:ssh:dev:/src/quin",
      workspacePath: "/src/quin",
    };
    expect(
      resolveResumeWorkspaceRef(requested, stored, { managedRoots: ["/other/worktrees"] }),
    ).toBe(requested);
    expect(resolveResumeWorkspaceRef(requested, stored)).toBe(requested);
  });
});
