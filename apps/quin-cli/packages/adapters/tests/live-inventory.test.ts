import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  createLiveFileReader,
  readEnabledPlugins,
  readLiveConfig,
} from "../src/plugins/live-inventory.js";

/**
 * `live-inventory` 的读盘契约：MCP 配置源与 Skill 实时目录共用这一份规则，
 * 所以这里锁的是「两个领域必须得出同一结论」的几件事 ——
 * 项目文件走项目白名单（Hook / plugins.dirs / 选项值都不进可执行配置）、
 * 项目相对路径按 baseDir 归一、缺失文件仍登记进监听集合、整份层合并不丢用户层的开关。
 */
const roots: string[] = [];

async function tempRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "quin-live-inventory-"));
  roots.push(root);
  return root;
}

function begin() {
  return createLiveFileReader({ label: "Test" }).begin();
}

afterEach(async () => {
  for (const root of roots.splice(0)) await rm(root, { force: true, recursive: true });
});

describe("live-inventory", () => {
  it("项目文件只留可执行字段：Hook、plugins.dirs 与选项值都被剥离", async () => {
    const root = await tempRoot();
    const projectDir = join(root, "repo");
    await mkdir(join(projectDir, ".quin"), { recursive: true });
    const projectPath = join(projectDir, ".quin", "config.json");
    await writeFile(
      projectPath,
      JSON.stringify({
        hooks: {},
        plugins: { dirs: ["./plugins"], options: { docs: { token: "secret" } } },
        mcp: { servers: { local: { type: "stdio", command: "node", cwd: "./tools" } } },
      }),
      "utf8",
    );

    const pass = begin();
    const { files } = await readLiveConfig(pass, {
      configPaths: [projectPath],
      userConfigPath: join(root, "user-config.json"),
    });
    pass.commit();

    expect(files).toHaveLength(1);
    const patch = files[0]!.patch;
    expect(files[0]!.user).toBe(false);
    expect(patch.hooks).toBeUndefined();
    expect(patch.plugins?.dirs).toBeUndefined();
    expect(patch.plugins?.options).toBeUndefined();
    // 项目里相对 cwd 的 server 按项目 baseDir 归一（baseDir 是 `.quin` 的父目录）。
    const server = patch.mcp?.servers?.local;
    expect(server?.type).toBe("stdio");
    expect(server && "cwd" in server ? server.cwd : undefined).toBe(join(projectDir, "tools"));
  });

  it("缺失的配置文件也会登记进监听集合，且 loaded=false", async () => {
    const root = await tempRoot();
    const missing = join(root, "missing.json");
    const pass = begin();
    const { files } = await readLiveConfig(pass, { configPaths: [missing] });
    pass.commit();

    expect(files[0]?.loaded).toBe(false);
    expect(pass.files.has(missing)).toBe(true);
  });

  it("整份层合并：项目文件没声明 features 时不会冲掉用户层的 mcp=false", async () => {
    const root = await tempRoot();
    const userPath = join(root, "user-config.json");
    const projectDir = join(root, "repo");
    await mkdir(join(projectDir, ".quin"), { recursive: true });
    const projectPath = join(projectDir, ".quin", "config.json");
    await writeFile(userPath, JSON.stringify({ features: { mcp: false } }), "utf8");
    await writeFile(projectPath, JSON.stringify({ ui: {} }), "utf8");

    const pass = begin();
    const { merged } = await readLiveConfig(pass, {
      configPaths: [userPath, projectPath],
      userConfigPath: userPath,
    });
    pass.commit();

    expect(merged.features?.mcp).toBe(false);
  });

  it("MCP 总开关关闭时不返回任何已启用插件", async () => {
    const root = await tempRoot();
    const pluginRoot = join(root, "plugin");
    await mkdir(join(pluginRoot, ".quin-plugin"), { recursive: true });
    await writeFile(
      join(pluginRoot, ".quin-plugin", "plugin.json"),
      JSON.stringify({ name: "demo", version: "0.1.0" }),
      "utf8",
    );

    const pass = begin();
    const enabled = await readEnabledPlugins(pass, {
      plugins: {
        dirs: [pluginRoot],
        enabled: false,
        enabledPlugins: {},
        suppressedBuiltins: [],
      },
      pluginRoots: [],
      pluginStorageRoot: join(root, "plugins"),
    });
    pass.commit();

    expect(enabled).toEqual([]);
  });

  it("inline 插件默认启用，且其声明文件进入监听集合", async () => {
    const root = await tempRoot();
    const pluginRoot = join(root, "plugin");
    await mkdir(join(pluginRoot, ".quin-plugin"), { recursive: true });
    const manifestPath = join(pluginRoot, ".quin-plugin", "plugin.json");
    await writeFile(
      manifestPath,
      JSON.stringify({ name: "demo", version: "0.1.0" }),
      "utf8",
    );

    const pass = begin();
    const enabled = await readEnabledPlugins(pass, {
      plugins: {
        dirs: [pluginRoot],
        enabled: true,
        enabledPlugins: {},
        suppressedBuiltins: [],
      },
      pluginRoots: [],
      pluginStorageRoot: join(root, "plugins"),
    });
    pass.commit();

    expect(enabled.map((item) => item.loaded.id)).toEqual(["demo@inline"]);
    expect(pass.files.has(manifestPath)).toBe(true);
    expect(enabled[0]?.watched.has(manifestPath)).toBe(true);
  });
});
