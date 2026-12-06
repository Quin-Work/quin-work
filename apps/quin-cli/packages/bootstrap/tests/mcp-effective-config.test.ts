import { describe, expect, it } from "vitest";
import type { McpServerConfig } from "@quin/contracts";
import { QUIN_PLUGIN_ID_ENV_KEY, QUIN_CUA_OFFICIAL_PLUGIN_ID } from "@quin/shared";
import { resolveEffectiveMcpConfiguration } from "../src/mcp-config.js";

/**
 * 一次会话真正生效的 MCP 配置只有一份实现：启动路径与配置热更新路径都调用它。
 * 这些用例锁的是「来源优先级 / 内建 identity / 未信任剔除 / 退役 CUA 清理」四件事，
 * 任何一条漂移都会让热更新与启动时看到的配置不一致。
 */
const stdio = (command: string, extra: Partial<McpServerConfig> = {}): McpServerConfig =>
  ({ type: "stdio", command, ...extra }) as McpServerConfig;

const cuaPluginServer = (): McpServerConfig =>
  stdio("quin-cua-host", {
    env: { [QUIN_PLUGIN_ID_ENV_KEY]: QUIN_CUA_OFFICIAL_PLUGIN_ID },
  });

function resolve(
  input: Partial<Parameters<typeof resolveEffectiveMcpConfiguration>[0]> = {},
) {
  return resolveEffectiveMcpConfiguration({
    enabled: true,
    servers: {},
    pluginServers: {},
    untrustedProjectMcpServers: new Set(),
    computerUse: false,
    ...input,
  });
}

describe("resolveEffectiveMcpConfiguration", () => {
  it("合并顺序是 插件 → 磁盘 → 内建，内建 server 的 identity 不可被覆盖", () => {
    const merged = resolve({
      pluginServers: { shared: stdio("from-plugin"), pluginOnly: stdio("plugin") },
      servers: { shared: stdio("from-disk"), diskOnly: stdio("disk") },
      builtInServers: { node_repl: stdio("host-builtin") },
    });
    expect(
      merged.configuredServers.shared.type === "stdio" && merged.configuredServers.shared.command,
    ).toBe("from-disk");
    expect(merged.configuredServers.pluginOnly).toBeDefined();
    expect(merged.configuredServers.diskOnly).toBeDefined();
    expect(
      merged.configuredServers.node_repl.type === "stdio" && merged.configuredServers.node_repl.command,
    ).toBe("host-builtin");

    // 显式 servers 是**整份替换**磁盘层（与加载器 `explicitServers ?? servers` 同语义），
    // 不是逐键覆盖；内建 server 仍然最后合并，用户与显式配置都劫持不了 mcp__node_repl__*。
    const explicit = resolve({
      pluginServers: { shared: stdio("from-plugin"), pluginOnly: stdio("plugin") },
      servers: { shared: stdio("from-disk") },
      builtInServers: { node_repl: stdio("host-builtin") },
      explicit: { servers: { node_repl: stdio("hijack"), explicitOnly: stdio("explicit") } },
    });
    expect(
      explicit.configuredServers.shared.type === "stdio" && explicit.configuredServers.shared.command,
    ).toBe("from-plugin");
    expect(explicit.configuredServers.explicitOnly).toBeDefined();
    expect(
      explicit.configuredServers.node_repl.type === "stdio" &&
        explicit.configuredServers.node_repl.command,
    ).toBe("host-builtin");
  });

  it("未信任的工作区声明留在展示集合里，但不进自动连接快照", () => {
    const result = resolve({
      servers: { trusted: stdio("a"), pending: stdio("b") },
      untrustedProjectMcpServers: new Set(["pending"]),
    });
    expect(Object.keys(result.configuredServers).sort()).toEqual(["pending", "trusted"]);
    expect(Object.keys(result.mcp.servers)).toEqual(["trusted"]);
  });

  it("退役的 CUA MCP（除 node_repl 以外的 CUA 形态 server）不进入自动连接快照", () => {
    const result = resolve({
      servers: { "computer-use": stdio("quin-cua"), node_repl: stdio("node-repl-host") },
      builtInServers: { node_repl: stdio("node-repl-host") },
    });
    // 清理发生在剔除阶段（`configuredServers` 是剔除前的展示集合，保留历史声明）。
    expect(result.mcp.servers["computer-use"]).toBeUndefined();
    expect(result.mcp.servers.node_repl).toBeDefined();
  });

  it("显式 enabled 压过磁盘开关", () => {
    expect(resolve({ enabled: false }).mcp.enabled).toBe(false);
    expect(resolve({ enabled: false, explicit: { enabled: true } }).mcp.enabled).toBe(true);
  });

  it("官方 CUA 来源只认携带官方 plugin id 的插件 server 本体", () => {
    const plugin = cuaPluginServer();
    const sameIdentity = resolve({
      pluginServers: { "plugin:quin-cua:computer-use": plugin },
      servers: {},
    });
    expect(sameIdentity.mcp.trustedOfficialCuaServerNames).toEqual([
      "plugin:quin-cua:computer-use",
    ]);

    // 用户用同名/同 env 复制一份配置，不能继承插件 authority（对象身份不同）。
    const copied = resolve({
      pluginServers: { "plugin:quin-cua:computer-use": plugin },
      servers: { "plugin:quin-cua:computer-use": cuaPluginServer() },
    });
    expect(copied.mcp.trustedOfficialCuaServerNames).toEqual([]);
  });
});
