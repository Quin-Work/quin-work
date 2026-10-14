import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import test from "node:test";
import {
  resolveConfigPath,
  resolveLuanStorageRoot,
  resolveUserHomeDir,
  resolveUserSubagentRoot,
  resolveWorkspaceSubagentRoot,
} from "../src/subagents/subagentStorage.js";

/**
 * 子代理存储与 `storage.dir` 解析（跨平台路径逻辑）。
 *
 * 这里守的是**路径来源的唯一性**：`~/.luan/cli/config.json` 里的 `storage.dir` 是 Agent 写盘
 * 的依据，会话产物、子代理状态、记忆都挂在它下面。解析写错一处，表现是"某些功能写到了另一个
 * 目录"或"读不到刚写的东西"——两者都不报错。
 *
 * 全部用临时 HOME 跑：`resolveUserHomeDir` 读 `HOME`/`USERPROFILE`，指到临时目录就等于换机器。
 */

async function withFakeHome<T>(run: (home: string) => Promise<T>): Promise<T> {
  const home = await mkdtemp(join(tmpdir(), "luan-subagent-storage-"));
  const previousHome = process.env.HOME;
  const previousUserProfile = process.env.USERPROFILE;
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  try {
    return await run(home);
  } finally {
    if (previousHome === undefined) delete process.env.HOME;
    else process.env.HOME = previousHome;
    if (previousUserProfile === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = previousUserProfile;
    await rm(home, { force: true, recursive: true });
  }
}

test("显式 homeDir 优先于环境变量（测试与宿主都要能覆盖）", () => {
  assert.equal(resolveUserHomeDir({ homeDir: "/explicit/home" }), "/explicit/home");
  // 空白不算显式值，否则一个空格就会把落点指到诡异的地方。
  assert.equal(resolveUserHomeDir({ homeDir: "   " }) !== "/explicit/home", true);
});

test("没有显式值与环境变量时退回系统的 homedir()（不返回空串）", () => {
  const previous = { HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE };
  delete process.env.HOME;
  delete process.env.USERPROFILE;
  try {
    const resolved = resolveUserHomeDir();
    assert.equal(typeof resolved, "string");
    assert.equal(resolved.length > 0, true);
    assert.equal(resolved, homedir());
  } finally {
    if (previous.HOME === undefined) delete process.env.HOME;
    else process.env.HOME = previous.HOME;
    if (previous.USERPROFILE === undefined) delete process.env.USERPROFILE;
    else process.env.USERPROFILE = previous.USERPROFILE;
  }
});

test("resolveConfigPath：`~/` 展开到 home，绝对路径原样，相对路径落到 cwd", () => {
  const home = "/fake/home";
  assert.equal(resolveConfigPath("~/.luan", { homeDir: home }), join(home, ".luan"));
  assert.equal(resolveConfigPath("~/a/b", { homeDir: home }), join(home, "a/b"));
  assert.equal(resolveConfigPath("/abs/path", { homeDir: home }), "/abs/path");
  // 相对路径按 cwd 解析（`resolve` 的语义），不按 home——两种语义混在一起最难查。
  assert.equal(isAbsolute(resolveConfigPath("relative/dir", { homeDir: home })), true);
});

test("resolveConfigPath：只有开头的 `~/` 被展开，中间出现的 `~` 不动", () => {
  const home = "/fake/home";
  assert.equal(resolveConfigPath("a/~/b", { homeDir: home }), join(process.cwd(), "a/~/b"));
});

test("没有配置文件时 storage.dir 用默认 ~/.luan", async () => {
  await withFakeHome(async (home) => {
    const root = await resolveLuanStorageRoot();
    assert.equal(root, join(home, ".luan"));
    assert.equal(await resolveUserSubagentRoot(), join(home, ".luan", "agents"));
  });
});

test("配置文件里的 storage.dir 生效（绝对路径与 ~/ 前缀两种写法）", async () => {
  await withFakeHome(async (home) => {
    const configDir = join(home, ".luan", "cli");
    await mkdir(configDir, { recursive: true });

    await writeFile(
      join(configDir, "config.json"),
      JSON.stringify({ storage: { dir: "~/custom" } }),
    );
    assert.equal(await resolveLuanStorageRoot(), join(home, "custom"));

    const absolute = join(home, "absolute-root");
    await writeFile(join(configDir, "config.json"), JSON.stringify({ storage: { dir: absolute } }));
    assert.equal(await resolveLuanStorageRoot(), absolute);
  });
});

test("配置损坏 / 结构不对 / storage.dir 是空白：一律退回默认，不抛错", async () => {
  await withFakeHome(async (home) => {
    const configDir = join(home, ".luan", "cli");
    await mkdir(configDir, { recursive: true });
    const configPath = join(configDir, "config.json");

    // 非法 JSON
    await writeFile(configPath, "{ not json");
    assert.equal(await resolveLuanStorageRoot(), join(home, ".luan"));

    // 合法 JSON 但不是对象
    await writeFile(configPath, JSON.stringify(["array"]));
    assert.equal(await resolveLuanStorageRoot(), join(home, ".luan"));

    // storage 不是对象
    await writeFile(configPath, JSON.stringify({ storage: "nope" }));
    assert.equal(await resolveLuanStorageRoot(), join(home, ".luan"));

    // storage.dir 是空白串
    await writeFile(configPath, JSON.stringify({ storage: { dir: "   " } }));
    assert.equal(await resolveLuanStorageRoot(), join(home, ".luan"));
  });
});

test("会话工作区下的子代理目录固定落在 workspace 内（不进用户目录）", () => {
  const workspace = join("/tmp", "some-workspace");
  assert.equal(resolveWorkspaceSubagentRoot(workspace), join(workspace, ".luan", "agents"));
});
