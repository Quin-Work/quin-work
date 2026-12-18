import type {
  BackgroundBashOutputResult,
  SessionDebugSnapshot,
  QuinSessionContentProfile,
  AppUsageCostExportRequest,
  AppUsageCostExportResult,
  AppUsageCostRecostRequest,
  AppUsageCostRecostResult,
  AppUsageRange,
  AppUsageSnapshot,
  QuinTaskTokenUsageResult,
  DynamicWorkflowMode,
} from "@quin/shared";
import type {
  ContextComposition,
  ContextCompositionChangedEvent,
  ModelRequestMetricsFact,
  V4UsageSessionDetailResult,
} from "@quin/shared/quin-protocol-v4";
import type { QuinAgentContextCompositionParams } from "./contextCompositionClient.js";
import type {
  QuinAgentPluginMentionItemsParams,
  QuinAgentPluginMentionItemsResult,
} from "./pluginHostQueriesClient.js";
/* eslint-disable max-lines -- Quin Work agent service 接口集中声明 protocol/session/workspace 方法，拆分会增加 service descriptor 迁移成本。 */
import type { Event, IDisposable } from "@quin/rpc";
import { ServiceChannels } from "@quin/shared";
import type { QuinAutomation, QuinAutomationRun } from "@quin/shared";
import type {
  QuinStorageStartupState,
  QuinDeliveryKind,
  QuinAgentMcpServer,
  QuinBackgroundTurnAttribution,
  TraceId,
  QuinSessionCompactResult,
  QuinSessionGoalAction,
  QuinSessionGoalResult,
  QuinMessageWithParts,
  ModelSelection,
  QuinSessionImportHistory,
  QuinPermissionRequestParams,
  QuinProcessChildProcess,
  QuinMcpListResult,
  QuinPluginsListResult,
  QuinPluginsOverviewResult,
  QuinPluginsMarketplaceMutationResult,
  QuinPluginsInstallResult,
  QuinPluginsReferenceCatalogResult,
  QuinSkillsReferenceCatalogResult,
  QuinMcpReadResourceResult,
  QuinMcpUiCallToolResult,
  QuinMcpUiCancelCallResult,
  QuinMcpUiReadResourceResult,
  QuinMcpUiListResourcesResult,
  QuinMcpUiAppToolAcceptedResult,
  QuinMcpUiRegisterAppToolsResult,
  QuinMcpUiUnregisterAppToolsResult,
  QuinMcpUiListResourceTemplatesResult,
  QuinPluginsListUiSurfacesResult,
  QuinWorkflowsDeleteResult,
  QuinWorkflowsForRunResult,
  QuinWorkflowsGetResult,
  QuinWorkflowsListResult,
  QuinWorkflowsMoveResult,
  QuinWorkflowsRunsResult,
  QuinWorkflowsSaveResult,
  QuinWorkflowsUpdateMetaResult,
  QuinPluginsUninstallResult,
  QuinPluginsRestoreBuiltinResult,
  QuinPluginsConfigureResult,
  QuinPluginsDescribeResult,
  QuinPluginsValidateResult,
  QuinPluginsSetEnabledResult,
  QuinPluginsSetHookTrustResult,
  QuinPluginsWorkspaceTrustResult,
  QuinPluginsCancelOperationResult,
  QuinPluginOperationProgressNotification,
  QuinProviderRuntimeHeadersRequestParams,
  QuinProviderRuntimeHeadersCancelled,
  QuinProviderTestModelConnectivityParams,
  QuinProviderDiscoverModelsResult,
  QuinProviderTestModelConnectivityResult,
  QuinUserInputRequestParams,
  QuinUserInputResponse,
  QuinSessionEvent,
  QuinSessionInfo,
  QuinSessionMode,
  QuinSessionPersistence,
  QuinSessionSendResult,
  QuinSessionRequestRuntimePreferencesParams,
  QuinSessionRuntimePreferencesResult,
  QuinSessionStateSnapshot,
  QuinSessionSubagentsResult,
  QuinStateUpdatedNotification,
  QuinTaskClientMode,
  QuinBrowserAmbientContext,
  QuinWorkspacePresentation,
  QuinWorkspaceGenerateTextResult,
  QuinWorkspaceGenerateTextParams,
  QuinWorkspaceHookTrustGrantResult,
  QuinWorkspaceMcpTrustSetResult,
  QuinAutomationBotDeliveryTarget,
} from "@quin/shared";
import type {
  ClientHello,
  CommandAck,
  CommandEnvelope,
  CommandKey,
  CommandsQueryResult,
  ConversationActivityFact,
  ConversationTopicWireCandidate,
  CuaPermissionObservation,
  ConversationRowTarget,
  HelloMessage,
  SessionsIndexTopicWireCandidate,
  V4AttachmentBeginResult,
  V4AttachmentChunkResult,
  V4AttachmentCommitResult,
  V4AttachmentPreviewSourceResult,
  V4AttachmentReadResult,
  V4ConversationAttachmentReadResult,
  V4ConversationAttachmentStatResult,
  V4ConnectionFlowState,
  V4ConversationFileChangesResult,
  V4ConversationFileRewindPreviewResult,
  V4ConversationInputPredictionResult,
  V4ConversationPlansResult,
  V4ConversationWorkflowRunEventsResult,
  V4ConversationWorkflowRunArtifactDataResult,
  V4ConversationWorkflowRunArtifactReadResult,
  V4ConversationWorkflowRunArtifactsResult,
  V4ConversationWorkflowRunNodeResultResult,
  V4ConversationWorkflowRunWorkspaceResult,
  V4ConversationWorkflowRunsResult,
  V4ConversationRowsRangeResult,
  V4ConversationResyncResult,
  V4ConversationSubscribeResult,
  V4SessionsIndexSubscribeResult,
  V4WorkspaceConfigSubscribeResult,
  WorkspaceConfigTopicWireCandidate,
} from "@quin/shared/quin-protocol-v4";
import { createServiceDescriptor } from "../descriptors.js";

export * from "./quinAgentPluginParams.js";
export * from "./quinAgentWorkflowParams.js";
import type {
  QuinAgentAddPluginMarketplaceParams,
  QuinAgentAutomationIdParams,
  QuinAgentCancelPluginOperationParams,
  QuinAgentConfigurePluginParams,
  QuinAgentResetPluginConfigParams,
  QuinAgentCreateAutomationParams,
  QuinAgentDeleteAutomationRunParams,
  QuinAgentDescribePluginParams,
  QuinAgentInstallPluginParams,
  QuinAgentListMcpServerStatusesParams,
  QuinAgentPluginViewParams,
  QuinAgentPluginReferenceCatalogParams,
  QuinAgentSkillReferenceCatalogParams,
  QuinAgentReadMcpResourceParams,
  QuinAgentReadMcpResourceForUiParams,
  QuinAgentListMcpResourcesForUiParams,
  QuinAgentAppToolCallForUiParams,
  QuinAgentAppToolInstanceForUiParams,
  QuinAgentRegisterAppToolsForUiParams,
  QuinAgentResolveAppToolCallForUiParams,
  QuinAgentMcpResourceSubscriptionForUiParams,
  QuinAgentCallMcpToolForUiParams,
  QuinAgentCancelMcpToolCallForUiParams,
  QuinAgentResolveSuggestedPluginReferenceParams,
  QuinAgentRemovePluginMarketplaceParams,
  QuinAgentRestoreBuiltinPluginParams,
  QuinAgentSetPluginEnabledParams,
  QuinAgentSetPluginHookTrustParams,
  QuinAgentSetWorkspacePluginTrustParams,
  QuinAgentSetAutomationEnabledParams,
  QuinAgentUninstallPluginParams,
  QuinAgentUpdatePluginMarketplaceParams,
  QuinAgentUpdatePluginParams,
  QuinAgentUpdateAutomationParams,
  QuinAgentValidatePluginParams,
  QuinAgentWorkspaceTarget,
} from "./quinAgentPluginParams.js";
import type {
  QuinAgentDeleteSavedWorkflowParams,
  QuinAgentFindSavedWorkflowForRunParams,
  QuinAgentGetSavedWorkflowParams,
  QuinAgentListSavedWorkflowRunsParams,
  QuinAgentListSavedWorkflowsParams,
  QuinAgentMoveSavedWorkflowParams,
  QuinAgentSaveSavedWorkflowFromRunParams,
  QuinAgentUpdateSavedWorkflowMetaParams,
} from "./quinAgentWorkflowParams.js";

export interface QuinAgentSessionTarget extends QuinAgentWorkspaceTarget {
  sessionId: string;
}

export interface QuinAgentResumeSessionParams extends QuinAgentSessionTarget {
  model?: ModelSelection;
  thoughtLevel?: string;
  mcpServers?: QuinAgentMcpServer[];
  /** 附加工作目录：缺省时由 Host 按本机项目归属解析（未归属项目即不追加目录）。 */
  additionalDirectories?: string[];
  // 冷恢复会重建 runtime，工具面隔离必须和 create 保持同一安全边界（CUA 只放行 quin-cua 工具、
  // 禁 Bash 等）。否则 resume 后模型可见工具面/执行权限会比创建时更宽。
  toolAllowlist?: string[];
  toolDenylist?: string[];
}

export interface QuinAgentInitializeResult {
  available: boolean;
  workspaceKey: string;
  protocolName?: string;
  protocolVersion?: number;
  transportKind?: "stdio" | "websocket";
  reason?: string;
  reasonCode?: "provider_not_ready";
}

export interface QuinAgentRunAutomationNowResult {
  status: "queued" | "duplicate";
}

export interface QuinAgentWorkspaceRuntimeIdentity {
  generation: number;
  identity: string;
  processId?: number;
  workspaceKey: string;
}

export const QUIN_AGENT_RUNTIME_UNAVAILABLE_CODE = "QUIN_AGENT_RUNTIME_UNAVAILABLE";

export type QuinAgentRuntimePolicy = "start-if-needed" | "existing-only";

export interface QuinAgentRuntimeLifecycleEvent extends QuinAgentWorkspaceTarget {
  workspaceKey: string;
  runtimeIdentity: QuinAgentWorkspaceRuntimeIdentity;
  state: "available" | "unavailable";
}

/**
 * 当前 runtime 进程**意外**退出（不是回收、换代或关闭）。
 *
 * 在 stderr 收齐、退出码可用之后发布，因此晚于同一进程的 unavailable；界面据此只说明原因，
 * 会话状态收口仍以重连后的 CLI 投影为准。
 */
export interface QuinAgentRuntimeExitedEvent extends QuinAgentWorkspaceTarget {
  workspaceKey: string;
  runtimeIdentity: QuinAgentWorkspaceRuntimeIdentity;
  exitCode: number | null;
  signal: string | null;
  /** 退出码能确定的原因；目前只有 Windows 0xE0000008（系统可提交内存耗尽）。 */
  cause?: "native_out_of_memory";
  exitedAt: number;
}

export type QuinAgentCuaPermissionObservation = CuaPermissionObservation & QuinAgentWorkspaceTarget;

export type QuinAgentPluginUiToolResult =
  import("@quin/shared/mcp-apps").PluginUiToolResultNotification & QuinAgentWorkspaceTarget;

export interface QuinAgentCreateSessionParams extends QuinAgentWorkspaceTarget {
  /**
   * 仅 Host 消费的创建归属；显式 null 表示全局（未归类）任务。
   * 项目概念不进入 CLI wire：Host 先预留 sessionId 与归属，CLI 只消费身份。
   */
  projectId?: string | null;
  /**
   * 附加工作目录：只影响 CLI 的环境 prompt 与 skill/agent/命令发现根，不是权限层。
   * 缺省 = 不追加目录（与迁移前行为一致）。
   */
  additionalDirectories?: string[];
  sessionId?: string;
  sessionTraceId?: TraceId;
  parentSessionId?: string;
  mode?: QuinSessionMode;
  model?: ModelSelection;
  persistence?: QuinSessionPersistence;
  thoughtLevel?: string;
  /** automation 执行会话关闭模型二次命名，保持首条用户 query 作为稳定标题。 */
  titleGenerationEnabled?: boolean;
  mcpServers?: QuinAgentMcpServer[];
  toolAllowlist?: string[];
  toolDenylist?: string[];
  importedHistory?: QuinSessionImportHistory;
}

export interface QuinAgentListSessionsParams extends QuinAgentWorkspaceTarget {
  sessionIds?: string[];
  runtimePolicy?: QuinAgentRuntimePolicy;
  includeArchived?: boolean;
  limit?: number;
}

export interface QuinAgentListSessionSubagentsParams extends QuinAgentSessionTarget {
  endedCursor?: string;
  endedLimit?: number;
  /** 远程 workspace 的宿主连接身份；只用于选择现有 Host，不进入 CLI wire query。 */
  remoteSessionId?: string;
}

export interface QuinAgentAppUsageParams {
  range: AppUsageRange;
  timeZone?: string;
}

/** 历史成本重算（PRD-Quin-Work.md FR-10.4）；请求/结果形状归属 shared 的用量模块。 */
export type QuinAgentAppUsageRecostParams = AppUsageCostRecostRequest;
export type QuinAgentAppUsageRecostResult = AppUsageCostRecostResult;

/** 成本明细导出（PRD-Quin-Work.md FR-10.11 / FR-10.12）：内容有界，超出由 truncated 标出。 */
export type QuinAgentAppUsageExportParams = AppUsageCostExportRequest;
export type QuinAgentAppUsageExportResult = AppUsageCostExportResult;

/** 端点模型探测（FR-3.3）：与连通性测试同一套 workspace 目标。 */
export interface QuinAgentDiscoverProviderModelsParams extends QuinAgentWorkspaceTarget {
  providerId: string;
  protocol?: "openai-models" | "ollama-tags";
  signal?: AbortSignal;
}

export interface QuinAgentTaskTokenUsageParams extends QuinAgentSessionTarget {}

/**
 * 单会话用量明细（状态栏「会话」格，方案 B）。
 *
 * `workspace*` 用于把查询发到**该会话所属 client**；缺省时在 Host 已连接的 client 中
 * 按会话归属查找，不会拿「任一连接」顶替（远端 workspace 的库彼此独立）。
 */
export interface QuinAgentSessionUsageDetailParams {
  sessionId: string;
  workspacePath?: string;
  workspaceIdentity?: string;
  remoteSessionId?: string;
}

export interface QuinAgentReadSessionParams extends QuinAgentSessionTarget {
  deliveryKind?: QuinDeliveryKind;
  messageLimit?: number;
  afterSeq?: number;
  /** 被动索引/观察者只能读取现有 runtime，禁止为了读快照拉起 session。 */
  runtimePolicy?: QuinAgentRuntimePolicy;
  /** "index" 仅供 task index：返回剥离大载荷的同结构 snapshot，禁止回写 UI 状态。 */
  contentProfile?: QuinSessionContentProfile;
}

export interface QuinAgentReadSessionMessagesParams extends QuinAgentSessionTarget {
  afterMessageId?: string;
  limit?: number;
  /** 分页方向：`backward` 用于向上翻历史（缺失＝`forward`，与旧 Host 一致）。 */
  direction?: "forward" | "backward";
}

export interface QuinAgentReadSessionEventsParams extends QuinAgentSessionTarget {
  afterSeq?: number;
  limit?: number;
}

export type QuinAgentReadWorkspacePresentationParams = QuinAgentWorkspaceTarget;

export interface QuinAgentGrantWorkspaceHookTrustParams extends QuinAgentWorkspaceTarget {
  bundleDigest: string;
  hookDeclarationDigest: string;
}

/**
 * 工作区 MCP 的一次信任决定（授权 / 撤销）。
 *
 * `declarationDigest` 必须来自 mcp/list 的 `workspaceTrust` 当前值；摘要已变即被
 * Agent 拒绝（`workspace_mcp_declaration_changed`），避免批准的内容与实际执行的不一致。
 */
export interface QuinAgentSetWorkspaceMcpTrustParams extends QuinAgentWorkspaceTarget {
  serverName: string;
  declarationDigest: string;
  trusted: boolean;
}

export interface QuinAgentSendPromptParamsBase extends QuinAgentSessionTarget {
  modelSelection?: ModelSelection;
  modelExecution?: import("@quin/shared/quin-protocol-v4").CommandPayloadMap["sendText"]["modelExecution"];
  inputId?: string;
  queryId?: string;
  messageId?: string;
  sessionTraceId?: TraceId;
  content: string;
  attachments?: Record<string, unknown>[];
  /** provider-only 的当前 IAB 状态；UI/session persistence 仍使用 content 原文。 */
  browserAmbientContext?: QuinBrowserAmbientContext;
  clientMode?: QuinTaskClientMode;
  expectedRevision?: number;
  expectedProviderRevision?: string;
  runtimeProviderHeaders?: Record<string, string>;
  toolDenylist?: string[];
  /** Bot 来源 turn 的稳定回推地址；只在当前 turn 内供 CronCreate 读取。 */
  botDeliveryTarget?: QuinAutomationBotDeliveryTarget;
}

export type QuinAgentSendPromptParams = QuinAgentSendPromptParamsBase &
  QuinBackgroundTurnAttribution;

export interface QuinAgentCompactParams extends QuinAgentSessionTarget {
  inputId?: string;
  instructions?: string;
  expectedRevision?: number;
}

export interface QuinAgentGoalParams extends QuinAgentSessionTarget {
  inputId?: string;
  action: QuinSessionGoalAction;
  objective?: string;
  expectedRevision?: number;
}

export interface QuinAgentSetModelParams extends QuinAgentSessionTarget {
  model: ModelSelection;
  expectedRevision?: number;
  persistAsWorkspaceLastUsed?: boolean;
}

export interface QuinAgentSetThoughtLevelParams extends QuinAgentSessionTarget {
  thoughtLevel?: string;
  expectedRevision?: number;
  persistAsWorkspaceLastUsed?: boolean;
}

export interface QuinAgentSetModeParams extends QuinAgentSessionTarget {
  mode: QuinSessionMode;
  expectedRevision?: number;
}

export interface QuinAgentGenerateWorkspaceTextParams extends QuinAgentWorkspaceTarget {
  selection: QuinWorkspaceGenerateTextParams["selection"];
  prompt?: string;
  messages?: QuinWorkspaceGenerateTextParams["messages"];
  tools?: QuinWorkspaceGenerateTextParams["tools"];
  querySource: string;
  maxOutputTokens?: number;
  signal?: AbortSignal;
  /**
   * 协议层 RPC 超时。thinking 模型的长请求会超过协议 client 默认的
   * 3 分钟；调用方必须把自身 deadline 透传到这里，否则默认超时先触发、
   * 还会被 onRequestTimeout 误判 stale 杀进程。
   */
  requestTimeoutMs?: number;
}

export interface QuinAgentTestModelConnectivityParams extends QuinAgentWorkspaceTarget {
  selection: QuinProviderTestModelConnectivityParams["selection"];
  signal?: AbortSignal;
}

// 合并时曾混用 Agent 完整鉴权响应；UI 只能回传请求校验，账号鉴权必须由 Host 合成。
export type ProviderRuntimeHeadersUiResponse =
  | { headersApplied: true; runtimeProviderHeaders: Record<string, string>; errorMessage?: string }
  | { headersApplied: false; errorMessage?: string };

export interface QuinAgentRespondProviderRuntimeHeadersParams extends QuinAgentSessionTarget {
  requestId: string;
  response: ProviderRuntimeHeadersUiResponse;
}

export interface QuinAgentSessionRuntimePreferencesRequest extends QuinSessionRequestRuntimePreferencesParams {
  requestId: string;
}

export interface QuinAgentRespondSessionRuntimePreferencesParams {
  requestId: string;
  resolution:
    | { status: "resolved"; preferences: QuinSessionRuntimePreferencesResult }
    | { status: "failed"; message: string };
}

export interface QuinAgentSessionSubscribeParams extends QuinAgentSessionTarget {
  deliveryKind: QuinDeliveryKind;
  afterSeq?: number;
  includeSnapshot?: boolean;
  eventCoalescing?: {
    mode: "background-summary";
    intervalMs?: number;
  };
}

// ── v4 conversation 通道（竖切）──
// host 只做转发：subscribe/unsubscribe/command 透传给 CLI v4 gateway，
// v4/conversation/frame 通知按 workspace fan-out 给 renderer。

export interface QuinAgentConversationSubscribeParams extends QuinAgentSessionTarget {
  /** 水位不变量：仅当客户端真持有该时刻一致状态才允许带。 */
  base?: { logEpoch: string; seq: number };
  visibility?: "foreground" | "background";
}

export interface QuinAgentConversationUnsubscribeParams extends QuinAgentWorkspaceTarget {
  subscriptionId: string;
  runtimePolicy?: QuinAgentRuntimePolicy;
}

export interface QuinAgentConversationResyncParams extends QuinAgentWorkspaceTarget {
  subscriptionId: string;
  base: { logEpoch: string; seq: number } | null;
  forceSnapshot?: boolean;
  runtimePolicy?: QuinAgentRuntimePolicy;
}

/** 行分页 query（rows/range）：按游标向上取一窗历史行。 */
export interface QuinAgentConversationRowsRangeParams extends QuinAgentSessionTarget {
  /** 取 rowId < beforeRowId 的行；缺省 = 从当前尾部向前。 */
  beforeRowId?: number;
  /** 1..rowsRangeMaxLimit（200）。 */
  limit: number;
}

/** 当前有效分支里的终态 ExitPlanMode 目录。 */
export type QuinAgentConversationPlansParams = QuinAgentSessionTarget;

/**
 * 手机远控输入预测（ghost hint）；线格式见
 * packages/shared/src/quin-protocol-v4/input-prediction/contract.ts。
 */
export interface QuinAgentConversationInputPredictionParams extends QuinAgentSessionTarget {
  /** 手机当前看到的会话 revision；参与 CLI 侧缓存键，回包据此丢弃过期结果。 */
  revision: number;
  /** 当前草稿；缺省/空 = 预测下一条输入，非空 = 续写草稿。 */
  draft?: string;
  /** 手机侧请求 id，原样回声，用于丢弃过期回包。 */
  requestId?: string;
}

/** workflow run 的事件日志分页（详情页审计面）；cursor = journal sequence。 */
export interface QuinAgentConversationWorkflowRunEventsParams extends QuinAgentSessionTarget {
  runId: string;
  afterSequence?: number;
  limit?: number;
}

/** dwf run 的枚举（重启后的发现查询）。 */
export interface QuinAgentConversationWorkflowRunsParams extends QuinAgentSessionTarget {
  limit?: number;
}

// ── dwf 用户面产物──
// ⚠ 术语：artifact = 脚本经 `artifact.*` 发布给**用户**看的产出（文件 / markdown / 预置看板），
// 不是 run 的顶层返回值（引擎内部对后者的同名叫法）。

/** 产物清单；UI 冷恢复与中枢详情的 durable 读法。 */
export interface QuinAgentConversationWorkflowRunArtifactsParams extends QuinAgentSessionTarget {
  runId: string;
}

/** 预置看板的取数面；cursor = journal sequence（严格大于）。 */
export interface QuinAgentConversationWorkflowRunArtifactDataParams extends QuinAgentSessionTarget {
  runId: string;
  artifactId: string;
  afterSequence?: number;
  limit?: number;
}

/** 内容产物的字节，一次一块（≤ 512 KiB，形状逐字照 attachmentRead）。 */
export interface QuinAgentConversationWorkflowRunArtifactReadParams extends QuinAgentSessionTarget {
  runId: string;
  artifactId: string;
  version: number;
  offset: number;
  limit: number;
}

// ── dwf 工作区 transcript──
/** 轻行清单：一个 run 的 files.* / git.* / world.run 行，不带正文。 */
export interface QuinAgentConversationWorkflowRunWorkspaceParams extends QuinAgentSessionTarget {
  runId: string;
}

/** 一个工作区节点的正文，按 maxBytes 保形有界化（缺省与上限在 CLI 网关侧）。 */
export interface QuinAgentConversationWorkflowRunNodeResultParams extends QuinAgentSessionTarget {
  runId: string;
  siteId: string;
  ordinal: number;
  maxBytes?: number;
}

export interface QuinAgentBackgroundBashOutputParams extends QuinAgentSessionTarget {
  workId: string;
}

export interface QuinAgentConversationFileChangesParams extends QuinAgentSessionTarget {
  target: ConversationRowTarget;
  baseRevision: number;
  baseLogEpoch: string;
}

export interface QuinAgentConversationFileRewindPreviewParams extends QuinAgentSessionTarget {
  target: ConversationRowTarget;
  baseRevision: number;
  baseLogEpoch: string;
}

/**
 * Host 进程内的受管 worktree 服务发送命令时设置的标记。只有带此标记的命令可以携带
 * createSession.cwd / worktreeCreation 与 forkAssistant.targetCwd；Symbol 键无法经 RPC 序列化伪造。
 */
export const HOST_WORKTREE_COMMAND: unique symbol = Symbol("quin.hostWorktreeCommand");

export interface QuinAgentConversationCommandParams extends QuinAgentWorkspaceTarget {
  /** 仅 Host 消费；显式 NULL 表示全局任务，不向 CLI 发送项目概念。 */
  projectId?: string | null;
  envelope: CommandEnvelope;
  /** 只有 Host 进程内的受管 worktree 服务设置（见 HOST_WORKTREE_COMMAND）。 */
  [HOST_WORKTREE_COMMAND]?: true;
  /** 仅 host 内部用于 Browser Use runtime 边界，不进入 v4 wire envelope。 */
  clientMode?: QuinTaskClientMode;
}

export interface QuinAgentCommandsQueryParams extends QuinAgentWorkspaceTarget {
  clock?: true;
  commands: CommandKey[];
}

/** UI 不携带 connectionId；connection scope 以 trusted carrier 注入 wire identity。 */
export interface QuinAgentAttachmentBeginParams extends QuinAgentSessionTarget {
  uploadId: string;
  fileName: string;
  mime: string;
  totalBytes: number;
  totalChunks: number;
  checksum: string;
}

export interface QuinAgentAttachmentChunkParams extends QuinAgentSessionTarget {
  uploadId: string;
  chunkIndex: number;
  dataBase64: string;
}

export interface QuinAgentAttachmentTerminalParams extends QuinAgentSessionTarget {
  uploadId: string;
}

export interface QuinAgentAttachmentReadParams extends QuinAgentSessionTarget {
  ref: string;
  target?: ConversationRowTarget;
  attachmentIndex?: number;
  offset: number;
  limit: number;
}

export interface QuinAgentConversationAttachmentReadParams extends QuinAgentSessionTarget {
  ref: string;
  target: ConversationRowTarget;
  attachmentIndex: number;
  offset: number;
  limit: number;
}

export interface QuinAgentConversationAttachmentStatParams extends QuinAgentSessionTarget {
  ref: string;
  target: ConversationRowTarget;
  attachmentIndex: number;
}

export interface QuinAgentAttachmentPreviewSourceParams extends QuinAgentSessionTarget {
  ref: string;
  target?: ConversationRowTarget;
  attachmentIndex?: number;
}

/** host scope 内部 transport 控制面；connectionId 只能经 trusted carrier 注入。 */
export interface QuinAgentConnectionFlowParams extends QuinAgentWorkspaceTarget {
  state: V4ConnectionFlowState;
}

/** sessions-index：workspace 级列表订阅（无 sessionId 维度）。 */
export interface QuinAgentSessionsIndexSubscribeParams extends QuinAgentWorkspaceTarget {
  base?: { logEpoch: string; seq: number };
  visibility?: "foreground" | "background";
  /**
   * 订阅者作用域后缀：CLI 侧重订阅替换按 (connectionId, topic) 判定，
   * host 进程内多个独立消费者（renderer 侧栏 / task-index syncer）订阅同一 topic 时
   * 必须用不同 connectionId，否则互相替换对方的订阅代际。缺省共享 host 连接 id。
   */
  subscriberScope?: string;
  /**
   * task-list 等被动观察者必须使用 existing-only；runtime 不存在时返回稳定 unavailable，
   * 禁止为了建立列表订阅而启动 Agent。缺省保持显式会话入口的旧行为。
   */
  runtimePolicy?: QuinAgentRuntimePolicy;
}

/** workspace-config：workspace 级配置目录订阅（config options + slash 目录）。 */
export interface QuinAgentWorkspaceConfigSubscribeParams extends QuinAgentWorkspaceTarget {
  base?: { logEpoch: string; seq: number };
  visibility?: "foreground" | "background";
  subscriberScope?: string;
  runtimePolicy?: QuinAgentRuntimePolicy;
}

export type QuinAgentServiceEvent =
  | { type: "session.event"; event: QuinSessionEvent }
  | { type: "state.updated"; notification: QuinStateUpdatedNotification }
  | { type: "permission.request"; request: QuinPermissionRequestParams }
  | { type: "userInput.request"; request: QuinUserInputRequestParams }
  | {
      type: "userInput.response";
      requestId: string;
      response: QuinUserInputResponse;
    }
  | { type: "providerRuntimeHeaders.request"; request: QuinProviderRuntimeHeadersRequestParams }
  | { type: "snapshot"; snapshot: QuinSessionStateSnapshot };

export interface QuinAgentAppRuntimePreferences {
  askUserQuestionAutoResolutionEnabled: boolean;
  /** FR-3.7：模型 I/O 落盘总开关；省缺时由 `modelIoFullRetentionEnabled` 兜底。 */
  modelIoPersistEnabled?: boolean;
  modelIoFullRetentionEnabled?: boolean;
  /** 是否允许本轮输入开放插件发现工具面（安装卡片的前提）；省缺按关闭处理。 */
  pluginAutoRecommendationEnabled?: boolean;
}

export interface QuinAgentLocalRuntimeChildProcesses {
  pid: number;
  provider: string;
  workspacePath: string;
  lane?: string;
  children: QuinProcessChildProcess[];
}

export interface QuinAgentStorageStartupSnapshot {
  generation: number;
  state: QuinStorageStartupState | null;
}

export interface IQuinAgentService {
  /** 控制面不需要账号或模型，且不发送普通协议请求。 */
  prepareStorage(params: QuinAgentWorkspaceTarget): Promise<void>;
  getStorageStartupState(
    params: QuinAgentWorkspaceTarget,
  ): Promise<QuinAgentStorageStartupSnapshot | null>;
  onDynamicStorageStartupState(
    params: QuinAgentWorkspaceTarget,
  ): Event<QuinAgentStorageStartupSnapshot>;
  initialize(params: QuinAgentWorkspaceTarget): Promise<QuinAgentInitializeResult>;
  /**
   * 同步 App 全局运行时偏好到所有已活动 workspace；不得为此启动空闲 Agent。
   */
  syncAppRuntimePreferences(preferences: QuinAgentAppRuntimePreferences): Promise<void>;
  /**
   * 动态工作流用户选择变化的信号（docs/dynamic-workflow/launch.md「The user's choice」）：Host 重新计算
   * 生效模式并串行重发 workspace/updateDynamicWorkflowPolicy。有本机设置权威的 Host 以设置文件为准；
   * desktop-attached remote Host 以传入值为准（缺席 = 跟随服务端）。不得为此启动空闲 Agent。
   */
  syncDynamicWorkflowUserMode(params: { mode?: DynamicWorkflowMode }): Promise<void>;
  getWorkspaceRuntimeIdentity(
    params: QuinAgentWorkspaceTarget,
  ): Promise<QuinAgentWorkspaceRuntimeIdentity>;
  createSession(params: QuinAgentCreateSessionParams): Promise<QuinSessionStateSnapshot>;
  resumeSession(params: QuinAgentResumeSessionParams): Promise<QuinSessionStateSnapshot>;
  listSessions(params: QuinAgentListSessionsParams): Promise<QuinSessionInfo[]>;
  listSessionSubagents(
    params: QuinAgentListSessionSubagentsParams,
  ): Promise<QuinSessionSubagentsResult>;
  getAppUsageStats(params: QuinAgentAppUsageParams): Promise<AppUsageSnapshot>;
  /** 用当前价格表重算历史成本；`apply` 缺省 false（只出计划）。 */
  recostAppUsageStats(
    params: QuinAgentAppUsageRecostParams,
  ): Promise<QuinAgentAppUsageRecostResult>;
  /** 导出成本明细（只读）；内容有界，`truncated` 表示可能还有更早的记录。 */
  exportAppUsageStats(
    params: QuinAgentAppUsageExportParams,
  ): Promise<QuinAgentAppUsageExportResult>;
  getTaskTokenUsage(params: QuinAgentTaskTokenUsageParams): Promise<QuinTaskTokenUsageResult>;
  /**
   * 单会话用量明细（只读）。会话不存在、或该 client 是旧 CLI（未知方法）时返回 `null`，
   * 让界面降级为 `—`，不影响其它格子。
   */
  getSessionUsageDetail(
    params: QuinAgentSessionUsageDetailParams,
  ): Promise<V4UsageSessionDetailResult>;
  readSession(params: QuinAgentReadSessionParams): Promise<QuinSessionStateSnapshot>;
  readSessionMessages(params: QuinAgentReadSessionMessagesParams): Promise<QuinMessageWithParts[]>;
  readSessionDebug(params: QuinAgentSessionTarget): Promise<SessionDebugSnapshot>;
  readSessionEvents(params: QuinAgentReadSessionEventsParams): Promise<QuinSessionEvent[]>;
  readWorkspacePresentation(
    params: QuinAgentReadWorkspacePresentationParams,
  ): Promise<QuinWorkspacePresentation>;
  /** 无 task/session 的 Settings 预信任；Agent 会重新发现并校验 canonical snapshot。 */
  grantWorkspaceHookTrust(
    params: QuinAgentGrantWorkspaceHookTrustParams,
  ): Promise<QuinWorkspaceHookTrustGrantResult>;
  /**
   * 工作区 MCP 信任闸门的授权 / 撤销。
   *
   * 与 hooks 授权同层：只启动 read-only Agent 控制面，不伪造 session；
   * 落盘成功后由随后的 mcp/list 反映新状态（连接不经此方法）。
   */
  setWorkspaceMcpTrust(
    params: QuinAgentSetWorkspaceMcpTrustParams,
  ): Promise<QuinWorkspaceMcpTrustSetResult>;
  listMcpServerStatuses(params: QuinAgentListMcpServerStatusesParams): Promise<QuinMcpListResult>;
  listPlugins(params: QuinAgentPluginViewParams): Promise<QuinPluginsListResult>;
  /**
   * Plugin 对话引用 catalog：session-scoped 只读投影。
   * 走 workspace 级 agent client（session 记录只存在于该进程），不走独立插件管理进程。
   */
  getPluginReferenceCatalog(
    params: QuinAgentPluginReferenceCatalogParams,
  ): Promise<QuinPluginsReferenceCatalogResult>;
  /** Composer Skill 引用 catalog；带 sessionId 时读取该 runtime 的冻结快照。 */
  getSkillReferenceCatalog(
    params: QuinAgentSkillReferenceCatalogParams,
  ): Promise<QuinSkillsReferenceCatalogResult>;
  /** 插件 UI：读取插件 MCP 的 `ui://` 资源；走 session 所在 workspace agent 进程。 */
  openMcpUiInstance(
    params: import("../plugin-ui-bridge/contract.js").PluginUiPrepareSandboxParams & {
      accountContext?: string;
    },
  ): Promise<import("@quin/shared/mcp-apps").McpAppInstance>;
  validateMcpUiInstance(
    params: import("../plugin-ui-bridge/contract.js").PluginUiPluginScope,
  ): Promise<void>;
  recycleMcpUiInstance(
    params: import("../plugin-ui-bridge/contract.js").PluginUiPluginScope,
  ): Promise<boolean>;
  closeMcpUiInstance(
    params: import("../plugin-ui-bridge/contract.js").PluginUiPluginScope,
  ): Promise<void>;
  readMcpResource(params: QuinAgentReadMcpResourceParams): Promise<QuinMcpReadResourceResult>;
  /** 插件 UI：UI 发起的工具调用；复用既有权限审批，不产生 transcript row。 */
  sampleMcpApp(
    params: import("../plugin-ui-bridge/samplingContract.js").PluginUiSamplingParams,
  ): Promise<import("@quin/shared/mcp-apps").McpAppsSamplingResult>;
  cancelMcpAppSampling(
    params: import("../plugin-ui-bridge/samplingContract.js").PluginUiCancelSamplingParams,
  ): Promise<{ cancelled: boolean }>;
  callMcpToolForUi(params: QuinAgentCallMcpToolForUiParams): Promise<QuinMcpUiCallToolResult>;
  /** 插件 UI 取消带 callId 的进行中 UI 工具调用；agent 侧 abort 到 MCP client。 */
  cancelMcpToolCallForUi(
    params: QuinAgentCancelMcpToolCallForUiParams,
  ): Promise<QuinMcpUiCancelCallResult>;
  /** 插件 UI 页面发起的 `resources/read`，agent 侧限同插件服务器、8 MiB、mimeType 白名单。 */
  readMcpResourceForUi(
    params: QuinAgentReadMcpResourceForUiParams,
  ): Promise<QuinMcpUiReadResourceResult>;
  /** 插件 UI 页面发起的 resources/list、resources/templates/list、subscribe、unsubscribe 代理。 */
  listMcpResourcesForUi(
    params: QuinAgentListMcpResourcesForUiParams,
  ): Promise<QuinMcpUiListResourcesResult>;
  listMcpResourceTemplatesForUi(
    params: QuinAgentListMcpResourcesForUiParams,
  ): Promise<QuinMcpUiListResourceTemplatesResult>;
  subscribeMcpResourceForUi(params: QuinAgentMcpResourceSubscriptionForUiParams): Promise<void>;
  unsubscribeMcpResourceForUi(params: QuinAgentMcpResourceSubscriptionForUiParams): Promise<void>;
  /** App-Provided Tools：页面工具登记 / 注销与模型调用的认领 / 回传（信箱投递走 v4 live 增量）。 */
  registerAppToolsForUi(
    params: QuinAgentRegisterAppToolsForUiParams,
  ): Promise<QuinMcpUiRegisterAppToolsResult>;
  unregisterAppToolsForUi(
    params: QuinAgentAppToolInstanceForUiParams,
  ): Promise<QuinMcpUiUnregisterAppToolsResult>;
  claimAppToolCallForUi(
    params: QuinAgentAppToolCallForUiParams,
  ): Promise<QuinMcpUiAppToolAcceptedResult>;
  resolveAppToolCallForUi(
    params: QuinAgentResolveAppToolCallForUiParams,
  ): Promise<QuinMcpUiAppToolAcceptedResult>;
  /** 插件 UI 工作区级面板入口（已启用插件清单 `ui.surfaces[]`）。 */
  listPluginUiSurfaces(
    params: QuinAgentWorkspaceTarget,
  ): Promise<QuinPluginsListUiSurfacesResult>;
  // 已保存工作流的 GUI 中枢：workspace 级、无会话，每次调用现扫 `<cwd>/.quin/workflows/`。
  // 全局档传 `scope: "global"`：带 workspace 就用它当载体，不带则由 services 层自选本机载体运行时。
  listSavedWorkflows(params: QuinAgentListSavedWorkflowsParams): Promise<QuinWorkflowsListResult>;
  getSavedWorkflow(params: QuinAgentGetSavedWorkflowParams): Promise<QuinWorkflowsGetResult>;
  updateSavedWorkflowMeta(
    params: QuinAgentUpdateSavedWorkflowMetaParams,
  ): Promise<QuinWorkflowsUpdateMetaResult>;
  deleteSavedWorkflow(
    params: QuinAgentDeleteSavedWorkflowParams,
  ): Promise<QuinWorkflowsDeleteResult>;
  listSavedWorkflowRuns(
    params: QuinAgentListSavedWorkflowRunsParams,
  ): Promise<QuinWorkflowsRunsResult>;
  // 在项目档 / 全局档之间移动同名文件：
  // `workspace` 是载体（移到项目传目标项目、移到全局传源项目），`to` 是落点档；不覆盖已存在的目标。
  moveSavedWorkflow(params: QuinAgentMoveSavedWorkflowParams): Promise<QuinWorkflowsMoveResult>;
  // 完成卡的「直接保存」（docs/dynamic-workflow/transcript-and-notifications.md）：按 runId 从
  // journal 取这次 run 实际跑过的脚本落盘，不经模型回合。两者都必带 workspace（journal 在那里）。
  saveSavedWorkflowFromRun(
    params: QuinAgentSaveSavedWorkflowFromRunParams,
  ): Promise<QuinWorkflowsSaveResult>;
  /** 这次 run 对应哪个已保存工作流（推导，不记忆）；顺带回 run 的实参供「再次运行」预填。 */
  findSavedWorkflowForRun(
    params: QuinAgentFindSavedWorkflowForRunParams,
  ): Promise<QuinWorkflowsForRunResult>;
  resolveSuggestedPluginReference(
    params: QuinAgentResolveSuggestedPluginReferenceParams,
  ): Promise<import("@quin/shared").QuinPluginsResolveSuggestedReferenceResult>;
  /** 推荐项 Plugin 首次本地检查缺失后的 operation-scoped 刷新进度。 */
  onDynamicPluginOperationProgress(
    operationId: string,
  ): Event<QuinPluginOperationProgressNotification>;
  getPluginsOverview(params: QuinAgentPluginViewParams): Promise<QuinPluginsOverviewResult>;
  /**
   * 资源管理器：枚举本 Host 内全部本地 Agent 进程（含 plugin / mcp-status 泳道），
   * 并向每个存活 runtime 请求 `process/childProcesses`；单个 runtime 失败只让它的 children 为空。
   */
  collectLocalRuntimeChildProcesses(
    signal?: AbortSignal,
  ): Promise<QuinAgentLocalRuntimeChildProcesses[]>;
  addPluginMarketplace(
    params: QuinAgentAddPluginMarketplaceParams,
  ): Promise<QuinPluginsMarketplaceMutationResult>;
  removePluginMarketplace(
    params: QuinAgentRemovePluginMarketplaceParams,
  ): Promise<QuinPluginsMarketplaceMutationResult>;
  updatePluginMarketplace(
    params: QuinAgentUpdatePluginMarketplaceParams,
  ): Promise<QuinPluginsMarketplaceMutationResult>;
  installPlugin(params: QuinAgentInstallPluginParams): Promise<QuinPluginsInstallResult>;
  cancelPluginOperation(
    params: QuinAgentCancelPluginOperationParams,
  ): Promise<QuinPluginsCancelOperationResult>;
  uninstallPlugin(params: QuinAgentUninstallPluginParams): Promise<QuinPluginsUninstallResult>;
  updatePlugin(params: QuinAgentUpdatePluginParams): Promise<QuinPluginsInstallResult>;
  restoreBuiltinPlugin(
    params: QuinAgentRestoreBuiltinPluginParams,
  ): Promise<QuinPluginsRestoreBuiltinResult>;
  configurePlugin(params: QuinAgentConfigurePluginParams): Promise<QuinPluginsConfigureResult>;
  resetPluginConfig(params: QuinAgentResetPluginConfigParams): Promise<QuinPluginsConfigureResult>;
  validatePlugin(params: QuinAgentValidatePluginParams): Promise<QuinPluginsValidateResult>;
  describePlugin(params: QuinAgentDescribePluginParams): Promise<QuinPluginsDescribeResult>;
  setPluginEnabled(params: QuinAgentSetPluginEnabledParams): Promise<QuinPluginsSetEnabledResult>;
  /** FR-6.12：授权/撤销某插件的 hook 执行；结果带回将要执行的命令清单。 */
  setPluginHookTrust(
    params: QuinAgentSetPluginHookTrustParams,
  ): Promise<QuinPluginsSetHookTrustResult>;
  /**
   * 信任 / 撤销项目 `plugins.dirs` 声明的目录插件。只写目标 Host 的用户域记录，
   * 不写仓库，对之后新建的会话生效；摘要已变时 Agent 拒绝并回 `reasonCode`。
   */
  setWorkspacePluginTrust(
    params: QuinAgentSetWorkspacePluginTrustParams,
  ): Promise<QuinPluginsWorkspaceTrustResult>;
  // ---- 定时任务(automation)管理 ----
  listAutomations(params: QuinAgentWorkspaceTarget): Promise<QuinAutomation[]>;
  listAllAutomations(): Promise<QuinAutomation[]>;
  createAutomation(params: QuinAgentCreateAutomationParams): Promise<QuinAutomation>;
  updateAutomation(params: QuinAgentUpdateAutomationParams): Promise<QuinAutomation | null>;
  deleteAutomation(params: QuinAgentAutomationIdParams): Promise<void>;
  setAutomationEnabled(params: QuinAgentSetAutomationEnabledParams): Promise<void>;
  restartAutomation(params: QuinAgentAutomationIdParams): Promise<void>;
  runAutomationNow(params: QuinAgentAutomationIdParams): Promise<QuinAgentRunAutomationNowResult>;
  listAutomationRuns(params: QuinAgentAutomationIdParams): Promise<QuinAutomationRun[]>;
  deleteAutomationRun(params: QuinAgentDeleteAutomationRunParams): Promise<void>;
  generateWorkspaceText(
    params: QuinAgentGenerateWorkspaceTextParams,
  ): Promise<QuinWorkspaceGenerateTextResult>;
  testModelConnectivity(
    params: QuinAgentTestModelConnectivityParams,
  ): Promise<QuinProviderTestModelConnectivityResult>;
  /** 探测端点上有哪些模型（FR-3.3）：只读，不写入任何配置。 */
  discoverProviderModels(
    params: QuinAgentDiscoverProviderModelsParams,
  ): Promise<QuinProviderDiscoverModelsResult>;
  /**
   * @deprecated：send 主路径已收敛 v4 sendText 命令。仅剩两个消费点——
   * adapter 带附件输入回退（待附件命令面落地后移除）与 quinSessionService
   * pass-through；新代码禁止回用。
   */
  sendPrompt(params: QuinAgentSendPromptParams): Promise<QuinSessionSendResult>;
  compactSession(params: QuinAgentCompactParams): Promise<QuinSessionCompactResult>;
  goalSession(params: QuinAgentGoalParams): Promise<QuinSessionGoalResult>;
  closeSession(
    params: QuinAgentSessionTarget & { expectedPersistence?: "deferred" | "immediate" },
  ): Promise<boolean>;
  /**
   * 该 workspace 的 CLI 是否在 runtime/capabilities 中声明 worktreeCwd（只供 Host 进程内调用）。
   * 受管 worktree 任务在发送 cwd / targetCwd 前必须先确认，否则旧 CLI 会静默丢弃字段。
   */
  supportsWorktreeCwd?(target: QuinAgentWorkspaceTarget): Promise<boolean>;
  /**
   * 该 workspace 的 CLI 是否在 runtime/capabilities 中声明 extensionInputSource。
   * 未声明时扩展进程不得向会话注入输入（旧 CLI 不认这个来源）。
   */
  supportsExtensionInputSource?(target: QuinAgentWorkspaceTarget): Promise<boolean>;
  /**
   * 请求全部存活的 CLI 进程卸载 cwd 位于 directory 内的驻留会话（session/releaseUnderDirectory，
   * docs/git/worktree.md §8.3）。会话选择与忙闲由 CLI 判断，一个进程内任一会话忙时该进程全部不卸载，
   * 任一进程报告忙即停止。不按 workspace 选择进程，也不为卸载启动进程。
   */
  releaseSessionsUnderDirectory?(params: {
    directory: string;
  }): Promise<{ released: string[]; busy: string[] }>;
  /**
   * 按 commandId 查询 CLI 对一条命令的裁决（v4/commands/query）；Host 内部用于确认失败的
   * 会话命令是否实际执行。CLI 没有记录时返回 "unknown"。
   */
  queryCommandResult?(
    params: QuinAgentWorkspaceTarget & { key: CommandKey },
  ): Promise<CommandAck | "unknown">;
  setModel(params: QuinAgentSetModelParams): Promise<QuinSessionStateSnapshot>;
  setThoughtLevel(params: QuinAgentSetThoughtLevelParams): Promise<QuinSessionStateSnapshot>;
  setMode(params: QuinAgentSetModeParams): Promise<QuinSessionStateSnapshot>;
  respondProviderRuntimeHeaders(
    params: QuinAgentRespondProviderRuntimeHeadersParams,
  ): Promise<void>;
  respondSessionRuntimePreferences(
    params: QuinAgentRespondSessionRuntimePreferencesParams,
  ): Promise<void>;
  /**
   * v4 UI 的 Start Plan runtime-auth bridge 只需要本地 pending request 事件，
   * 不能为此额外打开旧 `session/subscribe`，否则会把旧 replay/continuous 读路径
   * 重新带回 v4 pane。
   */
  onDynamicProviderRuntimeHeadersRequest(
    params: QuinAgentSessionTarget,
  ): Event<QuinProviderRuntimeHeadersRequestParams>;
  /**
   * Start Plan runtime headers 的 workspace 级订阅入口（生产应答方使用）。
   * Bug 原因（2026-08-16 web 远控卡死）：session 级入口只随桌面 pane 挂载订阅，
   * web 远控新建会话在桌面没有 pane、web 端无应答方，请求校验请求滞留 pending，
   * 任务永久「工作中」。桌面窗口用本入口为每个打开的 workspace tab 维持常驻应答方；
   * 订阅时先注册 live listener 再按 workspaceKey 前缀补投 pending，与 session 级同语义。
   */
  onDynamicWorkspaceProviderRuntimeHeadersRequest(
    params: QuinAgentWorkspaceTarget,
  ): Event<QuinProviderRuntimeHeadersRequestParams>;
  /** 只投递本 workspace 的校验取消，不属于 conversation stream。 */
  onDynamicWorkspaceProviderRuntimeHeadersCancelled(
    params: QuinAgentWorkspaceTarget,
  ): Event<QuinProviderRuntimeHeadersCancelled>;
  onDynamicSessionRuntimePreferencesRequest(): Event<QuinAgentSessionRuntimePreferencesRequest>;
  /**
   * @deprecated 旧协议订阅面（session/subscribe + session/event + state.updated）。
   * task-index syncer 已迁 v4 sessions-index/workspace-config 帧；
   * 仅剩 quinTaskServiceAdapter.onDynamicTaskEvent（replayable 读路径）消费。
   * 写路径已收敛 v4 命令面；本订阅是读路径投影源。
   */
  onDynamicSessionEvent(params: QuinAgentSessionSubscribeParams): Event<QuinAgentServiceEvent>;
  // ── v4 conversation 通道（竖切）──
  /** RPC attachment 建立后先读取 host 可信 hello。 */
  helloConversationV4(): Promise<HelloMessage>;
  /** hello 校验后回送 clientHello；metadata 不能覆盖 connection mode/profile。 */
  initializeConversationV4(clientHello: ClientHello): Promise<void>;
  /** 仅供 trusted host relay/facade；terminal RPC caller 必须被 connection scope 拒绝。 */
  setConnectionFlowStateV4(params: QuinAgentConnectionFlowParams): Promise<void>;
  subscribeConversationV4(
    params: QuinAgentConversationSubscribeParams,
  ): Promise<V4ConversationSubscribeResult>;
  resyncConversationV4(
    params: QuinAgentConversationResyncParams,
  ): Promise<V4ConversationResyncResult>;
  unsubscribeConversationV4(params: QuinAgentConversationUnsubscribeParams): Promise<void>;
  /** rows/range 行分页 query（loadOlder 游标向上补历史）。 */
  conversationRowsRangeV4(
    params: QuinAgentConversationRowsRangeParams,
  ): Promise<V4ConversationRowsRangeResult>;
  conversationPlansV4(params: QuinAgentConversationPlansParams): Promise<V4ConversationPlansResult>;
  /** 输入预测：只读、无状态；Host 开关关闭 / 无运行时 / 失败一律回空结果，不抛错。 */
  conversationInputPredictionV4(
    params: QuinAgentConversationInputPredictionParams,
  ): Promise<V4ConversationInputPredictionResult>;
  /** workflow run 事件日志分页；与 plans 同族（只读、无状态、超时重发安全）。 */
  conversationWorkflowRunEventsV4(
    params: QuinAgentConversationWorkflowRunEventsParams,
  ): Promise<V4ConversationWorkflowRunEventsResult>;
  /** workflow run 枚举；journal-backed 的重启后发现面。 */
  conversationWorkflowRunsV4(
    params: QuinAgentConversationWorkflowRunsParams,
  ): Promise<V4ConversationWorkflowRunsResult>;
  /** workflow run 的用户面产物清单；与 plans 同族（只读、无状态、超时重发安全）。 */
  conversationWorkflowRunArtifactsV4(
    params: QuinAgentConversationWorkflowRunArtifactsParams,
  ): Promise<V4ConversationWorkflowRunArtifactsResult>;
  /** 预置看板的条目分页；hook 以 itemCount 变化为信号增量拉取。 */
  conversationWorkflowRunArtifactDataV4(
    params: QuinAgentConversationWorkflowRunArtifactDataParams,
  ): Promise<V4ConversationWorkflowRunArtifactDataResult>;
  /** 内容产物的字节，一次一块；授权在 CLI 侧（journal 行才是取字节的依据）。 */
  conversationWorkflowRunArtifactReadV4(
    params: QuinAgentConversationWorkflowRunArtifactReadParams,
  ): Promise<V4ConversationWorkflowRunArtifactReadResult>;
  /** dwf 工作区 transcript 的清单。 */
  conversationWorkflowRunWorkspaceV4(
    params: QuinAgentConversationWorkflowRunWorkspaceParams,
  ): Promise<V4ConversationWorkflowRunWorkspaceResult>;
  /** 一个工作区节点的有界正文。 */
  conversationWorkflowRunNodeResultV4(
    params: QuinAgentConversationWorkflowRunNodeResultParams,
  ): Promise<V4ConversationWorkflowRunNodeResultResult>;
  backgroundBashOutputV4(
    params: QuinAgentBackgroundBashOutputParams,
  ): Promise<BackgroundBashOutputResult>;
  conversationFileChangesV4(
    params: QuinAgentConversationFileChangesParams,
  ): Promise<V4ConversationFileChangesResult>;
  conversationFileRewindPreviewV4(
    params: QuinAgentConversationFileRewindPreviewParams,
  ): Promise<V4ConversationFileRewindPreviewResult>;
  sendConversationCommandV4(params: QuinAgentConversationCommandParams): Promise<CommandAck>;
  queryConversationCommandsV4(params: QuinAgentCommandsQueryParams): Promise<CommandsQueryResult>;

  /**
   * 归档会话永久删除预检：返回三段明细（将删除 / 将保留 / 不可删除）与 revision。
   * 只读，不写任何东西。
   */
  previewSessionDeletion?(params: QuinAgentSessionTarget): Promise<
    import("@quin/shared/quin-protocol-v4").V4SessionDeletionPreview
  >;
  /** 批量预检：按 workspace 分组，每组整批一次 CLI 扫描；结果按 items 顺序逐项返回。 */
  previewSessionDeletions?(
    params: import("@quin/shared/quin-protocol-v4").V4SessionDeletionPreviewBatchParams,
  ): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionPreviewBatchResult>;

  /**
   * 执行永久删除：按 operationId 幂等；失败返回 incomplete 并保留 deleting 凭据供重试。
   * revision 必须来自同一轮预检。
   */
  executeSessionDeletion?(
    params: QuinAgentSessionTarget & { revision: string; operationId: string },
  ): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionResult>;
  attachmentBeginV4(params: QuinAgentAttachmentBeginParams): Promise<V4AttachmentBeginResult>;
  attachmentChunkV4(params: QuinAgentAttachmentChunkParams): Promise<V4AttachmentChunkResult>;
  attachmentCommitV4(params: QuinAgentAttachmentTerminalParams): Promise<V4AttachmentCommitResult>;
  attachmentAbortV4(params: QuinAgentAttachmentTerminalParams): Promise<void>;
  /** Desktop local 已发送视频 source query；远端与 Web 返回 chunked。 */
  attachmentPreviewSourceV4(
    params: QuinAgentAttachmentPreviewSourceParams,
  ): Promise<V4AttachmentPreviewSourceResult>;
  /** 已发送 image/video 只读分块查询；connection scope 注入可信 workspace 连接。 */
  attachmentReadV4(params: QuinAgentAttachmentReadParams): Promise<V4AttachmentReadResult>;
  /** Share 读取 userInput 附件，允许 text/plain 等非媒体类型。 */
  conversationAttachmentReadV4(
    params: QuinAgentConversationAttachmentReadParams,
  ): Promise<V4ConversationAttachmentReadResult>;
  /** Share 选择阶段只读 userInput 附件元数据，不读取完整内容。 */
  conversationAttachmentStatV4(
    params: QuinAgentConversationAttachmentStatParams,
  ): Promise<V4ConversationAttachmentStatResult>;
  /** workspace 级下行帧流（v4/conversation/frame），renderer 侧按 topic 自行路由。 */
  onDynamicConversationFrame(
    params: QuinAgentWorkspaceTarget,
  ): Event<ConversationTopicWireCandidate>;
  /**
   * 会话生命周期事实，独立于可被释放的 conversation publisher：
   * 会话在停/已停时仍要能通知到观察者（扩展宿主据此把镜像标记为 detached）。
   */
  onDynamicSessionLifecycle(
    params: QuinAgentWorkspaceTarget,
  ): Event<import("@quin/shared").SessionLifecycleSnapshot>;
  /**
   * workspace 级 live 会话活动事实（轮次起止 / 工具与权限生命周期）；
   * connection facade 仅向可信 desktop-continuous 下游暴露。
   */
  onDynamicConversationActivityFact(
    params: QuinAgentWorkspaceTarget,
  ): Event<ConversationActivityFact>;
  /**
   * 当前模型请求的上下文构成（docs/plugins/extension-host.md §16.9）。
   * **可选**：只有实现了该能力的 agent 才提供，旧 CLI 缺席时扩展进程拿不到该能力。
   */
  getContextComposition?(params: QuinAgentContextCompositionParams): Promise<ContextComposition | null>;
  /** 上下文构成变更：只带修订号，live-only；收到后按需调 `getContextComposition`。 */
  onDynamicContextCompositionChanged?(
    params: QuinAgentWorkspaceTarget,
  ): Event<ContextCompositionChangedEvent>;
  /** 模型请求指标（耗时与 usage），供扩展进程算生成速率；旧 CLI 缺席即无此通知。 */
  onDynamicModelRequestMetrics?(
    params: QuinAgentWorkspaceTarget,
  ): Event<ModelRequestMetricsFact>;
  /**
   * 输入框 `@` 面板的插件 MCP 工具候选项（docs/plugins/extension-host.md §16.6）。
   * 只在内存中的会话上调插件工具；旧 CLI 没有该查询时缺席。
   */
  getPluginMentionItems?(
    params: QuinAgentPluginMentionItemsParams,
  ): Promise<QuinAgentPluginMentionItemsResult>;
  /** 当前窗口全部本地 live task 的 CUA 权限观察；历史、远程与 replayable 不在此事件面。 */
  onDynamicCuaPermissionObservation(): Event<QuinAgentCuaPermissionObservation>;
  /** 本地桌面窗口创建插件页面；不依赖 conversation 订阅，不用于历史回放。 */
  onDynamicPluginUiToolResult(): Event<QuinAgentPluginUiToolResult>;
  // ── sessions-index 通道（列表活性）──
  subscribeSessionsIndexV4(
    params: QuinAgentSessionsIndexSubscribeParams,
  ): Promise<V4SessionsIndexSubscribeResult>;
  resyncSessionsIndexV4(
    params: QuinAgentConversationResyncParams,
  ): Promise<V4ConversationResyncResult>;
  unsubscribeSessionsIndexV4(params: QuinAgentConversationUnsubscribeParams): Promise<void>;
  /** workspace 级 sessions-index 下行帧流（与 conversation 同一通知，按 topic 前缀分流）。 */
  onDynamicSessionsIndexFrame(
    params: QuinAgentWorkspaceTarget,
  ): Event<SessionsIndexTopicWireCandidate>;
  // ── workspace-config 通道（配置目录活性；task-index syncer 消费）──
  subscribeWorkspaceConfigV4(
    params: QuinAgentWorkspaceConfigSubscribeParams,
  ): Promise<V4WorkspaceConfigSubscribeResult>;
  resyncWorkspaceConfigV4(
    params: QuinAgentConversationResyncParams,
  ): Promise<V4ConversationResyncResult>;
  unsubscribeWorkspaceConfigV4(params: QuinAgentConversationUnsubscribeParams): Promise<void>;
  /** workspace 级 workspace-config 下行帧流（与 conversation 同一通知，按 topic 前缀分流）。 */
  onDynamicWorkspaceConfigFrame(
    params: QuinAgentWorkspaceTarget,
  ): Event<WorkspaceConfigTopicWireCandidate>;
  /**
   * （CLI 重连重订）：agent 进程换代通知（超时回收/崩溃后重新拉起）。
   * v4 订阅活在 CLI 进程内存，进程换代即失效；订阅方（task-index syncer 等）
   * 收到后必须对该 workspaceKey 重发 subscribe，否则帧流静默中断。
   */
  onAgentRuntimeRestarted(listener: (event: { workspaceKey: string }) => void): IDisposable;
  /**
   * Agent client 在 service 内完成登记后发布 available，当前 client 关闭后发布 unavailable。
   * 这是被动 observer attach/detach 的唯一生命周期信号，不表达用户使用租约。
   */
  onAgentRuntimeLifecycle?: (
    listener: (event: QuinAgentRuntimeLifecycleEvent) => void,
  ) => IDisposable;
  /**
   * 当前 workspace 的后台 runtime 意外退出（不是回收、换代或关闭）。
   * 只用于说明原因；会话状态收口以重连后的 CLI 投影为准。远端附件没有该事件，调用方需容忍缺失。
   */
  /**
   * 当前 runtime 是否支持「选区批注随引用发送」。未声明即不支持，UI 回退到普通引用。
   */
  supportsConversationQuoteComment?: (target: {
    workspacePath: string;
    workspaceIdentity?: string;
  }) => Promise<boolean>;
  onAgentRuntimeExited?: (
    listener: (event: QuinAgentRuntimeExitedEvent) => void,
  ) => IDisposable;
  /** 当前 desktop-local CUA turn 是否仍在执行，用于 Helper recovery 避免中途回收 Agent。 */
  hasActiveCuaOperationTurn(): boolean;
  disposeWorkspace(params: QuinAgentWorkspaceTarget): Promise<void>;
  disposeAll(): void;
}

export const IQuinAgentService = createServiceDescriptor<IQuinAgentService>(
  ServiceChannels.QuinAgent,
);
