/* eslint-disable max-lines -- 纯 re-export barrel：按模块分区逐行维护公开面，拆文件只会增加跳转成本。 */
// Descriptors & collection (browser-safe)
export { type ServiceDescriptor, createServiceDescriptor } from "./descriptors.js";
export { ServiceCollection, type ServiceExposurePolicy } from "./collection.js";
export {
  IModelSelectionService,
  IProviderSettingsService,
  type ModelDiscoveryDetails,
  type ModelDiscoveryResult,
  type ModelSelectionView,
  type ModelSelectionViewInput,
  type ProviderSettingsModelDiscoveryRequest,
  type ProviderSettingsProviderView,
  type ProviderSettingsView,
} from "./model-provider/providerFacadeServices.js";
export {
  createAccountRequestAuthService,
  type IAccountRequestAuthService,
  type AccountRequestAuthInput,
  type AccountRequestAuthMaterial,
  type AccountRequestAuthResolver,
} from "./model-provider/accountRequestAuthService.js";
export { IProviderProvisioningTargetService } from "./model-provider/providerProvisioning.js";
export {
  collectServiceMemoryDiagnostics,
  memoryDiagnosticsRegistry,
  registerMemoryDiagnosticsProvider,
} from "./memoryDiagnostics.js";

// Accessor
export type { IServiceAccessor } from "./accessor.js";
// 受管 worktree：UI 与 client 只经这个入口读服务描述符（docs/git/worktree.md §3）。
export {
  IManagedWorktreeInventoryService,
  IManagedWorktreeService,
  type StartManagedWorktreeCreationResult,
} from "./managed-worktree-tasks/contract.js";
export {
  ConversationShareServiceError,
  createUnsupportedConversationShareService,
  IConversationShareService,
} from "./conversation-share/conversationShare.js";
export type {
  ConversationShareSelection,
  ConversationShareManagedShare,
  ConversationShareManagedSharePage,
  ConversationSharePublishProgress,
  ConversationShareImportProgress,
  ImportConversationShareInput,
  ImportConversationShareResult,
  ImportedConversationShare,
  ConversationShareServiceErrorKind,
  ConversationShareFailureIssue,
  ConversationShareFailureIssueCode,
  ConversationSharePreflightInput,
  ConversationSharePreflightResult,
  ConversationShareAllowedArtifact,
  ConversationShareTurnPreflightResult,
  PublishTextConversationInput,
} from "./conversation-share/conversationShare.js";
// Conversation share 的具体实现依赖 Node 文件系统，只能从 @quin/services/node 引入；
// 根入口必须保持 browser-safe，避免 renderer 解析到 node:* 模块。

// File service — IFileService is both a type (interface) and value (descriptor)
export { IFileService } from "./file/file.js";
export { IMediaPreviewService } from "./media-preview/mediaPreview.js";
export { ICloudContentService } from "#src/cloud-content/cloudContent.js";
export { IMarketingTouchService } from "#src/marketing-touch/marketingTouch.js";
export type { MediaPreviewPreparation } from "./media-preview/mediaPreview.js";

// Git service — IGitService is both a type (interface) and value (descriptor)
export { IGitService } from "./git/git.js";
export { IGitCheckpointService } from "./git/gitCheckpoint.js";

// System service — ISystemService is both a type (interface) and value (descriptor)
export { ISystemService } from "./system/system.js";

// Terminal service — ITerminalService is both a type (interface) and value (descriptor)
export { ITerminalService } from "./terminal/terminal.js";

// Setting service — ISettingService is both a type (interface) and value (descriptor)
export { ISettingService } from "./setting/setting.js";

// Credential service — ICredentialService is both a type (interface) and value (descriptor)
export { ICredentialService } from "./credential/credential.js";

// Broadcast service — IBroadcastService is both a type (interface) and value (descriptor)
export { IBroadcastService } from "./broadcast/broadcast.js";

// Onboarding 完成记录服务（本地持久化，后续上传服务器）
export { IOnboardingRecordService } from "./onboarding/onboardingRecord.js";
export type {
  CreateOnboardingRecordServiceOptions,
  OnboardingRecordServiceFactory,
} from "./onboarding/onboardingRecord.js";
// 这里只能导出 descriptor 和类型。根 index 会被 renderer 经 value import 拉进浏览器包，
// 若 value 导出 createOnboardingRecordService，会连带 fs/atomicFileUtils → @quin/shared/node →
// node:timers/promises 整条 Node 链进浏览器，模块加载直接抛错导致整个应用黑屏。
// 工厂函数由 host 侧（node.ts）与测试从实现文件路径直接导入，与 createSettingService 同惯例。

// Host 出网记录（FR-3.9 隐私仪表盘的数据面）：同样只导出 descriptor（类型走 @quin/shared）。
export { INetworkActivityService } from "./network/networkActivity.js";

// 工具产物清单（FR-20 画布）：同样只导出 descriptor（实现走 node.ts 直连）。
export { IToolArtifactsService } from "./session/toolArtifacts.js";
// 描述符与形状都在 `setting/hostFacts.ts`（浏览器安全）；读文件的实现在 node 侧，不进这里。
export { IHostFactsService } from "./setting/hostFacts.js";
export type { HostFacts, HostFactsSandboxCopies, HostFactsWorkflow } from "./setting/hostFacts.js";

// 审计事件查询（FR-4.7）：同上，只导出 descriptor；`AuditEvent` 类型已在下方
// events.js 那一块按值/类型导出，这里不重复。
export {
  AUDIT_QUERY_DEFAULT_LIMIT,
  AUDIT_QUERY_MAX_LIMIT,
  IAuditLogService,
} from "./audit/auditLogService.js";
export type {
  BroadcastClaimAcquireResult,
  BroadcastClaimLease,
  BroadcastMessage,
} from "./broadcast/broadcast.js";

// Quin task wrapper service — task 列表/置顶/归档等 app 侧包装状态入口。
export { IQuinTaskService } from "./session/quinTaskService.js";
// Coding Plan 订阅服务（上游 v3.15.1）：desktop 远端连接装配依赖。
export {
  ICodingPlanSubscriptionService,
  type OffPeakClientConfig,
} from "./coding-plan-subscription/codingPlanSubscription.js";
export { createCodingPlanSubscriptionService } from "./coding-plan-subscription/codingPlanSubscriptionService.js";
export type {
  QuinArchivedTaskDeletionResult,
  QuinModelTrajectory,
  QuinModelTrajectoryCallSource,
  QuinModelTrajectoryCallSourceKind,
  QuinModelTrajectoryContentPart,
  QuinModelTrajectoryMessage,
  QuinModelTrajectoryRecord,
  QuinModelTrajectoryUsage,
  QuinTaskListKind,
  QuinTaskListQuery,
  QuinTaskListResult,
  QuinTaskListSortBy,
  QuinTaskListWorkspaceScope,
  QuinTaskReadyOutcome,
  QuinGroupedTaskRef,
  QuinGroupedTaskView,
  QuinGroupedTaskViewNode,
  QuinGroupedTaskViewOrderInput,
  QuinGroupedTaskViewQuery,
  QuinGroupedTaskViewStructure,
  QuinGroupedTaskViewStructureMember,
  QuinGroupedTaskViewStructureTopOrder,
  QuinGroupedTaskViewTopLevelNodeRef,
  QuinTaskGroup,
  QuinTaskGroupColor,
} from "./session/quinTaskService.js";
export type { QuinTaskListItem } from "./session/quinTaskListTypes.js";

export {
  IWindowControllerService,
  isArchivedTaskDeletionBatchUnsupported,
} from "./window-controller/windowController.js";
export type {
  ProjectDisplayOrderKey,
  WindowHostControllerFrame,
  WindowHostControllerMutation,
  WindowHostControllerTaskListItem,
  WindowHostControllerTaskListResult,
  WindowHostTaskUnreadSignal,
  WindowHostTasksRemovedSignal,
} from "./window-controller/windowController.js";

// Quin Work agent service — IQuinAgentService is both a type (interface) and value (descriptor)
export {
  IQuinAgentService,
  type QuinAgentLocalRuntimeChildProcesses,
  QUIN_AGENT_RUNTIME_UNAVAILABLE_CODE,
} from "./agent-runtime/quinAgent.js";
export {
  isQuinAgentMcpStatusModeUnsupportedError,
  QUIN_AGENT_MCP_STATUS_MODE_UNSUPPORTED_ERROR_CODE,
  QuinAgentMcpStatusModeUnsupportedError,
} from "./agent-runtime/quinAgentErrors.js";
export {
  createQuinAgentConnectionScope,
  readTrustedQuinAgentV4Connection,
} from "./agent-runtime/quinAgentConnectionScope.js";
export type {
  QuinAgentConnectionScope,
  QuinAgentV4ClientMode,
  QuinAgentV4ConnectionContext,
} from "./agent-runtime/quinAgentConnectionScope.js";
export type {
  QuinAgentAttachmentBeginParams,
  QuinAgentAttachmentChunkParams,
  QuinAgentAttachmentTerminalParams,
  QuinAgentCreateSessionParams,
  QuinAgentCuaPermissionObservation,
  QuinAgentPluginUiToolResult,
  QuinAgentInitializeResult,
  QuinAgentStorageStartupSnapshot,
  QuinAgentRuntimeLifecycleEvent,
  QuinAgentRuntimeExitedEvent,
  QuinAgentRuntimePolicy,
  QuinAgentReadSessionParams,
  QuinAgentRespondProviderRuntimeHeadersParams,
  QuinAgentResumeSessionParams,
  QuinAgentRunAutomationNowResult,
  QuinAgentSavedWorkflowTarget,
  QuinAgentSendPromptParams,
  QuinAgentServiceEvent,
  QuinAgentSessionSubscribeParams,
  QuinAgentSessionTarget,
  QuinAgentSetModeParams,
  QuinAgentSetModelParams,
  QuinAgentSetThoughtLevelParams,
  QuinAgentWorkspaceTarget,
} from "./agent-runtime/quinAgent.js";

// Quin session service — app-facing session facade without Quin Agent naming.
export { IQuinSessionService } from "./session-runtime/quinSession.js";
export type {
  QuinSessionCreateParams,
  QuinSessionEventsParams,
  QuinSessionInitializeResult,
  QuinSessionListParams,
  QuinSessionMessagesParams,
  QuinSessionReadParams,
  QuinSessionResumeParams,
  QuinSessionServiceEvent,
  QuinSessionSetModeParams,
  QuinSessionSetModelParams,
  QuinSessionSetThoughtLevelParams,
  QuinSessionSubscribeParams,
  QuinTaskTarget,
  QuinSessionWorkspaceTarget,
} from "./session-runtime/quinSession.js";

// Bots service — IBotsService is both a type (interface) and value (descriptor).
export { IBotsService } from "./bots/bots.js";
export type {
  BotBindCodeResult,
  BotCreateBindCodeParams,
  BotListWorkspaceRefsParams,
  BotRemoteWorkspaceResolution,
  BotRemoteWorkspaceResolver,
  BotSaveBotParams,
  BotStorageIssue,
  BotTestResult,
} from "./bots/bots.js";

// Hooks service — IHooksService is both a type (interface) and value (descriptor).
export { IHooksService } from "./hooks/hooks.js";

// 无限画布（FR-20）—— ICanvasService 既是类型（接口）也是值（descriptor）。
export { ICanvasService } from "./canvas/canvas.js";
export { boardSnapshotSchema } from "./canvas/boardSnapshot.js";
export {
  CANVAS_DOCUMENT_VERSION,
  CANVAS_ID_PATTERN,
  CANVAS_MAX_NODES,
  CanvasDocumentError,
  canvasDocumentSchema,
  canvasNodeSchema,
  canvasViewportSchema,
  createEmptyCanvasDocument,
  summarizeCanvasDocument,
} from "./canvas/canvas.js";
export type {
  CanvasDocument,
  CanvasDocumentSummary,
  CanvasNode,
  CanvasNodeKind,
} from "./canvas/canvas.js";

// 资料库—— ILibraryService 既是类型（接口）也是值（descriptor）。
// 注意：createLibraryService 是 node 实现（依赖 fs / @quin/shared/node），与 canvas 等所有
// 实现工厂一样**只从 ./node.ts 的 node 入口导出**——放进本 barrel 会把 node 模块链
// （node:timers/promises 顶层 import）拉进浏览器渲染层，模块求值即抛错导致整页白屏。
export { ILibraryService } from "./library/library.js";
export type {
  LibraryEntry,
  LibraryFolder,
  LibraryItem,
  LibrarySearchHit,
  LibraryTree,
  SyncWorkspaceArtifactsInput,
  SyncWorkspaceArtifactsResult,
} from "./library/library.js";

// 称呼与身份（FR-19）—— IIdentityService 既是类型（接口）也是值（descriptor）。
export { IIdentityService } from "./identity/identity.js";
export type {
  IdentityExportResult,
  IdentityFilePatch,
  IdentityImportResult,
  IdentityOverlayInput,
  IdentitySoulPatch,
  IdentityUserPatch,
  IdentityView,
  IdentityWriteResult,
} from "./identity/identity.js";
export type {
  AddressStyle,
  BehaviorDropReason,
  DroppedBehaviorEntry,
  EffectiveBehavior,
  IdentityScanHit,
  IdentitySnapshot,
  IdentityWarning,
} from "./identity/identity.js";

// Memory service — IMemoryService is both a type (interface) and value (descriptor).
export {
  IMemoryService,
  PROJECT_MEMORY_FILE_CHANGED_ERROR_CODE,
  PROJECT_MEMORY_FILE_EXISTS_ERROR_CODE,
  PROJECT_MEMORY_PREVIEW_LIMIT_EXCEEDED_ERROR_CODE,
} from "./memory/memory.js";
export type { ProjectMemoryFileSummary, ProjectMemoryWorkspaceSummary } from "./memory/memory.js";
export {
  planMemorySweep,
  textSimilarity,
  type MemoryLifecycleEntry,
  type MemorySweepDecision,
  type MemorySweepPlan,
  type MemorySweepOptions,
  type MemorySweepReason,
} from "./memory/memoryLifecycle.js";
export { readProjectMemoryMetadata } from "./memory/memoryFrontmatter.js";
// Evolution service — 同样是 interface + 描述符同名的写法。
export {
  EVOLUTION_PROPOSAL_NOT_FOUND_ERROR_CODE,
  EVOLUTION_REPLAY_REJECTED_ERROR_CODE,
  EVOLUTION_WORKSPACE_NOT_FOUND_ERROR_CODE,
  IEvolutionService,
} from "./evolution/evolution.js";
export type { EvolutionWorkspaceState } from "./evolution/evolution.js";

// OutputStyle service — IOutputStyleService is both a type (interface) and value (descriptor).
export { IOutputStyleService } from "./output-style/outputStyle.js";
export type { SessionRealtimePort } from "./session/sessionRealtimePort.js";

// FileWatcher service — IFileWatcherService is both a type (interface) and value (descriptor)
export { IFileWatcherService } from "./fileWatcher/fileWatcher.js";

// OAuth service — IOAuthService is both a type (interface) and value (descriptor)
export { IOAuthService } from "./oauth/oauth.js";

// UsageStats service — IUsageStatsService is both a type (interface) and value (descriptor)
export { IUsageStatsService } from "./usage-stats/usageStats.js";
// 额度快照：renderer 只消费类型（数据由服务端查询后经 RPC 回传，凭据不出进程）。
export type {
  UsageBalanceSnapshot,
  UsageBalanceUnavailableReason,
  UsageBalanceWindow,
} from "./usage-stats/providers/types.js";

// Storage（资源管理器「存储」tab）：数据类型在 @quin/shared；这里只导出服务接口与卷分组纯函数
export type { IStorageService } from "./storage/contract.js";

// 本机功能灰度面（闲时任务 / 动态工作流）：官方灰度开关下线后的替代口径，同样压进子 barrel 控行数。
export * from "./features/index.js";

// 数据同步：这里只导出契约，Node 实现走 services/node.ts（barrel 不能带入 node:fs）。
export { IDeviceSyncStateService, IUserConfigSyncService } from "./data-sync/index.js";
export { IProviderProvisioningStatusService } from "./provider-provisioning-status/index.js";
export type { IDataSyncCategoryService } from "./data-sync/index.js";
export {
  IClientScenesService,
  type ClientSceneConfig,
  type ClientSceneItem,
  type ClientSceneOption,
  type ClientSceneResponseBody,
  type ClientScenesResponse,
} from "./client-scenes/clientScenes.js";
export { isValidCronExpr } from "./session/automationCronValidation.js";
// 闲时任务管理服务（与 automation 服务面独立）；接口/描述符 browser-safe。
export { IOffPeakTaskService } from "./session/offPeakTask.js";
export type { OffPeakUpdateTaskParams } from "./session/offPeakTask.js";

// 手机项目树的实时待处理交互叠加（宿主侧装配用）。
export {
  buildPendingInteractionSignature,
  createWebRemoteProjectTreeActivityBridge,
  decorateProjectServiceWithTaskActivity,
  overlayProjectTreeTaskActivity,
} from "./window-project-directory/webRemoteProjectTreeActivity.js";
export type { WebRemoteProjectTask } from "./window-project-directory/webRemoteProjectTreeActivity.js";

// Skills service — ISkillsService is both a type (interface) and value (descriptor)
export { ISkillsService } from "./skills/skills.js";
export { ISkillSyncService } from "./skill-sync/skillSync.js";
export { IMcpSyncService } from "./mcp-sync/mcpSync.js";
export { IPluginSyncService } from "./plugin-sync/pluginSync.js";
export {
  ICuaPermissionService,
  type CuaPermissionState,
  type CuaPermissionRestartOptions,
  type CuaPermissionStatus,
  type CuaPermissionStatusQueryOptions,
  type CuaPermissionStatusResult,
  type CuaPermissionStatusUnavailable,
  isCuaPermissionStatusAvailable,
} from "./cua-permission-broker/cuaPermissionService.js";
export {
  ICuaPipSessionService,
  type CuaPipSessionService,
} from "./cua-permission-broker/cuaPipSession.js";
export { ICuaActionConfirmationService } from "./cua-permission-broker/cuaActionConfirmation.js";
// FR-4.15 的接口位：套餐/额度看板与"连接实例"都改读它。
// 导出压到子 barrel 里，是因为这个文件已经贴着 400 行上限：每加一组导出都要重排一次。
export * from "./self-hosted-account/index.js";
export type {
  CuaActionConfirmationDecision,
  CuaPendingActionConfirmation,
} from "./cua-permission-broker/cuaActionConfirmation.js";

// Plugins service — IPluginsService is both a type (interface) and value (descriptor)
export { IPluginsService } from "./plugins/plugins.js";
// 设置页插件管理薄服务（UI 平台能力面不再直触 quinAgentService）
export { IPluginManagementService } from "./plugins/pluginManagement.js";
// 扩展门面（docs/plugins/extension-host.md §3.5）：贡献表、视图、授权三组服务。
export {
  IExtensionGrantsService,
  IExtensionsService,
  IExtensionViewsService,
  type ExtensionsContributionsMessage,
} from "./extensions/index.js";

// Subagents service — ISubagentsService is both a type (interface) and value (descriptor)
export { ISubagentsService } from "./subagents/subagents.js";

// Commands service — ICommandsService is both a type (interface) and value (descriptor)
export { ICommandsService } from "./commands/commands.js";

export { ISettingsSyncService } from "./settings-sync/settingsSync.js";

export { IFeedbackService } from "./feedback/feedback.js";
export type { FeedbackUploadProgress } from "./feedback/feedback.js";
export { IPromptAttachmentTransferService } from "./prompt-attachment-transfer/promptAttachmentTransfer.js";
export type {
  PromptAttachmentStageParams,
  PromptAttachmentStageResult,
  PromptAttachmentTransferPhase,
  PromptAttachmentTransferProgress,
} from "./prompt-attachment-transfer/promptAttachmentTransfer.js";
export type {
  CreateFeedbackTicketInput,
  FeedbackAttachment,
  FeedbackAttachmentKind,
  FeedbackComment,
  FeedbackDeviceInfo,
  FeedbackListQuery,
  FeedbackListResult,
  FeedbackReporter,
  FeedbackTicketDetail,
  FeedbackTicketFramework,
  FeedbackTicketModule,
  FeedbackTicketSeverity,
  FeedbackTicketStatus,
  FeedbackTicketSummary,
  FeedbackTicketType,
} from "@quin/shared";

// 插件 UI 桥：描述符、参数类型与工厂；App-Provided Tools 另有独立描述符。
export {
  createPluginUiBridgeService,
  createPluginUiAppToolsService,
  createPluginUiSamplingService,
  IPluginUiSamplingService,
  type PluginUiSamplingParams,
  type PluginUiCancelSamplingParams,
  PluginUiBridgeError,
  IPluginUiAppToolsService,
  type PluginUiAppToolInstanceParams,
  type PluginUiAppToolCallParams,
  type PluginUiAppToolAcceptedResult,
  type PluginUiRegisterAppToolsParams,
  type PluginUiRegisterAppToolsResult,
  type PluginUiResolveAppToolCallParams,
} from "./plugin-ui-bridge/index.js";
export {
  IPluginUiBridgeService,
  type PluginUiCallToolParams,
  type PluginUiCallToolResult,
  type PluginUiPrepareSandboxParams,
  type PluginUiReadResourceParams,
  type PluginUiReadResourceResult,
  type PluginUiPluginScope,
  type PluginUiListResourcesParams,
  type PluginUiListResourcesResult,
  type PluginUiListResourceTemplatesResult,
  type PluginUiResourceSubscriptionParams,
  type PluginUiSurfaceEntry,
  type PluginUiWorkspaceTarget,
} from "./plugin-ui-bridge/contract.js";
export { IClientConfigService } from "./client-config/clientConfig.js";
export {
  AUDIT_EVENT_CLASSES,
  AuditEventClass,
  AuditOutcome,
  buildAuditEvent,
  isAuditEvent,
  isAuditEventClass,
  isAuditOutcome,
  sanitizeAuditDetail,
} from "./audit/events.js";
export type { AuditEvent, AuditEventInput } from "./audit/events.js";
// CEF 是纯文本转换（不碰文件系统），因此放在 browser-safe 根入口：
// 将来 UI 侧要把筛选结果导出给 SIEM 时不必绕到 node 入口。
export {
  CEF_DEFAULT_DEVICE_VERSION,
  CEF_DEVICE_PRODUCT,
  CEF_DEVICE_VENDOR,
  auditEventToCef,
  toCefLines,
} from "./audit/cef.js";
export type { CefSerializeOptions } from "./audit/cef.js";
// 追加式审计存储依赖 Node 文件系统，只能从 @quin/services/node 引入；
// 根入口必须保持 browser-safe，避免 renderer 解析到 node:* 模块。
export {
  DEFAULT_BASE_COOLDOWN_MS,
  DEFAULT_MAX_CONSECUTIVE_FAILURES,
  DEFAULT_MAX_COOLDOWN_MS,
  DEFAULT_MAX_TRACKED_SOURCES,
  createAuthThrottle,
} from "./accounts/authThrottle.js";
export type { AuthThrottle, AuthThrottleOptions } from "./accounts/authThrottle.js";
export {
  FORWARDED_FOR_HEADER,
  FORWARDED_PROTO_HEADER,
  resolveClientAddress,
  resolveRequestProtocol,
} from "./http/clientAddress.js";
export type { TrustedProxyConfig } from "./http/clientAddress.js";
export {
  TRUSTED_PROXIES_ENV,
  TRUSTED_PROXY_HOPS_ENV,
  parseTrustedProxyConfig,
} from "./http/trustedProxyConfig.js";
export type { ParseTrustedProxyConfigInput } from "./http/trustedProxyConfig.js";
export {
  AclPermission,
  canAccessWorkspace,
  canAnywhere,
  listAccessibleProjects,
  permissionsForRole,
  resolveWorkspaceAccess,
  roleGrantsPermission,
} from "./accounts/acl.js";
export type { WorkspaceAccess } from "./accounts/acl.js";
// 仅类型：ACL 的函数签名引用这些形状。`import type` 会被完全擦除，
// 因此这里不会把 `teamRepo.ts` 的 `node:crypto` 依赖带进 renderer。
export type { Project, TeamRepository } from "./accounts/teamRepo.js";

// 团队角色：纯逻辑，渲染进程也可用（仓库实现留在 @quin/services/node）。
export { TEAM_ROLES, hasAtLeastTeamRole, isTeamRole } from "./accounts/teamRoles.js";
export type { TeamRole } from "./accounts/teamRoles.js";

// 两套 server 共用的凭据传送契约（FR-12 第一刀）。纯逻辑，无 Hono 依赖。
export {
  SHARED_TOKEN_COOKIE_NAME,
  allowsBearerSharedToken,
  buildSharedTokenClearingCookie,
  buildSharedTokenCookie,
  isStaticFallbackAllowed,
  isTokenProtectedPath,
  parseCookieHeader,
  readSharedToken,
} from "./http/sharedToken.js";
export type { SharedTokenReading } from "./http/sharedToken.js";

// 短期一次性 host capability（FR-12 第二刀）。用 globalThis.crypto 生成，无 node: 依赖。
export {
  DEFAULT_HOST_CAPABILITY_TTL_MS,
  createHostCapabilityStore,
  createHostCapabilityValue,
} from "./http/hostCapability.js";
export type { HostCapabilityStore, HostCapabilityStoreOptions } from "./http/hostCapability.js";
// 通知（推送）：**不在根入口导出**——它们依赖 node:crypto / node:fs，
// 而根入口会被 UI 打进浏览器包（见 ui 的"浏览器图不许含 Node 内置模块"测试）。
// 需要它们的服务端/Host 从 `@quin/services/notifications` 子路径取。
export type {
  SendWebPushInput,
  WebPushFailureReason,
  WebPushRequest,
  WebPushRequestInit,
  WebPushResponse,
  WebPushResponseHeaders,
  WebPushSendResult,
  WebPushSubscription,
  WebPushUrgency,
} from "./notifications/webPushSender.js";

export { IHighspeedCardService } from "./highspeed/highspeedCard.js";
export {
  HighspeedCardService,
  createHighspeedHttpTransport,
  buildHighspeedTurnExecution,
} from "./highspeed/highspeedCardService.js";
export { createHighspeedMockTransport } from "./highspeed/highspeedMockTransport.js";

export { IGenUiService } from "./gen-ui/contract.js";
export type { GenUiPrepareParams } from "./gen-ui/contract.js";

// 项目组织态 DTO：UI 侧栏与 Host 共用同一份投影口径。
// 只导出类型与冻结常量——实现（SQLite 写入）在 `#src/project-storage`，不进浏览器入口。
export {
  LEGACY_SINGLE_ROOT_PROJECT_PREFIX,
  type ProjectDirectories,
  type ProjectRepositoryContract,
  type ProjectRoot,
  type ProjectTask,
  type ProjectTaskRef,
  type ProjectTree,
  type SaveProjectInput,
  type VirtualProject,
} from "./project-storage/contract.js";
export {
  ISourceServerManagementService,
  type UpdateConnectionProfileInput,
} from "./source-server-management/sourceServerManagement.js";
export { ISourceServerWorkspaceService } from "./source-server-workspace/sourceServerWorkspace.js";

// 项目 / 分组 / 目录导航：端口与 DTO；实现只在 Node 入口（node.ts）导出。
export { IProjectService } from "./project/contract.js";
export { ITaskGroupService } from "./task-groups/contract.js";
export type {
  TaskGroup,
  TaskGroupColor,
  TaskGroupStructure,
  GroupTaskRef,
  GroupNode,
  MoveGroupNode,
} from "./task-groups/contract.js";
export { readProjectCatalog, projectSelectionId } from "./project-catalog/index.js";
export type { ProjectCatalogPort, ProjectCatalogSnapshot } from "./project-catalog/contract.js";
export { IRemoteProjectService } from "./remote-projects/contract.js";
export type {
  RemoteProjectHost,
  RemoteProjectEntry,
  RemoteProjectCache,
  RemoteProjectDirectory,
} from "./remote-projects/contract.js";

// 项目数据测量与删除的结果类型（设置 → 项目管理的「同时删除数据」）。
export type { ProjectDataMeasure, ProjectDataDeleteResult } from "./project/data/contract.js";
