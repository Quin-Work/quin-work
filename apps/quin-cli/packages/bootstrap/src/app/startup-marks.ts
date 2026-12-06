import type { ConfigResult } from "@quin/adapters/config";
import { discoverNodePlugins } from "@quin/adapters/plugins";
import type { AgentRuntimeConfig } from "@quin/core";
import type { Logger, McpServerConfig, PluginLoadOutcome } from "@quin/contracts";
import type { StartupTimer } from "../startup-logging.js";
import {
  createPluginStartupPreparation,
  type PluginStartupPreparation,
} from "../plugin-startup-budget/index.js";
import { resolveOfficialPluginRoots } from "./bundled-plugins.js";
import { DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS } from "./official-plugin-definitions.js";
import { getPluginStorageRoot } from "./paths.js";
import type { QuinAppOptions } from "./types.js";
import { filterVisualizeSkillRoots } from "./visualize-skill-gate.js";
import { resolveWorkspacePluginDiscovery } from "../workspace-plugin-trust/index.js";

/**
 * 应用启动路径的插件解析。
 *
 * 修复原因：发现链已异步化（adapters 侧在候选之间让出宏任务），启动预算的定时器才可能触发；
 * 同步实现里阻塞期定时器不执行，超时语义不成立。
 *
 * 生产入口默认启用启动预算（`DEFAULT_PLUGIN_STARTUP_TIMEOUT_MS`，来源见该常量的注释）：
 * 宿主显式传入 `pluginStartupPreparation` 时用宿主那份（生命周期由宿主负责），否则本次解析
 * 自行创建一个、解析结束就释放。超时后 seed 与发现收到同一个 abort 信号，本次解析降级成
 * 空插件集 + `plugin_startup_timeout` 警告诊断，进程照常启动。
 */
export async function resolveStartupPlugins(input: {
  cliStorageRoot: string;
  configResult: ConfigResult;
  env?: NodeJS.ProcessEnv;
  logger?: Logger;
  options: Pick<
    QuinAppOptions,
    | "officialPluginRoots"
    | "pluginStorageRoot"
    | "includeVisualize"
    | "pluginStartupPreparation"
    | "runtimeConfig"
  >;
  startupTimer: StartupTimer;
  workingDirectory: string;
}): Promise<PluginLoadOutcome> {
  const pluginStorageRoot =
    input.options.pluginStorageRoot ?? getPluginStorageRoot(input.cliStorageRoot);
  const preparation = createStartupPreparation(input.options.pluginStartupPreparation);
  try {
    const resolve = async (): Promise<PluginLoadOutcome> =>
      await discoverNodePlugins(
        {
          config: input.configResult.config.plugins,
          env: input.env ?? process.env,
          officialPluginRoots: await resolveOfficialPluginRoots({
            extraRoots: input.options.officialPluginRoots,
            logger: input.logger,
            // seed 与发现共享同一个取消信号：超时后 seed 的复制/让锁阶段立即停止。
            signal: preparation.signal,
            storageRoot: pluginStorageRoot,
            suppressedBuiltins: new Set(input.configResult.config.plugins.suppressedBuiltins),
          }),
          // defaultEnabled 的 official plugin (如 skill-creator) 只有在这里
          // 把名单传给插件发现才会真正默认开启。CLI 子命令路径
          // (resolveQuinPlugins) 和应用启动路径都要传，否则 `/skill skill-creator` 在会话里
          // 报 "Skill not found: skill-creator" 但 `quin plugins list` 却显示它是 enabled。
          officialPluginsEnabledByDefault: DEFAULT_ENABLED_OFFICIAL_PLUGIN_IDS,
          storageRoot: pluginStorageRoot,
          workingDirectory: input.workingDirectory,
          // 项目目录插件按会话启动时的信任记录准入；会话运行中新增的信任不热加载。
          workspacePlugins: await resolveWorkspacePluginDiscovery({
            configResult: input.configResult,
            env: input.env,
            logger: input.logger,
            workingDirectory: input.workingDirectory,
            ...(input.options.runtimeConfig?.memory?.workspaceIdentity === undefined
              ? {}
              : { workspaceIdentity: input.options.runtimeConfig.memory.workspaceIdentity }),
          }),
        },
        // 超时降级由 preparation owner 在 onTimeout 里 abort 进行中的发现。
        { signal: preparation.signal },
      );
    return await finishStartupPlugins(
      { options: input.options, pluginStorageRoot, startupTimer: input.startupTimer },
      preparation,
      await preparation.resolvePlugins(resolve),
    );
  } finally {
    // 只释放本次解析自建的那份；宿主传入的由宿主自己 dispose。
    if (preparation !== input.options.pluginStartupPreparation)
      preparation.dispose(new Error("Plugin startup resolution finished"));
  }
}

/**
 * 取本次解析要用的准备 owner。
 *
 * 自建时把超时记成一条结构化警告：`plugin_startup_timeout` 诊断同时进入插件诊断面，
 * 桌面端据此用现有 toast + i18n 文案提示一次（不新增设置项）。
 */
function createStartupPreparation(
  injected: QuinAppOptions["pluginStartupPreparation"],
): PluginStartupPreparation {
  if (injected) return injected;
  // 与上游一致：生产入口**默认不启用**启动预算（上游 `createOfficialPluginPreparation()`
  // 无参调用即不建预算）。预算只在宿主显式注入 `pluginStartupPreparation` 时生效——
  // 上游当初正是因为在 Windows 冷 seed 上 3s 打不完（首启一个插件都不加载）才停用默认预算的。
  return createPluginStartupPreparation();
}

async function finishStartupPlugins(
  input: {
    options: Pick<QuinAppOptions, "includeVisualize">;
    pluginStorageRoot: string;
    startupTimer: StartupTimer;
  },
  preparation: PluginStartupPreparation,
  pluginOutcome: PluginLoadOutcome,
): Promise<PluginLoadOutcome> {
  pluginOutcome.skillRoots = filterVisualizeSkillRoots(
    pluginOutcome.skillRoots,
    input.options.includeVisualize,
  );
  input.startupTimer.mark("Quin plugins resolved", {
    context: {
      commandRootCount: pluginOutcome.commandRoots.length,
      degraded: preparation.degraded,
      diagnosticCount: pluginOutcome.diagnostics.length,
      enabledPluginCount: pluginOutcome.plugins.filter((plugin) => plugin.enabled).length,
      hookCount: Object.values(pluginOutcome.hooks ?? {}).reduce(
        (sum, matchers) =>
          sum + (matchers ?? []).reduce((inner, matcher) => inner + matcher.hooks.length, 0),
        0,
      ),
      mcpServerCount: Object.keys(pluginOutcome.mcpServers).length,
      pluginCount: pluginOutcome.plugins.length,
      pluginStorageRoot: input.pluginStorageRoot,
      skillRootCount: pluginOutcome.skillRoots.length,
    },
    event: "bootstrap.app.startup.plugins.completed",
    stage: "resolve_plugins",
  });
  return pluginOutcome;
}

export function startAppStartup(input: {
  hasInjectedModelAdapter: boolean;
  resume: boolean;
  startupTimer: StartupTimer;
}): void {
  input.startupTimer.start("Quin app startup started", {
    context: {
      hasInjectedModelAdapter: input.hasInjectedModelAdapter,
      resume: input.resume,
    },
    event: "bootstrap.app.startup.started",
    stage: "start",
  });
}

export function markConfigurationLoaded(input: {
  configResult: ConfigResult;
  startupTimer: StartupTimer;
}): void {
  input.startupTimer.mark("Quin app configuration loaded", {
    context: {
      configSourceEnv: input.configResult.sources.env,
      configSourceProject: input.configResult.sources.project.loaded,
      configSourceUser: input.configResult.sources.user.loaded,
    },
    event: "bootstrap.app.startup.config.completed",
    stage: "load_config",
  });
}

export function markStorageAdaptersInitialized(input: {
  cliStorageRoot: string;
  hasInjectedArtifactStore: boolean;
  hasInjectedSessionStore: boolean;
  startupTimer: StartupTimer;
  storageRoot: string;
}): void {
  input.startupTimer.mark("Quin storage adapters initialized", {
    context: {
      hasInjectedArtifactStore: input.hasInjectedArtifactStore,
      hasInjectedSessionStore: input.hasInjectedSessionStore,
      cliStorageRoot: input.cliStorageRoot,
      storageRoot: input.storageRoot,
    },
    event: "bootstrap.app.startup.storage.completed",
    stage: "initialize_storage",
  });
}

export function markMcpAdapterInitialized(input: {
  configuredMcpServers: Record<string, McpServerConfig>;
  hasInjectedMcpPort: boolean;
  mcpEnabled: boolean;
  startupTimer: StartupTimer;
  trustedMcpServerCount: number;
}): void {
  input.startupTimer.mark("Quin MCP adapter initialized", {
    context: {
      hasInjectedMcpPort: input.hasInjectedMcpPort,
      mcpEnabled: input.mcpEnabled,
      mcpServerCount: Object.keys(input.configuredMcpServers).length,
      trustedMcpServerCount: input.trustedMcpServerCount,
    },
    event: "bootstrap.app.startup.mcp.completed",
    stage: "initialize_mcp",
  });
}

export function markRuntimeConstructed(input: {
  hasInjectedModelAdapter: boolean;
  sessionId: string;
  startupTimer: StartupTimer;
}): void {
  input.startupTimer.mark("Quin runtime constructed", {
    context: {
      hasInjectedModelAdapter: input.hasInjectedModelAdapter,
      sessionId: input.sessionId,
    },
    event: "bootstrap.app.startup.runtime.completed",
    stage: "create_runtime",
  });
}

export function completeAppStartup(input: {
  sessionId: string;
  startupTimer: StartupTimer;
  workingDirectory: string;
}): void {
  input.startupTimer.complete("Quin app startup completed", {
    context: {
      sessionId: input.sessionId,
      workingDirectory: input.workingDirectory,
    },
    event: "bootstrap.app.startup.completed",
    stage: "total",
  });
}

export function debugRuntimeConfigResolved(input: {
  configResult: ConfigResult;
  logger: Logger;
  runtimeConfig: AgentRuntimeConfig;
}): void {
  input.logger.debug("Runtime config resolved", {
    mode: input.runtimeConfig.mode,
    module: "bootstrap",
    permissionAllowedToolCount: input.configResult.config.permission.allowedTools.length,
    permissionDisallowedToolCount: input.configResult.config.permission.disallowedTools.length,
    permissionSourceEnv: input.configResult.sources.env,
    permissionSourceUserConfig: input.configResult.sources.user.loaded,
  });
}
