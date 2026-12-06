import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { ConfigResult } from "@quin/adapters/config";
import type { Logger, McpServerConfig, PluginLoadOutcome } from "@quin/contracts";
import { createAppMcpConfigurationSource } from "../src/app/dynamic-mcp-config.js";
import type { QuinAppOptions } from "../src/app/types.js";

/**
 * 配置源的 bootstrap 侧接线：首轮快照就是「会话会连什么」。
 *
 * 磁盘事件之后的重读与通知由 adapters 的 `mcp-config-source` 契约用例覆盖（Windows 上
 * 真实 watcher 会打崩 worker）；这里锁的是另一边——候选路径、用户/项目分层、内建 server
 * 合并与未信任剔除确实按统一口径进到了快照里。
 */
const stdio = (extra: Partial<McpServerConfig> = {}): McpServerConfig =>
  ({ type: "stdio", command: process.execPath, args: ["-e", ""], ...extra }) as McpServerConfig;

const logger: Logger = {
  debug: () => undefined,
  info: () => undefined,
  warn: () => undefined,
  error: () => undefined,
} as unknown as Logger;

function configResultFor(input: { projectPaths: string[]; userPath: string }): ConfigResult {
  return {
    sources: {
      project: { paths: input.projectPaths },
      user: { path: input.userPath },
    },
  } as unknown as ConfigResult;
}

describe("createAppMcpConfigurationSource", () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
  });

  it("首轮快照 = 用户配置 + 内建 server，项目声明按信任集合剔除", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-mcp-source-"));
    cleanups.push(async () => rm(root, { recursive: true, force: true }));
    const workspace = join(root, "workspace");
    const userPath = join(root, "home", "config.json");
    await mkdir(workspace, { recursive: true });
    await mkdir(join(root, "home"), { recursive: true });
    await writeFile(
      userPath,
      JSON.stringify({ mcp: { servers: { echo: stdio() } } }),
    );
    const projectPath = join(workspace, "quin.json");
    await writeFile(
      projectPath,
      JSON.stringify({ mcp: { servers: { workspaceServer: stdio() } } }),
    );

    const source = await createAppMcpConfigurationSource({
      options: {
        env: {},
        runtimeConfig: { workingDirectory: workspace },
        userConfigPath: userPath,
      } as unknown as QuinAppOptions,
      configResult: configResultFor({ projectPaths: [projectPath], userPath }),
      runtimeFeatures: undefined,
      pluginOutcome: { plugins: [] } as unknown as PluginLoadOutcome,
      builtInMcpServers: { node_repl: stdio() },
      untrustedProjectMcpServers: new Set(["workspaceServer"]),
      cliStorageRoot: join(root, "cli"),
      workingDirectory: workspace,
      logger,
    });
    cleanups.push(async () => source.close());

    const snapshot = source.getSnapshot();
    expect(snapshot.enabled).toBe(true);
    expect(Object.keys(snapshot.servers).sort()).toEqual(["echo", "node_repl"]);
    expect(snapshot.trustedOfficialCuaServerNames).toEqual([]);
  });

  it("close 幂等，关闭后快照仍是最后一次结果", async () => {
    const root = await mkdtemp(join(tmpdir(), "quin-mcp-source-close-"));
    cleanups.push(async () => rm(root, { recursive: true, force: true }));
    const workspace = join(root, "workspace");
    const userPath = join(root, "config.json");
    await mkdir(workspace, { recursive: true });
    await writeFile(userPath, JSON.stringify({ mcp: { servers: { echo: stdio() } } }));

    const source = await createAppMcpConfigurationSource({
      options: {
        env: {},
        runtimeConfig: { workingDirectory: workspace },
        userConfigPath: userPath,
      } as unknown as QuinAppOptions,
      configResult: configResultFor({ projectPaths: [], userPath }),
      runtimeFeatures: undefined,
      pluginOutcome: { plugins: [] } as unknown as PluginLoadOutcome,
      builtInMcpServers: {},
      untrustedProjectMcpServers: new Set(),
      cliStorageRoot: join(root, "cli"),
      workingDirectory: workspace,
      logger,
    });
    expect(Object.keys(source.getSnapshot().servers)).toEqual(["echo"]);

    source.close();
    source.close();
    expect(Object.keys(source.getSnapshot().servers)).toEqual(["echo"]);
  });
});
