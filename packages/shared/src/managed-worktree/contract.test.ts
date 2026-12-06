import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  MANAGED_WORKTREE_HOME_SEGMENTS,
  isManagedWorktreeBucket,
  isSamePath,
  isPathInside,
  managedWorktreeDirectoryName,
  mapProjectRootsIntoWorktree,
  parseManagedWorktreePath,
  resolveManagedWorktreeRoot,
  resolveWorkspaceHookTrustIdentity,
  type WorkspaceHookTrustIdentityFs,
} from "./index.js";

const DATA_ROOT = join("/data", "quin");
const MANAGED_ROOT = join(DATA_ROOT, ...MANAGED_WORKTREE_HOME_SEGMENTS);

describe("managed-worktree layout", () => {
  it("受管根目录固定在 <dataBaseDir>/.quin/worktrees", () => {
    expect(resolveManagedWorktreeRoot(DATA_ROOT)).toBe(MANAGED_ROOT);
    expect(MANAGED_WORKTREE_HOME_SEGMENTS).toEqual([".quin", "worktrees"]);
  });

  it("bucket 只接受 4 位小写 hex", () => {
    expect(isManagedWorktreeBucket("0a1f")).toBe(true);
    expect(isManagedWorktreeBucket("0A1F")).toBe(false);
    expect(isManagedWorktreeBucket("0a1")).toBe(false);
  });

  it("解析 <根>/<bucket>/<仓库名>[/相对路径]，越界或层级不足返回 null", () => {
    const parts = parseManagedWorktreePath(MANAGED_ROOT, join(MANAGED_ROOT, "0a1f", "repo", "src"));
    expect(parts).toEqual({
      managedRoot: MANAGED_ROOT,
      bucket: "0a1f",
      name: "repo",
      worktreeRoot: join(MANAGED_ROOT, "0a1f", "repo"),
      relativePath: "src",
    });
    expect(parseManagedWorktreePath(MANAGED_ROOT, join(MANAGED_ROOT, "0a1f", "repo"))).toMatchObject(
      { relativePath: "" },
    );
    expect(parseManagedWorktreePath(MANAGED_ROOT, MANAGED_ROOT)).toBeNull();
    expect(parseManagedWorktreePath(MANAGED_ROOT, join(MANAGED_ROOT, "repo"))).toBeNull();
    expect(parseManagedWorktreePath(MANAGED_ROOT, join("/data", "elsewhere", "0a1f", "repo"))).toBeNull();
    expect(parseManagedWorktreePath(MANAGED_ROOT, join(MANAGED_ROOT, "zzzz", "repo"))).toBeNull();
  });

  it("路径包含与相等判定按平台语义归一", () => {
    expect(isPathInside("/repo", "/repo/src")).toBe(true);
    expect(isPathInside("/repo", "/repo")).toBe(true);
    expect(isPathInside("/repo", "/repository")).toBe(false);
    expect(isSamePath("/repo", "/repo/")).toBe(true);
  });

  it("worktree 目录名取源仓库 basename", () => {
    expect(managedWorktreeDirectoryName(join("/work", "quin"))).toBe("quin");
  });

  it("附加目录：源仓库内映射进 worktree，其它原样保留，并去掉 cwd 本身", () => {
    const mapped = mapProjectRootsIntoWorktree(["/src/quin", "/src/other", "/src/quin/docs"], {
      sourceRoot: "/src/quin",
      worktreeRoot: "/managed/0a1f/quin",
      cwd: "/managed/0a1f/quin/docs",
    });
    expect(mapped).toEqual([join("/managed/0a1f/quin"), "/src/other"]);
  });
});

describe("managed-worktree hook trust identity", () => {
  it("远程 identity 保留 host 命名空间，路径取执行目录（CR-01）", async () => {
    const fs = failingFs();
    await expect(
      resolveWorkspaceHookTrustIdentity(
        {
          workspacePath: "/anything",
          workspaceIdentity: "remote:server:host:/repo",
          dataBaseDir: DATA_ROOT,
        },
        fs,
      ),
    ).resolves.toBe("remote:server:host:/anything");
  });

  it("非远程自报 identity 不进入本地与受管 worktree 分支，按 workspacePath 解析（CR-01）", async () => {
    const fs = failingFs();
    await expect(
      resolveWorkspaceHookTrustIdentity(
        { workspacePath: "/anything", workspaceIdentity: "server:host:/repo", dataBaseDir: DATA_ROOT },
        fs,
      ),
    ).resolves.toBe("/anything");
  });

  it("不是受管目录时退回自身路径", async () => {
    const fs = fakeFs({
      [join(DATA_ROOT, "worktrees")]: null,
      [MANAGED_ROOT]: { dir: true },
      "/ws/project": { dir: true },
    });
    await expect(
      resolveWorkspaceHookTrustIdentity({ workspacePath: "/ws/project", dataBaseDir: DATA_ROOT }, fs),
    ).resolves.toBe("/ws/project");
  });

  it("受管 worktree 校验通过后归一到源仓库对应路径", async () => {
    const worktreeRoot = join(MANAGED_ROOT, "0a1f", "quin");
    const adminDir = "/src/quin/.git/worktrees/quin-0a1f";
    const fs = fakeFs({
      [MANAGED_ROOT]: { dir: true },
      [worktreeRoot]: { dir: true },
      [join(worktreeRoot, ".git")]: { file: `gitdir: ${adminDir}\n` },
      [adminDir]: { dir: true },
      [join(adminDir, "gitdir")]: { file: join(worktreeRoot, ".git") },
      [join(adminDir, "commondir")]: { file: "../.." },
      "/src/quin/.git": { dir: true },
    });
    await expect(
      resolveWorkspaceHookTrustIdentity(
        { workspacePath: join(worktreeRoot, "packages"), dataBaseDir: DATA_ROOT },
        fs,
      ),
    ).resolves.toBe(join("/src/quin", "packages"));
  });

  it("反向链接对不上时 fail closed 退回自身路径", async () => {
    const worktreeRoot = join(MANAGED_ROOT, "0a1f", "quin");
    const adminDir = "/src/quin/.git/worktrees/quin-0a1f";
    const fs = fakeFs({
      [MANAGED_ROOT]: { dir: true },
      [worktreeRoot]: { dir: true },
      [join(worktreeRoot, ".git")]: { file: `gitdir: ${adminDir}\n` },
      [adminDir]: { dir: true },
      [join(adminDir, "gitdir")]: { file: "/elsewhere/.git" },
      [join(adminDir, "commondir")]: { file: "../.." },
      "/src/quin/.git": { dir: true },
    });
    await expect(
      resolveWorkspaceHookTrustIdentity({ workspacePath: worktreeRoot, dataBaseDir: DATA_ROOT }, fs),
    ).resolves.toBe(worktreeRoot);
  });
});

type FakeEntry = { file: string } | { dir: true } | null;

/** 断言用的绝对路径统一成正斜杠，Windows 下 join 产生的反斜杠也能命中。 */
function normalize(path: string): string {
  return path.replace(/\\/g, "/").replace(/\/+$/, "");
}

function fakeFs(entries: Record<string, FakeEntry>): WorkspaceHookTrustIdentityFs {
  const normalized = new Map(
    Object.entries(entries).map(([path, entry]) => [normalize(path), entry] as const),
  );
  const lookup = (path: string): FakeEntry => normalized.get(normalize(path)) ?? null;
  return {
    readFile: async (path) => {
      const entry = lookup(path);
      if (!entry || !("file" in entry)) throw new Error(`ENOENT: ${path}`);
      return entry.file;
    },
    realpath: async (path) => normalize(path),
    stat: async (path) => {
      const entry = lookup(path);
      if (!entry) return null;
      return "dir" in entry ? { isFile: false, isDirectory: true } : { isFile: true, isDirectory: false };
    },
  };
}

function failingFs(): WorkspaceHookTrustIdentityFs {
  const fail = async () => {
    throw new Error("unexpected fs access");
  };
  return { readFile: fail, realpath: fail, stat: fail };
}
