import { win32 } from "node:path";
import { describe, expect, it } from "vitest";
import { discoverWindowsGitBash } from "./discovery.js";

/**
 * Git Bash 探测的契约：顺序、布局校验、以及「线索缺失时返回 undefined」。
 *
 * 这些用例全部注入探测函数，不碰真实磁盘与注册表——真机上哪些路径存在恰恰是最不可控的
 * 部分，而对顺序与校验的断言才是这个模块唯一要说清的事。
 */
function discover(
  installed: readonly string[],
  env: Record<string, string> = {},
  overrides: {
    registryRoots?: string[];
    readRegistryRoots?: () => Promise<string[]>;
    files?: Record<string, string>;
  } = {},
) {
  const paths = new Set(installed.map((path) => win32.normalize(path).toLowerCase()));
  const readRegistry = overrides.readRegistryRoots;
  const writtenRoots = overrides.registryRoots;
  return discoverWindowsGitBash({
    env: { USERPROFILE: "C:\\Users\\tester", ...env },
    platform: "win32",
    isExecutable: (path) => paths.has(win32.normalize(path).toLowerCase()),
    readRegistryInstallRoots: readRegistry ?? (async () => writtenRoots ?? []),
    readTextFile: async (path) => {
      const value = overrides.files?.[path];
      if (value === undefined) throw new Error("missing");
      return value;
    },
  });
}

/** 一个完整 Git 安装的三件套路径。 */
function installation(root: string): string[] {
  return [
    win32.join(root, "bin", "bash.exe"),
    win32.join(root, "cmd", "git.exe"),
    win32.join(root, "git-bash.exe"),
  ];
}

describe("discoverWindowsGitBash", () => {
  it("非 Windows 平台直接返回 undefined", async () => {
    const found = await discoverWindowsGitBash({
      env: {},
      platform: "linux",
    });
    expect(found).toBeUndefined();
  });

  it("固定路径优先，来源标记为 system", async () => {
    const found = await discover(installation("C:\\Program Files\\Git"));
    expect(found).toEqual({
      path: "C:\\Program Files\\Git\\bin\\bash.exe",
      source: "system",
    });
  });

  it("PATH 上的 git.exe 推兄弟目录，来源标记为 path", async () => {
    const root = "D:\\tools\\Git";
    const found = await discover(
      [...installation(root), win32.join("D:\\tools\\Git\\cmd", "git.exe")],
      { PATH: "D:\\tools\\Git\\cmd" },
    );
    expect(found).toEqual({ path: win32.join(root, "bin", "bash.exe"), source: "path" });
  });

  it("第一个 git 是精简安装时继续找后面的 Git", async () => {
    const complete = "D:\\second\\Git";
    const found = await discover(
      [
        // 第一个 git 只有 exe，没有配套 Bash。
        win32.join("D:\\first", "git.exe"),
        ...installation(complete),
      ],
      { PATH: "D:\\first;D:\\second\\Git\\cmd" },
    );
    expect(found?.path).toBe(win32.join(complete, "bin", "bash.exe"));
  });

  it("安装根只认完整布局：缺 git-bash.exe 时不算", async () => {
    // 固定路径与 PATH 线索只要 bash.exe 存在即可（与上游一致）；「三件套」校验只作用于
    // 环境变量 / 注册表 / 包管理器给出的安装根。
    const found = await discover([win32.join("E:\\inc", "bin", "bash.exe")], {
      GIT_INSTALL_ROOT: "E:\\inc",
    });
    expect(found).toBeUndefined();
  });

  it("注册表安装记录在固定路径之后生效", async () => {
    const root = "E:\\Git";
    const found = await discover(installation(root), {}, { registryRoots: [root] });
    expect(found?.path).toBe(win32.join(root, "bin", "bash.exe"));
  });

  it("注册表读取失败不阻断后续线索", async () => {
    const root = "E:\\Git";
    const found = await discover(installation(root), {}, {
      readRegistryRoots: async () => {
        throw new Error("registry unavailable");
      },
    });
    expect(found).toBeUndefined();
  });

  it("Scoop 的 apps/git/current 布局可被发现", async () => {
    const scoop = "C:\\Users\\tester\\scoop\\apps\\git\\current";
    const found = await discover(installation(scoop), { SCOOP: "C:\\Users\\tester\\scoop" });
    expect(found?.path).toBe(win32.join(scoop, "bin", "bash.exe"));
  });

  it("Scoop 配置文件里的 ROOT_PATH 也能提供线索", async () => {
    const root = "F:\\scoop";
    const scoop = win32.join(root, "apps", "git", "current");
    const found = await discover(installation(scoop), {}, {
      files: { [win32.join("C:\\Users\\tester", ".config", "scoop", "config.json")]: JSON.stringify({ ROOT_PATH: root }) },
    });
    expect(found?.path).toBe(win32.join(scoop, "bin", "bash.exe"));
  });

  it("完全没有 Git 时返回 undefined（由调用方回落 CMD）", async () => {
    const found = await discover([]);
    expect(found).toBeUndefined();
  });
});
