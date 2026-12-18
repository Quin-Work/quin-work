import {
  IGenUiService,
  IManagedWorktreeInventoryService,
  IManagedWorktreeService,
  IProjectService,
  IRemoteProjectService,
  ISourceServerWorkspaceService,
  ISourceServerManagementService,
} from "@quin/services";
import { ProxyChannel, type IChannelClient } from "@quin/rpc";
import {
  IFileService,
  IMediaPreviewService,
  IGitService,
  IGitCheckpointService,
  ISystemService,
  ITerminalService,
  ISettingService,
  IOnboardingRecordService,
  ICredentialService,
  IBroadcastService,
  IQuinTaskService,
  IQuinAgentService,
  IQuinSessionService,
  ICuaPermissionService,
  IConversationShareService,
  IBotsService,
  IFileWatcherService,
  IOAuthService,
  IModelSelectionService,
  IProviderSettingsService,
  IProviderProvisioningTargetService,
  IUsageStatsService,
  IClientConfigService,
  IClientScenesService,
  ICloudContentService,
  IMarketingTouchService,
  IOffPeakTaskService,
  IHighspeedCardService,
  ISkillsService,
  ISkillSyncService,
  IMcpSyncService,
  IPluginUiAppToolsService,
  IPluginUiSamplingService,
  IPluginUiBridgeService,
  IPluginSyncService,
  IPluginsService,
  IPluginManagementService,
  ISubagentsService,
  ICommandsService,
  IHooksService,
  IEvolutionService,
  ICanvasService,
  ILibraryService,
  IIdentityService,
  IMemoryService,
  ICuaActionConfirmationService,
  ILocalFeatureConfigService,
  INetworkActivityService,
  IToolArtifactsService,
  IAuditLogService,
  IOutputStyleService,
  ICodingPlanSubscriptionService,
  ISettingsSyncService,
  IFeedbackService,
  IPromptAttachmentTransferService,
  IWindowControllerService,
  type IServiceAccessor,
} from "@quin/services";

/**
 * RemoteServiceAccess — 通过 ChannelClient 自动创建类型安全的服务代理
 *
 * 新增服务只需在此添加一个 getter。
 */
export class RemoteServiceAccess implements IServiceAccessor {
  readonly fileService: IFileService;
  readonly mediaPreviewService: IMediaPreviewService;
  readonly gitService: IGitService;
  readonly gitCheckpointService: IGitCheckpointService;
  readonly systemService: ISystemService;
  readonly terminalService: ITerminalService;
  readonly settingService: ISettingService;
  readonly onboardingRecordService: IOnboardingRecordService;
  readonly credentialService: ICredentialService;
  readonly broadcastService: IBroadcastService;
  readonly quinTaskService: IQuinTaskService;
  readonly windowControllerService: IWindowControllerService;
  readonly quinAgentService: IQuinAgentService;
  readonly quinSessionService: IQuinSessionService;
  // cuaPermissionService 在 IServiceAccessor 上是可选（远端/bots host 不提供），但桌面 renderer
  // 经 RPC 一定能拿到（main host 始终注册此 descriptor；非 macOS / 未启用时方法返回 available:false）。
  readonly cuaPermissionService: ICuaPermissionService;
  readonly conversationShareService: IConversationShareService;
  readonly botsService: IBotsService;
  readonly fileWatcherService: IFileWatcherService;
  readonly oauthService: IOAuthService;
  readonly providerSettingsService: IProviderSettingsService;
  readonly modelSelectionService: IModelSelectionService;
  /** Host-only target proxy；不属于 IServiceAccessor，避免向 Renderer 暴露 Secret 写入接口。 */
  readonly providerProvisioningTargetService!: IProviderProvisioningTargetService;
  readonly usageStatsService: IUsageStatsService;
  readonly clientConfigService: IClientConfigService;
  readonly clientScenesService: IClientScenesService;
  readonly cloudContentService: ICloudContentService;
  readonly marketingTouchService: IMarketingTouchService;
  readonly offPeakTaskService: IOffPeakTaskService;
  readonly highspeedCardService: IHighspeedCardService;
  readonly skillsService: ISkillsService;
  readonly skillSyncService: ISkillSyncService;
  readonly mcpSyncService: IMcpSyncService;
  readonly genUiService: IGenUiService;
  readonly pluginUiBridgeService: IPluginUiBridgeService;
  readonly pluginUiSamplingService: IPluginUiSamplingService;
  readonly pluginUiAppToolsService: IPluginUiAppToolsService;
  readonly pluginSyncService: IPluginSyncService;
  readonly pluginsService: IPluginsService;
  readonly pluginManagementService: IPluginManagementService;
  readonly subagentsService: ISubagentsService;
  readonly commandsService: ICommandsService;
  readonly hooksService: IHooksService;
  readonly memoryService: IMemoryService;
  /** 称呼与身份（FR-19）：身份文件读写与外部变更订阅。 */
  readonly identityService: IIdentityService;
  /** 无限画布（FR-20）：画布文档的读写与列表。 */
  readonly canvasService: ICanvasService;
  /** 资料库：目录树 / 稳定文本 / 修订 / 检索。旧 host 缺 channel 时调用会显式报错。 */
  readonly libraryService: ILibraryService;
  /** Computer Use 动作前确认（FR-7.7）：列出待确认并答复。 */
  readonly cuaActionConfirmationService: ICuaActionConfirmationService;
  /** 本机功能灰度面（闲时任务 / 动态工作流）：Host 读环境变量后的快照，UI 拿它决定入口。 */
  readonly localFeatureConfigService: ILocalFeatureConfigService;
  /** 进化面板；旧 host 不注册该 channel 时字段为 undefined（面板会如实说明）。 */
  readonly evolutionService?: IEvolutionService;
  /** Host 出网记录（FR-3.9）；只有本机 Host 注册该 channel，远端 Host 下调用会明确报错（面板据此降级）。 */
  readonly networkActivityService?: INetworkActivityService;
  /** 工具产物清单（FR-20）；远端 Host / Web 不注册该 channel，调用会明确报错。 */
  readonly toolArtifactsService?: IToolArtifactsService;
  /**
   * 审计事件查询（FR-4.7）；只有**真的建了审计文件**的宿主注册该 channel，
   * 其余宿主下 `services.auditLogService` 为 undefined，面板据此说"这次连接不提供审计"。
   */
  readonly auditLogService?: IAuditLogService;
  /** 输出风格（output styles）方案管理：列表 / 新增 / 更新 / 删除。 */
  readonly outputStyleService: IOutputStyleService;
  /** Coding Plan 订阅（上游 v3.15.1）：desktop 远端连接装配注册；旧连接可不提供。 */
  readonly codingPlanSubscriptionService?: ICodingPlanSubscriptionService;
  readonly settingsSyncService: ISettingsSyncService;
  /** 项目 / 远端项目：R3 组织态投影。 */
  readonly projectService: IProjectService;
  /** 受管 worktree 的创建编排：只在桌面 base 连接上创建代理。 */
  readonly managedWorktreeService?: IManagedWorktreeService;
  /** 受管 worktree 的设备级管理（设置页）：本机 base 与声明了能力的远端 source-settings 才创建。 */
  readonly managedWorktreeInventoryService?: IManagedWorktreeInventoryService;
  readonly remoteProjectService: IRemoteProjectService;
  /** Source 端 workspace 身份解析；本地 Host 也注册一份。 */
  readonly sourceServerWorkspaceService: ISourceServerWorkspaceService;
  /** 桌面窗口 Host 专属的设备管理服务；远端/Web 连接不提供。 */
  readonly sourceServerManagementService?: ISourceServerManagementService;
  readonly feedbackService: IFeedbackService;
  readonly promptAttachmentTransferService: IPromptAttachmentTransferService;

  constructor(
    channelClient: IChannelClient,
    options: {
      sourceServerManagementService?: boolean;
      managedWorktreeService?: boolean;
      managedWorktreeInventoryService?: boolean;
    } = {},
  ) {
    this.fileService = ProxyChannel.toService<IFileService>(
      channelClient.getChannel(IFileService.channelName),
    );
    // Host 已注册 media-preview channel，但遗漏 renderer proxy 时，PreviewPane
    // 会静默回退到 8 MiB 的 file.readMediaPreview，导致大 MP4 无法打开。
    this.mediaPreviewService = ProxyChannel.toService<IMediaPreviewService>(
      channelClient.getChannel(IMediaPreviewService.channelName),
    );
    this.gitService = ProxyChannel.toService<IGitService>(
      channelClient.getChannel(IGitService.channelName),
    );
    this.gitCheckpointService = ProxyChannel.toService<IGitCheckpointService>(
      channelClient.getChannel(IGitCheckpointService.channelName),
    );
    this.systemService = ProxyChannel.toService<ISystemService>(
      channelClient.getChannel(ISystemService.channelName),
    );
    this.terminalService = ProxyChannel.toService<ITerminalService>(
      channelClient.getChannel(ITerminalService.channelName),
    );
    this.settingService = ProxyChannel.toService<ISettingService>(
      channelClient.getChannel(ISettingService.channelName),
    );
    this.onboardingRecordService = ProxyChannel.toService<IOnboardingRecordService>(
      channelClient.getChannel(IOnboardingRecordService.channelName),
    );
    this.credentialService = ProxyChannel.toService<ICredentialService>(
      channelClient.getChannel(ICredentialService.channelName),
    );
    this.broadcastService = ProxyChannel.toService<IBroadcastService>(
      channelClient.getChannel(IBroadcastService.channelName),
    );
    this.quinTaskService = ProxyChannel.toService<IQuinTaskService>(
      channelClient.getChannel(IQuinTaskService.channelName),
    );
    this.windowControllerService = ProxyChannel.toService<IWindowControllerService>(
      channelClient.getChannel(IWindowControllerService.channelName),
    );
    this.quinAgentService = ProxyChannel.toService<IQuinAgentService>(
      channelClient.getChannel(IQuinAgentService.channelName),
    );
    this.quinSessionService = ProxyChannel.toService<IQuinSessionService>(
      channelClient.getChannel(IQuinSessionService.channelName),
    );
    this.cuaPermissionService = ProxyChannel.toService<ICuaPermissionService>(
      channelClient.getChannel(ICuaPermissionService.channelName),
    );
    this.conversationShareService = ProxyChannel.toService<IConversationShareService>(
      channelClient.getChannel(IConversationShareService.channelName),
    );
    this.botsService = ProxyChannel.toService<IBotsService>(
      channelClient.getChannel(IBotsService.channelName),
    );
    this.fileWatcherService = ProxyChannel.toService<IFileWatcherService>(
      channelClient.getChannel(IFileWatcherService.channelName),
    );
    this.oauthService = ProxyChannel.toService<IOAuthService>(
      channelClient.getChannel(IOAuthService.channelName),
    );
    this.providerSettingsService = ProxyChannel.toService<IProviderSettingsService>(
      channelClient.getChannel(IProviderSettingsService.channelName),
    );
    this.modelSelectionService = ProxyChannel.toService<IModelSelectionService>(
      channelClient.getChannel(IModelSelectionService.channelName),
    );
    Object.defineProperty(this, "providerProvisioningTargetService", {
      value: ProxyChannel.toService<IProviderProvisioningTargetService>(
        channelClient.getChannel(IProviderProvisioningTargetService.channelName),
      ),
      enumerable: false,
    });
    this.usageStatsService = ProxyChannel.toService<IUsageStatsService>(
      channelClient.getChannel(IUsageStatsService.channelName),
    );
    this.clientConfigService = ProxyChannel.toService<IClientConfigService>(
      channelClient.getChannel(IClientConfigService.channelName),
    );
    this.clientScenesService = ProxyChannel.toService<IClientScenesService>(
      channelClient.getChannel(IClientScenesService.channelName),
    );
    this.cloudContentService = ProxyChannel.toService<ICloudContentService>(
      channelClient.getChannel(ICloudContentService.channelName),
    );
    this.marketingTouchService = ProxyChannel.toService<IMarketingTouchService>(
      channelClient.getChannel(IMarketingTouchService.channelName),
    );
    this.offPeakTaskService = ProxyChannel.toService<IOffPeakTaskService>(
      channelClient.getChannel(IOffPeakTaskService.channelName),
    );
    this.highspeedCardService = ProxyChannel.toService<IHighspeedCardService>(
      channelClient.getChannel(IHighspeedCardService.channelName),
    );
    this.skillsService = ProxyChannel.toService<ISkillsService>(
      channelClient.getChannel(ISkillsService.channelName),
    );
    this.skillSyncService = ProxyChannel.toService<ISkillSyncService>(
      channelClient.getChannel(ISkillSyncService.channelName),
    );
    this.mcpSyncService = ProxyChannel.toService<IMcpSyncService>(
      channelClient.getChannel(IMcpSyncService.channelName),
    );
    this.genUiService = ProxyChannel.toService<IGenUiService>(
      channelClient.getChannel(IGenUiService.channelName),
    );
    this.pluginUiBridgeService = ProxyChannel.toService<IPluginUiBridgeService>(
      channelClient.getChannel(IPluginUiBridgeService.channelName),
    );
    this.pluginUiSamplingService = ProxyChannel.toService<IPluginUiSamplingService>(
      channelClient.getChannel(IPluginUiSamplingService.channelName),
    );
    this.pluginUiAppToolsService = ProxyChannel.toService<IPluginUiAppToolsService>(
      channelClient.getChannel(IPluginUiAppToolsService.channelName),
    );
    this.pluginSyncService = ProxyChannel.toService<IPluginSyncService>(
      channelClient.getChannel(IPluginSyncService.channelName),
    );
    this.pluginsService = ProxyChannel.toService<IPluginsService>(
      channelClient.getChannel(IPluginsService.channelName),
    );
    this.pluginManagementService = ProxyChannel.toService<IPluginManagementService>(
      channelClient.getChannel(IPluginManagementService.channelName),
    );
    this.subagentsService = ProxyChannel.toService<ISubagentsService>(
      channelClient.getChannel(ISubagentsService.channelName),
    );
    this.commandsService = ProxyChannel.toService<ICommandsService>(
      channelClient.getChannel(ICommandsService.channelName),
    );
    this.hooksService = ProxyChannel.toService<IHooksService>(
      channelClient.getChannel(IHooksService.channelName),
    );
    this.memoryService = ProxyChannel.toService<IMemoryService>(
      channelClient.getChannel(IMemoryService.channelName),
    );
    this.identityService = ProxyChannel.toService<IIdentityService>(
      channelClient.getChannel(IIdentityService.channelName),
    );
    this.canvasService = ProxyChannel.toService<ICanvasService>(
      channelClient.getChannel(ICanvasService.channelName),
    );
    // 与 canvasService 同样无条件构造：通道不存在时方法调用会明确报错，
    // 而不是让整个 accessor 构造失败（可选性只体现在类型上，供旧测试 double 使用）。
    this.libraryService = ProxyChannel.toService<ILibraryService>(
      channelClient.getChannel(ILibraryService.channelName),
    );
    this.localFeatureConfigService = ProxyChannel.toService<ILocalFeatureConfigService>(
      channelClient.getChannel(ILocalFeatureConfigService.channelName),
    );
    this.cuaActionConfirmationService = ProxyChannel.toService<ICuaActionConfirmationService>(
      channelClient.getChannel(ICuaActionConfirmationService.channelName),
    );
    // 与 memoryService 同样无条件构造：通道不存在时方法调用会明确报错，
    // 而不是让整个 accessor 构造失败（可选性只体现在类型上，供旧测试 double 使用）。
    this.evolutionService = ProxyChannel.toService<IEvolutionService>(
      channelClient.getChannel(IEvolutionService.channelName),
    );
    // 与 memoryService 同样无条件构造：通道不存在时方法调用会明确报错，
    // 而不是让整个 accessor 构造失败（可选性只体现在类型上，供旧测试 double 使用）。
    this.networkActivityService = ProxyChannel.toService<INetworkActivityService>(
      channelClient.getChannel(INetworkActivityService.channelName),
    );
    // 同上：无条件构造。只声明字段而没在这里赋值，渲染层拿到的是 undefined，
    // 画布会一直走"读不到清单"的分支——不报错、不打日志，看起来像"还没生成过产物"。
    this.toolArtifactsService = ProxyChannel.toService<IToolArtifactsService>(
      channelClient.getChannel(IToolArtifactsService.channelName),
    );
    // 同上：无条件构造，理由与 toolArtifactsService 一致。
    this.auditLogService = ProxyChannel.toService<IAuditLogService>(
      channelClient.getChannel(IAuditLogService.channelName),
    );
    this.outputStyleService = ProxyChannel.toService<IOutputStyleService>(
      channelClient.getChannel(IOutputStyleService.channelName),
    );
    this.codingPlanSubscriptionService = ProxyChannel.toService<ICodingPlanSubscriptionService>(
      channelClient.getChannel(ICodingPlanSubscriptionService.channelName),
    );
    this.settingsSyncService = ProxyChannel.toService<ISettingsSyncService>(
      channelClient.getChannel(ISettingsSyncService.channelName),
    );
    this.projectService = ProxyChannel.toService<IProjectService>(
      channelClient.getChannel(IProjectService.channelName),
    );
    this.remoteProjectService = ProxyChannel.toService<IRemoteProjectService>(
      channelClient.getChannel(IRemoteProjectService.channelName),
    );
    // 受管 worktree 的创建编排：只有桌面 base attachment 注册该频道（docs/git/worktree.md §6.1）。
    this.managedWorktreeService = options.managedWorktreeService
      ? ProxyChannel.toService<IManagedWorktreeService>(
          channelClient.getChannel(IManagedWorktreeService.channelName),
        )
      : undefined;
    // 设备级管理（设置页 Worktrees）：本机 base 与声明了能力的远端 source-settings 才创建。
    this.managedWorktreeInventoryService = options.managedWorktreeInventoryService
      ? ProxyChannel.toService<IManagedWorktreeInventoryService>(
          channelClient.getChannel(IManagedWorktreeInventoryService.channelName),
        )
      : undefined;
    this.sourceServerWorkspaceService = ProxyChannel.toService<ISourceServerWorkspaceService>(
      channelClient.getChannel(ISourceServerWorkspaceService.channelName),
    );
    // ProxyChannel 是惰性的：只有桌面窗口 Host 注册该 channel，其它宿主调用会明确报错，
    // 面板据此降级（rsm 是“能力”，不是“连接”）。
    this.sourceServerManagementService = ProxyChannel.toService<ISourceServerManagementService>(
      channelClient.getChannel(ISourceServerManagementService.channelName),
    );
    this.feedbackService = ProxyChannel.toService<IFeedbackService>(
      channelClient.getChannel(IFeedbackService.channelName),
    );
    this.promptAttachmentTransferService = ProxyChannel.toService<IPromptAttachmentTransferService>(
      channelClient.getChannel(IPromptAttachmentTransferService.channelName),
    );
  }
}
