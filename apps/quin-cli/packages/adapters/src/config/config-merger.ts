// Config Merger - Merge configs by priority

import type {
  HookEventName,
  HookMatcherConfig,
  PluginOptionValues,
  RuntimeConfigPatch,
} from "@quin/contracts";
import { ConfigScope, ConfigScopePriority } from "@quin/contracts";

type PluginOptions = Record<string, PluginOptionValues>;

/**
 * Config source with priority info
 */
interface PrioritizedConfig {
  config: RuntimeConfigPatch;
  scope: ConfigScope;
  priority: number;
}

/**
 * Merge multiple configs by scope priority
 * Lower priority = applied first, higher priority = applied last (overwrites)
 */
export function mergeConfigs(...configs: PrioritizedConfig[]): RuntimeConfigPatch {
  // Sort by priority (ascending)
  const sorted = [...configs].sort((a, b) => a.priority - b.priority);

  const result: RuntimeConfigPatch = {};

  for (const { config: inputConfig, scope } of sorted) {
    const config =
      scope === ConfigScope.Project && inputConfig.plugins
        ? (() => {
            // Marketplace 是 Host User inventory 的目录配置，不属于 Workspace 项目配置。
            // 保留 schema 兼容旧文件，但不能让项目层字段进入 merged RuntimeConfig/catalog。
            const projectPlugins = { ...inputConfig.plugins };
            delete projectPlugins.extraKnownMarketplaces;
            // FR-6.12：hook 执行授权**只能来自用户层**。项目配置来自身份不可信的工作区，
            // 若允许它写 trustedHookPlugins，克隆一个仓库就等于获得了"执行任意本地命令"的
            // 授权（仓库自带 .quin/config.json 即可），这条路径必须从源头剪掉。
            // 方向也一并剪掉：撤销同样不该由工作区替用户决定，那是用户层的动作。
            delete projectPlugins.trustedHookPlugins;
            // 插件选项的值可展开成解释器、命令或请求地址，仓库文件不能成为运行参数来源。
            // 项目级显式选项由用户私有存储提供（bootstrap 的 applyPluginSecrets 叠加）；
            // 这里再剪一次：即使调用方传进来的是未经 normalize 的旧快照，值也进不了合并结果。
            delete projectPlugins.options;
            return { ...inputConfig, plugins: projectPlugins };
          })()
        : inputConfig;
    const previousHooks = result.hooks;
    const previousPlugins = result.plugins;
    const previousSandbox = result.sandbox;
    // 修复原因：下面按路径展开 skillOverrides / commandOverrides 发生在 Object.assign 之后，
    // 那时 result.skillOverrides 已经是**本层**的值，用户层停用的 skill 会被项目层整体替换掉
    // （用户停用的 skill / command 因此「复活」）。开关必须按路径合并，所以先留下低优先级层的值。
    // 其余嵌套字段（permission、network、storage 等）同样被整体替换，但改动会改变权限与存储的
    // 生效规则，不在此处一并调整。
    const previousSkillOverrides = result.skillOverrides;
    const previousCommandOverrides = result.commandOverrides;
    Object.assign(result, config);

    // Deep merge nested objects
    if (config.modelStream) {
      result.modelStream = { ...result.modelStream, ...config.modelStream };
    }
    if (config.permission) {
      result.permission = { ...result.permission, ...config.permission };
    }
    if (config.sandbox?.presets || config.sandbox?.osEnabled !== undefined) {
      // 档位按**并集**合并：多加一个名字只会更严，所以高优先层（工作区、插件）写它
      // 也放宽不了用户的选择——这是"只能收紧"在配置层的落法，不依赖任何人自觉。
      //
      // OS 沙箱按 **OR** 合并（任一显式开启即为开）：它同样只会更严，且必须能被某一层打开
      // （用户全局开着、项目层不写就不会被关掉）。合法来源可被 CLI 参数/设置页显式关掉。
      const osEnabled =
        config.sandbox?.osEnabled === true || previousSandbox?.osEnabled === true ? true : undefined;
      result.sandbox = {
        presets: [
          ...new Set([...(previousSandbox?.presets ?? []), ...(config.sandbox?.presets ?? [])]),
        ],
        ...(osEnabled === undefined ? {} : { osEnabled }),
      };
    }
    if (config.storage) {
      result.storage = { ...result.storage, ...config.storage };
    }
    if (config.network) {
      result.network = { ...result.network, ...config.network };
    }
    if (config.features) {
      result.features = { ...result.features, ...config.features };
    }
    if (config.memory) {
      result.memory = { ...result.memory, ...config.memory };
    }
    if (config.mcp) {
      result.mcp = {
        ...result.mcp,
        ...config.mcp,
        servers: {
          ...result.mcp?.servers,
          ...config.mcp.servers,
        },
      };
    }
    if (config.plugins) {
      // Workspace Plugin 配置和 User Plugin 配置共用同一个 RuntimeConfig，不能让后一个
      // `plugins` 对象整体覆盖前一个来源；否则 Workspace 只声明一个插件时会丢掉 User
      // 的其它启用项和 options。enabledPlugins 按 pluginId、options 按 pluginId/option key
      // 合并，dirs 保留两层候选根目录，最终 resolver 再做去重和路径校验。
      result.plugins = {
        // Object.assign 已先把 result.plugins 指向当前高优先级层。若这里只展开
        // result.plugins，Workspace 仅写 options 时会把 User 层 dirs 整体丢掉，导致下一次
        // configure 连插件本身都无法发现。必须显式从 previousPlugins 开始构造。
        ...previousPlugins,
        ...config.plugins,
        ...(config.plugins.dirs
          ? {
              dirs: [...new Set([...(previousPlugins?.dirs ?? []), ...config.plugins.dirs])],
            }
          : {}),
        ...(config.plugins.enabledPlugins
          ? {
              enabledPlugins: {
                ...previousPlugins?.enabledPlugins,
                ...config.plugins.enabledPlugins,
              },
            }
          : {}),
        ...(config.plugins.extraKnownMarketplaces
          ? {
              extraKnownMarketplaces: {
                ...previousPlugins?.extraKnownMarketplaces,
                ...config.plugins.extraKnownMarketplaces,
              },
            }
          : {}),
        ...(config.plugins.options
          ? {
              options: mergePluginOptions(previousPlugins?.options, config.plugins.options),
            }
          : {}),
        // FR-6.12 的授权表同样按 pluginId 合并：workspace 授权一个插件不该丢掉 user 层
        // 已授权的其它插件；高优先级层的显式 false（撤销）覆盖低层的 true。
        ...(config.plugins.trustedHookPlugins
          ? {
              trustedHookPlugins: {
                ...previousPlugins?.trustedHookPlugins,
                ...config.plugins.trustedHookPlugins,
              },
            }
          : {}),
      };
    }
    if (config.skills) {
      result.skills = {
        ...result.skills,
        ...config.skills,
      };
    }
    if (config.skillOverrides) {
      result.skillOverrides = {
        ...previousSkillOverrides,
        ...config.skillOverrides,
      };
    }
    if (config.commandOverrides) {
      result.commandOverrides = {
        ...previousCommandOverrides,
        ...config.commandOverrides,
      };
    }
    if (config.logging) {
      result.logging = { ...result.logging, ...config.logging };
    }
    if (config.toolConcurrency) {
      result.toolConcurrency = { ...result.toolConcurrency, ...config.toolConcurrency };
    }
    if (config.modelAnomalyGuard) {
      result.modelAnomalyGuard = {
        ...result.modelAnomalyGuard,
        ...config.modelAnomalyGuard,
      };
    }
    if (config.hooks) {
      result.hooks = mergeHooksConfig(previousHooks, config.hooks);
    }
    if (config.ui) {
      result.ui = { ...result.ui, ...config.ui };
    }
  }

  return result;
}

function mergePluginOptions(
  current: PluginOptions | undefined,
  next: PluginOptions,
): PluginOptions {
  const merged: PluginOptions = { ...(current ?? {}) };
  for (const [pluginId, options] of Object.entries(next)) {
    merged[pluginId] = {
      ...(merged[pluginId] ?? {}),
      ...options,
    };
  }
  return merged;
}

function mergeHooksConfig(
  current: RuntimeConfigPatch["hooks"],
  next: NonNullable<RuntimeConfigPatch["hooks"]>,
): NonNullable<RuntimeConfigPatch["hooks"]> {
  const events: Partial<Record<HookEventName, HookMatcherConfig[]>> = {
    ...current?.events,
  };

  // project hooks 不能整体覆盖 user hooks，空的 project `enabled:false` 也不能
  // 关闭 user hooks。每个配置文件只控制自己的事件，因此仅在该来源启用时追加事件，
  // effective enabled 由任一已启用来源决定。
  if (next.enabled !== false) {
    for (const [eventName, matchers] of Object.entries(next.events ?? {}) as Array<
      [HookEventName, HookMatcherConfig[]]
    >) {
      if (!matchers) continue;
      events[eventName] = [...(events[eventName] ?? []), ...matchers];
    }
  }

  return {
    ...current,
    ...next,
    enabled: current?.enabled === true || next.enabled === true,
    events,
  };
}

/**
 * Get priority for a config scope
 */
export function getScopePriority(scope: ConfigScope): number {
  return ConfigScopePriority[scope];
}

/**
 * Create a prioritized config entry
 */
export function createPrioritizedConfig(
  config: RuntimeConfigPatch,
  scope: ConfigScope,
): PrioritizedConfig {
  return {
    config,
    scope,
    priority: getScopePriority(scope),
  };
}
