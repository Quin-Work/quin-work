import type {
  ModelSelection,
  LuanAgentMcpServer,
  LuanAutomationScheduleRule,
  LuanMcpListMode,
} from "@luan/shared";
import type { McpAppsAppToolCallResult, McpAppsAppToolDescriptor } from "@luan/shared/mcp-apps";

export interface LuanAgentWorkspaceTarget {
  workspacePath: string;
  workspaceIdentity?: string;
  /** 远程 workspace 的运行时会话身份；只用于隔离/路由，不能替代 workspacePath。 */
  remoteSessionId?: string;
}

export interface LuanAgentPluginViewParams extends LuanAgentWorkspaceTarget {
  configScope?: "user" | "workspace";
}

export interface LuanAgentListMcpServerStatusesParams extends LuanAgentWorkspaceTarget {
  mcpServers?: LuanAgentMcpServer[];
  mode?: LuanMcpListMode;
}

export interface LuanAgentAddPluginMarketplaceParams extends LuanAgentWorkspaceTarget {
  dryRun?: boolean;
  operationId?: string;
  source: string;
}

export interface LuanAgentRemovePluginMarketplaceParams extends LuanAgentWorkspaceTarget {
  marketplace: string;
}

export interface LuanAgentUpdatePluginMarketplaceParams extends LuanAgentWorkspaceTarget {
  marketplace?: string;
  operationId?: string;
}

export interface LuanAgentInstallPluginParams extends LuanAgentWorkspaceTarget {
  dryRun?: boolean;
  marketplace: string;
  operationId?: string;
  pluginName: string;
  scope?: "user" | "workspace";
}

export interface LuanAgentCancelPluginOperationParams {
  operationId: string;
}

export interface LuanAgentUninstallPluginParams extends LuanAgentWorkspaceTarget {
  marketplace?: string;
  pluginId?: string;
  pluginName?: string;
  removeCache?: boolean;
}

export interface LuanAgentUpdatePluginParams extends LuanAgentWorkspaceTarget {
  pluginId?: string;
  marketplace?: string;
}

export interface LuanAgentRestoreBuiltinPluginParams extends LuanAgentWorkspaceTarget {
  pluginId: string;
}

export interface LuanAgentConfigurePluginParams extends LuanAgentWorkspaceTarget {
  clearOptionKeys?: string[];
  dryRun?: boolean;
  options: Record<string, unknown>;
  pluginId: string;
  scope?: "user" | "workspace";
}

export interface LuanAgentResetPluginConfigParams extends LuanAgentWorkspaceTarget {
  pluginId: string;
  scope?: "user" | "workspace";
}

export interface LuanAgentValidatePluginParams extends LuanAgentWorkspaceTarget {
  marketplace?: string;
  pluginName?: string;
  source?: string;
}

export interface LuanAgentDescribePluginParams extends LuanAgentWorkspaceTarget {
  marketplace: string;
  pluginName: string;
}

export interface LuanAgentSetPluginEnabledParams extends LuanAgentWorkspaceTarget {
  enabled: boolean;
  operationId?: string;
  pluginId: string;
  scope?: "user" | "workspace";
}

/**
 * 插件 hook 授权（FR-6.12）。**没有 scope**：授权只写用户配置——项目配置随仓库分发，
 * 允许项目层授权会让"克隆一个仓库"等于"获得执行任意本地命令的授权"。
 */
export interface LuanAgentSetPluginHookTrustParams extends LuanAgentWorkspaceTarget {
  operationId?: string;
  pluginId: string;
  trusted: boolean;
}

// Plugin 对话引用 catalog：
// 带 sessionId → session-owned 冻结 catalog（必须路由到持有该 session 的 workspace client）；
// 不带 → workspace 当前 catalog（新建草稿 Picker）。
export interface LuanAgentPluginReferenceCatalogParams extends LuanAgentWorkspaceTarget {
  sessionId?: string;
}

// Composer Skill catalog：与 Plugin 引用相同，以 sessionId 区分 workspace 当前目录和
// resident Session runtime 快照；不参与 Settings 管理目录。
export interface LuanAgentSkillReferenceCatalogParams extends LuanAgentWorkspaceTarget {
  sessionId?: string;
}

/** 插件 UI：UI 发起的 `ui://` 资源读取。 */
export interface LuanAgentReadMcpResourceParams extends LuanAgentWorkspaceTarget {
  instance: import("@luan/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  uri: string;
}

/** 插件 UI 页面发起的 `resources/read`；参数与 readMcpResource 同形，结果受 8 MiB 与 mimeType 白名单约束。 */
export type LuanAgentReadMcpResourceForUiParams = LuanAgentReadMcpResourceParams;

/** 插件 UI：UI 回调本插件工具；不进审批流，归属由 agent 侧 catalog fail closed。 */
export interface LuanAgentCallMcpToolForUiParams extends LuanAgentWorkspaceTarget {
  instance: import("@luan/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  toolName: string;
  arguments?: Record<string, unknown>;
  /** 宿主生成的调用 id，配合 cancelMcpToolCallForUi。 */
  callId: string;
}
/** 插件 UI 页面发起的 resources/list、resources/templates/list、subscribe、unsubscribe。 */
export interface LuanAgentListMcpResourcesForUiParams extends LuanAgentWorkspaceTarget {
  instance: import("@luan/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  cursor?: string;
}
/** App-Provided Tools：实例身份 = 会话 + 沙箱作用域 + 代际。 */
export interface LuanAgentAppToolInstanceForUiParams extends LuanAgentWorkspaceTarget {
  instance: import("@luan/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  scopeId: string;
  generation: number;
}
export interface LuanAgentRegisterAppToolsForUiParams extends LuanAgentAppToolInstanceForUiParams {
  tools: McpAppsAppToolDescriptor[];
}
export interface LuanAgentAppToolCallForUiParams extends LuanAgentAppToolInstanceForUiParams {
  callId: string;
}
export interface LuanAgentResolveAppToolCallForUiParams extends LuanAgentAppToolCallForUiParams {
  result?: McpAppsAppToolCallResult;
  error?: { message: string };
}
export interface LuanAgentMcpResourceSubscriptionForUiParams extends LuanAgentWorkspaceTarget {
  instance: import("@luan/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  scopeId: string;
  generation: number;
  uri: string;
}
export interface LuanAgentCancelMcpToolCallForUiParams extends LuanAgentWorkspaceTarget {
  instance: import("@luan/shared/mcp-apps").McpAppInstance;
  sessionId: string;
  pluginId: string;
  serverName: string;
  callId: string;
}
export interface LuanAgentResolveSuggestedPluginReferenceParams extends LuanAgentWorkspaceTarget {
  stableId: string;
  operationId: string;
  clientMode: "desktop-continuous" | "web-remote-replayable";
  deliveryKind: "desktop-continuous" | "web-remote-replayable";
}

// ---- 定时任务(automation)管理参数 ----

export interface LuanAgentCreateAutomationParams extends LuanAgentWorkspaceTarget {
  title: string;
  cronExpr: string;
  relativeDelayMinutes?: number;
  prompt: string;
  modelSelection?: ModelSelection;
  mode?: string;
  recurring?: boolean;
  maxRuns?: number;
  endAt?: number;
  scheduleRule?: LuanAutomationScheduleRule;
}

export interface LuanAgentUpdateAutomationParams extends LuanAgentWorkspaceTarget {
  automationId: string;
  title?: string;
  cronExpr?: string;
  prompt?: string;
  modelSelection?: ModelSelection | null;
  mode?: string | null;
  recurring?: boolean;
  maxRuns?: number | null;
  endAt?: number | null;
  scheduleRule?: LuanAutomationScheduleRule | null;
  scheduleEditedByUser?: boolean;
}

export interface LuanAgentAutomationIdParams extends LuanAgentWorkspaceTarget {
  automationId: string;
}

export interface LuanAgentSetAutomationEnabledParams extends LuanAgentWorkspaceTarget {
  automationId: string;
  enabled: boolean;
}

export interface LuanAgentDeleteAutomationRunParams extends LuanAgentWorkspaceTarget {
  runId: string;
}
