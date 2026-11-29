import { describe, expect, it } from "vitest";
import {
  WORKTREE_CWD_LOCAL_ONLY,
  WorktreeCwdLocalOnlyError,
  resolveResumeWorkspaceRef,
  workspaceRefWithCwd,
} from "../src/quin-protocol/workspace.js";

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

  it("远程 workspace 一律拒绝（没有本地受管目录）", () => {
    expect(() =>
      workspaceRefWithCwd(
        {
          workspaceIdentity: "remote:ssh:dev:/src/quin",
          workspaceKey: "remote:ssh:dev:/src/quin",
          workspacePath: "/src/quin",
        },
        "/data/.quin/worktrees/0a1f/quin",
      ),
    ).toThrow(WorktreeCwdLocalOnlyError);
    expect(() =>
      workspaceRefWithCwd(
        {
          workspaceIdentity: undefined,
          workspaceKey: "remote:wsl:dev:/src/quin",
          workspacePath: "/src/quin",
        },
        "/data/.quin/worktrees/0a1f/quin",
      ),
    ).toThrow(WorktreeCwdLocalOnlyError);
  });

  it("拒绝时带上稳定 guard 码，Host 可据 reasonCode 分类", () => {
    try {
      workspaceRefWithCwd(
        { workspaceIdentity: "remote:ssh:dev:/w", workspaceKey: "remote:ssh:dev:/w", workspacePath: "/w" },
        "/wt",
      );
      throw new Error("expected rejection");
    } catch (error) {
      expect((error as WorktreeCwdLocalOnlyError).code).toBe(WORKTREE_CWD_LOCAL_ONLY);
      expect(WORKTREE_CWD_LOCAL_ONLY).toBe("guard.worktreeCwdLocalOnly");
    }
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
});
