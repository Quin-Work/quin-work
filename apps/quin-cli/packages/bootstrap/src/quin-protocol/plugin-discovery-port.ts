// 官方插件发现端口的协议侧装配：把 `plugins.js` 的目录/安装能力接成 `PluginDiscoveryPort`，
// 供模型可见的 SearchPlugins / SuggestPluginInstall 使用。规格：docs/plugins/agent-plugin-discovery.md。
//
// Quin 差异（均 fail-closed，不放宽任何已实现路径的语义）：
// - 安装确认交互由 `plugin-install-interaction.ts` 提供，经可选注入 `host.confirmInstall` 装配；
//   安装后的会话重载登记（上游 `requestPluginSessionReload`）还没迁移——重载缺席时 activation
//   保持 `refreshRequired`，绝不假装已可用。确认缺席 = 用户没有确认（不写盘）。
// - 上游的插件准备/发现端口（`pluginPreparation` / `pluginDiscovery`）在 Quin 不存在：
//   `resolveQuinPlugins` / `getQuinPluginsOverview` 自己解析配置层与官方插件根，这里直接调用。
// - 上游的 `createConfigWithPluginMigrations` 只多一层 visualize 默认关闭迁移，Quin 无该迁移，
//   用 `createConfig` 等价。
import type {
  PluginActivationPort,
  PluginActivationStatus,
  PluginDiscoveryCandidate,
  PluginDiscoveryContext,
  PluginDiscoveryPort,
  SessionId,
} from "@quin/contracts";
import { SuggestPluginInstallOutputSchema } from "@quin/contracts";
import { buildPluginReferenceCatalog } from "@quin/core";
import { createConfig, resolvePath } from "@quin/adapters/config";
import {
  QUIN_OFFICIAL_PLUGIN_MARKETPLACE_ID,
  isDiscoverableOfficialPlugin,
  type QuinWorkspaceRef,
} from "@quin/shared";
import { boundPluginLocalizedText } from "@quin/shared/quin-protocol-v4";
import {
  getQuinPluginsOverview,
  installQuinMarketplacePlugin,
  resolveQuinPlugins,
  setQuinPluginEnabled,
  updateQuinPluginMarketplace,
  type ResolveQuinPluginsOptions,
} from "../plugins.js";
import { getCliStorageRoot, getPluginStorageRoot } from "../app/paths.js";
import { withPluginStorageLock } from "../lib/plugin-storage-lock.js";
import { createPluginDiscoveryPort } from "../plugin-discovery/port.js";
import { officialPluginCatalogRefresh } from "../plugin-discovery/refresh.js";
import type {
  QuinProtocolAgentServerContext,
  QuinProtocolSessionRecord,
} from "./server-types.js";

const DESCRIPTION_LIMIT = 4_000;
const boundText = (value?: string) => value?.slice(0, DESCRIPTION_LIMIT);

/** 宿主侧可注入的装配点；两项缺席时相关路径 fail-closed（见文件头）。 */
export interface ProtocolPluginDiscoveryHost {
  /** 安装确认：返回 true 才写盘。缺席按「用户未确认」处理。 */
  confirmInstall?(
    plugin: PluginDiscoveryCandidate,
    reason: string,
    context: PluginDiscoveryContext,
  ): Promise<boolean>;
  /** 安装落盘后登记会话重载。缺席时不登记，activation 保持 `refreshRequired`。 */
  requestSessionReload?(record: QuinProtocolSessionRecord): void;
}

/** 发现、安装与会话初始化使用同一 Host 身份与同一份配置解析。 */
export function createProtocolPluginDiscoveryPort(
  server: QuinProtocolAgentServerContext,
  workspace: QuinWorkspaceRef,
  sessionId: string,
  activationPort?: PluginActivationPort,
  owner?: () => QuinProtocolSessionRecord | undefined,
  host: ProtocolPluginDiscoveryHost = {},
): PluginDiscoveryPort {
  const options: ResolveQuinPluginsOptions = {
    workingDirectory: workspace.workspacePath,
    logger: server.logger,
    env: server.deps.env,
  };
  const storageRoot = getPluginStorageRoot(
    getCliStorageRoot(resolvePath(createConfig(options).config.storage.dir)),
  );
  const withStorageRoot = { ...options, pluginStorageRoot: storageRoot };
  async function catalog(): Promise<PluginDiscoveryCandidate[]> {
    const configResult = createConfig(options);
    const overview = await getQuinPluginsOverview({ ...withStorageRoot, configResult });
    const outcome = await resolveQuinPlugins({ ...withStorageRoot, configResult });
    const references = buildPluginReferenceCatalog(outcome.plugins).plugins;
    const loaded = new Map(outcome.plugins.map((plugin) => [plugin.id, plugin]));
    const entries = new Map(
      [...overview.availablePlugins, ...overview.restorableBuiltins].map((entry) => [
        entry.id,
        entry,
      ]),
    );
    return [...entries.values()]
      .filter((entry) => isDiscoverableOfficialPlugin(entry.id))
      .flatMap((entry) => {
        const reference = references.find((plugin) => plugin.pluginId === entry.id);
        if (reference?.conflictingPluginIds.length) return [];
        const plugin = loaded.get(entry.id);
        if (
          outcome.plugins.some(
            (other) => other.enabled && other.name === entry.name && other.id !== entry.id,
          )
        )
          return [];
        const installed = Boolean(plugin) || entry.installed;
        const enabled = plugin?.enabled ?? false;
        const listing = entry.listing;
        return [
          {
            pluginId: entry.id,
            name: entry.name,
            displayName: listing?.displayName,
            displayNameI18n: boundPluginLocalizedText(listing?.displayNameI18n),
            description: boundText(entry.description ?? plugin?.description),
            descriptionI18n: boundPluginLocalizedText(listing?.descriptionI18n),
            category: listing?.category,
            icon: listing?.icon,
            examplePrompts: [
              ...(listing?.examplePrompts ?? []),
              ...Object.values(listing?.examplePromptsI18n ?? {}).flat(),
            ]
              .slice(0, 20)
              .map((text) => text.slice(0, 1_000)),
            installed,
            enabled,
            action: !installed
              ? ("install" as const)
              : enabled
                ? ("none" as const)
                : ("enable" as const),
            // 会话确认只授权当前工作区；用户级禁用与其他工作区覆盖保持不变。
            scope: "workspace" as const,
          },
        ];
      });
  }
  async function resolve(pluginId: string) {
    return (await catalog()).find((entry) => entry.pluginId === pluginId);
  }
  return createPluginDiscoveryPort({
    list: () => catalog(),
    resolve,
    refresh: async (request) => {
      const lastUpdated = (await getQuinPluginsOverview(options)).marketplaces.find(
        (market) => market.id === QUIN_OFFICIAL_PLUGIN_MARKETPLACE_ID,
      )?.lastUpdated;
      return officialPluginCatalogRefresh.ensure(
        storageRoot,
        lastUpdated,
        async (signal) => {
          const result = await updateQuinPluginMarketplace({
            ...withStorageRoot,
            marketplace: QUIN_OFFICIAL_PLUGIN_MARKETPLACE_ID,
            abortSignal: signal,
          });
          if (result.diagnostics.some((item) => item.severity === "error"))
            throw new Error("official_marketplace_refresh_failed");
        },
        request,
      );
    },
    // 装配点缺席（headless / 未登记的宿主）即「用户未确认」，不写盘（fail-closed）。
    confirm: (plugin, reason, context) =>
      host.confirmInstall ? host.confirmInstall(plugin, reason, context) : Promise.resolve(false),
    async apply(expected, context) {
      return withPluginStorageLock(storageRoot, async () => {
        context.signal.throwIfAborted();
        const current = await resolve(expected.pluginId);
        if (!current) throw new Error("plugin_no_longer_available");
        if (current.action === "none") return false;
        if (current.action !== expected.action || current.scope !== expected.scope)
          throw new Error("plugin_state_changed");
        if (current.action === "install") {
          const result = await installQuinMarketplacePlugin({
            ...withStorageRoot,
            pluginName: current.name,
            marketplace: QUIN_OFFICIAL_PLUGIN_MARKETPLACE_ID,
            scope: "user",
            abortSignal: context.signal,
          });
          const error = result.diagnostics.find((item) => item.severity === "error");
          if (error || result.installedPlugins.length === 0)
            throw new Error(error?.message ?? "plugin_install_empty");
        }
        try {
          // 旧流程只写用户安装，工作区残留 false 会压过它；确认现在同时授权当前工作区启用。
          await setQuinPluginEnabled({
            ...withStorageRoot,
            plugin: current.pluginId,
            enabled: true,
            scope: current.scope,
          });
        } catch (error) {
          if (current.action !== "install") throw error;
          throw new Error(
            `Plugin is installed, but could not enable it in this workspace: ${error instanceof Error ? error.message : String(error)}`,
            { cause: error },
          );
        }
        const installed = await resolve(current.pluginId);
        if (!installed?.installed || !installed.enabled)
          throw new Error("plugin_install_verification_failed");
        return true;
      });
    },
    async activate(pluginId, context, changed) {
      // 安装落盘即登记重载；缺配置及 OAuth 不等同于安装失败。
      let status: PluginActivationStatus = "refreshRequired";
      if (changed) {
        if (activationPort)
          status = await activationPort.activate({ sessionId, pluginId, ...workspace }, context);
        else {
          const record = owner?.();
          if (record) host.requestSessionReload?.(record);
        }
      }
      const plugin = (await resolveQuinPlugins(options)).plugins.find(
        (entry) => entry.id === pluginId,
      );
      if (plugin && !plugin.enabled) return "disabled";
      if (!plugin) return "needsConfiguration";
      if (
        plugin.userConfig &&
        Object.entries(plugin.userConfig).some(([key, option]) => {
          const value = plugin.configuredOptions?.[key] ?? option.default;
          return option.required === true && (value === undefined || value === "");
        })
      ) {
        return "needsConfiguration";
      }
      return status;
    },
    async readSkipped() {
      const skipped = new Map<string, string | undefined>();
      const messages =
        (await server.deps.sessionStore?.messages({ sessionID: sessionId as SessionId })) ?? [];
      for (const message of messages)
        for (const part of message.parts) {
          if (
            part.type !== "tool" ||
            part.tool !== "SuggestPluginInstall" ||
            part.state.status !== "completed"
          )
            continue;
          try {
            const result = SuggestPluginInstallOutputSchema.safeParse(
              JSON.parse(part.state.output),
            );
            if (result.success && result.data.status === "skipped")
              // Quin 的消息信息没有上游的 anchor.turnId，退化为不记录轮次：
              // 「reconsider 只在新一轮生效」的收紧判定因此放宽，但绝不重复推荐同一条目。
              skipped.set(result.data.pluginId, undefined);
            else if (
              result.success &&
              ["installed", "enabled", "alreadyAvailable"].includes(result.data.status)
            )
              skipped.delete(result.data.pluginId);
          } catch {
            /* 历史工具输出可非 JSON；不可从任意正文推导安装意图。 */
          }
        }
      return skipped;
    },
  });
}
