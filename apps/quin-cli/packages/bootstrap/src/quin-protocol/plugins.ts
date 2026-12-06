import {
  quinPluginsConfigureParamsSchema,
  quinPluginsResetConfigParamsSchema,
  quinPluginsInstallParamsSchema,
  quinPluginsMarketplaceAddParamsSchema,
  quinPluginsMarketplaceRemoveParamsSchema,
  quinPluginsMarketplaceUpdateParamsSchema,
  quinPluginsOverviewParamsSchema,
  quinPluginsListParamsSchema,
  quinPluginsSetEnabledParamsSchema,
  quinPluginsSetHookTrustParamsSchema,
  quinPluginsWorkspaceTrustParamsSchema,
  quinPluginsUninstallParamsSchema,
  quinPluginsUpdateParamsSchema,
  quinPluginsValidateParamsSchema,
  quinPluginsDescribeParamsSchema,
  quinPluginsRestoreBuiltinParamsSchema,
  type QuinAvailablePluginSummary,
  type QuinInstalledPluginSummary,
  type QuinPluginComponentGroup,
  type QuinPluginDiagnostic,
  type QuinPluginInfo,
  type QuinPluginMarketplaceSummary,
  type QuinPluginsConfigureResult,
  type QuinPluginsDescribeResult,
  type QuinPluginsInstallResult,
  type QuinPluginsListResult,
  type QuinPluginsMarketplaceMutationResult,
  type QuinPluginsOverviewResult,
  type QuinPluginsRestoreBuiltinResult,
  type QuinPluginsSetEnabledResult,
  type QuinPluginsSetHookTrustResult,
  type QuinPluginsUninstallResult,
  type QuinPluginsValidateResult,
  type QuinPluginsWorkspaceTrustResult,
} from "@quin/shared";
import type { PluginDiagnostic, PluginMetadata } from "@quin/contracts";
import {
  addQuinPluginMarketplace,
  configureQuinPlugin,
  describeQuinPlugin,
  enrichCachedClaudeMarketplaceIconsForOverview,
  getQuinPluginsOverview,
  installQuinMarketplacePlugin,
  removeQuinPluginMarketplace,
  resolveQuinPlugins,
  resetQuinPluginConfig,
  restoreBuiltinPlugin as restoreBuiltinPluginCore,
  setQuinPluginEnabled,
  setQuinPluginHookTrust,
  uninstallQuinMarketplacePlugin,
  updateQuinPluginMarketplace,
  validateQuinPlugin,
} from "../plugins.js";
import { listInstalledPluginRecords } from "@quin/adapters/plugins";
import { setWorkspacePluginTrust } from "../workspace-plugin-trust/index.js";
import { withPluginStorageLock } from "../lib/plugin-storage-lock.js";
import { getCliStorageRoot, getPluginStorageRoot } from "../app/paths.js";
import { resolveOfficialPluginHostMcpServerNames } from "../app/official-plugin-definitions.js";
import { createConfig, resolvePath, type ConfigResult } from "@quin/adapters/config";
import { parseParams, type QuinProtocolAgentServerContext } from "./server-types.js";

// 把 CLI 的 PluginMetadata 投影成协议可序列化的 QuinPluginInfo (只保留 UI 需要的字段)。
function toPluginInfo(plugin: PluginMetadata, configResult?: ConfigResult): QuinPluginInfo {
  const hostMcpServerNames = resolveOfficialPluginHostMcpServerNames(plugin.id);
  const configuredOptions = Object.fromEntries(
    Object.entries(plugin.configuredOptions ?? {}).filter(
      ([key]) => plugin.userConfig?.[key]?.sensitive !== true,
    ),
  );
  const enabledSource = configResult?.sources.plugins.enabled[plugin.id];
  const optionSources = configResult?.sources.plugins.options[plugin.id];
  const rootSource =
    plugin.source === "inline" && configResult
      ? resolveInlinePluginRootSource(plugin.rootPath, configResult)
      : undefined;
  return {
    id: plugin.id,
    name: plugin.name,
    ...(plugin.description !== undefined ? { description: plugin.description } : {}),
    ...(plugin.version !== undefined ? { version: plugin.version } : {}),
    enabled: plugin.enabled,
    source: plugin.source,
    marketplace: plugin.marketplace,
    // manifest 的作者/主页回退字段（商店 listing 优先）。
    ...(plugin.author !== undefined ? { author: plugin.author } : {}),
    ...(plugin.authorUrl !== undefined ? { authorUrl: plugin.authorUrl } : {}),
    ...(plugin.homepage !== undefined ? { homepage: plugin.homepage } : {}),
    skillCount: plugin.skillCount,
    skillRootCount: plugin.skillRootCount,
    commandRootCount: plugin.commandRootCount,
    // 权威组件清单随 list 下发，名称+描述由 loader 枚举（与启用态无关），供详情 UI 直接展示。
    components: plugin.components.map((group) => ({
      kind: group.kind,
      items: group.items.map((item) => ({
        name: item.name,
        ...(item.description ? { description: item.description } : {}),
      })),
    })),
    declaredMcpServerNames: plugin.declaredMcpServerNames,
    mcpServerNames: plugin.mcpServerNames,
    ...(hostMcpServerNames.length > 0 ? { hostMcpServerNames } : {}),
    hookDetails: plugin.hookDetails,
    // FR-6.12：授权态随 list/describe 下发，界面据此展示"hook 需要授权"。
    ...(plugin.hookTrusted === undefined ? {} : { hookTrusted: plugin.hookTrusted }),
    rootPath: plugin.rootPath,
    // 扩展的 ctx.extension.dataPath 只取这个值（App 不自己拼路径）。
    ...(plugin.dataPath ? { dataPath: plugin.dataPath } : {}),
    ...(plugin.userConfig ? { userConfig: plugin.userConfig } : {}),
    ...(Object.keys(configuredOptions).length > 0 ? { configuredOptions } : {}),
    ...(rootSource ? { rootSource } : {}),
    ...(enabledSource ? { enabledSource } : {}),
    ...(optionSources && Object.keys(optionSources).length > 0 ? { optionSources } : {}),
    ...(plugin.ui ? { ui: plugin.ui } : {}),
    // 项目目录插件才有；pending 时界面必须展示「需要信任」，且它已被强制停用。
    ...(plugin.workspaceTrust ? { workspaceTrust: plugin.workspaceTrust } : {}),
  };
}

function resolveInlinePluginRootSource(
  pluginRootPath: string,
  configResult: ConfigResult,
): "user" | "workspace" | undefined {
  const resolvedPluginRoot = normalizePluginRootForComparison(pluginRootPath);
  // Workspace 优先：同一路径同时出现在两层配置时，项目声明是更高优先级的归属证据。
  if (
    configResult.sources.plugins.dirs.workspace.some(
      (rootPath) => normalizePluginRootForComparison(rootPath) === resolvedPluginRoot,
    )
  ) {
    return "workspace";
  }
  if (
    configResult.sources.plugins.dirs.user.some(
      (rootPath) => normalizePluginRootForComparison(rootPath) === resolvedPluginRoot,
    )
  ) {
    return "user";
  }
  return undefined;
}

function createPluginConfigView(
  context: QuinProtocolAgentServerContext,
  workspacePath: string,
  configScope: "user" | "workspace" | undefined,
): ConfigResult {
  // Settings 的 User 与 Workspace 现在是同一批 Host Plugin 的两个配置视图。
  // User 视图若继续加载 project config，会把 Workspace override 投影成 User 当前值；
  // 不传 workingDirectory 可保留 User/default 层，同时仍由调用方的 workspacePath 决定
  // package storage 和相对执行上下文。
  return createConfig({
    env: context.deps?.env,
    ...(configScope === "user" ? {} : { workingDirectory: workspacePath }),
  });
}

function createMissingConfiguredPluginInfos(
  configResult: ConfigResult,
  discoveredPluginIds: ReadonlySet<string>,
): QuinPluginInfo[] {
  const configuredPluginIds = new Set([
    ...Object.keys(configResult.config.plugins.enabledPlugins),
    ...Object.keys(configResult.config.plugins.options),
  ]);
  return [...configuredPluginIds].flatMap((pluginId) => {
    if (discoveredPluginIds.has(pluginId)) return [];
    const separatorIndex = pluginId.lastIndexOf("@");
    if (separatorIndex <= 0 || separatorIndex === pluginId.length - 1) {
      return [];
    }
    const enabledSource = configResult.sources.plugins.enabled[pluginId];
    const optionSources = configResult.sources.plugins.options[pluginId];
    return [
      {
        id: pluginId,
        name: pluginId.slice(0, separatorIndex),
        enabled: configResult.config.plugins.enabledPlugins[pluginId] ?? false,
        source: "missing",
        marketplace: pluginId.slice(separatorIndex + 1),
        skillCount: 0,
        skillRootCount: 0,
        commandRootCount: 0,
        components: [],
        declaredMcpServerNames: [],
        mcpServerNames: [],
        rootPath: "",
        packageStatus: "missing",
        ...(enabledSource ? { enabledSource } : {}),
        ...(optionSources && Object.keys(optionSources).length > 0
          ? { optionSources }
          : {}),
      },
    ];
  });
}

export function normalizePluginRootForComparison(
  rootPath: string,
  platform: NodeJS.Platform = process.platform,
): string {
  const resolvedRoot = resolvePath(rootPath);
  // Windows 路径不区分大小写，且配置与 loader 可能分别返回正斜杠和反斜杠。
  // 若直接做字符串比较，会把同一个 Workspace plugins.dirs 根误判为无归属。
  return platform === "win32"
    ? resolvedRoot.replaceAll("\\", "/").toLowerCase()
    : resolvedRoot;
}

function toPluginDiagnostic(diagnostic: PluginDiagnostic): QuinPluginDiagnostic {
  return {
    code: diagnostic.code,
    message: diagnostic.message,
    severity: diagnostic.severity,
    ...(diagnostic.pluginId !== undefined ? { pluginId: diagnostic.pluginId } : {}),
  };
}

export async function listPlugins(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsListResult> {
  const params = parseParams(quinPluginsListParamsSchema, rawParams);
  const configResult = createPluginConfigView(
    context,
    params.workspace.workspacePath,
    params.configScope,
  );
  const outcome = await resolveQuinPlugins({
    configResult,
    logger: context.logger,
    workingDirectory: params.workspace.workspacePath,
  });
  const plugins = outcome.plugins.map((plugin) =>
    toPluginInfo(plugin, configResult),
  );
  return {
    plugins: [
      ...plugins,
      ...createMissingConfiguredPluginInfos(
        configResult,
        new Set(plugins.map((plugin) => plugin.id)),
      ),
    ],
    diagnostics: outcome.diagnostics.map(toPluginDiagnostic),
  };
}

export async function setPluginEnabled(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
  abortSignal?: AbortSignal,
): Promise<QuinPluginsSetEnabledResult> {
  const params = parseParams(quinPluginsSetEnabledParamsSchema, rawParams);
  abortSignal?.throwIfAborted();
  const result = await setQuinPluginEnabled({
    enabled: params.enabled,
    logger: context.logger,
    plugin: params.pluginId,
    scope: params.scope,
    workingDirectory: params.workspace.workspacePath,
  });
  // 启用配置写入当前不可回滚；若取消在 IO 期间到达，只阻断后续响应和 UI 写入。
  abortSignal?.throwIfAborted();
  return {
    plugin: {
      ...toPluginInfo(result.plugin),
      enabledSource: params.scope ?? "user",
    },
    enabled: result.enabled,
  };
}

/**
 * FR-6.12 的协议动作：授权 / 撤销某插件 hook 的执行。
 *
 * 返回 `hooks`（将要执行的命令）而不是只回一个布尔：界面在用户按"授权"之前就要把命令
 * 摆出来核对，而"这个插件声明了哪些 hook"只有 CLI 侧知道——不回它就是让界面去猜。
 * 撤销时同样回，界面据此告诉用户刚停掉了什么。
 */
export async function setPluginHookTrust(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
  abortSignal?: AbortSignal,
): Promise<QuinPluginsSetHookTrustResult> {
  const params = parseParams(quinPluginsSetHookTrustParamsSchema, rawParams);
  abortSignal?.throwIfAborted();
  const result = await setQuinPluginHookTrust({
    logger: context.logger,
    plugin: params.pluginId,
    trusted: params.trusted,
    workingDirectory: params.workspace.workspacePath,
  });
  // 授权写入当前不可回滚（与 setEnabled 同）；取消只阻断后续响应与界面写入。
  abortSignal?.throwIfAborted();
  return {
    hooks: result.hooks,
    plugin: toPluginInfo(result.plugin),
    trusted: result.trusted,
  };
}

/**
 * 信任 / 撤销一个项目目录插件（规格：文档「项目目录插件信任」）。
 *
 * 只写用户域记录，不改仓库、不改用户 config.json；准入在下次会话启动时生效。
 * 摘要不一致（审核后声明又被改）返回 `accepted: false` + reasonCode，调用方应重新拉列表让用户再看一次。
 */
export async function setPluginWorkspaceTrust(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
  abortSignal?: AbortSignal,
): Promise<QuinPluginsWorkspaceTrustResult> {
  const params = parseParams(quinPluginsWorkspaceTrustParamsSchema, rawParams);
  abortSignal?.throwIfAborted();
  const result = await setWorkspacePluginTrust({
    declarationDigest: params.declarationDigest,
    env: context.deps?.env,
    pluginRoot: params.pluginRoot,
    trusted: params.trusted,
    workingDirectory: params.workspace.workspacePath,
    ...(params.workspace.workspaceIdentity === undefined
      ? {}
      : { workspaceIdentity: params.workspace.workspaceIdentity }),
  });
  // 写入不可回滚（与 setEnabled 同）；取消只阻断后续响应与界面写入。
  abortSignal?.throwIfAborted();
  context.logger?.info("Workspace plugin trust decided", {
    accepted: result.accepted,
    pluginRoot: params.pluginRoot,
    ...(result.reasonCode ? { reasonCode: result.reasonCode } : {}),
    trusted: params.trusted,
  });
  return result;
}

export async function getPluginsOverview(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsOverviewResult> {
  const params = parseParams(quinPluginsOverviewParamsSchema, rawParams);
  enrichCachedClaudeMarketplaceIconsForOverview({
    logger: context.logger,
    workingDirectory: params.workspace.workspacePath,
  });
  const overview = await getQuinPluginsOverview({
    configResult: createPluginConfigView(
      context,
      params.workspace.workspacePath,
      params.configScope,
    ),
    logger: context.logger,
    workingDirectory: params.workspace.workspacePath,
  });
  return {
    marketplaces: overview.marketplaces.map(toMarketplaceSummary),
    availablePlugins: overview.availablePlugins.map(toAvailablePluginSummary),
    installedPlugins: overview.installedPlugins.map(toInstalledPluginSummary),
    restorableBuiltins: overview.restorableBuiltins.map(toAvailablePluginSummary),
    diagnostics: overview.diagnostics.map(toPluginDiagnostic),
    capability: { supported: true },
  };
}

export async function addPluginMarketplace(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
  abortSignal?: AbortSignal,
): Promise<QuinPluginsMarketplaceMutationResult> {
  const params = parseParams(quinPluginsMarketplaceAddParamsSchema, rawParams);
  const pluginStorageRoot = resolvePluginStorageRoot(params.workspace.workspacePath);
  const marketplace = await withPluginStorageLock(pluginStorageRoot, async () =>
    addQuinPluginMarketplace({
      abortSignal,
      dryRun: params.dryRun,
      logger: context.logger,
      source: params.source,
      workingDirectory: params.workspace.workspacePath,
    }),
  );
  return { marketplace: toMarketplaceSummary(marketplace), diagnostics: [] };
}

export async function removePluginMarketplace(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsMarketplaceMutationResult> {
  const params = parseParams(quinPluginsMarketplaceRemoveParamsSchema, rawParams);
  const pluginStorageRoot = resolvePluginStorageRoot(params.workspace.workspacePath);
  await withPluginStorageLock(pluginStorageRoot, async () =>
    removeQuinPluginMarketplace({
      logger: context.logger,
      marketplace: params.marketplace,
      workingDirectory: params.workspace.workspacePath,
    }),
  );
  return { diagnostics: [] };
}

export async function updatePluginMarketplace(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
  abortSignal?: AbortSignal,
): Promise<QuinPluginsMarketplaceMutationResult> {
  const params = parseParams(quinPluginsMarketplaceUpdateParamsSchema, rawParams);
  const pluginStorageRoot = resolvePluginStorageRoot(params.workspace.workspacePath);
  const result = await withPluginStorageLock(pluginStorageRoot, async () =>
    updateQuinPluginMarketplace({
      abortSignal,
      logger: context.logger,
      marketplace: params.marketplace,
      workingDirectory: params.workspace.workspacePath,
    }),
  );
  return {
    marketplaces: result.marketplaces.map(toMarketplaceSummary),
    diagnostics: result.diagnostics.map(toPluginDiagnostic),
  };
}

export async function installPlugin(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
  abortSignal?: AbortSignal,
): Promise<QuinPluginsInstallResult> {
  const params = parseParams(quinPluginsInstallParamsSchema, rawParams);
  const pluginStorageRoot = resolvePluginStorageRoot(params.workspace.workspacePath);
  const result = await withPluginStorageLock(pluginStorageRoot, async () =>
    installQuinMarketplacePlugin({
      abortSignal,
      dryRun: params.dryRun,
      logger: context.logger,
      marketplace: params.marketplace,
      pluginName: params.pluginName,
      scope: params.scope,
      workingDirectory: params.workspace.workspacePath,
    }),
  );
  return {
    dependencyClosure: result.dependencyClosure,
    installedPlugins: result.installedPlugins.map(toInstalledPluginSummary),
    diagnostics: result.diagnostics.map(toPluginDiagnostic),
  };
}

export async function uninstallPlugin(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsUninstallResult> {
  const params = parseParams(quinPluginsUninstallParamsSchema, rawParams);
  const removed = await uninstallQuinMarketplacePlugin({
    logger: context.logger,
    marketplace: params.marketplace,
    pluginId: params.pluginId,
    pluginName: params.pluginName,
    removeCache: params.removeCache,
    workingDirectory: params.workspace.workspacePath,
  });
  return {
    ...(removed ? { removedPlugin: toInstalledPluginSummary(removed) } : {}),
    diagnostics: [],
  };
}

export async function updatePlugin(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsInstallResult> {
  const params = parseParams(quinPluginsUpdateParamsSchema, rawParams);
  const pluginStorageRoot = resolvePluginStorageRoot(params.workspace.workspacePath);
  const installed = listInstalledPluginRecords(pluginStorageRoot).filter((record) => {
    if (params.pluginId) return record.id === params.pluginId;
    if (params.marketplace) return record.marketplace === params.marketplace;
    return true;
  });
  // 与 uninstall 一样把整个重装循环串行化到同一 storageRoot 的 in-process 锁里，
  // 避免并发 update/install 交错读改写 installed_plugins.json / cache。
  return withPluginStorageLock(pluginStorageRoot, async () => {
    const installedPlugins: QuinInstalledPluginSummary[] = [];
    const dependencyClosure: string[] = [];
    // 聚合每条记录重装产生的诊断：installQuinMarketplacePlugin 失败时不抛错，而是返回
    // CLI 形态的 PluginDiagnostic（见其错误分支的 toMarketplaceInstallDiagnostic），
    // 这里逐条经协议侧 toPluginDiagnostic 投影成 QuinPluginDiagnostic 回传，
    // 让失败的重装显式暴露，而不是静默"成功"。
    const diagnostics: QuinPluginDiagnostic[] = [];
    for (const record of installed) {
      const result = await installQuinMarketplacePlugin({
        logger: context.logger,
        marketplace: record.marketplace,
        pluginName: record.name,
        scope: record.scope,
        workingDirectory: params.workspace.workspacePath,
      });
      installedPlugins.push(...result.installedPlugins.map(toInstalledPluginSummary));
      dependencyClosure.push(...result.dependencyClosure);
      diagnostics.push(...result.diagnostics.map(toPluginDiagnostic));
    }
    return { dependencyClosure, installedPlugins, diagnostics };
  });
}

// 恢复一个被抑制（"卸载"）的内置插件：清除 suppressedBuiltins 标记并立即重新 seed。
// bootstrap 侧的同名函数被别名为 restoreBuiltinPluginCore，避免与本协议处理器重名。
export async function restoreBuiltinPlugin(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsRestoreBuiltinResult> {
  const params = parseParams(quinPluginsRestoreBuiltinParamsSchema, rawParams);
  await restoreBuiltinPluginCore({
    logger: context.logger,
    pluginId: params.pluginId,
    workingDirectory: params.workspace.workspacePath,
  });
  return { pluginId: params.pluginId, diagnostics: [] };
}

export async function configurePlugin(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsConfigureResult> {
  const params = parseParams(quinPluginsConfigureParamsSchema, rawParams);
  await configureQuinPlugin({
    clearOptionKeys: params.clearOptionKeys,
    dryRun: params.dryRun,
    logger: context.logger,
    options: params.options,
    pluginId: params.pluginId,
    scope: params.scope,
    workingDirectory: params.workspace.workspacePath,
  });
  return { pluginId: params.pluginId, diagnostics: [] };
}

export async function resetPluginConfig(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsConfigureResult> {
  const params = parseParams(quinPluginsResetConfigParamsSchema, rawParams);
  await resetQuinPluginConfig({
    logger: context.logger,
    pluginId: params.pluginId,
    scope: params.scope,
    workingDirectory: params.workspace.workspacePath,
  });
  return { pluginId: params.pluginId, diagnostics: [] };
}

export async function validatePlugin(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsValidateResult> {
  const params = parseParams(quinPluginsValidateParamsSchema, rawParams);
  const pluginStorageRoot = resolvePluginStorageRoot(params.workspace.workspacePath);
  const diagnostics = await withPluginStorageLock(pluginStorageRoot, async () =>
    validateQuinPlugin({
      logger: context.logger,
      marketplace: params.marketplace,
      pluginName: params.pluginName,
      source: params.source,
      workingDirectory: params.workspace.workspacePath,
    }),
  );
  return {
    ok: diagnostics.every((diagnostic) => diagnostic.severity !== "error"),
    diagnostics: diagnostics.map(toPluginDiagnostic),
    compatibility: {
      // outputStyles 在 FR-19.18 起真的可运行（插件可贡献人设），不再只是诊断项。
      runnable: ["skills", "commands", "hooks", "mcpServers", "userConfig", "outputStyles"],
      diagnosticOnly: ["agents", "lspServers", "channels", "settings"],
      unsupported: ["mcpb", "dxt", "npm", "hostPattern", "pathPattern"],
    },
  };
}

export async function describePlugin(
  context: QuinProtocolAgentServerContext,
  rawParams: unknown,
): Promise<QuinPluginsDescribeResult> {
  const params = parseParams(quinPluginsDescribeParamsSchema, rawParams);
  const pluginStorageRoot = resolvePluginStorageRoot(params.workspace.workspacePath);
  // 已安装目录、已缓存 manifest 与临时 source 解析都不持锁；只有懒加载 manifest 写入进锁。
  const result = await describeQuinPlugin({
    logger: context.logger,
    marketplace: params.marketplace,
    pluginName: params.pluginName,
    withWriteLock: (write) => withPluginStorageLock(pluginStorageRoot, write),
    workingDirectory: params.workspace.workspacePath,
  });
  const components: QuinPluginComponentGroup[] = result.components.map((group) => ({
    kind: group.kind,
    items: group.items.map((item) => ({
      name: item.name,
      ...(item.description ? { description: item.description } : {}),
    })),
  }));
  const diagnostics = result.diagnostics.map(toPluginDiagnostic);
  return {
    components,
    ...(diagnostics.length > 0 ? { diagnostics } : {}),
    ...(result.metadata ? { metadata: result.metadata } : {}),
  };
}

function toMarketplaceSummary(input: {
  id: string;
  name: string;
  source: Record<string, unknown>;
  description?: string;
  lastUpdated?: string;
  pluginCount: number;
  isOfficial?: boolean;
  featured?: string[];
  refreshFailure?: QuinPluginMarketplaceSummary["refreshFailure"];
}): QuinPluginMarketplaceSummary {
  return {
    id: input.id,
    name: input.name,
    source: input.source,
    ...(input.description ? { description: input.description } : {}),
    ...(input.lastUpdated ? { lastUpdated: input.lastUpdated } : {}),
    pluginCount: input.pluginCount,
    ...(input.isOfficial !== undefined ? { isOfficial: input.isOfficial } : {}),
    ...(input.featured ? { featured: input.featured } : {}),
    ...(input.refreshFailure ? { refreshFailure: input.refreshFailure } : {}),
  };
}

function toAvailablePluginSummary(input: {
  id: string;
  name: string;
  marketplace: string;
  description?: string;
  version?: string;
  installed: boolean;
  componentTypes?: string[];
  listing?: QuinAvailablePluginSummary["listing"];
}): QuinAvailablePluginSummary {
  return {
    id: input.id,
    name: input.name,
    marketplace: input.marketplace,
    ...(input.description ? { description: input.description } : {}),
    ...(input.version ? { version: input.version } : {}),
    installed: input.installed,
    ...(input.componentTypes ? { componentTypes: input.componentTypes } : {}),
    ...(input.listing ? { listing: input.listing } : {}),
  };
}

function toInstalledPluginSummary(input: {
  id: string;
  name: string;
  marketplace: string;
  description?: string;
  version?: string;
  enabled: boolean;
  scope: "user" | "workspace";
  installPath?: string;
  installedAt?: string;
  componentTypes?: string[];
  hookDetails?: QuinInstalledPluginSummary["hookDetails"];
  updateStatus?: "none" | "update-available" | "version-changed";
  latestVersion?: string;
  listing?: QuinInstalledPluginSummary["listing"];
  ui?: QuinInstalledPluginSummary["ui"];
}): QuinInstalledPluginSummary {
  return {
    id: input.id,
    name: input.name,
    marketplace: input.marketplace,
    ...(input.description ? { description: input.description } : {}),
    ...(input.version ? { version: input.version } : {}),
    enabled: input.enabled,
    scope: input.scope,
    ...(input.installPath ? { installPath: input.installPath } : {}),
    ...(input.installedAt ? { installedAt: input.installedAt } : {}),
    ...(input.componentTypes ? { componentTypes: input.componentTypes } : {}),
    ...(input.hookDetails ? { hookDetails: input.hookDetails } : {}),
    ...(input.updateStatus ? { updateStatus: input.updateStatus } : {}),
    ...(input.latestVersion ? { latestVersion: input.latestVersion } : {}),
    ...(input.listing ? { listing: input.listing } : {}),
    ...(input.ui ? { ui: input.ui } : {}),
  };
}

function resolvePluginStorageRoot(workingDirectory: string): string {
  const config = createConfig({ workingDirectory });
  const storageRoot = resolvePath(config.config.storage.dir);
  return getPluginStorageRoot(getCliStorageRoot(storageRoot));
}
