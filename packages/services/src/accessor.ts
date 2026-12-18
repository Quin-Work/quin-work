import type { IGenUiService } from "./gen-ui/contract.js";
import { IOffPeakTaskService } from "./session/offPeakTask.js";
import type { ICodingPlanSubscriptionService } from "./coding-plan-subscription/codingPlanSubscription.js";
import type { IHighspeedCardService } from "./highspeed/highspeedCard.js";
import type { IPluginUiBridgeService } from "./plugin-ui-bridge/contract.js";
import type { IPluginUiSamplingService } from "./plugin-ui-bridge/samplingContract.js";
import type { IPluginUiAppToolsService } from "./plugin-ui-bridge/appToolsContract.js";
import type {
  IExtensionGrantsService,
  IExtensionsService,
  IExtensionViewsService,
} from "./extensions/index.js";
import type { IFileService } from "./file/file.js";
import type { IMediaPreviewService } from "./media-preview/mediaPreview.js";
import type { ICloudContentService } from "#src/cloud-content/cloudContent.js";
import type { IMarketingTouchService } from "#src/marketing-touch/marketingTouch.js";
import type { IGitService } from "./git/git.js";
import type { IGitCheckpointService } from "./git/gitCheckpoint.js";
import type { ISystemService } from "./system/system.js";
import type { ITerminalService } from "./terminal/terminal.js";
import type { IHostFactsService } from "./setting/hostFacts.js";
import type { ISettingService } from "./setting/setting.js";
import type { ICredentialService } from "./credential/credential.js";
import type { IBroadcastService } from "./broadcast/broadcast.js";
import type { IQuinTaskService } from "./session/quinTaskService.js";
import type { IQuinAgentService } from "./agent-runtime/quinAgent.js";
import type { IQuinSessionService } from "./session-runtime/quinSession.js";
import type { ICuaPermissionService } from "./cua-permission-broker/cuaPermissionService.js";
import type { IBotsService } from "./bots/bots.js";
import type { IFileWatcherService } from "./fileWatcher/fileWatcher.js";
import type { IOAuthService } from "./oauth/oauth.js";
import type {
  IModelSelectionService,
  IProviderSettingsService,
} from "./model-provider/providerFacadeServices.js";
import type { IUsageStatsService } from "./usage-stats/usageStats.js";
import type { IClientConfigService } from "./client-config/clientConfig.js";
import type { IClientScenesService } from "./client-scenes/clientScenes.js";
import type { ISkillsService } from "./skills/skills.js";
import type { ISkillSyncService } from "./skill-sync/skillSync.js";
import type { IMcpSyncService } from "./mcp-sync/mcpSync.js";
import type { IPluginSyncService } from "./plugin-sync/pluginSync.js";
import type { IPluginsService } from "./plugins/plugins.js";
import type { IPluginManagementService } from "./plugins/pluginManagement.js";
import type { ISubagentsService } from "./subagents/subagents.js";
import type { ICommandsService } from "./commands/commands.js";
import type { IHooksService } from "./hooks/hooks.js";
import type { IEvolutionService } from "./evolution/evolution.js";
import type { IMemoryService } from "./memory/memory.js";
import type { IIdentityService } from "./identity/identity.js";
import type { ICanvasService } from "./canvas/canvas.js";
import type { ILibraryService } from "./library/library.js";
import type { ICuaActionConfirmationService } from "./cua-permission-broker/cuaActionConfirmation.js";
import type { IOutputStyleService } from "./output-style/outputStyle.js";
import type { ISettingsSyncService } from "./settings-sync/settingsSync.js";
import type { IFeedbackService } from "./feedback/feedback.js";
import type { IPromptAttachmentTransferService } from "./prompt-attachment-transfer/promptAttachmentTransfer.js";
import type { IWindowControllerService } from "./window-controller/windowController.js";
import type { IOnboardingRecordService } from "./onboarding/onboardingRecord.js";
import type { INetworkActivityService } from "./network/networkActivity.js";
import type { IToolArtifactsService } from "./session/toolArtifacts.js";
import type { IAuditLogService } from "./audit/auditLogService.js";
import type { ILocalFeatureConfigService } from "./features/localFeatureConfig.js";
import type { IConversationShareService } from "./conversation-share/conversationShare.js";

/** UI 层消费的统一服务接口 */
export interface IServiceAccessor {
  readonly fileService: IFileService;
  readonly mediaPreviewService?: IMediaPreviewService;
  readonly cloudContentService?: ICloudContentService;
  readonly marketingTouchService?: IMarketingTouchService;
  readonly gitService: IGitService;
  readonly gitCheckpointService: IGitCheckpointService;
  readonly systemService: ISystemService;
  readonly terminalService: ITerminalService;
  readonly settingService: ISettingService;
  /** Onboarding 完成记录（本地持久化）；旧测试 double / 不支持的 host 可不提供。 */
  readonly onboardingRecordService?: IOnboardingRecordService;
  /**
   * Host 出网记录（FR-3.9 隐私仪表盘）。
   * 可选：只有**本机 Host** 才有这份进程内缓冲；远端 workspace 的 Host 与 Web 端不提供，
   * 此时设置页的隐私分节显示"当前连接不提供出网记录"，而不是报错或假装为空。
   */
  readonly networkActivityService?: INetworkActivityService;
  /** 工具产物清单（FR-20 画布）；只有本机 Host 提供（远端/Web 缺席即整块不渲染）。 */
  readonly toolArtifactsService?: IToolArtifactsService;
  /**
   * 宿主事实（沙箱副本占用、本地工作流模板存在性）；同样只有本机 Host 提供。
   * 缺席时设置页**不渲染**这两行——不显示比显示"0 份/不存在"更诚实：
   * 后者与"这台机器真的没有"是两件事。
   */
  readonly hostFactsService?: IHostFactsService;
  /** 审计事件查询（FR-4.7）；只有建了审计文件的 Host 提供（缺席即说明"这次连接不提供审计"）。 */
  readonly auditLogService?: IAuditLogService;
  /**
   * 本机功能灰度面（闲时任务 / 动态工作流）。永远注册：开关缺省是关闭，而不是"没有这个面"——
   * UI 据此拿到一份明确的 `enabled: false`，不用把缺席当成灰度未命中。
   */
  readonly localFeatureConfigService: ILocalFeatureConfigService;
  readonly credentialService: ICredentialService;
  readonly broadcastService: IBroadcastService;
  readonly quinTaskService: IQuinTaskService;
  /** 窗口 Host 聚合面；旧 server wire 或测试 double 可暂不提供。 */
  readonly windowControllerService?: IWindowControllerService;
  readonly quinAgentService: IQuinAgentService;
  readonly quinSessionService: IQuinSessionService;
  // CUA 是 opt-in 内测特性：local macOS host 提供，远端 等 host 没有。可选避免连锁必填。
  readonly cuaPermissionService?: ICuaPermissionService;
  /** R3：Source Server 设备管理；非独立 Server 宿主不提供。 */
  readonly sourceServerManagementService?: import("#src/source-server-management/sourceServerManagement.js").ISourceServerManagementService;
  /** Source Server 端 workspace 身份解析；本地 Host 也注册一份以保持合同一致。 */
  readonly sourceServerWorkspaceService?: import("#src/source-server-workspace/sourceServerWorkspace.js").ISourceServerWorkspaceService;
  /** R3：本 Host 权威项目服务（项目树、目录分配、会话准备）。 */
  readonly projectService?: import("./project/contract.js").IProjectService;
  /** 任务分组：侧栏分组视图的读写入口（与项目/远端入口共用组织态库）。 */
  readonly taskGroupService?: import("./task-groups/contract.js").ITaskGroupService;
  /** 受管 worktree 的创建编排；只有桌面 base attachment 提供，手机与旧 Host 缺省。 */
  readonly managedWorktreeService?: import("./managed-worktree-tasks/contract.js").IManagedWorktreeService;
  /** 受管 worktree 的设备级管理（设置页）；本机 base 或远端设备的 source-settings attachment 提供。 */
  readonly managedWorktreeInventoryService?: import("./managed-worktree-tasks/contract.js").IManagedWorktreeInventoryService;
  /** R3：远端项目（Source 设备）目录与缓存。 */
  readonly remoteProjectService?: import("./remote-projects/contract.js").IRemoteProjectService;
  /** 数据同步：设备配置下发进度（可选，非设备宿主不提供）。 */
  readonly providerProvisioningStatusService?: import("#src/provider-provisioning-status/contract.js").IProviderProvisioningStatusService;
  /** 数据同步：设备级同步状态（上次推送结果）。 */
  readonly deviceSyncStateService?: import("#src/data-sync/contract.js").IDeviceSyncStateService;
  /** 数据同步：用户配置面（技能/MCP/插件/命令/hooks）。 */
  readonly userConfigSyncService?: import("#src/data-sync/contract.js").IUserConfigSyncService;
  readonly conversationShareService: IConversationShareService;
  readonly botsService: IBotsService;
  readonly fileWatcherService: IFileWatcherService;
  readonly oauthService: IOAuthService;
  /** 当前 Environment 的 Provider 配置与设置视图。 */
  readonly providerSettingsService: IProviderSettingsService;
  /** 当前 Environment Registry 发布的唯一模型选择 View。 */
  readonly modelSelectionService: IModelSelectionService;
  readonly usageStatsService: IUsageStatsService;
  readonly clientConfigService: IClientConfigService;
  readonly clientScenesService: IClientScenesService;
  /** 闲时任务管理（独立服务面）。 */
  readonly offPeakTaskService: IOffPeakTaskService;
  readonly highspeedCardService: IHighspeedCardService;
  readonly skillsService: ISkillsService;
  readonly skillSyncService: ISkillSyncService;
  readonly mcpSyncService: IMcpSyncService;
  /** 插件 UI 桥；web 或旧 host 可不提供，UI 据此回退普通 MCP 卡片。 */
  readonly genUiService?: IGenUiService;
  readonly pluginUiBridgeService?: IPluginUiBridgeService;
  /** 页面 sampling；只有桌面本地任务开放。 */
  readonly pluginUiSamplingService?: IPluginUiSamplingService;
  /** App-Provided Tools；只有桌面本地 agent 时存在。 */
  readonly pluginUiAppToolsService?: IPluginUiAppToolsService;
  readonly pluginSyncService: IPluginSyncService;
  readonly pluginsService: IPluginsService;
  /** 设置页插件管理（UI 不再直触 quinAgentService 的 plugins/* 面） */
  readonly pluginManagementService: IPluginManagementService;
  /** 仅桌面本机 Host 注册：扩展门面（docs/plugins/extension-host.md §3.5）。Web / 手机 / 远端不提供。 */
  readonly extensionsService?: IExtensionsService;
  /** 仅桌面本机 Host 注册：扩展视图（与 extensionsService 同一开关）。Web / 手机 / 远端不提供。 */
  readonly extensionViewsService?: IExtensionViewsService;
  /** 仅桌面本机 Host 注册：扩展授权（与 extensionsService 同一开关，§17.7）。Web / 手机 / 远端不提供。 */
  readonly extensionGrantsService?: IExtensionGrantsService;
  readonly subagentsService: ISubagentsService;
  readonly commandsService: ICommandsService;
  readonly hooksService: IHooksService;
  readonly memoryService: IMemoryService;
  /** 称呼与身份（FR-19）：per-user 的身份文件读写。 */
  readonly identityService: IIdentityService;
  /** 无限画布（FR-20）：画布文档的读写。 */
  readonly canvasService: ICanvasService;
  /** 资料库：目录树 / 稳定文本 / 修订 / 检索。本机 Host 提供；远端/Web 缺席时不渲染。 */
  readonly libraryService?: ILibraryService;
  /** 聊天 Bot 网关（需求 N4）：绑定与入站入口；未装配时为空。 */
  /** 聊天 Bot 平台连接（需求 N4）：凭据配置、连接状态与重连；未装配时为空。 */
  /** Computer Use 动作前确认（FR-7.7）：待确认动作的列出与答复；未装配时为空。 */
  readonly cuaActionConfirmationService?: ICuaActionConfirmationService;
  /** 进化面板：提案 / 回放证据 / 应用与回滚；旧 host 可不提供。 */
  readonly evolutionService?: IEvolutionService;
  /** 输出风格（output styles）方案管理：列表 / 新增 / 更新 / 删除。 */
  readonly outputStyleService: IOutputStyleService;
  /** Coding Plan 订阅（上游 v3.15.1）：desktop 远端连接装配注册；旧装配可不提供。 */
  readonly codingPlanSubscriptionService?: ICodingPlanSubscriptionService;
  readonly settingsSyncService: ISettingsSyncService;
  readonly feedbackService: IFeedbackService;
  readonly promptAttachmentTransferService: IPromptAttachmentTransferService;
}
