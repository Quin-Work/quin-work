import { describe, expect, it } from "vitest";
import { createGitWorktreeRepo, parseWorktreeListPorcelain } from "./index.js";

describe("git worktree porcelain 契约", () => {
  it("按 NUL 分隔解析多条记录，去掉 refs/heads/ 前缀并标记 prunable/bare", () => {
    const output = [
      "worktree /src/quin",
      "HEAD 1111111111111111111111111111111111111111",
      "branch refs/heads/main",
      "",
      "worktree /data/.quin/worktrees/0a1f/quin",
      "HEAD 2222222222222222222222222222222222222222",
      "detached",
      "",
      "worktree /data/.quin/worktrees/0a1f/gone",
      "HEAD 3333333333333333333333333333333333333333",
      "prunable gitdir file points to non-existent location",
      "",
      "worktree /src/bare.git",
      "bare",
      "",
    ].join("\0");

    expect(parseWorktreeListPorcelain(output)).toEqual([
      {
        path: "/src/quin",
        head: "1111111111111111111111111111111111111111",
        branchName: "main",
        prunable: false,
        bare: false,
      },
      {
        path: "/data/.quin/worktrees/0a1f/quin",
        head: "2222222222222222222222222222222222222222",
        branchName: null,
        prunable: false,
        bare: false,
      },
      {
        path: "/data/.quin/worktrees/0a1f/gone",
        head: "3333333333333333333333333333333333333333",
        branchName: null,
        prunable: true,
        bare: false,
      },
      { path: "/src/bare.git", head: null, branchName: null, prunable: false, bare: true },
    ]);
  });

  it("空输出与残缺字段不产生半条记录", () => {
    expect(parseWorktreeListPorcelain("")).toEqual([]);
    expect(parseWorktreeListPorcelain("HEAD abc\0\0")).toEqual([]);
  });

  it("工厂返回完整端口面（list/create/remove/prune/listStartRefs/isDirty/resolveManagedWorktree）", () => {
    const repo = createGitWorktreeRepo({
      commandProvider: {
        resolveGitBinary: async () => "git",
        run: async () => ({
          binaryPath: "git",
          cwd: "",
          args: [],
          stdout: "",
          stderr: "",
          exitCode: 0,
          signal: null,
          durationMs: 0,
          timedOut: false,
          outputTruncated: false,
        }),
      },
      dataBaseDir: () => "/data",
    });
    expect(Object.keys(repo).sort()).toEqual([
      "create",
      "isDirty",
      "listStartRefs",
      "prune",
      "remove",
      "resolveManagedWorktree",
      "resolveOrphanWorktree",
      "scan",
    ]);
  });
});
