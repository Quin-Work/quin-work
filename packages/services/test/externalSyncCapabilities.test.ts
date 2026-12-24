import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createSettingService } from "../src/setting/settingService.js";
import {
  createSettingsSyncService,
  scanExternalSyncCapabilities,
} from "../src/settings-sync/settingsSyncService.js";
import { resolveReasonixHome } from "../src/settings-sync/externalSyncPaths.js";

const dirs: string[] = [];
const originalEnvironment = {
  HOME: process.env.HOME,
  USERPROFILE: process.env.USERPROFILE,
  APPDATA: process.env.APPDATA,
  REASONIX_HOME: process.env.REASONIX_HOME,
  REASONIX_STATE_HOME: process.env.REASONIX_STATE_HOME,
};

/** 恢复单个环境变量：原本不存在时用 delete，避免把 undefined 写成字符串 "undefined"。 */
function restoreEnv(name: keyof typeof originalEnvironment): void {
  const value = originalEnvironment[name];
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

async function tempDir(prefix: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}
afterEach(async () => {
  restoreEnv("HOME");
  restoreEnv("USERPROFILE");
  restoreEnv("APPDATA");
  restoreEnv("REASONIX_HOME");
  restoreEnv("REASONIX_STATE_HOME");
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

describe("settingsSync 扩展（workbuddy / reasonix）", () => {
  it("resolveReasonixHome：REASONIX_HOME 优先，Windows 默认 %APPDATA%\\reasonix，其它 ~/.reasonix", () => {
    expect(resolveReasonixHome({ home: "/h", env: { REASONIX_HOME: "/custom" }, platform: "linux" })).toBe("/custom");
    expect(resolveReasonixHome({ home: "C:\\Users\\u", env: { APPDATA: "C:\\Users\\u\\AppData\\Roaming" }, platform: "win32" })).toBe(
      "C:\\Users\\u\\AppData\\Roaming\\reasonix",
    );
    expect(resolveReasonixHome({ home: "/h", env: {}, platform: "linux" })).toBe("/h/.reasonix");
  });

  it("WorkBuddy：cache 插件被识别；MCP 导入剥离 env/headers；copy 模式复制 skill 与插件", async () => {
    const home = await tempDir("quin-sync-wb-");
    const workspacePath = join(home, "workspace");
    process.env.HOME = home;
    process.env.USERPROFILE = home;
    await mkdir(join(home, ".workbuddy", "skills", "wb-skill"), { recursive: true });
    await writeFile(join(home, ".workbuddy", "skills", "wb-skill", "SKILL.md"), "---\nname: wb-skill\ndescription: d\n---\nbody", "utf-8");
    const pluginDir = join(home, ".workbuddy", "plugins", "cache", "market", "wb-plugin", "1.0.0");
    await mkdir(join(pluginDir, ".workbuddy-plugin"), { recursive: true });
    await writeFile(join(pluginDir, ".workbuddy-plugin", "plugin.json"), JSON.stringify({ name: "wb-plugin", version: "1.0.0" }), "utf-8");
    await mkdir(join(home, ".workbuddy", "connectors", "default"), { recursive: true });
    await writeFile(
      join(home, ".workbuddy", "connectors", "default", "mcp.json"),
      JSON.stringify({
        mcpServers: {
          wbMcp: {
            command: "npx",
            args: ["x"],
            env: { TOKEN: "secret" },
            environment: { TOKEN: "secret" },
            headers: { Authorization: "Bearer x" },
            http_headers: { Authorization: "Bearer y" },
            env_http_headers: { "X-Api-Key": "API_KEY_ENV" },
            bearer_token_env_var: "WB_TOKEN",
            startup_timeout_sec: 5,
          },
        },
      }),
      "utf-8",
    );

    const candidates = await scanExternalSyncCapabilities({ agents: ["workbuddy"] });
    expect(candidates.map((c) => `${c.kind}:${c.name}`).sort()).toEqual(["mcp:wbMcp", "plugin:wb-plugin", "skill:wb-skill"]);

    const service = createSettingsSyncService({ settingService: createSettingService() });
    const result = await service.importSelected({
      workspacePath,
      selections: [
        { agent: "workbuddy", category: "skills", sourceScope: "global", targetScope: "global", importMode: "copy" },
        { agent: "workbuddy", category: "plugins", sourceScope: "global", targetScope: "global", importMode: "copy" },
        { agent: "workbuddy", category: "mcpServers", sourceScope: "global", targetScope: "global" },
      ],
    });
    expect(result.successCount).toBe(3);
    const config = JSON.parse(await readFile(join(home, ".quin", "cli", "config.json"), "utf-8")) as {
      mcp?: { servers?: Record<string, Record<string, unknown>> };
    };
    expect(config.mcp?.servers?.wbMcp).toEqual({ command: "npx", args: ["x"] });
  });

  it("Reasonix：config.toml 的 [[plugins]] 映射与敏感字段剥离；plugin-packages.json 的 root 指向都被识别", async () => {
    const home = await tempDir("quin-sync-rx-");
    process.env.REASONIX_HOME = home;
    // Quin 侧目标配置仍在用户主目录，测试需同步隔离 HOME/USERPROFILE，避免写进真实用户目录。
    process.env.HOME = home;
    process.env.USERPROFILE = home;
    await mkdir(join(home, "skills", "rx-skill"), { recursive: true });
    await writeFile(join(home, "skills", "rx-skill", "SKILL.md"), "---\nname: rx-skill\n---\nbody", "utf-8");
    await writeFile(
      join(home, "config.toml"),
      [
        "[[plugins]]",
        'name = "rxMcp"',
        'type = "stdio"',
        'command = "node"',
        'args = ["server.js"]',
        "[plugins.env]",
        'API_KEY = "secret"',
        "[plugins.headers]",
        'Authorization = "Bearer t"',
      ].join("\n"),
      "utf-8",
    );
    const externalPluginDir = join(home, "pkgs", "rx-plugin");
    await mkdir(join(externalPluginDir, ".claude-plugin"), { recursive: true });
    await writeFile(join(externalPluginDir, ".claude-plugin", "plugin.json"), JSON.stringify({ name: "rx-plugin", version: "0.1.0" }), "utf-8");
    await writeFile(
      join(home, "plugin-packages.json"),
      JSON.stringify({ version: 1, plugins: [{ name: "rx-plugin", root: externalPluginDir, enabled: true }] }),
      "utf-8",
    );

    const candidates = await scanExternalSyncCapabilities({ agents: ["reasonix"] });
    expect(candidates.map((c) => `${c.kind}:${c.name}`).sort()).toEqual(["mcp:rxMcp", "plugin:rx-plugin", "skill:rx-skill"]);

    const service = createSettingsSyncService({ settingService: createSettingService() });
    await service.importSelected({
      selections: [{ agent: "reasonix", category: "mcpServers", sourceScope: "global", targetScope: "global" }],
    });
    const config = JSON.parse(await readFile(join(home, ".quin", "cli", "config.json"), "utf-8")) as {
      mcp?: { servers?: Record<string, Record<string, unknown>> };
    };
    expect(config.mcp?.servers?.rxMcp).toEqual({ type: "stdio", command: "node", args: ["server.js"] });
  });
});
