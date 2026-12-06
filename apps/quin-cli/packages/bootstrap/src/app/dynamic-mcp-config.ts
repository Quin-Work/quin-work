import type { ConfigResult } from "@quin/adapters/config";
import {
  createDynamicMcpConfigSource,
  type McpConfigurationSourceOptions,
} from "@quin/adapters/mcp";
import { discoverWorkspaceHookConfigPaths } from "@quin/shared/workspace-hook-discovery";
import type { AgentRuntimeConfig } from "@quin/core";
import type {
  Logger,
  McpConfigurationSource,
  McpServerConfig,
  PluginLoadOutcome,
} from "@quin/contracts";
import type { QuinAppOptions } from "./types.js";
import { getPluginStorageRoot } from "./paths.js";
import { DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS } from "./official-plugin-definitions.js";
import { resolveEffectiveMcpConfiguration } from "../mcp-config.js";
import {
  injectNodeReplBrowserBroker,
  type NodeReplBrowserBroker,
} from "./node-repl-browser-broker.js";

/**
 * 打开中的会话跟随磁盘上的 MCP 声明变化。
 *
 * 这里只提供「读哪些文件、怎么读、读出来之后按什么口径整形」；何时重读、监听哪些锚点由
 * adapters 的 `live-config-watch` 决定。`prepare` 与启动路径
 * （`resolveAppRuntimeConfig`）共用 `resolveEffectiveMcpConfiguration`，两条路径不会在
 * 来源优先级、内建 server identity 与工作区信任上漂移。
 */
export async function createAppMcpConfigurationSource(input: {
  options: QuinAppOptions;
  configResult: ConfigResult;
  runtimeFeatures: AgentRuntimeConfig["runtimeFeatures"];
  pluginOutcome: PluginLoadOutcome;
  builtInMcpServers: Record<string, McpServerConfig>;
  /**
   * 待用户确认的工作区声明（首轮快照）。
   *
   * **只在建源时求值一次**：会话内授权不会让自动连接集合在运行中被替换（与启动路径同口径）。
   * 执行面仍由 `workspace-mcp-trust` 的 guard 每次连接复查。
   */
  untrustedProjectMcpServers: ReadonlySet<string>;
  cliStorageRoot: string;
  workingDirectory: string;
  /**
   * 懒建 broker：配置文件里出现 node_repl（stdio）时才需要，而 broker 自身要先有权重才能创建
   * ——首次 `prepare` 时创建，同一 App 的后续会话复用同一实例。
   */
  getNodeReplBrowserBroker?: () => NodeReplBrowserBroker | undefined;
  logger: Logger;
}): Promise<McpConfigurationSource> {
  const { options, workingDirectory, configResult } = input;
  // 缺失的项目配置也要登记：之后被创建时才能被发现（CONTRACT「监听集合」不变量）。
  const projectPaths = discoverWorkspaceHookConfigPaths({
    workingDirectory,
    ...(options.projectConfigPath ? { explicitProjectConfigPath: options.projectConfigPath } : {}),
    includeMissing: true,
  }).map((ref) => ref.path);
  const userPath = options.skipUserConfig ? undefined : configResult.sources.user.path;
  const paths = [...projectPaths];
  // MCP 的既有专用优先级是 user 覆盖 project，与配置来源标记无关。
  if (userPath) paths.push(userPath);
  const sourceOptions: McpConfigurationSourceOptions = {
    configPaths: paths,
    userConfigPath: userPath,
    pluginStorageRoot: options.pluginStorageRoot ?? getPluginStorageRoot(input.cliStorageRoot),
    // 只有官方插件根目录与被信任的项目目录插件会贡献 MCP；加载器自己按此过滤。
    pluginRoots: input.pluginOutcome.plugins,
    explicitServers: options.runtimeConfig?.mcp?.servers,
    workingDirectory,
    env: options.env,
    defaultEnabledPlugins: DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS,
    logger: input.logger,
    prepare(servers, pluginServers, enabled) {
      const effective = resolveEffectiveMcpConfiguration({
        enabled,
        servers,
        pluginServers,
        explicit: options.runtimeConfig?.mcp,
        builtInServers: input.builtInMcpServers,
        untrustedProjectMcpServers: input.untrustedProjectMcpServers,
        computerUse: input.runtimeFeatures?.computerUse === true,
      }).mcp;
      const broker =
        effective.servers.node_repl?.type === "stdio"
          ? input.getNodeReplBrowserBroker?.()
          : undefined;
      return broker
        ? { ...effective, servers: injectNodeReplBrowserBroker(effective.servers, broker) }
        : effective;
    },
  };
  // 同一进程内输入相同的会话共用一组 watcher 与读盘结果（宿主注入 registry 时）；prepare 仍按会话执行。
  return options.mcpConfigSourceRegistry
    ? options.mcpConfigSourceRegistry.acquire(sourceOptions)
    : createDynamicMcpConfigSource(sourceOptions);
}
