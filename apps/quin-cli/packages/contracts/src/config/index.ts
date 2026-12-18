// Config Port - Scoped configuration with change notification

import type { CollaborationMode } from "../interfaces/session.port.js";
import type { McpServerConfig } from "../interfaces/mcp.port.js";
import type { HooksRuntimeConfig, HooksRuntimeConfigPatch } from "../hooks/index.js";
import type { PluginConfig, PluginOptionValues } from "../plugins/index.js";
import type { ImageSafetySettings, UsageBudgetSettings, UsageRoutingSettings } from "@quin/shared";

// ============================================================
// Config Key Types
// ============================================================

export const ConfigKey = {
  ModelStreamIdleTimeout: "modelStream.idleTimeoutMs",

  // Permission
  PermissionMode: "permission.mode",
  PermissionAllowedTools: "permission.allowedTools",
  SandboxOsEnabled: "sandbox.osEnabled",
  SandboxPresets: "sandbox.presets",
  PermissionDisallowedTools: "permission.disallowedTools",
  PermissionAutoApproveHighRisk: "permission.autoApproveHighRisk",
  PermissionAllowMediumRiskInAuto: "permission.allowMediumRiskInAuto",

  // Storage
  StorageDir: "storage.dir",
  StorageSessionDbPath: "storage.sessionDbPath",

  // Network
  HttpProxy: "network.httpProxy",
  NoProxy: "network.noProxy",
  CaCertFile: "network.caCertFile",
  HttpTimeout: "network.timeout",

  // Features
  FeatureCompact: "features.compact",
  FeatureRewind: "features.rewind",
  FeatureSubagent: "features.subagent",
  FeatureMemory: "features.memory",
  FeatureSkill: "features.skill",
  FeatureMcp: "features.mcp",

  // Memory
  MemoryUse: "memory.use",

  // 称呼与身份（N7）：对象值，与 McpServers 同形
  Persona: "persona",
  /** 用量预算与告警（FR-10.6）：对象值，agent 用它决定"要不要在调用前拒绝"。 */
  UsageBudget: "usageBudget",
  /** 路由策略（FR-10.7）：能力链怎么排序。 */
  UsageRouting: "usageRouting",
  /** 本地生成内容过滤（FR-15.10）：开关 + 分类器地址 + 阈值。 */
  MediaImageSafety: "media.imageSafety",
  /** 选中的插件人设（FR-19.18）：存**引用**而不是正文，插件更新后能跟着变。 */
  OutputStyleRef: "outputStyleRef",

  // MCP
  McpServers: "mcp.servers",

  // Plugins
  PluginsEnabled: "plugins.enabled",
  PluginsDirs: "plugins.dirs",
  PluginsEnabledPlugins: "plugins.enabledPlugins",
  PluginsExtraKnownMarketplaces: "plugins.extraKnownMarketplaces",
  PluginsOptions: "plugins.options",
  PluginsSuppressedBuiltins: "plugins.suppressedBuiltins",
  PluginsTrustedHookPlugins: "plugins.trustedHookPlugins",

  // Skills
  SkillsEnabled: "skills.enabled",
  SkillsIncludeInstructions: "skills.includeInstructions",
  SkillsMetadataBudget: "skills.metadataBudget",
  SkillsRoots: "skills.roots",

  // Skill / Command 可用性覆盖（按 SKILL.md / 命令 .md 的绝对路径过滤）
  SkillOverrides: "skill",
  CommandOverrides: "command",

  // Logging
  LogLevel: "logging.level",
  LogFormat: "logging.format",

  // Tool Concurrency
  ToolConcurrencyMax: "toolConcurrency.maxConcurrency",

  // Model anomaly guards
  ModelAnomalyGuard: "modelAnomalyGuard",

  // Hooks
  Hooks: "hooks",

  // UI
  UiLocale: "ui.locale",
  UiTheme: "ui.theme",
} as const;

export type ConfigKey = (typeof ConfigKey)[keyof typeof ConfigKey];

// ============================================================
// Config Value Types
// ============================================================

export type ConfigValue<K extends ConfigKey> = K extends "modelStream.idleTimeoutMs"
  ? number
  : K extends "permission.mode"
    ? CollaborationMode
    : K extends "permission.allowedTools" | "permission.disallowedTools"
      ? string[]
      : K extends "permission.autoApproveHighRisk" | "permission.allowMediumRiskInAuto"
        ? boolean
        : K extends "sandbox.osEnabled"
          ? boolean
        : K extends "sandbox.presets"
          ? string[]
        : K extends
              | "storage.dir"
              | "storage.sessionDbPath"
              | "network.httpProxy"
              | "network.noProxy"
              | "network.caCertFile"
          ? string | undefined
          : K extends "network.timeout"
            ? number
            : K extends
                  | "features.compact"
                  | "features.rewind"
                  | "features.subagent"
                  | "features.memory"
                  | "features.skill"
                  | "features.mcp"
                  | "skills.enabled"
                  | "skills.includeInstructions"
              ? boolean
              : K extends "memory.use"
                ? boolean
                : K extends "skills.metadataBudget"
                  ? number
                  : K extends "skills.roots"
                    ? string[]
                    : K extends "skill" | "command"
                      ? Record<string, SkillCommandOverride>
                      : K extends "mcp.servers"
                        ? Record<string, McpServerConfig>
                        : K extends "outputStyleRef"
                          ? string
                          : K extends "persona"
                            ? RuntimeConfig["persona"]
                            : K extends "usageBudget"
                              ? RuntimeConfig["usageBudget"]
                              : K extends "usageRouting"
                                ? RuntimeConfig["usageRouting"]
                                : K extends "media.imageSafety"
                                  ? RuntimeConfig["media"]["imageSafety"]
                                : K extends "plugins.enabled"
                                  ? boolean
                                  : K extends "plugins.dirs"
                                    ? string[]
                                    : K extends "plugins.enabledPlugins"
                                      ? Record<string, boolean>
                                      : K extends "plugins.extraKnownMarketplaces"
                                        ? PluginConfig["extraKnownMarketplaces"]
                                        : K extends "plugins.options"
                                          ? Record<string, PluginOptionValues>
                                          : K extends "plugins.suppressedBuiltins"
                                            ? string[]
                                            : K extends "plugins.trustedHookPlugins"
                                              ? Record<string, boolean>
                                            : K extends "logging.level"
                                              ? "debug" | "info" | "warn" | "error"
                                              : K extends "logging.format"
                                                ? "text" | "json"
                                                : K extends "toolConcurrency.maxConcurrency"
                                                  ? number
                                                  : K extends "modelAnomalyGuard"
                                                    ? ModelAnomalyGuardConfig
                                                    : K extends "hooks"
                                                      ? HooksRuntimeConfig
                                                      : K extends "ui.locale"
                                                        ? UiLocale
                                                        : K extends "ui.theme"
                                                          ? UiThemePreference
                                                          : unknown;

// ============================================================
// Config Scope
// ============================================================

export const ConfigScope = {
  System: "system",
  User: "user",
  Project: "project",
  Session: "session",
  Env: "env",
  Cli: "cli",
} as const;

export type ConfigScope = (typeof ConfigScope)[keyof typeof ConfigScope];

export const ConfigScopePriority: Record<ConfigScope, number> = {
  [ConfigScope.System]: 0,
  [ConfigScope.User]: 10,
  [ConfigScope.Project]: 20,
  [ConfigScope.Session]: 30,
  [ConfigScope.Env]: 40,
  [ConfigScope.Cli]: 50,
};

// ============================================================
// Config Source
// ============================================================

export interface ConfigSource {
  scope: ConfigScope;
  key: ConfigKey;
  value: unknown;
  path?: string; // For file-based configs, the file path
}

// ============================================================
// Skill / Command 可用性覆盖
// ============================================================

// 按绝对路径覆盖单个 skill / 命令是否可用。未列出的条目默认可用，
// 只有显式 enable:false 才会在发现阶段被过滤掉。
export interface SkillCommandOverride {
  enable?: boolean;
}

// ============================================================
// Runtime Config
// ============================================================

export interface RuntimeConfig {
  modelStream: ModelStreamConfig;
  permission: {
    mode: CollaborationMode;
    allowedTools: string[];
    disallowedTools: string[];
    autoApproveHighRisk: boolean;
    allowMediumRiskInAuto: boolean;
  };
  /**
   * 沙箱档位（FR-6.5）。存**预设名列表**，按并集取严（`resolveSandboxProfile`）。
   * 缺省 `["workspace-write", "network-deny"]` 就是 PRD 的默认档；用户想更严时加名字，
   * 而加名字永远只会更严——所以工作区/插件写这个字段也不会放宽用户的选择。
   */
  sandbox: {
    /** OS 级沙箱：会话在沙箱工作副本里干活（FR-6.2）。 */
    osEnabled: boolean;
    presets: string[];
  };
  storage: {
    dir: string;
    sessionDbPath: string;
  };
  network: {
    httpProxy?: string;
    noProxy?: string;
    caCertFile?: string;
    timeout: number;
  };
  features: {
    compact: boolean;
    rewind: boolean;
    subagent: boolean;
    memory: boolean;
    skill: boolean;
    mcp: boolean;
  };
  memory: {
    use: boolean;
  };
  /**
   * 选中的插件人设（FR-19.18）：`<pluginId>:<名字>`。
   *
   * 存引用而不是正文：插件更新人设后仍能生效，也避免同一段提示词在配置里存第二份。
   * 引用的解析由装配层做（`resolveAppRuntimeConfig`），那里才拿得到插件的加载结果。
   */
  outputStyleRef?: string;
  /** 称呼与身份（N7）：用户本人级别，不属于某个工作区。缺席即不注入 persona 段。 */
  persona: {
    assistantName?: string;
    userName?: string;
    tone?: "concise" | "formal" | "neutral" | "playful" | "warm";
    autonomy?: "act-first" | "ask-first" | "balanced";
  };
  /**
   * 用量预算与告警（FR-10.6）：由设置同步进来，agent 在**开启新轮次前**判定是否该拒绝。
   *
   * 缺省空对象 = 没设预算（不是"预算为 0"）；判定口径在 `@quin/shared` 的 usage-budget，
   * 这里只承载数据，避免两处各有一份"什么叫超限"。
   */
  usageBudget: UsageBudgetSettings;
  /**
   * 路由策略（FR-10.7）：能力链按什么排序。
   * 缺省 `local-first`（FR-10.9 的本地优先默认）。
   */
  usageRouting: UsageRoutingSettings;
  /**
   * 本地生成内容过滤（FR-15.10）：本地出图不经过上游审核，这是本机兜底。
   * `enabled` 为 false（或整段缺席）时端口完全不做判定。
   */
  media: {
    imageSafety: ImageSafetySettings;
  };
  mcp: {
    servers: Record<string, McpServerConfig>;
  };
  plugins: PluginConfig;
  skills: {
    enabled: boolean;
    includeInstructions: boolean;
    metadataBudget: number;
    roots: string[];
    [skillPath: string]: boolean | number | string[] | { enable?: boolean };
  };
  // key 为 SKILL.md 绝对路径，value.enable=false 表示禁用该 skill
  skillOverrides: Record<string, SkillCommandOverride>;
  // key 为命令 .md 绝对路径，value.enable=false 表示禁用该命令
  commandOverrides: Record<string, SkillCommandOverride>;
  logging: {
    level: "debug" | "info" | "warn" | "error";
    format: "text" | "json";
  };
  toolConcurrency: ToolConcurrencyConfig;
  modelAnomalyGuard: ModelAnomalyGuardConfig;
  hooks: HooksRuntimeConfig;
  ui: {
    locale: UiLocale;
    theme: UiThemePreference;
  };
}

export interface RuntimeConfigPatch {
  modelStream?: Partial<ModelStreamConfig>;
  permission?: Partial<RuntimeConfig["permission"]>;
  /** 沙箱档位（FR-6.5）；合并语义是**并集**（只能更严）。 */
  sandbox?: Partial<RuntimeConfig["sandbox"]>;
  storage?: Partial<RuntimeConfig["storage"]>;
  network?: Partial<RuntimeConfig["network"]>;
  features?: Partial<RuntimeConfig["features"]>;
  memory?: Partial<RuntimeConfig["memory"]>;
  persona?: Partial<RuntimeConfig["persona"]>;
  /** 用量预算与告警（FR-10.6）；空对象等于清空预算。 */
  usageBudget?: RuntimeConfig["usageBudget"];
  /** 路由策略（FR-10.7）；缺省 local-first。 */
  usageRouting?: RuntimeConfig["usageRouting"];
  media?: Partial<RuntimeConfig["media"]>;
  /** 选中的插件人设引用（`<pluginId>:<名字>`）；空等于"跟随身份文件"。 */
  outputStyleRef?: string;
  mcp?: Partial<RuntimeConfig["mcp"]>;
  plugins?: Partial<RuntimeConfig["plugins"]>;
  skills?: Partial<RuntimeConfig["skills"]>;
  skillOverrides?: RuntimeConfig["skillOverrides"];
  commandOverrides?: RuntimeConfig["commandOverrides"];
  logging?: Partial<RuntimeConfig["logging"]>;
  toolConcurrency?: Partial<RuntimeConfig["toolConcurrency"]>;
  modelAnomalyGuard?: Partial<RuntimeConfig["modelAnomalyGuard"]>;
  hooks?: HooksRuntimeConfigPatch;
  ui?: Partial<RuntimeConfig["ui"]>;
}

export type SupportedLocale = "en-US" | "zh-CN";
export type UiLocale = SupportedLocale | "auto";
export type UiThemeMode = "dark" | "light";
export type UiThemePreference = UiThemeMode | "auto";

export const DEFAULT_MODEL_STREAM_IDLE_TIMEOUT_MS = 600_000;

export interface ModelStreamConfig {
  idleTimeoutMs: number;
}

export const DefaultRuntimeConfig: RuntimeConfig = {
  modelStream: {
    idleTimeoutMs: DEFAULT_MODEL_STREAM_IDLE_TIMEOUT_MS,
  },
  permission: {
    mode: "build",
    allowedTools: [],
    disallowedTools: [],
    autoApproveHighRisk: false,
    allowMediumRiskInAuto: false,
  },
  sandbox: {
    // OS 级沙箱默认关闭：它是"换一个工作区"的开关，不该由默认值替用户决定（FR-6.2）。
    osEnabled: false,
    presets: ["workspace-write", "network-deny"],
  },
  storage: {
    dir: "~/.quin",
    sessionDbPath: "~/.quin/cli/db/db.sqlite",
  },
  network: {
    timeout: 180000,
  },
  features: {
    compact: true,
    rewind: true,
    subagent: true,
    memory: true,
    skill: true,
    mcp: true,
  },
  memory: {
    use: true,
  },
  // 称呼与身份（N7）：默认不配——没有称呼也不该编一个。
  persona: {},
  // 用量预算（FR-10.6）：默认不设——不设预算不是"预算为 0"。
  usageBudget: {},
  // 路由策略（FR-10.7）：默认本地优先（FR-10.9），与本次改动前的行为一致。
  usageRouting: { strategy: "local-first" },
  // 默认关闭：本地兜底不该在用户没要求时改变出图行为。
  media: { imageSafety: { enabled: false } },
  mcp: {
    servers: {},
  },
  plugins: {
    dirs: [],
    enabled: true,
    enabledPlugins: {},
    extraKnownMarketplaces: {},
    options: {},
    suppressedBuiltins: [],
    // 空表 = 没有任何显式授权；第三方插件的 hook 默认不执行（FR-6.12，见 decidePluginHookTrust）。
    trustedHookPlugins: {},
  },
  skills: {
    enabled: true,
    includeInstructions: true,
    metadataBudget: 20_000,
    roots: [],
  },
  skillOverrides: {},
  commandOverrides: {},
  logging: {
    level: "info",
    format: "text",
  },
  toolConcurrency: {
    maxConcurrency: 10,
  },
  modelAnomalyGuard: {
    maxBudgetWarningsPerTurn: 3,
    repeatedToolCallWarningThreshold: 3,
    repeatedToolResultWarningThreshold: 2,
    repetitionLoopMaxResends: 2,
  },
  hooks: {
    enabled: false,
    events: {},
    maxOutputBytes: 32768,
    timeoutMs: 60000,
  },
  ui: {
    locale: "en-US",
    theme: "auto",
  },
};

// ============================================================
// Tool Concurrency Config
// ============================================================

export interface ToolConcurrencyConfig {
  maxConcurrency: number;
}

export interface ModelAnomalyGuardConfig {
  toolCallWarningThreshold?: number;
  repeatedToolCallWarningThreshold: number;
  maxBudgetWarningsPerTurn: number;
  /**
   * 相同调用在最近 10 个工具批次内拿到相同结果、累计达到该次数时提醒模型；0 关闭。
   * 缺省按 2（第一次重复）处理。见 docs/design/v2/loop/model-anomaly-fallbacks.md §4.3。
   */
  repeatedToolResultWarningThreshold?: number;
  /**
   * 单轮回复陷入重复循环时，同一模型请求最多中断并原样重发的次数；0 关闭检测。
   * 缺省按 2 处理。见 docs/design/v2/loop/model-anomaly-fallbacks.md §5。
   */
  repetitionLoopMaxResends?: number;
}

// ============================================================
// Config Port Interface
// ============================================================

export interface Unsubscribe {
  (): void;
}

export interface ConfigObserver {
  subscribe<K extends ConfigKey>(
    key: K,
    handler: (value: ConfigValue<K>, prev: ConfigValue<K>) => void,
  ): Unsubscribe;
  subscribeAll(handler: (key: ConfigKey, value: unknown, prev: unknown) => void): Unsubscribe;
}

export interface ConfigPort {
  // Get configuration value
  get<K extends ConfigKey>(key: K): ConfigValue<K>;
  getAll(): RuntimeConfig;

  // Check if key exists
  has(key: ConfigKey): boolean;

  // Set configuration value (runtime only, not persisted by default)
  set<K extends ConfigKey>(key: K, value: ConfigValue<K>): void;

  // Get observer for scoped subscriptions
  observe(): ConfigObserver;

  // Get all sources for a key (for debugging/audit)
  getSources(key: ConfigKey): ConfigSource[];

  // Merge additional config (e.g., from file/env)
  merge(config: RuntimeConfigPatch, scope: ConfigScope): void;
}
