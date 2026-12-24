import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  EXTERNAL_SOURCE_SYNC_AGENTS,
  normalizeCapabilitySourcePath,
  scanCapabilitiesForSource,
} from "../src/main/externalImport/capabilityCategory.js";
import {
  resolveExternalImportCategoryProvider,
  resolveUnsupportedCategoryReason,
} from "../src/main/externalImport/categoryRegistry.js";

const dirs: string[] = [];
// 需要隔离的环境变量：默认值（含未定义状态）在用例结束后逐个还原，undefined 用 delete 恢复。
const ENV_KEYS = ["HOME", "USERPROFILE", "APPDATA", "REASONIX_HOME"] as const;
const originalEnv = new Map<string, string | undefined>(
  ENV_KEYS.map((key) => [key, process.env[key]]),
);

async function tempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "quin-cap-"));
  dirs.push(dir);
  return dir;
}

/** 把所有 home 相关环境变量指向临时目录，隔离本机真实数据。 */
function isolateHome(home: string): void {
  process.env.HOME = home;
  process.env.USERPROFILE = home;
  process.env.APPDATA = join(home, "AppData", "Roaming");
  process.env.REASONIX_HOME = home;
}

/** 在临时 home 下写入 plugin-packages.json（plugins 为原始包条目数组）。 */
async function writePluginPackages(home: string, plugins: unknown[]): Promise<void> {
  await writeFile(
    join(home, "plugin-packages.json"),
    JSON.stringify({ version: 1, plugins }),
    "utf-8",
  );
}

/** 在指定目录写入 JSON 文件（自动创建父目录）。 */
async function writeJson(filePath: string, value: unknown): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(value), "utf-8");
}

afterEach(async () => {
  for (const key of ENV_KEYS) {
    const value = originalEnv.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("能力类目 provider", () => {
  it("来源映射覆盖已有 agent，kimi/zcode/minimax/dsh/pi 无映射（走默认 notSupported）", () => {
    expect(EXTERNAL_SOURCE_SYNC_AGENTS["claude-code"]).toEqual(["claudeCode"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.codex).toEqual(["codexCli"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.qoder).toEqual(["qode", "qodeCn"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.trae).toEqual(["traeCn"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.workbuddy).toEqual(["workbuddy"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.reasonix).toEqual(["reasonix"]);
    expect(EXTERNAL_SOURCE_SYNC_AGENTS["kimi-code"]).toBeUndefined();
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.zcode).toBeUndefined();
    expect(EXTERNAL_SOURCE_SYNC_AGENTS["minimax-code"]).toBeUndefined();
    expect(EXTERNAL_SOURCE_SYNC_AGENTS["deepseek-harness"]).toBeUndefined();
    expect(EXTERNAL_SOURCE_SYNC_AGENTS.pi).toBeUndefined();
  });

  it("来源路径归一化只换斜杠与去尾斜杠，不改大小写", () => {
    expect(normalizeCapabilitySourcePath("C:\\Users\\Me\\Skills\\S1\\")).toBe(
      "C:/Users/Me/Skills/S1",
    );
    expect(normalizeCapabilitySourcePath("/home/me/skills/s1///")).toBe("/home/me/skills/s1");
    expect(normalizeCapabilitySourcePath("C:\\Users\\Me\\Skills\\S1")).toBe(
      "C:/Users/Me/Skills/S1",
    );
  });

  it("无映射来源返回空结果与全 0 细分", async () => {
    const result = await scanCapabilitiesForSource({ sourceId: "kimi-code" });
    expect(result.items).toEqual([]);
    expect(result.skipped).toBe(0);
    expect(result.breakdown).toEqual({ skills: 0, mcp: 0, plugins: 0, commands: 0 });
  });

  it("Reasonix 能力条目按 kind 计数，并统计 manifest 中不支持的特性", async () => {
    const home = await tempDir();
    isolateHome(home);
    await mkdir(join(home, "skills", "s1"), { recursive: true });
    await writeFile(join(home, "skills", "s1", "SKILL.md"), "---\nname: s1\n---\nbody", "utf-8");
    await mkdir(join(home, "pkgs", "p1"), { recursive: true });
    await writeFile(
      join(home, "pkgs", "p1", "reasonix-plugin.json"),
      JSON.stringify({ name: "p1", runtime: { main: "index.js" } }),
      "utf-8",
    );
    await writeFile(
      join(home, "plugin-packages.json"),
      JSON.stringify({
        version: 1,
        plugins: [{ name: "p1", root: join(home, "pkgs", "p1"), enabled: true }],
      }),
      "utf-8",
    );
    const result = await scanCapabilitiesForSource({ sourceId: "reasonix" });
    expect(result.breakdown).toEqual({ skills: 1, mcp: 0, plugins: 1, commands: 0 });
    expect(result.items.map((item) => `${item.capabilityKind}:${item.name}`).sort()).toEqual([
      "plugin:p1",
      "skill:s1",
    ]);
    expect(result.skipped).toBe(1);
    expect(result.items.every((item) => item.syncAgent === "reasonix" && item.sourceScope === "global")).toBe(
      true,
    );
  });

  it("reasonix capabilities 已注册 provider，kimi-code 返回 null 且默认原因为 notSupported", () => {
    const reasonixProvider = resolveExternalImportCategoryProvider("reasonix", "capabilities");
    expect(reasonixProvider).not.toBeNull();
    expect(reasonixProvider?.category).toBe("capabilities");
    expect(resolveExternalImportCategoryProvider("kimi-code", "capabilities")).toBeNull();
    expect(resolveUnsupportedCategoryReason("kimi-code", "capabilities")).toBe("notSupported");
  });

  it("reasonix-plugin.json 的 contributes 含支持键之外的键（prompts/themes）时计入 skipped", async () => {
    const home = await tempDir();
    isolateHome(home);
    const pluginDir = join(home, "pkgs", "p-contrib");
    await writeJson(join(pluginDir, "reasonix-plugin.json"), {
      name: "p-contrib",
      contributes: { skills: [], commands: [], prompts: [], themes: [] },
    });
    await writePluginPackages(home, [{ name: "p-contrib", root: pluginDir, enabled: true }]);
    const result = await scanCapabilitiesForSource({ sourceId: "reasonix" });
    expect(result.skipped).toBe(1);
    expect(result.breakdown.plugins).toBe(1);
  });

  it("reasonix-plugin.json 的 contributes 仅含支持键时不计 skipped", async () => {
    const home = await tempDir();
    isolateHome(home);
    const pluginDir = join(home, "pkgs", "p-supported");
    await writeJson(join(pluginDir, "reasonix-plugin.json"), {
      name: "p-supported",
      contributes: { skills: [], commands: [], mcpServers: {}, hooks: [] },
    });
    await writePluginPackages(home, [{ name: "p-supported", root: pluginDir, enabled: true }]);
    const result = await scanCapabilitiesForSource({ sourceId: "reasonix" });
    expect(result.skipped).toBe(0);
    expect(result.breakdown.plugins).toBe(1);
  });

  it("enabled:false 的插件不计入 skipped 与 items", async () => {
    const home = await tempDir();
    isolateHome(home);
    const pluginDir = join(home, "pkgs", "p-off");
    await writeJson(join(pluginDir, "reasonix-plugin.json"), {
      name: "p-off",
      runtime: { main: "index.js" },
    });
    await writePluginPackages(home, [{ name: "p-off", root: pluginDir, enabled: false }]);
    const result = await scanCapabilitiesForSource({ sourceId: "reasonix" });
    expect(result.skipped).toBe(0);
    expect(result.items).toEqual([]);
    expect(result.breakdown).toEqual({ skills: 0, mcp: 0, plugins: 0, commands: 0 });
  });

  it("plugin-packages.json 同一 root 重复条目只计一次 skipped 与一次条目", async () => {
    const home = await tempDir();
    isolateHome(home);
    const pluginDir = join(home, "pkgs", "p-dup");
    await writeJson(join(pluginDir, "reasonix-plugin.json"), {
      name: "p-dup",
      version: "1.0.0",
      runtime: { main: "index.js" },
    });
    await writePluginPackages(home, [
      { name: "p-dup", root: pluginDir, enabled: true },
      { name: "p-dup", root: pluginDir, enabled: true },
    ]);
    const result = await scanCapabilitiesForSource({ sourceId: "reasonix" });
    expect(result.skipped).toBe(1);
    expect(result.breakdown.plugins).toBe(1);
    expect(result.items.filter((item) => item.capabilityKind === "plugin")).toHaveLength(1);
  });

  it("manifest 探测遵循 settingsSync 优先级：.quin-plugin 命中后不再把根 reasonix-plugin.json 当选中 manifest", async () => {
    const home = await tempDir();
    isolateHome(home);
    const pluginDir = join(home, "pkgs", "p-priority");
    await writeJson(join(pluginDir, ".quin-plugin", "plugin.json"), {
      name: "p-priority",
      version: "1.0.0",
    });
    // 低优先级根 manifest 带 runtime，但未被选中，不应计入 skipped。
    await writeJson(join(pluginDir, "reasonix-plugin.json"), {
      name: "p-priority",
      runtime: { main: "index.js" },
    });
    await writePluginPackages(home, [{ name: "p-priority", root: pluginDir, enabled: true }]);
    const result = await scanCapabilitiesForSource({ sourceId: "reasonix" });
    expect(result.skipped).toBe(0);
    expect(result.breakdown.plugins).toBe(1);
    expect(result.items.find((item) => item.capabilityKind === "plugin")?.name).toBe("p-priority");
  });

  it("manifest 探测顺序：.claude-plugin 先于 .codex-plugin", async () => {
    const home = await tempDir();
    isolateHome(home);
    const pluginDir = join(home, "pkgs", "p-order");
    await writeJson(join(pluginDir, ".claude-plugin", "plugin.json"), { name: "from-claude" });
    await writeJson(join(pluginDir, ".codex-plugin", "plugin.json"), { name: "from-codex" });
    await writePluginPackages(home, [{ name: "p-order", root: pluginDir, enabled: true }]);
    const result = await scanCapabilitiesForSource({ sourceId: "reasonix" });
    expect(result.items.find((item) => item.capabilityKind === "plugin")?.name).toBe("from-claude");
  });

  it("相对 root 相对 Reasonix home 解析并完成去重", async () => {
    const home = await tempDir();
    isolateHome(home);
    const pluginDir = join(home, "rel", "p-rel");
    await writeJson(join(pluginDir, "reasonix-plugin.json"), {
      name: "p-rel",
      runtime: { main: "index.js" },
    });
    await writePluginPackages(home, [
      { name: "p-rel", root: join("rel", "p-rel"), enabled: true },
      { name: "p-rel", root: pluginDir, enabled: true },
    ]);
    const result = await scanCapabilitiesForSource({ sourceId: "reasonix" });
    expect(result.skipped).toBe(1);
    expect(result.breakdown.plugins).toBe(1);
  });
});
