import type {
  ModelSelection,
  QuinAgentMcpServer,
  QuinAutomationScheduleRule,
  QuinMcpListMode,
} from "@quin/shared";
import type { McpAppsAppToolCallResult, McpAppsAppToolDescriptor } from "@quin/shared/mcp-apps";

export interface QuinAgentWorkspaceTarget {
  workspacePath: string;
  workspaceIdentity?: string;
  /** 远程 workspace 的运行时会话身份；只用于隔离/路由，不能替代 workspacePath。 */
  remoteSessionId?: string;
}

export interface QuinAgentPluginViewParams extends QuinAgentWorkspaceTarget {
  configScope?: "user" | "workspace";
}

export interface QuinAgentListMcpServerStatusesParams extends QuinAgentWorkspaceTarget {
  mcpServers?: QuinAgentMcpServer[];
  mode?: QuinMcpListMode;
}

export interface QuinAgentAddPluginMarketplaceParams extends QuinAgentWorkspaceTarget {
  dryRun?: boolean;
  operationId?: string;
  source: string;
}

export interface QuinAgentRemovePluginMarketplaceParams extends QuinAgentWorkspaceTarget {
  marketplace: string;
}

export interface QuinAgentUpdatePluginMarketplaceParams extends QuinAgentWorkspaceTarget {
  marketplace?: string;
  operationId?: string;
}

export interface QuinAgentInstallPluginParams extends QuinAgentWorkspaceTarget {
  dryRun?: boolean;
  marketplace: string;
  operationId?: string;
  pluginName: string;
  scope?: "user" | "workspace";
}

export interface QuinAgentCancelPluginOperationParams {
  operationId: string;
}

export interface QuinAgentUninstallPluginParams extends QuinAgentWorkspaceTarget {
  marketplace?: string;
  pluginId?: string;
  pluginName?: string;
  removeCache?: boolean;
}

export interface QuinAgentUpdatePluginParams extends QuinAgentWorkspaceTarget {
  pluginId?: string;
  marketplace?: string;
}

export interface QuinAgentRestoreBuiltinPluginParams extends QuinAgentWorkspaceTarget {
  pluginId: string;
}

export interface QuinAgentConfigurePluginParams extends QuinAgentWorkspaceTarget {
  clearOptionKeys?: string[];
  dryRun?: boolean;
  options: Record<string, unknown>;
  pluginId: string;
  scope?: "user" | "workspace";
}

export interface QuinAgentResetPluginConfigParams extends QuinAgentWorkspaceTarget {
  pluginId: string;
  scope?: "user" | "workspace";
}

export interface QuinAgentValidatePluginParams extends QuinAgentWorkspaceTarget {
  marketplace?: string;
  pluginName?: string;
  source?: string;
}

export interface QuinAgentDescribePluginParams extends QuinAgentWorkspaceTarget {
  marketplace: string;
  pluginName: string;
}

export interface QuinAgentSetPluginEnabledParams extends QuinAgentWorkspaceTarget {
  enabled: boolean;
  operationId?: string;
  pluginId: string;
  scope?: "user" | "workspace";
}

/**
 * 插件 hook 授权（FR-6.12）。**没有 scope**：授权只写用户配置——项目配置随仓库分发，
 * 允许项目层授权会让"克隆一个仓库"等于"获得执行任意本地命令的授权"。
 */
export interface QuinAgentSetPluginHookTrustParams extends QuinAgentWorkspaceTarget {
  operationId?: string;
  pluginId: string;
  trusted: boolean;
}

/**
 * 信任 / 撤销项目 `.quin` 里 `plugins.dirs` 声明的目录插件（规格：项目目录插件信任）。
 *
 * `declarationDigest` 必须原样回传 `plugins/list` 给出的那份：CLI 在文件锁内按磁盘当前内容
 * 重算摘要，不一致就拒绝（`workspace_plugin_declaration_changed`），避免「批准 A、执行 B」。
 * 只写目标 Host 的用户域记录，对之后新建的会话生效。
 */
export interface QuinAgentSetWorkspacePluginTrustParams extends QuinAgentWorkspaceTarget {
  pluginRoot: string;
  declarationDigest: string;
  trusted: boolean;
}

// Plugin 对话引用 catalog：
// 带 sessionId → session-owned 冻结 catalog（必须路由到持有该 session 的 workspace client）；
// 不带 → workspace 当前 catalog（新建草稿 Picker）。
export interface QuinAgentPluginReferenceCatalogParams extends QuinAgentWorkspaceTarget {
  sessionId?: string;
}

// Composer Skill catalog：与 Plugin 引用相同，以 sessionId 区分 workspace 当前目录和
// resident Session runtime 快照；不参与 Settings 管理目录。
export interface QuinAgentSkillReferenceCatalogParams extends QuinAgentWorkspaceTarget {
  sessionId?: string;
}

/** 插件 UI：UI 发起的 `ui://` 资源读取。 */
export interface QuinAgentReadMcpResourceParams extends QuinAgentWorkspaceTarget {
  instance: import("@quin/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  uri: string;
}

/** 插件 UI 页面发起的 `resources/read`；参数与 readMcpResource 同形，结果受 8 MiB 与 mimeType 白名单约束。 */
export type QuinAgentReadMcpResourceForUiParams = QuinAgentReadMcpResourceParams;

/** 插件 UI：UI 回调本插件工具；不进审批流，归属由 agent 侧 catalog fail closed。 */
export interface QuinAgentCallMcpToolForUiParams extends QuinAgentWorkspaceTarget {
  instance: import("@quin/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  toolName: string;
  arguments?: Record<string, unknown>;
  /** 宿主生成的调用 id，配合 cancelMcpToolCallForUi。 */
  callId: string;
}
/** 插件 UI 页面发起的 resources/list、resources/templates/list、subscribe、unsubscribe。 */
export interface QuinAgentListMcpResourcesForUiParams extends QuinAgentWorkspaceTarget {
  instance: import("@quin/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  cursor?: string;
}
/** App-Provided Tools：实例身份 = 会话 + 沙箱作用域 + 代际。 */
export interface QuinAgentAppToolInstanceForUiParams extends QuinAgentWorkspaceTarget {
  instance: import("@quin/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  scopeId: string;
  generation: number;
}
export interface QuinAgentRegisterAppToolsForUiParams extends QuinAgentAppToolInstanceForUiParams {
  tools: McpAppsAppToolDescriptor[];
}
export interface QuinAgentAppToolCallForUiParams extends QuinAgentAppToolInstanceForUiParams {
  callId: string;
}
export interface QuinAgentResolveAppToolCallForUiParams extends QuinAgentAppToolCallForUiParams {
  result?: McpAppsAppToolCallResult;
  error?: { message: string };
}
export interface QuinAgentMcpResourceSubscriptionForUiParams extends QuinAgentWorkspaceTarget {
  instance: import("@quin/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  scopeId: string;
  generation: number;
  uri: string;
}
export interface QuinAgentCancelMcpToolCallForUiParams extends QuinAgentWorkspaceTarget {
  instance: import("@quin/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  callId: string;
}
export interface QuinAgentResolveSuggestedPluginReferenceParams extends QuinAgentWorkspaceTarget {
  stableId: string;
  operationId: string;
  clientMode: "desktop-continuous" | "web-remote-replayable";
  deliveryKind: "desktop-continuous" | "web-remote-replayable";
}

// ---- 定时任务(automation)管理参数 ----

export interface QuinAgentCreateAutomationParams extends QuinAgentWorkspaceTarget {
  title: string;
  cronExpr: string;
  relativeDelayMinutes?: number;
  prompt: string;
  modelSelection?: ModelSelection;
  mode?: string;
  recurring?: boolean;
  maxRuns?: number;
  endAt?: number;
  scheduleRule?: QuinAutomationScheduleRule;
}

export interface QuinAgentUpdateAutomationParams extends QuinAgentWorkspaceTarget {
  automationId: string;
  title?: string;
  cronExpr?: string;
  prompt?: string;
  modelSelection?: ModelSelection | null;
  mode?: string | null;
  recurring?: boolean;
  maxRuns?: number | null;
  endAt?: number | null;
  scheduleRule?: QuinAutomationScheduleRule | null;
  scheduleEditedByUser?: boolean;
}

export interface QuinAgentAutomationIdParams extends QuinAgentWorkspaceTarget {
  automationId: string;
}

export interface QuinAgentSetAutomationEnabledParams extends QuinAgentWorkspaceTarget {
  automationId: string;
  enabled: boolean;
}

export interface QuinAgentDeleteAutomationRunParams extends QuinAgentWorkspaceTarget {
  runId: string;
}
