import { IUserConfigSyncService } from "#src/data-sync/contract.js";
import { createUserConfigSyncService } from "#src/data-sync/userConfigSyncService.js";
import { SourceServerWorkspaceAliasRepo } from "#src/session/sourceServerWorkspaceAliasRepo.js";
import { createSourceServerWorkspaceService } from "#src/source-server-workspace/sourceServerWorkspaceService.js";
import { SourceServerWorkspaceIdentityMapper } from "#src/source-server-workspace/sourceServerWorkspaceIdentityChannelServer.js";
import {
  buildServerRemoteWorkspaceIdentity,
  remoteHostIdFromWorkspaceIdentity,
} from "@quin/shared";
import { IGenUiService } from "./gen-ui/contract.js";
import { createGenUiService } from "./gen-ui/node.js";
import { channelReplyHostRequestSchema, channelReplyResultSchema } from "@quin/shared";
/* eslint-disable max-lines -- host process 服务注册和启动装配需要集中维护，拆散后会更难追踪依赖注入顺序 */
// Node.js service implementations — NOT safe to import in browser code
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";
import {
  createNodeProviderRuntimePathEnv,
  NodeModelSelectionConfigRepository,
  PERSONAL_PROVIDER_CONFIG_FILE_NAME,
} from "@quin/provider-node";
import { getAppConfigDir as resolveAppConfigDir } from "./paths.js";
import {
  CAPABILITY_LATENCY_LEDGER_FILE,
  createCapabilityLatencyLedgerPersister,
  loadCapabilityLatencyLedgerSync,
  type CapabilityRoutingStrategy,
  type ProviderId,
} from "@quin/provider";
import {
  buildLocalMediaPreviewUrl,
  normalizeDynamicWorkflowMode,
  type DynamicWorkflowMode,
  type ProviderProvisioningTrigger,
} from "@quin/shared";

export {
  materializeQuinBuiltinProviderConfig,
  QUIN_BUILTIN_PROVIDER_CONFIG_FILE_ENV,
} from "@quin/provider-node";
import { randomUUID } from "node:crypto";
import { getAppConfigDir as getContentAppConfigDir } from "#src/paths.js";
import { ICloudContentService } from "#src/cloud-content/cloudContent.js";
import { createCloudContentService } from "#src/cloud-content/cloudContentService.js";
import { IMarketingTouchService } from "#src/marketing-touch/marketingTouch.js";
import { createMarketingTouchService } from "#src/marketing-touch/marketingTouchService.js";
import { createMarketingAssetRegistry } from "#src/marketing-touch/marketingAssetRegistry.js";
import type { IChannel } from "@quin/rpc";
import {
  readTopicResourceFromRelay,
  validateTopicResourceFromRelay,
} from "./agent-runtime/topicResourceRelayClient.js";
export {
  createTopicResourcePeers,
  type TopicResourcePeers,
} from "./agent-runtime/topicResourcePeers.js";
export { createTopicResourceRelayChannel } from "./agent-runtime/topicResourceRelayChannel.js";

export { createFileService } from "./file/fileService.js";
export {
  attributeHostProcessTree,
  createProcessResourceSampler,
  createProcessResourceTableReader,
  type HostResourceUsageAgent,
  type ProcessResourceSample,
  type ProcessResourceSampler,
} from "./process/processResourceSampler.js";
export { createMediaPreviewService } from "./media-preview/mediaPreview.js";
export { createContentBundleCache } from "#src/cloud-content/contentBundleCache.js";
export type { ContentBundle } from "#src/cloud-content/contentBundleCache.js";
export type { CreateFileServiceOptions } from "./file/fileService.js";
export {
  defaultWorkspaceFileSearchFilter,
  type WorkspaceFileSearchDecision,
  type WorkspaceFileSearchEntry,
  type WorkspaceFileSearchFilter,
} from "./file/workspaceFileMentionFilter.js";
export {
  createFsFaultInjector,
  getProcessFsFaultInjector,
  maybeThrowInjectedFsFault,
  parseFsFaultRulesFromEnvValue,
  resetProcessFsFaultInjectorForTests,
  setFsFaultInjectorForTests,
  QUIN_E2E_FS_FAULTS_ALLOW_ENV,
  QUIN_E2E_FS_FAULTS_ENV,
} from "./fs/fsFaultInjection.js";
export type {
  FsFaultCheckInput,
  FsFaultHit,
  FsFaultInjector,
  FsFaultOperation,
  FsFaultRuleConfig,
  InjectedFsFaultError,
} from "./fs/fsFaultInjection.js";
// config.json 多写入方共用的「严格读取 + 写前重读 + 原子替换（0600）」（主进程 MCP 设置页也用）。
export {
  JsonObjectFileUnreadableError,
  readJsonObjectFileForUpdate,
  updateJsonObjectFile,
} from "./fs/atomicFileUtils.js";
export {
  setDataBaseDir,
  getDataBaseDir,
  getQuinDataRootDir,
  getConversationWorkspaceDir,
  getAppConfigDir,
  getCredentialsFilePath,
  ensurePrivateQuinDataDirectories,
  getExportLogStageDir,
  getExportLogDir,
  getFeedbackRootDir,
  getFeedbackAttachmentDir,
  getFeedbackLogArchiveDir,
  getGitCheckpointIndexRootDir,
  copyDataDirectory,
  validateDataBaseDirTarget,
  QUIN_WINDOWS_APP_INSTALL_DIR_ENV,
} from "./paths.js";
export { createGitService } from "./git/gitService.js";
export { GitCommitMessageGenerator } from "./git/gitCommitMessageGenerator.js";
// 「数据导入 → 从应用导入」的 Claude Code 分支复用原生迁移的扫描/解析：
// 两侧若各写一份，sidechain / worktree 过滤口径必然漂移。
export { claudeNativeSessionImportRepo } from "./session/claude-native/claudeNativeSessionImportRepo.js";
export { parseClaudeNativeSessionFile } from "./session/claude-native/claudeNativeSessionImportParser.js";
// 会话标题口径只有一处：外部导入的候选预览与落库后的任务标题必须一致。
export { deriveSessionTitle } from "./session/sessionTitle.js";
export { createGitCheckpointService } from "./git/gitCheckpointService.js";
export { createSystemService } from "./system/systemService.js";
export { listSSHConfigAliasesFromLocalConfig } from "./system/sshConfigAlias.js";
export { createTerminalService } from "./terminal/terminalService.js";
export {
  createSettingService,
  createSettingServiceWithMigrations,
} from "./setting/settingService.js";
export { createCredentialService } from "./credential/credentialService.js";
// Main 侧用它建"凭据 owner"的加解密实现（密钥来自本进程环境里的 safeStorage 密钥）；
// Host / 内置 CLI 不建它，改为经凭据桥委托。
export { createCredentialCipherProvider } from "./credential/providers/credentialCipherProvider.js";
export {
  resolveDesktopCredentialSecret,
  type DesktopCredentialSecretOptions,
  type DesktopCredentialSecretResult,
  type SafeStorageLike,
  type SecretFileIo,
} from "./credential/providers/credentialSecretResolution.js";
export { createBroadcastService } from "./broadcast/broadcastService.js";
export { createQuinAgentService } from "./agent-runtime/quinAgentService.js";
export { createQuinTaskServiceAdapter } from "./agent-runtime/quinTaskServiceAdapter.js";
export { createQuinSessionService } from "./session-runtime/quinSessionService.js";
export {
  resolveDefaultQuinAgentCommand,
  QuinAgentProcessManager,
} from "./agent-runtime/quinAgentProcessManager.js";
export type {
  QuinAgentCommand,
  QuinAgentCommandResolver,
  QuinAgentCommandResolverContext,
  QuinAgentProcessManagerOptions,
} from "./agent-runtime/quinAgentProcessManager.js";
export { QuinProtocolClient } from "./agent-runtime/quinProtocolClient.js";
export type { QuinProtocolTransport } from "./agent-runtime/quinProtocolTransport.js";
export { QuinStdioTransport } from "./agent-runtime/quinStdioTransport.js";
export {
  QUIN_RUNTIME_HOST_DISABLE_ENV,
  resolveQuinAgentRuntimeSpawnStrategy,
  spawnQuinAgentRuntime,
} from "./agent-runtime/quinAgentRuntimeHostSpawn.js";
export type {
  QuinAgentRuntimeSpawnFallbackReason,
  QuinAgentRuntimeSpawnRequest,
  QuinAgentRuntimeSpawnResult,
} from "./agent-runtime/quinAgentRuntimeHostSpawn.js";
export {
  getQuinStdioTapDevLogDir,
  readQuinStdioTapDevState,
  setQuinStdioTapDevEnabled,
} from "./agent-runtime/quinStdioTapDevConfig.js";
export type { QuinStdioTapDevState } from "@quin/shared";
export {
  createCuaHelperInstaller,
  requestHelperAccessibilityPermissionViaLaunchServices,
  requestHelperScreenRecordingPermissionViaLaunchServices,
} from "./cua-permission-broker/index.js";
export {
  canonicalizeCuaHelperInstallerOptions,
  createCanonicalCuaHelperInstaller,
  normalizeCuaHelperArch,
  normalizeCuaHelperArchs,
} from "./cua-permission-broker/cuaHelperInstaller.js";
export type {
  CuaHelperInstaller,
  CuaHelperInstallerOptions,
} from "./cua-permission-broker/index.js";
export { createBotsService } from "./bots/botsService.js";
export { createFileWatcherService } from "./fileWatcher/fileWatcherService.js";
export type {
  FileWatchHandle,
  FileWatchStarter,
} from "./fileWatcher/fileWatcherService.js";
export { createOAuthService } from "./oauth/oauthService.js";
export { createOAuthProviderLogoutHandler } from "./oauth/oauthProviderLogout.js";
export { OAuthCredentialRepo } from "./oauth/repo/oauthCredentialRepo.js";
// 设备身份（deviceMid）是 `X-Device-Mid` 计费 header 的来源，与遥测上报无关；
// 远端 quin-server 的 stdio entry 启动时靠它补齐身份文件。
export { ensureTelemetryDeviceMid } from "./device/deviceMid.js";
export type { EnsureDeviceMidOptions as EnsureTelemetryDeviceMidOptions } from "./device/deviceMid.js";
export type { AccountRequestAuthResolver } from "./model-provider/accountProviderRequestAuthService.js";
export { createAccountProviderCredentialStore } from "./model-provider/accountProviderCredentialStore.js";
export type {
  AccountProviderCredentialStore,
  AccountProviderCredentialStoreOptions,
} from "./model-provider/accountProviderCredentialStore.js";
export { importLegacyPersonalProviderConfig } from "./model-provider/legacyPersonalProviderConfigImporter.js";
export {
  createAccountProviderConfigSource,
  createAccountProviderConnectionResolver,
  createCodingPlanFamilyAvailabilityResolver,
  resolveCurrentAccountAccess,
} from "./model-provider/accountProviderConnectionResolver.js";
export { bindAccountProviderInvalidation } from "./model-provider/accountProviderInvalidation.js";
export type {
  AccountProviderConfigSourceOptions,
  AccountProviderConnectionResolverOptions,
  AccountProviderConnectionSettings,
  AccountProviderFamilyAvailabilityInput,
  AccountProviderFamilyAvailabilityResolver,
  CodingPlanFamilyAvailabilityResolverOptions,
} from "./model-provider/accountProviderConnectionResolver.js";
export {
  createProviderConfigRuntime,
  ProviderConfigRuntime,
} from "./model-provider/providerConfigRuntime.js";
export type { ProviderConfigRuntimeOptions } from "./model-provider/providerConfigRuntime.js";
export { readHostFacts } from "./host-facts.js";
export type {
  HostFacts,
  HostFactsSandboxCopies,
  HostFactsWorkflow,
  ReadHostFactsInput,
} from "./host-facts.js";
export {
  discoverLocalModels,
  importDiscoveredModels,
} from "./model-provider/localModelDiscovery.js";
export type {
  DiscoverLocalModelsInput,
  ImportDiscoveredModelsInput,
  ImportDiscoveredModelsResult,
  LocalModelDiscoveryResult,
  LocalModelDiscoverySource,
} from "./model-provider/localModelDiscovery.js";
export {
  createProviderRuntime,
  createProviderRuntimeFromConfigRuntime,
  EmptyAccountProviderConfigSource,
  ProviderRuntime,
} from "./model-provider/providerRuntime.js";
export type {
  ProviderRuntimeDependencies,
  ProviderRuntimeOptions,
} from "./model-provider/providerRuntime.js";
export {
  createProviderProvisioningSource,
  listProviderProvisioningCredentialKeys,
  resolveCredentialFilePath,
  type ProviderProvisioningSource,
  type ProviderProvisioningSourceOptions,
} from "./model-provider/providerProvisioningSource.js";
export {
  createProviderProvisioningTarget,
  type ProviderProvisioningTargetOptions,
} from "./model-provider/providerProvisioningTarget.js";
export {
  createModelSelectionService,
  createProviderSettingsService,
  IModelSelectionService,
  IProviderSettingsService,
} from "./model-provider/providerFacadeServices.js";
export { createAccountRequestAuthService } from "./model-provider/accountRequestAuthService.js";
export type { IAccountRequestAuthService } from "./model-provider/accountRequestAuthService.js";
export { createAccountProviderRequestAuthService } from "./model-provider/accountProviderRequestAuthService.js";
export {
  resolveAccountTeamPlanRuntimeApiKey,
  resolveAccountTeamPlanRuntimeMaterial,
} from "./model-provider/accountProviderTeamPlanRequestKey.js";
export { createAccountProjectTokenClient } from "./model-provider/accountProjectTokenClient.js";
export { createAccountProviderCredentialService } from "./model-provider/accountProviderCredentialService.js";
export { createUsageStatsService } from "./usage-stats/usageStatsService.js";
export type { UsageQueryCredentialStore } from "./usage-stats/usageQueryCredentialStore.js";
// Storage：service 与 adapters 工厂；desktop host 负责组装（Worker runner 在 desktop 包内）
export { createStorageService } from "./storage/app/storageService.js";
export type {
  FsCleanerPort as StorageFsCleanerPort,
  RootsResolverPort as StorageRootsResolverPort,
  ScanRunnerPort as StorageScanRunnerPort,
  StorageScanProgress,
  StorageScanRunRequest,
} from "./storage/app/ports.js";
export { createFsStorageCleaner } from "./storage/adapters/fsCleaner.js";
export {
  createStorageRootsResolver,
  resolveStorageRoots,
} from "./storage/adapters/rootsResolver.js";
export { createFsVolumeProbe } from "./storage/adapters/volumeProbe.js";
export { runStorageScan } from "./storage/adapters/inProcessScanRunner.js";
export { createClientConfigService } from "./client-config/clientConfigService.js";
export { createClientScenesService } from "./client-scenes/clientScenesService.js";
export { createSkillsService } from "./skills/skillsService.js";
export { createSkillSyncService } from "./skill-sync/skillSyncService.js";
export { createMcpSyncService } from "./mcp-sync/mcpSyncService.js";
export { createPluginSyncService } from "./plugin-sync/pluginSyncService.js";
export { createPluginsService } from "./plugins/pluginsService.js";
export { createPluginManagementService } from "./plugins/pluginManagementService.js";
export { createSubagentsService } from "./subagents/subagentsService.js";
export { createCommandsService } from "./commands/commandsService.js";
export { createHooksService } from "./hooks/hooksService.js";
export { createMemoryService } from "./memory/memoryService.js";
// 项目记忆 workspaceId 计算：外部导入（记忆类目）与 CLI 侧同口径，统一从 node 入口导出。
export { resolveProjectMemoryWorkspaceId } from "./memory/projectMemoryWorkspaceId.js";
export { createIdentityService } from "./identity/identityService.js";
export { createCanvasService } from "./canvas/canvasService.js";
export {
  appendMemorySweepJournal,
  createMemorySweepScheduler,
  isMemorySweepDue,
  readMemorySweepJournal,
  resolveMemorySweepIntervalHours,
  resolveDefaultMemorySweepJournalPath,
  runMemorySweepReport,
} from "./memory/memorySweepSchedule.js";
export type {
  MemorySweepScheduler,
  MemorySweepSchedulerDeps,
} from "./memory/memorySweepSchedule.js";
export { createEvolutionService } from "./evolution/evolutionService.js";
export { indexReplaysByProposalId } from "./evolution/evolutionService.js";
export {
  buildEvolutionProposeArgs,
  runEvolutionProposeOnce,
} from "./evolution/evolutionProposeCommand.js";
export type {
  EvolutionProposeInput,
  EvolutionProposeOutcome,
} from "./evolution/evolutionProposeCommand.js";
export {
  EVOLUTION_AUTO_CYCLE_DEFAULT_INTERVAL_HOURS,
  createEvolutionCycleScheduler,
  isEvolutionCycleDue,
  readLastEvolutionCycleAtMs,
  resolveEvolutionAutoCycleIntervalHours,
} from "./evolution/evolutionSchedule.js";
export type {
  EvolutionCycleScheduler,
  EvolutionCycleSchedulerDeps,
} from "./evolution/evolutionSchedule.js";
export { createOutputStyleService } from "./output-style/outputStyleService.js";
export { createSettingsSyncService } from "./settings-sync/settingsSyncService.js";
export { scanExternalSyncCapabilities } from "./settings-sync/settingsSyncService.js";
export type { ExternalSyncCapabilityCandidate } from "./settings-sync/settingsSyncService.js";
// Reasonix 全局根解析（数据导入页与 settingsSync 同口径，避免两处各算一份 APPDATA/skills 路径）。
export { resolveReasonixHome } from "./settings-sync/externalSyncPaths.js";
export { createFeedbackDiagnosticArchive } from "./feedback/feedbackLogArchive.js";
export { createFeedbackService } from "./feedback/feedbackService.js";
export type { CreateFeedbackServiceOptions } from "./feedback/feedbackService.js";
export { createLocalPromptAttachmentTransferService } from "./prompt-attachment-transfer/promptAttachmentTransferService.js";
export {
  createLocalConversationShareArtifactSource,
  createRemoteConversationShareArtifactSource,
} from "./conversation-share/conversationShareArtifactSource.js";
export { createNodeApiClient, NodeApiClient } from "./providers/api/nodeApiClient.js";
export {
  createHostApiNetworkTransport,
  type HostApiNetworkTransport,
  type HostNetworkPolicySettings,
  resolveHostNetworkPolicyOptions,
} from "./providers/api/nodeApiNetwork.js";
export {
  buildRuntimeProcessEnvPatch,
  captureLoginShellEnvSnapshot,
  normalizeRuntimeProcessEnv,
  prepareRuntimeProcessEnvPatch,
} from "./runtime-tools/runtimeCommandEnv.js";

// 定时任务管理与 scheduler 共用同一套 node-only 存储和 cron 语义。
export {
  AutomationRepo,
  DISPATCH_RETRY_BASE_MS,
  DISPATCH_RETRY_CAP_MS,
  DISPATCH_MAX_ATTEMPTS,
  CLAIM_STALE_MS,
  computeRetryAt,
} from "./session/automationRepo.js";
export { AutomationService, InvalidCronExprError } from "./session/automationService.js";
// 闲时任务与 automation 同库不同表；类型/常量全独立。
export {
  OffPeakTaskRepo,
  OFF_PEAK_CLAIM_STALE_MS,
  type ClaimedOffPeakTask,
} from "./session/offPeakTaskRepo.js";
// IStorageService 定义在 storage/contract.ts，此前只从根入口导出，
// 于是由 node 入口取它的 main 侧接线拿不到类型。
export type { IStorageService } from "./storage/contract.js";
// host 域终态回填 files_changed 复用现有 task diff 汇总。
export { buildTaskChangeSummary } from "./session/taskChangeSummary.js";
export { OffPeakTaskService } from "./session/offPeakTaskService.js";
export { IOffPeakTaskService } from "./session/offPeakTask.js";
export { IHighspeedCardService } from "./highspeed/highspeedCard.js";
export { createOffPeakServerClient, OffPeakServerError } from "./session/offPeakServerClient.js";
export { isOffPeakMockEnabled, startOffPeakMockGateway } from "./session/offPeakMockGateway.js";
export {
  buildOffPeakRequestAuth,
  createOffPeakOriginResolver,
  resolveOffPeakCredentials,
  resolveOffPeakCodingPlanSupport,
  resolveOffPeakMockUpstream,
  OffPeakCodingPlanUnavailableError,
  OffPeakCredentialsUnavailableError,
  OffPeakModelUnavailableError,
  OffPeakPermanentDispatchError,
} from "./session/offPeakRuntimeModel.js";
export { createServiceLogger } from "./logger/serviceLogger.js";
// ServiceLogger 是仓内统一的日志契约；@quin/cua 的 broker-server.d.ts 把 logger 声明成
// unknown，从那边派生不出结构，desktop 侧的安装器日志适配需要这个契约。
export type { ServiceLogger } from "./logger/serviceLogger.js";
export {
  buildOfficialMcpAuthHeaders,
  createOfficialMcpAuthHeadersResolver,
  resolveOfficialMcpCredentials,
} from "./official-mcp/officialMcpCredentials.js";
export {
  computeAutomationNextRunAt,
  computeNextRunAt,
  computeScheduleRuleNextRunAt,
  isOneShotAutomation,
  isValidCronExpr,
} from "./session/automationCron.js";

import { ServiceCollection } from "./collection.js";
import { IFileService } from "./file/file.js";
import { IMediaPreviewService } from "./media-preview/mediaPreview.js";
import { IGitService } from "./git/git.js";
import { IGitCheckpointService } from "./git/gitCheckpoint.js";
import { ISystemService } from "./system/system.js";
import { ITerminalService } from "./terminal/terminal.js";
import { ISettingService } from "./setting/setting.js";
import { IOnboardingRecordService } from "./onboarding/onboardingRecord.js";
import { INetworkActivityService } from "./network/networkActivity.js";
import { IToolArtifactsService } from "./session/toolArtifacts.js";
import { createToolArtifactsService } from "./session/toolArtifactsService.js";
import { createHostFactsService } from "./setting/hostFactsService.js";
import { IHostFactsService } from "./setting/hostFacts.js";
import { resolveQuinStorageRoot } from "./subagents/subagentStorage.js";
import { createNetworkActivityService } from "./network/networkActivityService.js";
import { ICredentialService } from "./credential/credential.js";
import { IBroadcastService } from "./broadcast/broadcast.js";
import { IQuinTaskService } from "./session/quinTaskService.js";
import { HOST_WORKTREE_COMMAND, IQuinAgentService } from "./agent-runtime/quinAgent.js";
import type { CuaOperationStateReporter } from "./agent-runtime/cuaOperationTurnTracker.js";
import { IQuinSessionService } from "./session-runtime/quinSession.js";
import {
  createUnsupportedConversationShareService,
  IConversationShareService,
  type IConversationShareService as IConversationShareServiceType,
} from "./conversation-share/conversationShare.js";
import {
  ConversationShareService,
  conversationShareConnectionScopeFactory,
} from "./conversation-share/conversationShareService.js";
import { createLocalConversationShareArtifactSource } from "./conversation-share/conversationShareArtifactSource.js";
import { ConversationShareHttpClient } from "./conversation-share/conversationShareHttpClient.js";
import { IBotsService } from "./bots/bots.js";
import { IFileWatcherService } from "./fileWatcher/fileWatcher.js";
import { IOAuthService } from "./oauth/oauth.js";
import { IUsageStatsService } from "./usage-stats/usageStats.js";
import { IClientScenesService } from "./client-scenes/clientScenes.js";
import { ISkillsService } from "./skills/skills.js";
import { ISkillSyncService } from "./skill-sync/skillSync.js";
import { IMcpSyncService } from "./mcp-sync/mcpSync.js";
import { IPluginSyncService } from "./plugin-sync/pluginSync.js";
import { IPluginsService } from "./plugins/plugins.js";
import { IPluginManagementService } from "./plugins/pluginManagement.js";
import { ISubagentsService } from "./subagents/subagents.js";
import { ICommandsService } from "./commands/commands.js";
import { IHooksService } from "./hooks/hooks.js";
import { IMemoryService } from "./memory/memory.js";
import { IIdentityService } from "./identity/identity.js";
import { ICanvasService } from "./canvas/canvas.js";
import { ILibraryService } from "./library/library.js";
import { IEvolutionService } from "./evolution/evolution.js";
import { IOutputStyleService } from "./output-style/outputStyle.js";
import { ISettingsSyncService } from "./settings-sync/settingsSync.js";
import { IFeedbackService } from "./feedback/feedback.js";
import { IPromptAttachmentTransferService } from "./prompt-attachment-transfer/promptAttachmentTransfer.js";
import { createFileService } from "./file/fileService.js";
import { createMediaPreviewService } from "./media-preview/mediaPreview.js";
import type { WorkspaceFileSearchFilter } from "./file/workspaceFileMentionFilter.js";
import { createGitService } from "./git/gitService.js";
import { GitCommitMessageGenerator } from "./git/gitCommitMessageGenerator.js";
import { createGitCheckpointService } from "./git/gitCheckpointService.js";
import { getWorkspaceCheckpointDirectory } from "./git/repo/gitCheckpointStore.js";
import { createProjectService } from "./project/index.js";
import { IProjectService } from "./project/contract.js";
import { createProjectDataPort } from "./project/data/project-data-port.js";
import { createTaskGroupService, groupTaskKey } from "./task-groups/index.js";
import { ITaskGroupService } from "./task-groups/contract.js";
import {
  createRemoteProjectService,
  IRemoteProjectService,
} from "./remote-projects/index.js";
import { getDataBaseDir, getQuinDataRootDir } from "./paths.js";
import { createSystemService } from "./system/systemService.js";
import { createTerminalService } from "./terminal/terminalService.js";
import { createGitCommandProvider } from "./git/providers/gitCommandProvider.js";
import { createGitWorktreeRepo } from "./git/managed-worktree/index.js";
import {
  createManagedWorktreeServices,
  createWorktreeRemovalGate,
  IManagedWorktreeInventoryService,
  IManagedWorktreeService,
} from "./managed-worktree-tasks/index.js";
export {
  createManagedWorktreeRouter,
  type ManagedWorktreeRouter,
} from "./managed-worktree-tasks/index.js";
import { walkStorageRoot } from "./storage/adapters/fsWalker.js";
import { createSettingServiceWithMigrations } from "./setting/settingService.js";
import { createHasExistingLocalTask, hasAnyAgentSessionRow, resolveAgentSessionDbPath } from "./onboarding/localUsageEvidence.js";
import { createOnboardingRecordService } from "./onboarding/onboardingRecordService.js";
import { createLegacyTeamOrganizationResolver } from "./model-provider/legacyTeamOrganizationResolver.js";
import { createObservableSettingService } from "./setting/observableSettingService.js";
import { createCredentialService } from "./credential/credentialService.js";
import { createCredentialCipherProvider } from "./credential/providers/credentialCipherProvider.js";
import type { CredentialCipher } from "@quin/shared/credential-security";
import { createBroadcastService } from "./broadcast/broadcastService.js";
import { createQuinAgentService } from "./agent-runtime/quinAgentService.js";
import { getInProcessPluginUserOptionsReader } from "./agent-runtime/quinAgentService.js";
import type { PluginUserOptionsReader } from "./agent-runtime/pluginHostQueriesClient.js";
import type { QuinAgentCommandResolver } from "./agent-runtime/quinAgentProcessManager.js";
import { resolveQuinAgentPresentationSurface } from "./agent-runtime/quinAgentPresentationSurface.js";
import { createQuinTaskServiceAdapter } from "./agent-runtime/quinTaskServiceAdapter.js";
import { createQuinSessionService } from "./session-runtime/quinSessionService.js";
import { createQuinTaskIndexSyncer } from "./agent-runtime/quinTaskIndexSyncer.js";
import { TaskIndexRepo } from "./session/taskIndexRepo.js";
import { AutomationRepo } from "./session/automationRepo.js";
import type { AppSettings } from "@quin/shared";
import { createBotsService } from "./bots/botsService.js";
import { createBotRemoteWorkspaceService } from "./bots/botRemoteWorkspaceBridge.js";
import type { SessionMessageSendRequested } from "#src/session/sessionMailbox.js";
import { createFileWatcherService, type FileWatchStarter } from "./fileWatcher/fileWatcherService.js";
import { createOAuthService } from "./oauth/oauthService.js";
import {
  isOAuthBusinessRequest,
  isCurrentOAuthCredentialRequest,
} from "#src/oauth/oauthUnauthorizedRequest.js";
import { createOAuthProviderLogoutHandler } from "./oauth/oauthProviderLogout.js";
import { OAuthCredentialRepo } from "./oauth/repo/oauthCredentialRepo.js";
import { readLegacyQuinConfigProviders } from "./model-provider/legacyQuinConfigProviderReader.js";
import { resolveAccountTeamPlanRuntimeMaterial } from "./model-provider/accountProviderTeamPlanRequestKey.js";
import { createAccountProviderCredentialStore } from "./model-provider/accountProviderCredentialStore.js";
import { createAccountProviderCredentialService } from "./model-provider/accountProviderCredentialService.js";
import { createAccountProviderRequestAuthService } from "./model-provider/accountProviderRequestAuthService.js";
import {
  createAccountProviderConfigSource,
  createCodingPlanFamilyAvailabilityResolver,
  resolveCurrentAccountAccess,
} from "./model-provider/accountProviderConnectionResolver.js";
import { bindAccountProviderInvalidation } from "./model-provider/accountProviderInvalidation.js";
import { AccountProviderApiClient } from "./model-provider/accountProviderApiClient.js";
import { createAccountProjectTokenClient } from "./model-provider/accountProjectTokenClient.js";
import { AccountProviderApiKeyResolver } from "./model-provider/accountProviderApiKeyResolver.js";
import { createProviderConfigRuntime } from "./model-provider/providerConfigRuntime.js";
import { fetchQuinBuiltinRemoteRelease } from "./model-provider/quinBuiltinRemoteConfig.js";
import {
  createProviderRuntimeFromConfigRuntime,
  type ProviderRuntime,
} from "./model-provider/providerRuntime.js";
import {
  IModelSelectionService,
  IProviderSettingsService,
} from "./model-provider/providerFacadeServices.js";
import {
  createProviderSettingsConnectivityTester,
  createProviderSettingsModelDiscoveryTester,
} from "./model-provider/providerSettingsConnectivity.js";
import {
  createProviderProvisioningSource,
  listProviderProvisioningCredentialKeys,
  PROVIDER_PROVISIONING_OAUTH_CREDENTIAL_KEYS,
  resolveCredentialFilePath,
  type ProviderProvisioningSource,
} from "./model-provider/providerProvisioningSource.js";
import { createProviderProvisioningTarget } from "./model-provider/providerProvisioningTarget.js";
import { IProviderProvisioningTargetService } from "./model-provider/providerProvisioning.js";
import { buildOffPeakModelSelectionView } from "./model-provider/offPeakModelSelectionView.js";
import { resolveClientConfigPlatform } from "./runtime-tools/clientPlatform.js";
import {
  createAccountRequestAuthService,
  type IAccountRequestAuthService,
} from "./model-provider/accountRequestAuthService.js";
import { createUsageStatsService } from "./usage-stats/usageStatsService.js";
import { withAppUsageInvalidation } from "./usage-stats/appUsageInvalidationWatcher.js";
import { createClientConfigService } from "./client-config/clientConfigService.js";
import { IClientConfigService } from "./client-config/clientConfig.js";
import { createClientScenesService } from "./client-scenes/clientScenesService.js";
import { createSkillsService } from "./skills/skillsService.js";
import { createSkillSyncService } from "./skill-sync/skillSyncService.js";
import { createMcpSyncService } from "./mcp-sync/mcpSyncService.js";
import {
  IPluginUiAppToolsService,
  IPluginUiSamplingService,
  createPluginUiSamplingService,
  IPluginUiBridgeService,
  createPluginUiAppToolsService,
  createPluginUiBridgeService,
} from "./plugin-ui-bridge/index.js";
import type { PluginSandboxHandle, PluginSandboxRegisterInput } from "@quin/shared/mcp-apps";
import { createPluginSyncService } from "./plugin-sync/pluginSyncService.js";
import { createPluginsService } from "./plugins/pluginsService.js";
import { createPluginManagementService } from "./plugins/pluginManagementService.js";
import { createAppControlService } from "./app-control/index.js";
import { createAppControlDiscoveryDirectory } from "./app-control/discovery-directory.js";
import type { AppControlService } from "./app-control/contract.js";
export type {
  AppControlNavigationPort,
  AppControlServiceHandle,
} from "./app-control/contract.js";
import { createSubagentsService } from "./subagents/subagentsService.js";
import { createCommandsService } from "./commands/commandsService.js";
import { createHooksService } from "./hooks/hooksService.js";
import { createMemoryService } from "./memory/memoryService.js";
import { createIdentityService } from "./identity/identityService.js";
import { createCanvasService } from "./canvas/canvasService.js";
import { createLibraryService } from "./library/libraryService.js";
import { resolveLibraryDir } from "./library/libraryStore.js";
import { createEvolutionService } from "./evolution/evolutionService.js";
import { createOutputStyleService } from "./output-style/outputStyleService.js";
import { createSettingsSyncService } from "./settings-sync/settingsSyncService.js";
import {
  createFeedbackService,
  type CreateFeedbackServiceOptions,
} from "./feedback/feedbackService.js";
import { createLocalPromptAttachmentTransferService } from "./prompt-attachment-transfer/promptAttachmentTransferService.js";
import { createNodeApiClient } from "./providers/api/nodeApiClient.js";
import {
  createHostApiNetworkTransport,
  resolveHostNetworkPolicyOptions,
  type HostApiNetworkTransport,
} from "./providers/api/nodeApiNetwork.js";
import type {
  RuntimeProcessLifecycleReporter,
  RuntimeTaskReporter,
} from "#src/process/runtimeProcessLifecycle.js";
import { initializeRuntimeProcessEnv } from "./runtime-tools/runtimeCommandEnv.js";
import {
  buildAgentEndpointOriginEnv,
  buildAgentRuntimeEnv,
  buildAgentUsageRetentionEnv,
} from "./runtime-tools/agentProxyEnv.js";
import { ensureAppCaCert } from "./runtime-tools/appCaCert.js";
import { buildHelperOpenArgs, isCuaLocalDevelopmentRuntime } from "@quin/cua/broker/server";
import { createServiceLogger, type ServiceLogger } from "#src/logger/serviceLogger.js";
import { IOffPeakTaskService } from "./session/offPeakTask.js";
import type { HighspeedMockScenario } from "@quin/shared";
import { IHighspeedCardService } from "./highspeed/highspeedCard.js";
import {
  buildHighspeedCodingPlanAuthHeaders,
  HighspeedCardService,
  createHighspeedHttpTransport,
} from "./highspeed/highspeedCardService.js";
import { createHighspeedMockTransport } from "./highspeed/highspeedMockTransport.js";
import { OffPeakTaskService } from "./session/offPeakTaskService.js";
import { OffPeakTaskRepo } from "./session/offPeakTaskRepo.js";
import { createOffPeakServerClient } from "./session/offPeakServerClient.js";
import {
  buildOffPeakRequestAuth,
  createOffPeakOriginResolver,
  resolveOffPeakCredentials,
  resolveOffPeakCodingPlanSupport,
  resolveOffPeakMockUpstream,
} from "./session/offPeakRuntimeModel.js";
import { createOfficialMcpAuthHeadersResolver } from "./official-mcp/officialMcpCredentials.js";
import {
  createOfficialMcpTrustedOriginRegistry,
  OFFICIAL_MCP_DEV_TRUSTED_ORIGINS_ENV,
} from "@quin/shared";
import {
  BROKER_SOCKET_ENV,
  BROKER_UNAVAILABLE_ENV,
  createCuaPipSessionService,
  createCuaProductMcpServerResolver,
  createProductCuaHelperHost,
  CuaHelperLifecycleManager,
  ICuaPermissionService,
  ICuaPipSessionService,
  isOfficialCuaPluginEnabledForWorkspace,
  isPotentialQuinCuaAgentMcpServer,
  isScreenCaptureProbeSuccess,
  reapOrphanedHelpers,
  resolveStandaloneStatusLaunchCandidates,
  shouldRunCuaScreenCaptureProbe,
  type CuaHelperHost,
  type CuaHelperTransportRestartOptions,
  type CuaHelperTransportRestartResult,
  type ManagedCuaProductHelperHost,
  type CuaProductMcpServerResolver,
  type CuaProductMcpServerResolverContext,
  type CuaPermissionRestartOptions,
  type CuaPermissionRestartResult,
  type CuaPermissionState,
  type CuaPermissionStatusQueryOptions,
  type CuaPermissionStatusResult,
} from "#src/cua-permission-broker/index.js";
import {
  resolveWindowsCuaRuntime,
  WindowsCuaDevRuntimeResolutionError,
  type WindowsCuaRuntime,
} from "#src/cua-permission-broker/windowsCuaDevRuntime.js";
import { createCanonicalCuaHelperInstaller } from "./cua-permission-broker/cuaHelperInstaller.js";
import { WindowsCuaHelperHost } from "#src/cua-permission-broker/windowsCuaDevHelperHost.js";
import {
  createCuaAppGrantPolicy,
  cuaAppGrantKey,
} from "#src/cua-permission-broker/windowsCuaHelperHostSupport.js";
import {
  getStableCuaPipeName,
  resolveStableCuaWinRecipe,
} from "#src/cua-permission-broker/stableCuaTransport.js";
import { createCuaActionConfirmationService } from "#src/cua-permission-broker/cuaActionConfirmationService.js";
import { ICuaActionConfirmationService } from "#src/cua-permission-broker/cuaActionConfirmation.js";
import type { WindowsDevHelperPermissionRequest } from "#src/cua-permission-broker/windowsCuaHelperHostSupport.js";
import { HELPER_APP_NAME } from "@quin/cua/broker/helperConstants";
import { resolveBrokerSocketPath } from "@quin/cua/broker/socketPath";
import {
  DEFAULT_QUIN_MODEL_CONTEXT_BUDGET_STRATEGY,
  QUIN_JWT_INVALID_BROADCAST_CHANNEL,
  CUA_APP_GRANTS_CHANGED_CHANNEL,
  DEFAULT_SANDBOX_PRESETS,
  formatLogPrefix,
  isStartPlanModelProviderId,
  OFF_PEAK_PROVIDER_IDS,
  BIGMODEL_PROVIDER_ID,
  type ProviderFamilyDomain,
  type ServiceAuthorityMode,
  resolveRuntimeQuinEndpointOrigin,
  type BrowserBackendDescriptor,
  type BrowserClientMode,
  type BrowserCommand,
  isQuinCuaMcpCommand,
  isQuinCuaMcpPackageArg,
  isQuinCuaInternalFeatureEnabled,
  QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY,
  type QuinAutomation,
  type QuinAutomationRun,
  QUIN_DESKTOP_CONTEXT_PROMPT_ENABLED_ENV,
  QUIN_ENV,
  ZAI_PROVIDER_ID,
  quinAccountAccessSchema,
  quinProviderAccountAccessSchema,
  QUIN_VERSION,
  buildRuntimeQuinApiUrl,
} from "@quin/shared";

// 这些 conversation-share 实现依赖 Node 文件系统；仅通过 @quin/services/node 暴露，
// 防止 browser-safe 根入口把 node:* 依赖带进 renderer。
export {
  ConversationShareService,
  ConversationShareHttpClient,
  conversationShareConnectionScopeFactory,
};

import { createPluginUiAccountBindings } from "./plugin-ui-bridge/instanceAccounts.js";

/**
 * 分享完整性摘要的**唯一实现**：自托管服务端（FR-4.8）必须与客户端算同一份哈希
 * ——发布端在 confirm 里声明它、读取端在 preview/continuation 里复核它，
 * 服务端则要按实收字节重算。三处各自实现必然漂移，而漂移的表现是
 * 「分享建得出来、打开永远报完整性校验失败」。
 */
export { sha256ConversationShareJson } from "./conversation-share/conversationShareIntegrity.js";

interface ServiceWithDisposeAll {
  disposeAll: () => void;
}

interface ServiceWithDisposeAllAndWait {
  disposeAllAndWait: () => Promise<void>;
}

// Bug A: the Helper's first cold launch (large Node SEA + first-time Gatekeeper/notarization
// assessment) routinely exceeds the old 5s health budget; warm it is <1s. Give the cold path
// plenty of headroom.
const CUA_HELPER_HEALTH_TIMEOUT_MS = 30_000;

type DefaultCuaProductHelper = {
  host: ManagedCuaProductHelperHost;
  macPermissionHost?: CuaHelperHost;
  resolver: CuaProductMcpServerResolver;
};

type ManagedDefaultCuaProductHelper = {
  helper: DefaultCuaProductHelper;
  seedContext?: CuaProductMcpServerResolverContext;
};

function hasDisposeAll(instance: unknown): instance is ServiceWithDisposeAll {
  return (
    typeof instance === "object" &&
    instance !== null &&
    "disposeAll" in instance &&
    typeof (instance as { disposeAll?: unknown }).disposeAll === "function"
  );
}

function hasDisposeAllAndWait(instance: unknown): instance is ServiceWithDisposeAllAndWait {
  return (
    typeof instance === "object" &&
    instance !== null &&
    typeof (instance as { disposeAllAndWait?: unknown }).disposeAllAndWait === "function"
  );
}

interface ManagedCuaHelperHostDispose {
  stop(): Promise<void>;
}

// 默认 Computer Use Helper 是长生命周期的独立 TCC 授权进程（持 broker socket + Accessibility/Screen Recording）。
// 它不是 IPC 服务，不进 ServiceCollection 的 disposeAll 列表，但 host 释放时必须显式终止它，否则会以
// 已授权主体常驻、甚至在 services 重建时再起一个 → 多实例/孤儿/权限主体泄漏。用与 ServiceCollection 绑定
// 的 WeakMap 侧表登记，dispose 时统一终止（best-effort，不阻断其它资源回收）。
const managedCuaHelperHosts = new WeakMap<ServiceCollection, ManagedCuaHelperHostDispose>();
// 聊天 Bot 的平台连接（Telegram 长轮询 / Discord 长连接）同样不是 IPC 服务：
// 宿主退出时不停，进程会带着未关闭的 socket 与定时器留在后台（表现是"退了还在收消息"）。
// 与 CUA Helper 同一套侧表口径：dispose 时 best-effort 停掉，不阻断其它资源回收。
const providerRuntimes = new WeakMap<ServiceCollection, ProviderRuntime>();
const providerProvisioningSources = new WeakMap<ServiceCollection, ProviderProvisioningSource>();
const providerProvisioningTriggerDisposers = new WeakMap<
  ServiceCollection,
  readonly (() => void)[]
>();
// TaskIndexRepo / OffPeakTaskRepo 等各自持有 tasks-index.sqlite 的连接句柄；
// dispose 链必须统一关闭：Windows 上句柄悬着会让宿主回收后临时目录 rm 撞 EBUSY
// （stdioDesktopPresentationSurface 单测稳定复现），Linux 的 unlink-while-open 语义掩盖了泄漏。
// 与其它侧表一样按 ServiceCollection 登记并在 dispose 时统一 close。
const sharedSqliteRepos = new WeakMap<ServiceCollection, ReadonlyArray<{ close(): void }>>();
const accountRequestAuthServices = new WeakMap<ServiceCollection, IAccountRequestAuthService>();
export type OffPeakRequestAuthBuilder = (
  ticketId: string,
) => Promise<{ apiKey: string; headers: Record<string, string>; accountScope?: string }>;
const offPeakRequestAuthBuilders = new WeakMap<ServiceCollection, OffPeakRequestAuthBuilder>();

/** Local Host 进程内能力；不会随 ServiceCollection 暴露到通用 RPC Channel。 */
export function getAccountRequestAuthService(
  services: ServiceCollection,
): IAccountRequestAuthService | undefined {
  return accountRequestAuthServices.get(services);
}

/** Local Host 进程内的 Provisioning Source；不会把凭据通过通用 RPC 暴露给 Renderer。 */
export function getProviderProvisioningSource(
  services: ServiceCollection,
): ProviderProvisioningSource | undefined {
  return providerProvisioningSources.get(services);
}

/** Local Host 私有的闲时请求鉴权装配；复用正式 Registry/Account Access 解析，不进入 RPC。 */
export function getOffPeakRequestAuthBuilder(
  services: ServiceCollection,
): OffPeakRequestAuthBuilder | undefined {
  return offPeakRequestAuthBuilders.get(services);
}

const pluginUserOptionsReaders = new WeakMap<ServiceCollection, PluginUserOptionsReader>();

/**
 * Local Host 进程内：扩展 settings 能力读本插件 user 层有效值（含敏感值，docs/plugins/extension-host.md
 * §16.7）。不登记为服务、不挂在任何服务对象上，所以不会随 ServiceCollection 暴露到任何 RPC 频道
 * （桌面 Renderer、手机远控、远程 workspace）。Window Host 把它作为依赖交给扩展网关，网关只给调用方
 * 自己的插件。只有 createLocalServices 的集合有值；其他集合返回 undefined（调用方按「不支持」处理）。
 */
export function getPluginUserOptionsReader(
  services: ServiceCollection,
): PluginUserOptionsReader | undefined {
  return pluginUserOptionsReaders.get(services);
}
const managedHostApiNetworkTransports = new WeakMap<ServiceCollection, HostApiNetworkTransport>();

export function registerManagedCuaHelperHostForDispose(
  services: ServiceCollection,
  host: ManagedCuaHelperHostDispose,
): void {
  managedCuaHelperHosts.set(services, host);
}

export function registerHostApiNetworkTransportForDispose(
  services: ServiceCollection,
  transport: HostApiNetworkTransport,
): void {
  managedHostApiNetworkTransports.set(services, transport);
}

/**
 * 退出前必须 flush 的"定期落盘账本"（今天 = FR-10.7 的文本延迟账本）。
 *
 * 为什么必须挂到 dispose 上：延迟账本是**定期写**（默认 5 秒一批，避免逐条写放大磁盘），
 * 定时器又是 `unref` 的——进程退出时既不触发定时器、也没人调用 `flush()`，
 * 于是最后几秒的样本直接白攒。表现很隐蔽：路由策略看起来"就是时灵时不灵"。
 *
 * 与其它 side table 一样按 ServiceCollection 登记、dispose 时统一 flush 并删除登记，
 * 让"退出 app = 落盘所有挂起账本"成为机械动作（见 `disposeServiceResources`）。
 */
const capabilityLatencyFlushers = new WeakMap<
  ServiceCollection,
  ReadonlyArray<{ flush(): void }>
>();

export function registerCapabilityLatencyFlushForDispose(
  services: ServiceCollection,
  flushers: ReadonlyArray<{ flush(): void }>,
): void {
  capabilityLatencyFlushers.set(services, flushers);
}

/** 释放时统一 flush 并清掉登记：写失败不该阻断后续回收（与 persister 的 onFailure 口径一致）。 */
function flushCapabilityLatencyForDispose(services: ServiceCollection): void {
  for (const flusher of capabilityLatencyFlushers.get(services) ?? []) {
    try {
      flusher.flush();
    } catch {
      // 账本持久化是"锦上添花"，不能因为一次磁盘错误打断退出流程。
    }
  }
  capabilityLatencyFlushers.delete(services);
}

export function shouldEnableDefaultCuaProductHelper(
  options: {
    platform?: NodeJS.Platform;
    env?: NodeJS.ProcessEnv;
  } = {},
): boolean {
  // CUA 已随正式版默认开启（isQuinCuaInternalFeatureEnabled 默认 ON，仅显式 0/false/off 关闭；2026-08 注释更正——旧注释称默认关闭已过期）。显式开启后 macOS 使用既有产品 Helper，Windows 使用安装包内 runtime；
  // 两端都保持按需启动。关闭时不创建 host、不探测资源、不产生子进程或权限提示。
  const env = options.env ?? process.env;
  if (!isQuinCuaInternalFeatureEnabled(env)) return false;
  const platform = options.platform ?? process.platform;
  return platform === "darwin" || platform === "win32";
}

/**
 * 是否在当前 host 创建默认 CUA product Helper。Computer Use Helper 只能由**桌面本地** authority 创建：
 * - desktop-attached-remote 与 standalone-server 都绝不自动创建，避免远端 workspace 在错误的
 *   host 上启动 Helper，破坏 shared-host attachment 与权限边界；
 * - 已显式注入 resolver 时不重复创建。
 * 平台/环境层面的启用与否另由 shouldEnableDefaultCuaProductHelper 决定。
 */
export function shouldCreateDefaultCuaProductHelper(opts: {
  serviceAuthorityMode?: ServiceAuthorityMode;
  hasRemoteWorkspaceIdentity?: boolean;
  hasInjectedResolver: boolean;
  hasBuiltInCuaPlugin: boolean;
}): boolean {
  return (
    opts.hasBuiltInCuaPlugin &&
    opts.serviceAuthorityMode === "desktop-local" &&
    !opts.hasRemoteWorkspaceIdentity &&
    !opts.hasInjectedResolver
  );
}

export function shouldUseCuaPermissionService(opts: {
  platform?: NodeJS.Platform;
  cuaEnabled: boolean;
}): boolean {
  const platform = opts.platform ?? process.platform;
  return (platform === "darwin" || platform === "win32") && opts.cuaEnabled;
}

export function shouldRetainDefaultCuaProductHelper(): boolean {
  // CUA 开关只门控后续 Agent admission；已创建的 Helper 只在 Host/App dispose 时停止。
  return true;
}

export function shouldEnableCuaOperationStateReporter(opts: {
  serviceAuthorityMode?: ServiceAuthorityMode;
  hasReporter: boolean;
}): boolean {
  // CUA 操作状态属于物理桌面投影；远端 workspace/server 不得把自己的 turn 投影到本机屏幕。
  return opts.hasReporter && opts.serviceAuthorityMode === "desktop-local";
}

export async function runCuaScreenCaptureReadinessProbe(
  host: Pick<CuaHelperHost, "queryScreenCaptureProbe">,
  screenRecording: "granted" | "denied" | "unknown",
  queryOptions?: CuaPermissionStatusQueryOptions,
): Promise<boolean> {
  if (!shouldRunCuaScreenCaptureProbe(screenRecording, queryOptions)) {
    return false;
  }
  try {
    return isScreenCaptureProbeSuccess(await host.queryScreenCaptureProbe());
  } catch {
    return false;
  }
}

/**
 * Screen Recording 的展示态取值：优先短命 Helper 读到的 TCC 真值，拿不到才沿用常驻 Helper 的报告。
 *
 * 为什么不能直接信常驻 Helper：macOS 撤销 Screen Recording 对**已运行进程**不生效 ——
 * 进程在退出前保留已获得的录屏能力，`CGPreflightScreenCaptureAccess()` 也继续返回撤销前的值。
 * 于是用户在系统设置里关掉授权后，常驻 broker Helper 会一直报 granted 直到它自己重启，
 * 设置页跟着显示「已授权」；而下一次 Helper 重启 CUA 就真的不可用了。
 * 授予方向同样陈旧：刚授权完常驻 Helper 仍可能报 denied。
 *
 * fail-open 是刻意的：预检失败（open 失败 / 超时 / 结果不合法）时沿用报告值，
 * 不比不做预检更糟。硬报 denied 会把已授权用户推进一次无意义的授权引导。
 */
export async function resolveCuaScreenRecordingState(
  host: Pick<CuaHelperHost, "queryScreenRecordingPreflight">,
  reported: "granted" | "denied" | "unknown",
): Promise<"granted" | "denied" | "unknown"> {
  // unknown 表示连 CGPreflight 符号都没拿到（macOS 10.15 前）。预检跑的是同一个 native 调用，
  // 换个进程也只会得到 unknown，不值得花一次 LaunchServices 冷启。
  if (reported === "unknown") return reported;
  try {
    return (await host.queryScreenRecordingPreflight()) ?? reported;
  } catch {
    return reported;
  }
}

export function createDynamicCuaProductMcpServerResolver(options: {
  isPluginEnabled: (context?: CuaProductMcpServerResolverContext) => boolean;
  getResolver: (
    context?: CuaProductMcpServerResolverContext,
  ) => CuaProductMcpServerResolver | undefined | Promise<CuaProductMcpServerResolver | undefined>;
  isResolverCurrent?: (
    resolver: CuaProductMcpServerResolver,
    context?: CuaProductMcpServerResolverContext,
  ) => boolean;
}): CuaProductMcpServerResolver {
  return {
    async resolveMcpServers(servers, context) {
      if (!options.isPluginEnabled(context)) return servers;
      const resolver = await options.getResolver(context);
      if (!resolver) return servers;
      const resolved = await resolver.resolveMcpServers(servers, context);
      // delegate 可能跨过 Helper start/health await；dispose 在等待中置 terminal 时，不能把旧代际
      // 刚注入的 socket/token 交给晚到 Agent。移除 CUA candidate，保持其它 MCP 原样。
      return options.isResolverCurrent?.(resolver, context) === false
        ? servers?.filter((server) => !isPotentialQuinCuaAgentMcpServer(server))
        : resolved;
    },
    async restart() {
      // 委托到底层真实 resolver（由 ICuaPermissionService.restartHelper 经此调用）。
      const resolver = await options.getResolver();
      if (!resolver) {
        throw new Error("Quin Computer Use is not enabled (plugin off or not product mode).");
      }
      await resolver.restart();
    },
    async restartAfterPermissionGrant(onboardingSessionId) {
      // 授权完成后的 restart 必须保留 session id，才能复用底层的幂等与时序保障。
      const resolver = await options.getResolver();
      if (!resolver) {
        throw new Error("Quin Computer Use is not enabled (plugin off or not product mode).");
      }
      await resolver.restartAfterPermissionGrant(onboardingSessionId);
    },
  };
}

let orphanHelperReaperHasRun = false;

type CreateDefaultCuaProductHelperOptions = {
  // 转发给 resolver，restart 前用来判断是否有活跃 turn（见 cuaProductMcpResolver.ts）。
  // desktop-local agent service 会提供真实的 CUA turn 状态；其他调用方没有该状态时才回退为 false。
  hasActiveTurn?: () => boolean;
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
  resourcesPath?: string;
  arch?: NodeJS.Architecture;
  electronVersion?: string;
  resolveWindowsRuntime?: () => Promise<WindowsCuaRuntime>;
  createMacHost?: () => CuaHelperHost;
  createWindowsHost?: (runtime: WindowsCuaRuntime) => ManagedCuaProductHelperHost;
  /**
   * 逐应用授权（FR-7.6）：回答 Helper 的权限询问。缺省 = 只读放行、写动作拒绝。
   * 生产在 `createServices` 里接上读设置的那份（见 `createCuaAppGrantPolicy`）。
   */
  permissionPolicy?: (
    request: WindowsDevHelperPermissionRequest,
  ) => Promise<{ readonly allowed: boolean; readonly reason?: string }>;
  /**
   * 每次动作的结果摘要（FR-7.9）：Helper 上报，宿主落审计日志。
   * 缺省 = 不记（没有审计 sink 的装配）。
   */
  onActionAudit?: (input: CuaActionAuditInput) => void;
};

/**
 * Windows 侧 Helper 宿主的懒解析包装：把「解析安装包运行时」推迟到首次 start()/checkHealth()，
 * 并把解析结果缓存（含 rejection）。
 *
 * resolveWindowsCuaRuntime 可能因 missing-native-addon、artifact-integrity-mismatch、
 * incompatible-runtime-manifest 等原因失败。若只向调用方抛错而没有诊断记录，设置页的
 * 「未加载」状态无法说明具体原因。因此在这里记录一条带 reason 的
 * error 日志，且因为 rejection 被缓存、日志挂在同一条 promise 链上，重复 start() 不会刷屏。
 * 载荷只有 reason/artifact/errorName/message：解析发生在 mint token 与命名管道之前，天然不含密钥。
 */
export function createWindowsCuaHelperHost(options: {
  resolveRuntime: () => Promise<WindowsCuaRuntime>;
  createHost: (runtime: WindowsCuaRuntime) => ManagedCuaProductHelperHost;
  logger?: ServiceLogger;
}): ManagedCuaProductHelperHost {
  let host: ManagedCuaProductHelperHost | undefined;
  let resolving: Promise<ManagedCuaProductHelperHost> | undefined;
  let stopped = false;
  let lifecycleEpoch = 0;
  let stopDrain: Promise<void> | undefined;
  const logResolutionFailure = (error: unknown): void => {
    if (!options.logger) return;
    const resolutionError =
      error instanceof WindowsCuaDevRuntimeResolutionError ? error : undefined;
    const artifact = resolutionError?.artifact;
    options.logger.error(undefined, "Windows CUA Helper runtime resolution failed", {
      reason: resolutionError?.reason ?? "unknown",
      ...(artifact ? { artifact } : {}),
      errorName: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
    });
  };
  const assertActive = (epoch: number): void => {
    if (stopped || epoch !== lifecycleEpoch) {
      throw new Error("Windows Computer Use Helper startup stopped");
    }
  };
  const getHost = async (epoch: number): Promise<ManagedCuaProductHelperHost> => {
    assertActive(epoch);
    if (host) return host;
    resolving ??= options
      .resolveRuntime()
      // catch 只包住 resolveRuntime 本身：下面 then 里的 assertActive 抛出是 stop() 竞态，不是解析失败，
      // 不能混进同一条诊断日志。
      .catch((error: unknown) => {
        logResolutionFailure(error);
        throw error;
      })
      .then((runtime) => {
        // stop() 会同步推进 epoch。运行时解析完成后必须再次检查，防止 dispose 返回后才构造并启动孤儿 Helper。
        assertActive(epoch);
        const nextHost = options.createHost(runtime);
        assertActive(epoch);
        host = nextHost;
        return nextHost;
      });
    const resolvedHost = await resolving;
    assertActive(epoch);
    return resolvedHost;
  };
  const withActiveHost = async <T>(
    operation: (activeHost: ManagedCuaProductHelperHost) => Promise<T>,
  ): Promise<T> => {
    const epoch = lifecycleEpoch;
    const activeHost = await getHost(epoch);
    assertActive(epoch);
    return operation(activeHost);
  };
  return {
    get running() {
      return host?.running ?? false;
    },
    get socketPath() {
      return host?.socketPath ?? null;
    },
    get pluginAuthority() {
      return host?.pluginAuthority ?? null;
    },
    async start() {
      return withActiveHost((activeHost) => activeHost.start());
    },
    async checkHealth(timeoutMs?: number) {
      return withActiveHost((activeHost) => activeHost.checkHealth(timeoutMs));
    },
    async waitForTransport(timeoutMs?: number) {
      return withActiveHost((activeHost) => {
        if (!activeHost.waitForTransport) {
          // 兼容旧注入 Host：没有两阶段接口时，完整 start handle 就是唯一可用 tuple。
          return activeHost.start().then((handle) => ({
            socketPath: handle.socketPath,
            pluginAuthority: handle.pluginAuthority,
          }));
        }
        return activeHost.waitForTransport(timeoutMs);
      });
    },
    async restart() {
      return withActiveHost((activeHost) => activeHost.restart());
    },
    async restartAfterCurrentStart() {
      return withActiveHost((activeHost) => activeHost.restartAfterCurrentStart());
    },
    async restartAfterCurrentStartPreservingTransport(
      restartOptions?: CuaHelperTransportRestartOptions,
    ): Promise<CuaHelperTransportRestartResult> {
      return withActiveHost((activeHost) => {
        if (activeHost.restartAfterCurrentStartPreservingTransport) {
          return activeHost.restartAfterCurrentStartPreservingTransport(restartOptions);
        }
        // 兼容旧注入 Host：wrapper 一旦暴露 preserving 接口，就必须代为提交 fresh-start
        // marker；否则 producer 会在新 tuple 已启动后判定 fail-closed 契约被破坏。
        restartOptions?.beforeFreshStart?.();
        return activeHost.restartAfterCurrentStart().then((handle) => ({ handle, reused: false }));
      });
    },
    async stop() {
      if (stopDrain) return stopDrain;
      stopped = true;
      lifecycleEpoch += 1;
      const pendingResolution = resolving;
      stopDrain = (async () => {
        // 等待已开始的解析落定，确保它观察到 terminal epoch；否则 dispose 之后仍可能晚到地启动 Helper。
        await pendingResolution?.catch(() => undefined);
        await host?.stop();
      })();
      return stopDrain;
    },
  };
}

export function createDefaultCuaProductHelper(
  options: CreateDefaultCuaProductHelperOptions,
): DefaultCuaProductHelper | undefined {
  const platform = options.platform ?? process.platform;
  const env = options.env ?? process.env;
  if (!shouldEnableDefaultCuaProductHelper({ platform, env })) {
    return undefined;
  }
  const logger = createServiceLogger("cua-product-helper");
  // Best-effort, once per process: reap Helpers orphaned by prior sessions before minting a
  // fresh one. Complements the per-Helper launcher-pid watchdog (helperMain); the reaper never
  // throws, so it cannot block startup.
  if (platform === "darwin" && !orphanHelperReaperHasRun) {
    orphanHelperReaperHasRun = true;
    reapOrphanedHelpers({ logger, env });
  }
  let macPermissionHost: CuaHelperHost | undefined;
  let host: ManagedCuaProductHelperHost;
  if (platform === "darwin") {
    const bundledHelperAppPath = resolveBundledCuaHelperAppPath();
    if (!bundledHelperAppPath) {
      logger.error(
        undefined,
        "CUA product Helper is unavailable: packaged Resources path was not resolved",
      );
      return undefined;
    }
    macPermissionHost =
      options.createMacHost?.() ??
      createProductCuaHelperHost({
        logger,
        env: process.env,
        helperInstaller: createCanonicalCuaHelperInstaller({
          logger,
          env: process.env,
          bundledAppPath: bundledHelperAppPath,
        }),
        // 冲突解决原则：macOS 继续严格消费应用内置 Helper，不能退回下载源；
        // Windows 才走下方独立的安装包 runtime 解析链路。
        bundledHelperAppPath,
        // tolerate the Helper's cold first-launch instead of the 5s default.
        healthTimeoutMs: CUA_HELPER_HEALTH_TIMEOUT_MS,
        // producer product factory 统一固定 ghost cursor/PiP=true、background=false。
        // consumer 不再传伪动态 getter，避免两个仓库各保存一份产品策略。
      });
    host = macPermissionHost;
  } else {
    host = createWindowsCuaHelperHost({
      resolveRuntime:
        options.resolveWindowsRuntime ??
        (() =>
          resolveWindowsCuaRuntime({
            platform,
            env,
            resourcesPath: options.resourcesPath,
            arch: options.arch,
            electronVersion: options.electronVersion,
          })),
      createHost:
        options.createWindowsHost ??
        ((runtime) =>
          new WindowsCuaHelperHost({
            runtime,
            logger,
            // 逐应用授权（FR-7.6）：写动作要匹配到用户允许过的应用（按可执行文件路径）。
            // 授权表来自设置；没配就回落到默认策略（只读放行、写动作拒绝）。
            ...(options.permissionPolicy === undefined
              ? {}
              : { permissionPolicy: options.permissionPolicy }),
            // 每次动作的结果摘要（FR-7.9）：Helper 上报，宿主落审计日志。
            ...(options.onActionAudit === undefined
              ? {}
              : { onActionAudit: options.onActionAudit }),
            mintSocketPath: () => getStableCuaPipeName(),
          })),
      logger,
    });
  }
  const resolver = createCuaProductMcpServerResolver(host, {
    hasActiveTurn: options.hasActiveTurn,
  });
  return {
    host,
    ...(macPermissionHost ? { macPermissionHost } : {}),
    resolver,
  };
}

export const QUIN_CUA_BUNDLED_HELPER_APP_PATH_ENV = "QUIN_CUA_BUNDLED_HELPER_APP_PATH";

export function resolveBundledCuaHelperAppPath(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const injectedPath = env[QUIN_CUA_BUNDLED_HELPER_APP_PATH_ENV]?.trim();
  if (injectedPath) {
    return injectedPath;
  }
  const resourcesPath = (
    process as NodeJS.Process & { resourcesPath?: string }
  ).resourcesPath?.trim();
  return resourcesPath ? join(resourcesPath, "cua-helper", HELPER_APP_NAME) : undefined;
}

export { isOfficialCuaPluginEnabledForWorkspace };

export function hasGlobalCliQuinCuaServer(env: NodeJS.ProcessEnv = process.env): boolean {
  const home = env.HOME?.trim() || homedir();
  const configPath = join(home, ".quin", "cli", "config.json");
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(configPath, "utf8"));
  } catch {
    return false;
  }
  if (!isRecord(parsed)) return false;
  if (isRecord(parsed.features) && parsed.features.mcp === false) return false;
  if (!isRecord(parsed.mcp) || !isRecord(parsed.mcp.servers)) return false;
  return Object.entries(parsed.mcp.servers).some(([name, config]) =>
    isGlobalCliQuinCuaServer(name, config),
  );
}

function isGlobalCliQuinCuaServer(name: string, config: unknown): boolean {
  if (!isRecord(config)) return false;
  if (config.enabled === false) return false;
  if (typeof config.type === "string" && config.type !== "stdio") return false;
  if (name === "computer-use") return true;
  // 与 desktop/services resolver 和 CLI bootstrap 共用 @quin/shared 的单一事实源，避免第三处
  // 判定漂移：git/.git/本地路径形态的 quin-cua 若这里漏判，全局 CLI env 注入不会带 broker
  // socket/token，agent 会回退成 Python/uvx 自己持有 macOS TCC（违反 product broker 边界）。
  if (typeof config.command === "string" && isQuinCuaMcpCommand(config.command)) {
    return true;
  }
  return (
    Array.isArray(config.args) &&
    config.args.some((arg) => typeof arg === "string" && isQuinCuaMcpPackageArg(arg))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 创建包含所有本地服务的 ServiceCollection
 *
 * @param options.parentPort - Electron host process 的 parentPort，
 *        用于 BroadcastService 跨窗口中转。传 null 则广播为空操作。
 */
export function createLocalServices(options: {
  /**
   * 注入凭据加解密实现。桌面 Host 传凭据桥（系统主密钥不进本进程）；
   * 不传 = 本进程自持密钥（环境变量 / 可推导回退），即独立 Server 与 CLI 的旧行为。
   * **不允许因为桥缺失就让凭据读不出来**：缺省值必须是能工作的实现，而不是"不支持"。
   */
  credentialCipherProvider?: CredentialCipher;
  /** 已鉴权 Desktop stdio 连接提供的私有回查频道；不作为公共 service 暴露。 */
  topicResourceRelayChannel?: (request: unknown) => IChannel;
  parentPort?: Parameters<typeof createBroadcastService>[0];
  /** Desktop Window Host 提供当前 Source 身份和线路，其他宿主不推断 Desktop 状态。 */
  resolveBotRemoteWorkspace?: (target: {
    workspacePath: string;
    workspaceIdentity: string;
  }) => Promise<{ workspacePath: string; workspaceIdentity: string } | null>;
  /** Host 装配层注入的设置权威；与网络 transport 必须来自同一 Window Host 生命周期。 */
  settingService?: ISettingService;
  /** 与注入的本地 Setting 共用写队列；外部远端 Setting 不传，由其权威 Host 完成迁移。 */
  prepareLegacyAccountConnections?: ReturnType<
    typeof createSettingServiceWithMigrations
  >["prepareLegacyAccountConnections"];
  /** 注入后由 ServiceCollection 接管释放，并供 Host 其它 app-managed 下载复用。 */
  hostApiNetworkTransport?: HostApiNetworkTransport;
  /** Desktop Host 请求 Main 登记 Agent 已授权的精确本地视频路径。 */
  authorizeLocalMediaPreviewPath?: (path: string) => Promise<string>;
  /**
   * Agent 回复语言（同步、只读内存，null 为未设置），应答 CLI 的 session/readReplyLanguage。
   * 只有 Desktop Host 注入（值由 Main 持有并推送）；未注入的 Host（远端、Web）回答 null。
   */
  resolveReplyLanguage?: () => string | null;
  /**
   * 动态工作流用户选择的读写点（launch.md「The user's choice」）：拥有设置权威的本地 Host 注入
   * `resolveDynamicWorkflowUserMode`；`forwardDynamicWorkflowUserMode` 用于把用户选择转发给远程 Host。
   */
  resolveDynamicWorkflowUserMode?: () => Promise<DynamicWorkflowMode | undefined>;
  forwardDynamicWorkflowUserMode?: (mode: DynamicWorkflowMode | undefined) => void;
  /**
   * FR-4.7 审计落点。注入后**同时**打开两件事：写入（permission / 旧数据导入等生产者经
   * `appendAudit` 落盘）与只读查看面（`IAuditLogService`）。
   *
   * 收成一个 `AuditLog` 而不是一个裸回调，是为了让"写进去的"和"读出来的"必然是同一份：
   * 两个注入点迟早会指向两个目录，而表现会是"日志明明写了，界面里是空的"。
   *
   * 不注入即完全不产生审计文件（默认 no-op）：审计是**落盘留存物**，不声不响地在每个进程里
   * 建目录不合适，所以由宿主显式决定（桌面 Host / 自托管 Server Core 各自建）。
   */
  auditLog?: AuditLog;
  /** Desktop Host 请求 Main 登记已校验的插件 UI HTML，换取沙箱句柄。 */
  registerPluginSandbox?: (input: PluginSandboxRegisterInput) => Promise<PluginSandboxHandle>;
  feedback?: Partial<
    Omit<CreateFeedbackServiceOptions, "apiClient" | "credentialService" | "oauthService">
  >;
  processLifecycleReporter?: RuntimeProcessLifecycleReporter;
  taskRuntimeReporter?: RuntimeTaskReporter;
  /**
   * 桌面 Host 注入：把文件监听的建立（fs.watch 的同步 open）移出 Host 主线程。
   * 不注入时仍在当前线程同步建立，独立 CLI / Server 行为不变。
   */
  fileWatchStarter?: FileWatchStarter;
  /**
   * 正在进行的受管 worktree 操作清单变化（docs/git/worktree.md §6.4）：桌面 Host 按类型计数为阻止退出事项，
   * 转发给 main 汇总确认；Source Server Core 列入上报给 Supervisor 的运行中任务清单。
   */
  worktreeActivityReporter?: {
    onDidChangeWorktreeActivities(
      activities: readonly import("@quin/shared").ManagedWorktreeActivity[],
    ): void;
  };
  /** workspace 文件搜索默认使用内置过滤器；后续规则来源只需在 Host 装配时注入最终实现。 */
  workspaceFileSearchFilter?: WorkspaceFileSearchFilter;
  forwardSessionMessageSendRequested?: (
    request: SessionMessageSendRequested,
  ) => Promise<void> | void;
  /** desktop local host 在 manual run 落库后直接派发，不经过 scheduler 正常路径。 */
  onAutomationManualRunRequested?: (params: {
    automation: QuinAutomation;
    run: QuinAutomationRun;
  }) => Promise<void>;
  /** 闲时任务翻 schedulable 后请求宿主立即唤醒 scheduler（desktop host 注入 parentPort 转发）。 */
  onOffPeakSchedulerWakeRequested?: () => void;
  // 注入点：默认 resolver 已能覆盖 dev/桌面/SSH 远端三类形态；
  // 测试或特殊宿主想强制走自定义 binary/参数时从这里注入。
  quinAgentCommandResolver?: QuinAgentCommandResolver;
  /** Desktop Main 提前异步采集的本机 runtime 环境；Local Host 注入后不再同步启动 login shell。 */
  runtimeProcessEnvPatch?: Record<string, string>;
  /** 本地桌面上次 workspace 缺失时，仅用于 Agent 子进程 spawn.cwd 兜底。 */
  quinAgentSpawnFallbackCwd?: string;
  /** desktop-attached remote server 从 Desktop Host 收到的一次性 Agent 网络配置。 */
  remoteAgentNetwork?: {
    httpProxy?: string;
    noProxy?: string;
  };
  /** 所属 Environment 的 Quin Built-in Provider Config 物理路径。 */
  quinBuiltinProviderConfigFilePath: string;
  /** HTTP Server 只有在调用方明确配置认证时才暴露跨 Environment Provisioning target。 */
  providerProvisioningTargetEnabled?: boolean;
  /**
  /** Desktop Host 私有通知；只在 Source 成功持久化后请求 Main 调度远端镜像。 */
  onProviderProvisioningSourceChanged?: (
    trigger: Exclude<ProviderProvisioningTrigger, "environment-online">,
  ) => void;
  serviceAuthorityMode?: ServiceAuthorityMode;
  cuaProductMcpServerResolver?: CuaProductMcpServerResolver;
  /**
   * 该 Host 运行在哪个过程面。决定 Desktop 呈现能力（见 resolveQuinAgentPresentationSurface），
   * 是装配事实而不是可选项：普通 HTTP/manual app-server 不传，保持 terminal 语义。
   */
  runtimeSurface?: "desktop_local_host" | "remote_workspace_host";
  /** 设备身份读取入口；marketing touch 请求按它带 `X-Device-Mid`（缺省时由该服务自行降级）。 */
  deviceMid?: () => string | undefined;
  /** 可信持库 Server 身份；独立 Server 装配时传入，Desktop 本地为空。 */
  projectStorageHostId?: string;
  /** 独立 Server 的 workspace 身份服务；缺省时按本地语义创建。 */
  sourceServerWorkspaceService?: import("#src/source-server-workspace/sourceServerWorkspace.js").ISourceServerWorkspaceService;
  /**
   * 远端项目的 host 解析：窗口 Host 只在已登记且在线时注入，把 hostId 反解成该 Host 的项目服务。
   * 缺省时不解析，createProjectService 对非本机 hostId 一律抛 `project.host-offline`。
   */
  resolveProjectHostService?: (hostId: string) => Promise<IProjectService>;
  /**
   * 远端项目目录的连接事实（connectHost / readConnectionStates），由持有物理连接的管理器注入；
   * 缺省时远端 host 的在线状态与显式连接动作不可用。
   */
  remoteProjectConnection?: Pick<
    Parameters<typeof createRemoteProjectService>[0],
    "connectHost" | "readConnectionStates"
  >;
  /**
   * 插件管理变更成功返回（Window Host 侧信号），桌面 Host 用它重推扩展进程的插件清单，
   * 配置与重置还通知该插件的扩展设置订阅者（docs/plugins/extension-host.md §16.7）。
   */
  onPluginManagementMutated?: (
    event: import("./plugins/pluginManagementService.js").PluginMutationSucceededEvent,
  ) => void;
  /** 跨项目只读发现的来源解析：只由持有窗口连接事实的桌面 Host 注入；缺省时只发现本 Host。 */
  resolveAppControlDiscoverySource?: (
    hostId: string,
  ) => Promise<import("#src/app-control/discovery-directory.js").AppControlDiscoveryConnection>;
  /** 窄 App 导航端口，由实际窗口/手机导航 owner 注入；缺席返回 unavailable。 */
  appControlNavigation?: import("#src/app-control/contract.js").AppControlNavigationPort;
  /**
   * 把本 Host 的 AppControlService 交给进程内的可信组件（扩展网关的会话能力，
   * docs/plugins/extension-host.md §17.2）。它不注册进 ServiceCollection，也不在任何 RPC 频道上。
   */
  onAppControlServiceCreated?: (
    handle: import("#src/app-control/contract.js").AppControlServiceHandle,
  ) => void;
  /** browser-use 执行桥（host→main WebContentsView+CDP）；desktop host 注入，缺省则 browser 不可用。 */
  browserControlExecutor?: {
    list(input: {
      requestId: string;
      sessionId: string;
      turnId?: string;
      workspaceKey: string;
      workspacePath: string;
      workspaceIdentity?: string;
      remoteSessionId?: string;
      clientMode: BrowserClientMode;
      sessionContext: "live" | "cached";
    }): Promise<BrowserBackendDescriptor[]>;
    execute(input: {
      requestId: string;
      browserId?: string;
      browserGeneration?: number;
      sessionId: string;
      turnId?: string;
      workspaceKey: string;
      workspacePath: string;
      workspaceIdentity?: string;
      remoteSessionId?: string;
      clientMode: BrowserClientMode;
      sessionContext: "live" | "cached";
      command: BrowserCommand;
    }): Promise<{ ok: boolean; [k: string]: unknown }>;
  };
  /** Windows desktop-local Host 的 CUA turn 状态投影；其它 authority 会在装配层拒绝。 */
  cuaOperationStateReporter?: CuaOperationStateReporter;
}): ServiceCollection {
  const isDesktopAttachedRemote = options?.serviceAuthorityMode === "desktop-attached-remote";
  // host / remote server 以前直接沿用当前进程环境启动后续服务。
  // GUI 启动的 desktop、SSH/WSL/Docker 拉起的 remote server 往往拿不到用户 login shell 里的 PATH，
  // 导致 bun 这类只在 shell profile 里追加的命令在 Quin Agent/终端里不可见。
  // 这里在所有本地服务启动前统一修正运行时环境，并顺带把内置 rg 注入 PATH，
  // 让 Quin Agent、终端、认证 runtime 共用同一套命令解析结果。
  initializeRuntimeProcessEnv(options?.runtimeProcessEnvPatch);

  const desktopContextPromptEnabledRaw =
    process.env[QUIN_DESKTOP_CONTEXT_PROMPT_ENABLED_ENV]?.trim();
  const desktopContextPromptEnabled =
    desktopContextPromptEnabledRaw === "1"
      ? true
      : desktopContextPromptEnabledRaw === "0"
        ? false
        : undefined;

  // app 自签 CA：首次启动生成一份根 CA（幂等），供 agent 子进程经 NODE_EXTRA_CA_CERTS 信任、
  // 出口代理用其私钥重签。生成失败不应阻断启动（例如只读文件系统），仅记录日志后继续。
  try {
    ensureAppCaCert();
  } catch (error) {
    console.error(formatLogPrefix("appCaCert", process.pid), "ensure app CA cert failed:", error);
  }

  const localSettings = options?.settingService ? null : createSettingServiceWithMigrations();
  const settingService = createObservableSettingService(
    options?.settingService ?? localSettings!.service,
  );
  const resolveCurrentQuinEndpointOrigin = async () =>
    resolveRuntimeQuinEndpointOrigin(process.env, {
      overrideOrigin: (await settingService.get()).quinEndpointOrigin,
    });
  let invalidateProjectTokens = () => {};
  let invalidatePluginUiAccounts: (() => void) | undefined;
  const provisioningOAuthKeys = new Set<string>(PROVIDER_PROVISIONING_OAUTH_CREDENTIAL_KEYS);
  // 修复原因：Host 曾靠环境变量拿到主密钥，等于把密钥扩散到每个子进程的 environ 里。
  // 现在由 Desktop Main 独占密钥，Host 只经凭据桥请求单次加解密；独立 Server / CLI 不传，
  // 走 credentialService 的默认实现（系统凭据加密器：钥匙串优先，兼容 enc:v1 旧密文）。
  const credentialService = createCredentialService({
    ...(options.credentialCipherProvider
      ? { cipherProvider: options.credentialCipherProvider }
      : {}),
    onDidMutate: ({ key }) => {
      if (key === "oauth:active_provider" || /^oauth:[^:]+:user_info$/.test(key))
        invalidatePluginUiAccounts?.();
      if (provisioningOAuthKeys.has(key)) invalidateProjectTokens();
      if (provisioningOAuthKeys.has(key)) {
        options.onProviderProvisioningSourceChanged?.("credential");
      }
    },
  });
  // FR-6.13：把"这台机器上的凭据用的是哪把密钥"写进日志。桌面侧会把 safeStorage 保护的
  // 密钥经 `QUIN_CREDENTIAL_SECRET` 交给本进程；这里是**唯一**能证明那一步真的生效的地方
  // ——`derived-fallback` 出现在桌面日志里就意味着有地方没接上。
  createServiceLogger("credential").info(undefined, "凭据密钥来源", {
    keySource: credentialService.keySource,
  });
  const accountProviderCredentialStore = createAccountProviderCredentialStore({
    credentialService,
  });
  const broadcastService = createBroadcastService(options?.parentPort ?? null);
  const gitCheckpointService = createGitCheckpointService();
  const hostApiNetworkTransport =
    options?.hostApiNetworkTransport ??
    createHostApiNetworkTransport(async () => {
      const settings = await settingService.get();
      return {
        httpProxy: settings.httpProxy,
        noProxy: settings.httpProxyNoProxy,
        caCertPath: settings.httpProxyCaCertPath,
        // FR-3.5：离线开关与白名单来自设置与环境（任一来源打开即打开，白名单取并集）。
        ...resolveHostNetworkPolicyOptions(settings),
      };
    });
  const quinJwtLogoutHandlerRef: {
    current: ((input: string | URL, headers: Headers) => void) | null;
  } = { current: null };
  const apiClient = createNodeApiClient({
    fetchImpl: hostApiNetworkTransport.fetch,
    onQuinJwtInvalid: (input, headers) => quinJwtLogoutHandlerRef.current?.(input, headers),
    isQuinJwtRequest: (input, headers) =>
      isCurrentOAuthCredentialRequest({ input, headers, credentialService }),
    isBusinessUnauthorizedRequest: (input, _headers) =>
      isOAuthBusinessRequest({ input, credentialService }),
    resolveQuinEndpointOrigin: resolveCurrentQuinEndpointOrigin,
  });
  const systemService = createSystemService();
  // onboarding 资格与任务列表共用同一份全局 tasks-index；repo 懒加载数据库，提前构造不会
  // 增加启动 I/O，后续 session syncer 也继续复用这一实例。
  const taskIndexRepo = new TaskIndexRepo(undefined, options?.projectStorageHostId);
  // onboarding 完成记录：userId 由登录态补全（apikey/未登录为 null），见 docs/onboarding-record-spec.md。
  const onboardingRecordService = createOnboardingRecordService({
    loadUserId: async () => (await oauthCredentialRepo.loadActiveUserProfile())?.id ?? null,
    // 只查 tasks-index 会把「索引尚未回填」的存量用户误判成新用户（spec §4）。
    hasExistingLocalTask: createHasExistingLocalTask({
      // tombstone 也算使用证据：清空过任务列表的存量用户不该失去资格。
      listIndexTasks: () => taskIndexRepo.listTaskMetas({ includeDeleted: true }),
      // 会话库与旧快照目录都是「索引回填之前」的存量证据，惰性解析。
      hasAgentSessionRow: async () => {
        const dbPath = await resolveAgentSessionDbPath();
        return dbPath === null ? false : await hasAnyAgentSessionRow(dbPath);
      },
      resolveLegacyTaskSessionsDir: () => join(getDataBaseDir(), ".quin", "v2", "sessions"),
    }),
  });
  let handleOAuthProviderLogout: ReturnType<typeof createOAuthProviderLogoutHandler> | null = null;
  const oauthCredentialRepo = new OAuthCredentialRepo(credentialService, {
    onCorruptOAuthSessionCleared: async (providers) => {
      // 后台路径可能先读到损坏 OAuth 凭据。
      // 这类恢复也必须等价于 logout，复用同一 handler 清理派生模型 provider key。
      await Promise.all(
        providers.map((provider) => handleOAuthProviderLogout?.(provider) ?? Promise.resolve()),
      );
    },
  });
  const projectTokenClient = createAccountProjectTokenClient(apiClient, credentialService);
  invalidateProjectTokens = () => projectTokenClient.clear();
  const accountProviderApiKeyRemoteClient = new AccountProviderApiClient(apiClient);
  const accountProviderApiKeyResolver = new AccountProviderApiKeyResolver(
    accountProviderApiKeyRemoteClient.fetchRemoteData.bind(accountProviderApiKeyRemoteClient),
    projectTokenClient,
  );
  const accountProviderCredentialService = createAccountProviderCredentialService({
    async loadOAuthAccessToken(family) {
      const oauthProviderId = family === "zai" ? ZAI_PROVIDER_ID : BIGMODEL_PROVIDER_ID;
      return (await oauthCredentialRepo.loadTokenSet(oauthProviderId))?.accessToken ?? null;
    },
    resolveProviderMaterial: (
      family,
      accessToken,
      accountIdentity,
      rejectedProjectTokenFingerprint,
    ) =>
      accountProviderApiKeyResolver.resolveProviderMaterial(
        family === "zai" ? ZAI_PROVIDER_ID : BIGMODEL_PROVIDER_ID,
        accessToken,
        accountIdentity,
        rejectedProjectTokenFingerprint,
      ),
  });
  const resolveLegacyTeamOrganization = createLegacyTeamOrganizationResolver({
    apiClient,
    loadOAuthTokenSet: (family) =>
      oauthCredentialRepo.loadTokenSet(family === "zai" ? ZAI_PROVIDER_ID : BIGMODEL_PROVIDER_ID),
  });
  const readAccountProviderSettings = async () => {
    // 迁移只在账号事实入口协调。ApiClient 的代理/端点仍读普通 Setting，不递归等待迁移。
    // 外部注入的 Setting（远端 attachment）由其所属 Host 管理，不读取本机旧文件。
    const prepare =
      options?.prepareLegacyAccountConnections ?? localSettings?.prepareLegacyAccountConnections;
    const unresolvedFamilies = (await prepare?.(resolveLegacyTeamOrganization)) ?? [];
    const settings = await settingService.get();
    return {
      providerFamilyDomain: settings.providerFamilyDomain ?? null,
      selections: settings.providerFamilyConnectionSelections ?? {},
      unresolvedFamilies,
    };
  };
  const loadAccountIdentity = async (family: ProviderFamilyDomain) => {
    const oauthProviderId = family === "zai" ? ZAI_PROVIDER_ID : BIGMODEL_PROVIDER_ID;
    return (await oauthCredentialRepo.loadUserProfile(oauthProviderId))?.id ?? null;
  };
  const accountRequestAuthService = createAccountRequestAuthService(
    createAccountProviderRequestAuthService({
      resolveCurrentAccountAccess: (access) =>
        resolveCurrentAccountAccess({
          access,
          readSettings: readAccountProviderSettings,
          loadAccountIdentity,
        }),
      loadOAuthTokenSet: (providerId) => oauthCredentialRepo.loadTokenSet(providerId),
      async loadIndividualPlanMaterial(providerId, family, rejectedProjectTokenFingerprint) {
        const oauthProviderId = family === "zai" ? ZAI_PROVIDER_ID : BIGMODEL_PROVIDER_ID;
        const accountIdentity = (await oauthCredentialRepo.loadUserProfile(oauthProviderId))?.id;
        if (!accountIdentity) return null;
        return accountProviderCredentialService.loadCodingPlanMaterial({
          providerId,
          family,
          accountIdentity,
          rejectedProjectTokenFingerprint,
        });
      },
      resolveTeamPlanMaterial: async (access, rejectedProjectTokenFingerprint) => {
        const accountIdentity = await loadAccountIdentity(access.family);
        if (!accountIdentity) return null;
        return resolveAccountTeamPlanRuntimeMaterial({
          apiClient,
          credentialService,
          access,
          accountIdentity,
          tokenClient: projectTokenClient,
          rejectedProjectTokenFingerprint,
        });
      },
    }),
  );
  const providerConfigLog = createServiceLogger("provider-config");
  const clientConfigPlatform = resolveClientConfigPlatform();
  const providerConfigRuntime = createProviderConfigRuntime({
    quinBuiltinFilePath: options.quinBuiltinProviderConfigFilePath,
    quinBuiltinEnvironment: {
      environmentConfigRoot: resolveAppConfigDir(),
      platform: clientConfigPlatform,
      appVersion: QUIN_VERSION,
      resolveEndpointOrigin: resolveCurrentQuinEndpointOrigin,
      onRefreshResult: (event) => {
        if (event.result === "updated")
          providerConfigLog.info(undefined, "Quin Built-in CDN 配置已更新", event);
        else providerConfigLog.debug(undefined, "Quin Built-in 刷新检查", event);
      },
      fetchRelease: (endpointOrigin, signal) =>
        fetchQuinBuiltinRemoteRelease({
          apiClient,
          endpointOrigin,
          signal,
          appVersion: QUIN_VERSION,
          platform: clientConfigPlatform,
        }),
    },
    onQuinBuiltinRefreshError: (error) => {
      providerConfigLog.warn(undefined, "Quin Built-in Config 远端刷新失败", { error });
    },
    onPersonalConfigRecovery: (event) => {
      providerConfigLog.warn(
        undefined,
        "Personal Provider Config 加载失败，已保留磁盘状态并以内存空配置降级",
        {
          error: event.error,
        },
      );
    },
    onPersonalConfigPollingError: (error) => {
      // 轮询错误只在进入失败状态时回调一次；下一轮仍会自行重试，避免持续故障刷盘。
      providerConfigLog.warn(undefined, "Personal Provider Config 轮询暂时失败，将继续重试", {
        error,
      });
    },
    // 已发布 config.json 保存的是 Quin 用户配置；清理第三方 ACP 不能移除这条升级路径。
    // Repository 仅在新 Personal 配置不存在时导入，并保留旧文件以便回滚。
    readLegacyProviders: () => readLegacyQuinConfigProviders(),
  });
  const accountProviderConfigSource = createAccountProviderConfigSource({
    configSource: providerConfigRuntime.configService,
    readSettings: readAccountProviderSettings,
    async loadCodingPlanApiKey(providerId, family, accountIdentity, forceRefresh) {
      if (isStartPlanModelProviderId(providerId)) return null;
      return accountProviderCredentialService.loadCodingPlanApiKey({
        providerId,
        family,
        accountIdentity,
        forceRefresh,
      });
    },
    loadAccountIdentity,
    resolveFamilyAvailability: createCodingPlanFamilyAvailabilityResolver({
      apiClient,
      credentialService,
    }),
  });
  const accountProviderRuntimeLog = createServiceLogger("account-provider-runtime");
  const modelSelectionConfiguredDefaultSource = new NodeModelSelectionConfigRepository({
    personalRepository: providerConfigRuntime.personalRepository,
  });
  const providerProvisioningSource = createProviderProvisioningSource({
    // 与凭据服务同一份实现：否则源端读旧密文、目标端换密钥时会出现"能登录但同步不出来"。
    ...(options.credentialCipherProvider
      ? { cipherProvider: options.credentialCipherProvider }
      : {}),
    personalRepository: providerConfigRuntime.personalRepository,
    settingService,
    credentialFilePath: resolveCredentialFilePath(resolveAppConfigDir()),
    personalConfigFilePath: join(resolveAppConfigDir(), PERSONAL_PROVIDER_CONFIG_FILE_NAME),
  });
  const providerProvisioningDisposers = [
    providerConfigRuntime.configService.onDidChange((reason) => {
      // 每个 Window Host 都会轮询同一文件；只把本进程成功提交的 updated
      // 作为同步触发，避免其它 Host 的 poll-changed 把一次保存重复计入多个代际。
      if (reason === "personal:updated") {
        options.onProviderProvisioningSourceChanged?.("personal-config");
      }
    }),
    settingService.onDidUpdate((event) => {
      if (
        event.keys.includes("providerFamilyDomain") ||
        event.keys.includes("providerFamilyConnectionSelections")
      ) {
        options.onProviderProvisioningSourceChanged?.("account-settings");
      }
    }),
  ];
  const disposeAccountProviderInvalidation = bindAccountProviderInvalidation({
    onDidUpdateSetting: (listener) => settingService.onDidUpdate(listener),
    refresh: (reason) => accountProviderConfigSource.refresh(reason),
  });
  const accountProviderRefreshErrorDispose = accountProviderConfigSource.onDidRefreshError(
    (event) => {
      accountProviderRuntimeLog.warn(undefined, "account provider source refresh failed", {
        error: event.error,
        reasons: event.reasons,
      });
    },
  );
  let providerConnectivityAgentService:
    | Pick<IQuinAgentService, "testModelConnectivity">
    | undefined;
  let providerDiscoveryAgentService: Pick<IQuinAgentService, "discoverProviderModels"> | undefined;
  /**
   * 文本能力的实测延迟账本（FR-10.7 的 `fastest` 用于模型推荐）。
   *
   * 进程级单例、与四个媒体端口共用同一份实现（`@quin/provider` 的
   * `createCapabilityLatencyLedger`）：同样的"只记成功、取中位数、样本不足即未知"。
   *
   * 之所以放在 providerRuntime 之前：模型推荐在 `getView()` 时就要读它。
   *
   * 落盘：账本会**跨重启恢复**（否则每次重启都从零攒，`fastest` 的体感就是"时灵时不灵"），
   * 过期样本（默认 7 天）在恢复时丢弃。
   */
  const textLatencyStatePath = join(resolveAppConfigDir(), CAPABILITY_LATENCY_LEDGER_FILE);
  const textLatencyRestore = loadCapabilityLatencyLedgerSync({
    filePath: textLatencyStatePath,
    readFile: (path) => {
      try {
        return readFileSync(path, "utf8");
      } catch {
        return undefined;
      }
    },
  });
  const textLatency = textLatencyRestore.ledger;
  const textLatencyLog = createServiceLogger("capability-latency");
  const textLatencyPersister = createCapabilityLatencyLedgerPersister({
    filePath: textLatencyStatePath,
    ledger: textLatency,
    onFailure: (error) =>
      textLatencyLog.warn("延迟账本落盘失败（不影响路由，只丢样本）", {
        error: error instanceof Error ? error.message : String(error),
        event: "capability_latency.persist_failed",
      }),
    writeFile: (path, contents) => writeFileSync(path, contents, { mode: 0o600 }),
  });
  if (textLatencyRestore.restoredSamples > 0) {
    textLatencyLog.info("已恢复实测延迟样本", {
      event: "capability_latency.restored",
      restoredSamples: textLatencyRestore.restoredSamples,
    });
  }
  /**
   * 路由策略的同步快照（模型推荐是同步路径，读不到异步设置）。
   *
   * 初值取 `local-first`（与设置缺省一致），随后立刻读一次真实设置，并在设置更新时刷新；
   * 于是"改了策略下次推荐就生效"，不需要重启。
   */
  let initialSelectionStrategy: CapabilityRoutingStrategy = "local-first";
  const refreshInitialSelectionStrategy = (): void => {
    void settingService.get().then((settings) => {
      initialSelectionStrategy = settings.usageRouting?.strategy ?? "local-first";
    });
  };
  refreshInitialSelectionStrategy();
  settingService.onDidUpdate((event) => {
    if (event.keys.includes("usageRouting")) refreshInitialSelectionStrategy();
  });
  const providerRuntime = createProviderRuntimeFromConfigRuntime({
    configRuntime: providerConfigRuntime,
    accountSource: accountProviderConfigSource,
    modelSelectionConfiguredDefaultSource,
    // FR-10.7：把"文本能力实测多快"与当前策略交给初始推荐；缺样本时排序自然退化，
    // 与没设策略的行为一致（未知不是快）。
    initialSelection: {
      fastestTextLatencyOf: (providerId) => textLatency.lookup(providerId as ProviderId, "text"),
      strategy: () => initialSelectionStrategy,
    },
    disposeModelSelectionConfiguredDefaultSource: () =>
      modelSelectionConfiguredDefaultSource.dispose(),
    testConnectivity: createProviderSettingsConnectivityTester({
      testModelConnectivity: async (input) => {
        if (!providerConnectivityAgentService) {
          throw new Error("Agent Service 尚未完成模型连通性测试装配");
        }
        return providerConnectivityAgentService.testModelConnectivity(input);
      },
    }),
    discoverModels: createProviderSettingsModelDiscoveryTester({
      discoverModels: async (input) => {
        if (!providerDiscoveryAgentService) {
          throw new Error("Agent Service 尚未完成模型探测装配");
        }
        return providerDiscoveryAgentService.discoverProviderModels(input);
      },
    }),
    disposeAccountSource: () => {
      disposeAccountProviderInvalidation();
      accountProviderRefreshErrorDispose();
      accountProviderConfigSource.dispose();
    },
  });
  handleOAuthProviderLogout = createOAuthProviderLogoutHandler({
    accountProviderCredentialStore,
    refreshAccountProviders: (reason: string) => accountProviderConfigSource.refresh(reason),
  });
  // 官方 Server MCP 的凭证解析源（原服务于 /api/v1/mcp/usage 额度查询）随官方额度面一起下线：
  // 身份头仍由 `createOfficialMcpAuthHeadersResolver` + `buildOfficialMcpAuthHeaders` 构造。
  // mcpSync/hooks 里引用 quinAgentService 的闭包是惰性调用，声明顺序不影响初始化。
  const skillsService = createSkillsService({ isDesktopRuntime: true });
  const mcpSyncService = createMcpSyncService({
    // mcp/list 的 host 消费点收拢到 mcpSync 服务；真实状态检查仍在 agent 进程。
    listMcpServerStatuses: (params) => quinAgentService.listMcpServerStatuses(params),
    // 工作区 MCP 的信任决定同样落到 agent 进程：授权记录写用户存储，摘要比对在文件锁内。
    setWorkspaceMcpTrust: (params) => quinAgentService.setWorkspaceMcpTrust(params),
  });
  const pluginSyncService = createPluginSyncService();
  const pluginUiAccounts = createPluginUiAccountBindings({
    async readAccount() {
      const provider = await oauthCredentialRepo.loadActiveProvider();
      const profile = provider ? await oauthCredentialRepo.loadUserProfile(provider) : null;
      return [provider, profile?.id ?? null];
    },
    open: (params) => quinAgentService.openMcpUiInstance(params),
    close: (params) => quinAgentService.closeMcpUiInstance(params),
  });
  invalidatePluginUiAccounts = () => pluginUiAccounts.invalidate();
  const pluginUiBridgeService = createPluginUiBridgeService({
    openInstance: (params) => pluginUiAccounts.open(params),
    closeInstance: (params) => pluginUiAccounts.close(params),
    validateInstance: (params) => quinAgentService.validateMcpUiInstance(params),
    recycleInstance: (params) => quinAgentService.recycleMcpUiInstance(params),
    // 插件 UI：资源读取与 UI 工具调用都发生在 session 所在的 agent 进程；host 只做校验与登记。
    readMcpResource: (params) => quinAgentService.readMcpResource(params),
    callMcpToolForUi: (params) => quinAgentService.callMcpToolForUi(params),
    cancelMcpToolCallForUi: (params) => quinAgentService.cancelMcpToolCallForUi(params),
    readMcpResourceForUi: (params) => quinAgentService.readMcpResourceForUi(params),
    listMcpResourcesForUi: (params) => quinAgentService.listMcpResourcesForUi(params),
    listMcpResourceTemplatesForUi: (params) =>
      quinAgentService.listMcpResourceTemplatesForUi(params),
    subscribeMcpResourceForUi: (params) => quinAgentService.subscribeMcpResourceForUi(params),
    unsubscribeMcpResourceForUi: (params) => quinAgentService.unsubscribeMcpResourceForUi(params),
    listPluginUiSurfaces: (params) => quinAgentService.listPluginUiSurfaces(params),
    registerSandbox: options?.registerPluginSandbox,
  });
  // App-Provided Tools：页面工具登记与模型调用的认领 / 回传都发生在 session 所在的 agent 进程。
  const pluginUiSamplingService = createPluginUiSamplingService({
    sample: (params) => quinAgentService.sampleMcpApp(params),
    cancelSampling: (params) => quinAgentService.cancelMcpAppSampling(params),
  });
  const pluginUiAppToolsService = createPluginUiAppToolsService({
    registerAppToolsForUi: (params) => quinAgentService.registerAppToolsForUi(params),
    unregisterAppToolsForUi: (params) => quinAgentService.unregisterAppToolsForUi(params),
    claimAppToolCallForUi: (params) => quinAgentService.claimAppToolCallForUi(params),
    resolveAppToolCallForUi: (params) => quinAgentService.resolveAppToolCallForUi(params),
  });
  const subagentsService = createSubagentsService({
    isDesktopRuntime: true,
  });
  const commandsService = createCommandsService({ isDesktopRuntime: true });
  const hooksService = createHooksService({
    grantWorkspaceHookTrust: (params) => quinAgentService.grantWorkspaceHookTrust(params),
  });
  const memoryService = createMemoryService();
  // 只要当前进程已经装配 Provider Runtime，就由该 Environment 自己的 Selection View
  // 决定执行就绪状态。Desktop-attached remote 也读取远端自己的 Config/Account Facts。
  const modelSelectionReadinessSource = providerRuntime.modelSelection;
  const agentAccountProviderConfigSource = accountProviderConfigSource;
  // ===== Computer Use Helper lifecycle 层（port 自 feat）=====
  // 约束：lifecycle coordinator 懒获取 + 代际 fence（dispose 仅来自显式 workspace 生命周期）；
  // 不创建定时健康探测；Helper restart 尽可能复用 host transport，既有 Agent 的 session、
  // 进程与 MCP stream 保持不变。
  // P1-a mitigation：createDefaultCuaProductHelper() 在 quinAgentService 存在之前就要组装 resolver，
  // 但"是否有活跃 turn"这个信号只有 quinAgentService 建好之后才能查询。用前向引用占位——resolver 真正
  // 调用 hasActiveTurn() 发生在后续某次 resolveMcpServers（异步），那时 hasActiveTurnRef 早已被赋值。
  // 先用前向引用连接 agent service 的 CUA turn tracker，避免在活跃 CUA 请求中途重启 Helper；
  // service 创建完成后再赋值。Helper recovery 始终不能回收 Agent。
  let hasActiveTurnRef: (() => boolean) | undefined;
  const isCuaEnabledForContext = (context?: CuaProductMcpServerResolverContext): boolean =>
    // 保留 main 原有 gate 行为（避免回归）：dev/internal 特性开启时（QUIN_CUA_DEV_MODE=1 或
    // QUIN_CUA_PRODUCT_HELPER=1）即视为启用，不依赖 config.json 显式 enable——main 的 bootstrap
    // 用 isQuinCuaInternalFeatureEnabled 门控 bundled plugin，与 feat 的 workspace enablement 不同。
    // 生产路径（dev mode off）回落到官方插件 workspace enablement 判定（与 feat 一致）。
    isQuinCuaInternalFeatureEnabled(process.env) ||
    isOfficialCuaPluginEnabledForWorkspace({
      env: process.env,
      workingDirectory: context?.workspacePath,
    });
  const defaultCuaProductHelperLifecycle =
    new CuaHelperLifecycleManager<ManagedDefaultCuaProductHelper>(async (managed) => {
      await managed.helper.host.stop();
    });
  const createManagedDefaultCuaProductHelper = (
    context?: CuaProductMcpServerResolverContext,
  ): ManagedDefaultCuaProductHelper | undefined => {
    const helper = createDefaultCuaProductHelper({
      // 转发活跃-turn 查询（前向引用，quinAgentService 建好后赋值）。
      hasActiveTurn: () => hasActiveTurnRef?.() ?? false,
      // 逐应用授权（FR-7.6）：写动作要匹配到用户允许过的应用。授权表来自设置——
      // 用户在设置里撤销之后，**下一次询问立刻生效**（策略每次都读，不缓存）。
      permissionPolicy: createCuaAppGrantPolicy({
        // 没授权时**当场问一次**（FR-7.7 的动作前预览）：把动作说清楚，等界面答复；
        // 无人应答按超时拒绝（fail-closed），不会因为"没人看"就放行。
        confirmUngranted: ({ request }) =>
          cuaActionConfirmationService.requestConfirmation({ request }),
        readGrants: async () => (await settingService.get()).cuaAppGrants ?? [],
        // 沙箱档位（FR-7.11）：`read-only` / `strict` 下 Computer Use 的写动作直接拒绝，
        // 且**不查授权表、也不弹确认框**——档位是会话级硬边界，用户的"始终允许"不该越过它。
        readSandboxPresets: async () =>
          (await settingService.get()).sandbox?.presets ?? DEFAULT_SANDBOX_PRESETS,
        // 确认框里点"始终允许"：把这条授权写进设置（设置页可见、可撤销），
        // 写完广播一次让界面立刻刷新——否则用户刚点完，设置里还看不到这个应用。
        rememberGrant: async ({ exePath, name }) => {
          const current = await settingService.get();
          const grants = current.cuaAppGrants ?? [];
          const key = cuaAppGrantKey(exePath);
          if (grants.some((entry) => cuaAppGrantKey(entry.exePath) === key)) {
            return;
          }
          await settingService.update({
            cuaAppGrants: [...grants, { exePath, name, allowedAtMs: Date.now() }],
          });
          await broadcastService.send({
            channel: CUA_APP_GRANTS_CHANGED_CHANNEL,
            payload: { exePath },
          });
        },
        logger: createServiceLogger("cua-app-grants"),
      }),
      // 动作审计（FR-7.9）：Helper 上报的每次动作结果 → 审计日志。
      // 没开审计（CLI 装配）时 appendAudit 是 undefined，record* 整体 no-op。
      onActionAudit: (input) => {
        void recordCuaActionAudit(appendAudit, input);
      },
    });
    if (!helper) return undefined;

    // 历史默认装配启动 10 秒周期 watchdog；空闲期一次 broker_info 超时就会在后台
    // 调用 resolver.restart()。Helper 不是 Agent runtime owner，且无需在没有 CUA 需求时自愈；
    // 健康检查保留在 spawn env / resolver request boundary，避免后台 timer 干扰其他模块。
    return {
      helper,
      ...(context ? { seedContext: context } : {}),
    };
  };
  const getOrCreateDefaultCuaProductHelper = async (
    context?: CuaProductMcpServerResolverContext,
  ): Promise<DefaultCuaProductHelper | undefined> => {
    const managed = await defaultCuaProductHelperLifecycle.acquire({
      isAdmitted: () =>
        shouldCreateDefaultCuaProductHelper({
          serviceAuthorityMode: options?.serviceAuthorityMode,
          hasRemoteWorkspaceIdentity: Boolean(context?.workspaceIdentity?.trim()),
          hasInjectedResolver: Boolean(options?.cuaProductMcpServerResolver),
          hasBuiltInCuaPlugin: isCuaEnabledForContext(context),
        }),
      shouldRetainCurrent: shouldRetainDefaultCuaProductHelper,
      create: () => createManagedDefaultCuaProductHelper(context),
    });
    return managed?.helper;
  };
  const isDefaultCuaProductHelperCurrent = (helper: DefaultCuaProductHelper): boolean =>
    defaultCuaProductHelperLifecycle.peek()?.helper === helper;
  // Helper 懒启动：宿主启动时仅探测稳定 socket 上是否有一个
  // 自启动（SDK 首调拉起）的 Helper。只 ping，绝不拉起；300ms 预算。probe 结果仅用于
  // 状态展示 / PiP 凭据发现；权限详情与 onboarding 仍走显式 host 流。
  const probeStableCuaHelperSocket = async (): Promise<string | null> => {
    const socketPath =
      process.platform === "win32" ? getStableCuaPipeName() : resolveBrokerSocketPath();
    try {
      const { createConnection } = await import("node:net");
      return await new Promise<string | null>((resolve) => {
        const socket = createConnection(socketPath);
        const finish = (value: string | null): void => {
          socket.destroy();
          resolve(value);
        };
        const timer = setTimeout(() => finish(null), 300);
        socket.on("connect", () => {
          clearTimeout(timer);
          socket.write(`{"id":0,"method":"ping","params":{}}\n`);
          let buffer = "";
          socket.on("data", (chunk: Buffer) => {
            buffer += chunk.toString("utf8");
            if (buffer.includes("\n")) {
              try {
                const nl = buffer.indexOf("\n");
                const reply = JSON.parse(buffer.slice(0, nl)) as { ok?: boolean };
                finish(reply.ok === true ? socketPath : null);
              } catch {
                finish(null);
              }
            }
          });
        });
        socket.on("error", () => {
          clearTimeout(timer);
          finish(null);
        });
      });
    } catch {
      return null;
    }
  };

  // 按需启动：拉起 standalone Helper（稳定 socket）。dev 场景（本 Helper 构建内嵌 dev
  // policy）成对带 unsigned-launcher/external-escape argv，让 ad-hoc 签名的本进程也能过
  // 签名门查询；产品 Helper 不嵌 dev policy，这对 argv 无效（产品签名天然过 Team 门）。
  // 拉起后轮询 ping（5s/100ms），就绪返回 socket 路径，否则 null。
  //
  // dev 判定直接用上游的 isCuaLocalDevelopmentRuntime（@quin/cua/broker/server，
  // 即本文件已经用来 import buildHelperOpenArgs 的那个 subpath，可正常导入）。
  //
  // 行为等价性（别误读成安全加固）：上游是 `COMPILED_LOCAL_DEVELOPMENT_RUNTIME &&
  // QUIN_RUNTIME_ENV!=="production"`，而那个编译期常量只有 scripts/build-cua-helper-app.mjs
  // 会用 define 折叠（Helper bundle）；desktop host bundle 没有该 define，于是回退成
  // `process.env.NODE_ENV !== "production"` —— 正是复制品写的那一项。所以在**当前**打包形态下
  // 两者逐字等价，关门靠的是 QUIN_RUNTIME_ENV=production（打包态显式注入且不传 NODE_ENV）。
  //
  // 换成上游的收益是消除漂移面：折叠点、因子个数与 fail-closed 方向都由上游一处决定，
  // 哪天 host bundle 也补上 __QUIN_LOCAL_DEVELOPMENT_RUNTIME__ define（Helper 侧已经有），
  // 编译期门自动生效，不需要再回来改这里。

  const launchStandaloneCuaHelperForStatus = async (): Promise<string | null> => {
    if (process.platform !== "darwin") return null;
    const { existsSync } = await import("node:fs");
    const { execFile } = await import("node:child_process");
    const { promisify } = await import("node:util");
    const socketPath = resolveBrokerSocketPath();
    const appPath = resolveStandaloneStatusLaunchCandidates(process.env).find((candidate) =>
      existsSync(candidate),
    );
    if (!appPath) return null;
    // Helper 启动参数统一由 buildHelperOpenArgs 构造，避免多处手写导致漏传或漂移。
    // 设置页只读权限探测不承载 PiP，不传 --launcher-pid 和 --pip-mode；
    // exit-log 使用 .settings.exit.log。新增参数应定义在 HelperLaunchSpec 中供调用方共用。
    const args = buildHelperOpenArgs({
      appPath,
      socketPath,
      exitLogPath: `${socketPath}.settings.exit.log`,
      ...(isCuaLocalDevelopmentRuntime(process.env)
        ? { allowUnsignedLauncherLocalDev: true, allowExternalBrokerClientLocalDev: true }
        : {}),
    });
    try {
      await promisify(execFile)("/usr/bin/open", args, { timeout: 5_000 });
    } catch {
      // LaunchServices 已接单也可能超时；继续等 ping。
    }
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const ready = await probeStableCuaHelperSocket();
      if (ready) return ready;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return null;
  };

  const launchWindowsCuaHelperForStatus = async (): Promise<string | null> => {
    try {
      const managed = await getOrCreateDefaultCuaProductHelper(undefined);
      if (managed) void managed.host.start().catch(() => {});
    } catch {}
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const ready = await probeStableCuaHelperSocket();
      if (ready) return ready;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return null;
  };

  // enabled 与 onCuaPipSessionLifecycle 是否挂上，都由 serviceAuthorityMode 单点决定；
  // 提出来命名，避免下面的启动期诊断与真实取值漂移。
  const cuaPipSessionEnabled =
    process.platform === "darwin" && options?.serviceAuthorityMode === "desktop-local";
  const cuaPipSessionService = createCuaPipSessionService({
    enabled: cuaPipSessionEnabled,
    resolveCredentials: async () => {
      const host = defaultCuaProductHelperLifecycle.peek()?.helper.macPermissionHost;
      // PiP 客户端以 role=presentation 声明，资格由 Helper 按对端（Quin 主进程）签名 identifier 裁决。
      if (host?.running && host.socketPath) {
        return {
          socketPath: host.socketPath,
        };
      }
      // 懒启动：无托管 host 时探测稳定 socket 上自启动的 Helper（probe-only，不拉起）。
      const stable = await probeStableCuaHelperSocket();
      return stable ? { socketPath: stable } : undefined;
    },
  });
  // 启动期就把 PiP 投递链的接线状态写出来。dev 实测 PiP 事件一条都没投，而
  // 「enabled=false」与「lifecycle 回调没挂（tracker 整体 undefined、accept 全程 no-op）」
  // 这两种成因在运行期都不产生任何日志，只能靠这行在启动时分辨——重启即可判定，
  // 不必先跑一轮 CUA。scope 沿用 cua-pip-session：已验证该 logger 的 info 会进宿主日志。
  createServiceLogger("cua-pip-session").info(undefined, "[cua-pip-session] wiring resolved", {
    enabled: cuaPipSessionEnabled,
    platform: process.platform,
    serviceAuthorityMode: options?.serviceAuthorityMode ?? null,
    lifecycleWired: options?.serviceAuthorityMode === "desktop-local",
  });
  // Computer Use Helper macOS 权限状态服务：renderer 经 host RPC 查询当前 Helper 的运行态与权限，并在
  // 用户授权后从明确入口精确重启一次 Helper。重启**必须走 resolver.restart()**（不是裸 host.restart），
  // 因为 resolver 优先复用既有 socket/token；裸 host.restart() 可能 fresh 新凭据，使已有 Agent
  // 继续持有旧 transport，无法连接新的 broker。
  const cuaPermissionService: ICuaPermissionService = {
    async getStatus(
      workspacePath: string,
      workspaceIdentity?: string,
      queryOptions?: CuaPermissionStatusQueryOptions,
    ): Promise<CuaPermissionStatusResult> {
      if (process.platform !== "darwin" && process.platform !== "win32") {
        return {
          available: false,
          reason: "CUA permissions are only available on macOS and Windows.",
        };
      }
      const context = workspacePath ? { workspacePath, workspaceIdentity } : undefined;
      // 插件关闭只门控后续 Agent；权限页刷新不得进入 acquire，否则会把仍被已有 Agent 使用的 Helper 停掉。
      if (
        !shouldUseCuaPermissionService({
          cuaEnabled: isCuaEnabledForContext(context),
        })
      ) {
        return {
          available: false,
          reason: "Quin Computer Use is not enabled (plugin off or not product mode).",
        };
      }
      // 懒启动：状态查询绝不拉起 Helper。托管 host 在（如刚完成授权流）→ 全量查询；
      // 否则探测稳定 socket 上自启动的 Helper（probe-only）；都没有 → 未运行（首次使用时自动启动）。
      const peeked = defaultCuaProductHelperLifecycle.peek()?.helper;
      const helper = peeked && isDefaultCuaProductHelperCurrent(peeked) ? peeked : undefined;
      const host = helper ? helper.macPermissionHost : undefined;
      if (!host || !host.running) {
        // Helper 按需启动：设置页查询 = 拉起 standalone Helper（稳定 socket、
        // 无 launcher-pid → 300s 无访问自动休眠，不进托管体系）。拉起后经稳定 socket 查真值。
        let stable = await probeStableCuaHelperSocket();
        if (!stable) {
          stable =
            process.platform === "darwin"
              ? await launchStandaloneCuaHelperForStatus()
              : await launchWindowsCuaHelperForStatus();
        }
        if (!stable) {
          return {
            available: false,
            reason:
              "Quin Computer Use is not running; it will start automatically on first Computer Use use.",
            idle: true,
          } satisfies { available: false; reason: string; idle: true };
        }
        // standalone Helper 上直接查权限真值（身份模式，无 token）。
        try {
          const { callBrokerMethod } = await import("@quin/cua/broker/helperHealth");
          const report = await callBrokerMethod<{
            grant_owner: string;
            owner?: { display_name?: string };
            accessibility: CuaPermissionState;
            accessibility_probe_ok?: boolean;
            screen_recording: CuaPermissionState;
          }>({
            socketPath: stable,
            method: "permission_status",
            timeoutMs: 3000,
          });
          return {
            grantOwner: report.grant_owner,
            grantOwnerDisplayName: report.owner?.display_name ?? report.grant_owner,
            accessibility: report.accessibility,
            accessibilityProbeOk: report.accessibility_probe_ok === true,
            screenRecording: report.screen_recording,
            screenCaptureProbeOk: false,
          };
        } catch {
          return {
            available: false,
            reason: "Quin Computer Use is starting up; retry in a moment.",
            idle: true,
          } satisfies { available: false; reason: string; idle: true };
        }
      }
      try {
        const report = await host.queryPermissionStatus();
        if (!helper || !isDefaultCuaProductHelperCurrent(helper)) {
          return {
            available: false,
            reason: "Quin Computer Use lifecycle is disposed.",
          };
        }
        // Screen Recording 的真值必须来自一个新进程：撤销对已运行的常驻 Helper 不生效，
        // 它会一直报撤销前的 granted。拿不到真值时 fail-open 沿用 report 值。
        const screenRecording = await resolveCuaScreenRecordingState(host, report.screen_recording);
        if (!isDefaultCuaProductHelperCurrent(helper)) {
          return {
            available: false,
            reason: "Quin Computer Use lifecycle is disposed.",
          };
        }
        // 真实 screen-capture 探针：TCC screen_recording === "granted" 只说明系统记录了授权，并不保证
        // WindowServer 已对本进程放行像素（wallpaper-frame / SR-not-live 背离）。只有真的抓到非空像素
        // 才算 screen 端到端可用——UI 的"就绪/自动关闭"据此判定。fail-closed：探测抛错/超时一律 false。
        // 用预检后的 state 做门控：预检已判 denied 时没有必要再花一次抓屏。
        const screenCaptureProbeOk = await runCuaScreenCaptureReadinessProbe(
          host,
          screenRecording,
          queryOptions,
        );
        if (!isDefaultCuaProductHelperCurrent(helper)) {
          return {
            available: false,
            reason: "Quin Computer Use lifecycle is disposed.",
          };
        }
        const reportedOwnerDisplayName =
          typeof report.owner?.display_name === "string" ? report.owner.display_name : undefined;
        return {
          grantOwner: report.grant_owner,
          grantOwnerDisplayName: reportedOwnerDisplayName ?? report.grant_owner,
          accessibility: report.accessibility,
          accessibilityProbeOk:
            report.accessibility_probe?.ok === true &&
            report.accessibility_probe?.classification === "functional",
          screenRecording,
          screenCaptureProbeOk,
        };
      } catch (error) {
        return {
          available: false,
          reason: `Could not read Computer Use Helper permission status: ${
            error instanceof Error ? error.message : String(error)
          }`,
        };
      }
    },
    async restartHelper(
      workspacePath: string,
      workspaceIdentity?: string,
      restartOptions?: CuaPermissionRestartOptions,
    ): Promise<CuaPermissionRestartResult> {
      if (process.platform !== "darwin") {
        return {
          ok: false,
          reason: "CUA permissions are only available on macOS.",
        };
      }
      const context = workspacePath ? { workspacePath, workspaceIdentity } : undefined;
      // 与 getStatus 一致：插件关闭时不触碰现有 Helper，避免设置页动作改变已有 Agent runtime。
      if (
        !shouldUseCuaPermissionService({
          cuaEnabled: isCuaEnabledForContext(context),
        })
      ) {
        return {
          ok: false,
          reason: "Quin Computer Use is not enabled (plugin off or not product mode).",
        };
      }
      // 走 resolver.restart()，让 host 尽可能复用 transport；不得通过 disposeWorkspace
      // 重建正在运行的 Agent。
      const helper = await getOrCreateDefaultCuaProductHelper(context);
      const resolver =
        helper && helper.macPermissionHost && isDefaultCuaProductHelperCurrent(helper)
          ? helper.resolver
          : undefined;
      if (!resolver) {
        return {
          ok: false,
          reason: "Quin Computer Use is not enabled (plugin off or not product mode).",
        };
      }
      try {
        if (restartOptions?.reason === "permission_granted") {
          await resolver.restartAfterPermissionGrant(restartOptions.onboardingSessionId);
        } else {
          await resolver.restart();
        }
        if (!helper || !isDefaultCuaProductHelperCurrent(helper)) {
          return {
            ok: false,
            reason: "Quin Computer Use lifecycle is disposed.",
          };
        }
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          reason: `Failed to restart Quin Computer Use: ${
            error instanceof Error ? error.message : String(error)
          }`,
        };
      }
    },
  };
  // 闲时任务与动态工作流的灰度口径（官方 client/configs 灰度下线后的本机替代）：
  // 开关读进程环境，闲时的模型白名单仍来自本机 Registry——不引入第二份模型清单。
  // 装配形态与旧口径一致：所有 Host 都注册这个面，是否暴露 Off-Peak 工具面由下面的
  // offPeakToolWiring 决定（desktop-attached-remote 仍不暴露）。
  //
  // 本机设置权威：desktop-local 与 standalone server 直接读自己的 settings；
  // desktop-attached-remote 不注入——远端机器上的空设置文件会盖掉桌面推来的用户选择。
  const hasLocalSettingsAuthority = options?.serviceAuthorityMode !== "desktop-attached-remote";
  const resolveDynamicWorkflowUserMode =
    options?.resolveDynamicWorkflowUserMode ??
    (hasLocalSettingsAuthority
      ? async () => {
          const settings = await settingService.get();
          return normalizeDynamicWorkflowMode(settings.dynamicWorkflowMode);
        }
      : undefined);
  const localFeatureConfigService = createLocalFeatureConfigService({
    env: process.env,
    resolveModelSelectionView: async () => {
      await providerRuntime.start();
      return buildOffPeakModelSelectionView(providerRuntime.registryService.getView());
    },
    ...(resolveDynamicWorkflowUserMode
      ? { resolveUserDynamicWorkflowMode: resolveDynamicWorkflowUserMode }
      : {}),
  });
  // 闲时任务已下线：依赖 Coding Plan 官方账号与闲时网关，本仓库不提供该能力。
  // 不再向 agent 暴露 Off-Peak 工具面（任何装配形态都不暴露）。
  const offPeakToolWiring = {};
  // 审计 sink 的唯一来源（FR-4.7）：缺省（纯 CLI 装配）时为 undefined，
  // record* 一律 no-op，不给"没开审计"的装配留第二条写入路径。
  const appendAudit: ((event: AuditEvent) => Promise<unknown>) | undefined =
    options.auditLog === undefined ? undefined : (event) => options.auditLog!.append(event);
  // 会话控制 facade 在 Agent 服务之后创建（它依赖 Agent 服务），Agent 侧只持有惰性读取入口。
  let appControlService: AppControlService | undefined;
  // 受管 worktree 的删除租约：worktree 服务取得，Agent 服务与终端服务据此拒绝新操作（§8.3）。
  // 租约只在本 Host 内生效，前提是一台机器只有一个本地 Host：应用持有单实例锁，主窗口只经
  // primaryWindowCoordinator 创建并复用已有窗口，renderer 刷新复用原 Host。以后支持多个主窗口时，
  // 删除需要改由 main 跨 Host 协调（docs/git/worktree.md §8.3）。
  const worktreeRemovalGate = createWorktreeRemovalGate();
  const quinAgentService = createQuinAgentService({
    ...(agentAccountProviderConfigSource
      ? { accountProviderConfigSource: agentAccountProviderConfigSource }
      : {}),
    accountRequestAuthService,
    ...(modelSelectionReadinessSource ? { modelSelectionReadinessSource } : {}),
    authorizeLocalMediaPreviewPath: options?.authorizeLocalMediaPreviewPath,
    ...(options?.resolveReplyLanguage
      ? { resolveReplyLanguage: options.resolveReplyLanguage }
      : {}),
    // App 控制服务在下方创建（它依赖本 Agent 服务），因此只注入惰性读取入口。
    resolveAppControlService: () => appControlService,
    appControlSourceServerId: options?.projectStorageHostId ?? "local",
    // 删除 worktree 期间拒绝其中会话的新命令与冷订阅（§8.3）。
    runSessionOperation: (target, operation) =>
      worktreeRemovalGate.runSessionOperation(
        target.sessionId,
        async () => {
          // cwd 只经 tasks-index 同一行得到（§2.1）；本地与远程任务都可能运行在受管 worktree 中（§3.13）。
          // 没有任务行时返回 null（未知），由闸门在删除检查期间拒绝，不回退为 workspace 目录。
          const repository = await taskIndexRepo.getProjectRepository();
          return (
            repository.readTaskCwd({
              workspacePath: target.workspacePath,
              ...(target.workspaceIdentity?.trim()
                ? { workspaceIdentity: target.workspaceIdentity.trim() }
                : {}),
              taskId: target.sessionId,
            }) ?? null
          );
        },
        operation,
      ),
    ...offPeakToolWiring,
    // 动态工作流灰度：与 Off-Peak 不同，
    // 这里不按 serviceAuthorityMode 裁剪——SSH/WSL/Docker 的 desktop-attached-remote Host
    // 是它自己那些 workspace 的唯一裁决者，灰度开启时远程 workspace 同样提供工作流。
    resolveDynamicWorkflowClientConfig: () =>
      localFeatureConfigService.getDynamicWorkflowClientConfig(),
    ...(resolveDynamicWorkflowUserMode ? { resolveDynamicWorkflowUserMode } : {}),
    ...(options?.forwardDynamicWorkflowUserMode
      ? { forwardDynamicWorkflowUserMode: options.forwardDynamicWorkflowUserMode }
      : {}),
    commandResolver: options?.quinAgentCommandResolver,
    presentationSurface: resolveQuinAgentPresentationSurface({
      runtimeSurface: options?.runtimeSurface,
      serviceAuthorityMode: options?.serviceAuthorityMode,
      desktopContextPromptEnabled,
    }),
    onAutomationManualRunRequested: options?.onAutomationManualRunRequested,
    // createLocalServices 虽然暴露了 reporter 注入点，旧装配却没有继续传给
    // QuinAgentProcessManager，导致 host 永远不向 main 上报 Agent spawn/exit，进程监控器
    // 因而看不到实际运行的 Agent，也无法验证只读到可写升级是否复用同一进程。
    processLifecycleReporter: options?.processLifecycleReporter,
    spawnFallbackCwd: options?.quinAgentSpawnFallbackCwd,
    // browser-use：host→main 执行桥透传给 agent service 的 onRequest browserExecute 路由。
    browserControlExecutor: options?.browserControlExecutor,
    // 机器人凭据只归属于授权 Host；远端独立服务不能借用本机配置扩大读取范围。
    channelReplyExecutor: async (value) => {
      const request = channelReplyHostRequestSchema.parse(value);
      if (
        options?.topicResourceRelayChannel &&
        (isDesktopAttachedRemote || request.remoteSessionId)
      )
        return channelReplyResultSchema.parse(
          await options.topicResourceRelayChannel(request).call("reply", request),
        );
      if (isDesktopAttachedRemote) throw new Error("Desktop channel reply peer unavailable");
      const bots = services.getOptional(IBotsService);
      if (!bots?.replyToChannel) throw new Error("Bot channel reply unavailable");
      return bots.replyToChannel(request);
    },
    topicResourceExecutor: async (request, signal) => {
      if (
        options?.topicResourceRelayChannel &&
        (isDesktopAttachedRemote || request.remoteSessionId)
      )
        return readTopicResourceFromRelay(
          options.topicResourceRelayChannel(request),
          request,
          signal,
        );
      if (isDesktopAttachedRemote) throw new Error("Desktop topic resource peer unavailable");
      const bots = services.getOptional(IBotsService);
      if (!bots?.readTopicResource) throw new Error("Topic resource service is unavailable");
      return bots.readTopicResource({ ...request, signal });
    },
    topicResourceValidator: async (request, signal) => {
      if (
        options?.topicResourceRelayChannel &&
        (isDesktopAttachedRemote || request.remoteSessionId)
      )
        return validateTopicResourceFromRelay(
          options.topicResourceRelayChannel(request),
          request,
          signal,
        );
      if (isDesktopAttachedRemote) throw new Error("Desktop topic resource peer unavailable");
      const bots = services.getOptional(IBotsService);
      if (!bots?.validateTopicResource)
        throw new Error("Topic resource authorization is unavailable");
      return bots.validateTopicResource({ ...request, signal });
    },
    // 官方 Server MCP 身份头：host 是唯一身份权威，Agent 经反向请求索取。
    // Provider 存在性读取正式 Model Selection View；不恢复旧 Provider Snapshot。
    officialMcpAuthHeadersResolver: createOfficialMcpAuthHeadersResolver({
      accountRequestAuthService,
      credentialService,
      modelSelectionService: providerRuntime.modelSelection,
    }),
    // host 是身份权威边界：provenance/origin 必须在这里再校验一次，不能只依赖 agent
    // adapter 的 fetch wrapper。判定实现与 CLI 侧共用 @quin/shared 的同一份，避免分叉。
    // origin 解析复用 resolveCurrentQuinEndpointOrigin——与闲时任务同口径（含 settings
    // 覆盖），否则会出现"闲时任务能连、官方 MCP 连不上"。
    // dev 开关必须同样传入，否则本地自测会被 host 单方面拒绝。
    officialMcpTrustedOrigins: createOfficialMcpTrustedOriginRegistry({
      devTrustedOriginsRaw: process.env[OFFICIAL_MCP_DEV_TRUSTED_ORIGINS_ENV],
      resolveQuinApiOrigin: resolveCurrentQuinEndpointOrigin,
    }),
    cuaOperationStateReporter: shouldEnableCuaOperationStateReporter({
      serviceAuthorityMode: options?.serviceAuthorityMode,
      hasReporter: Boolean(options?.cuaOperationStateReporter),
    })
      ? options?.cuaOperationStateReporter
      : undefined,
    // Quin 只发布 turn/session 事实；面板 terminal policy 由 producer coordinator 决定。
    ...(options?.serviceAuthorityMode === "desktop-local"
      ? {
          onCuaPipSessionLifecycle: (_workspace, event) => {
            void cuaPipSessionService.publishLifecycle(event);
          },
        }
      : {}),
    // FR-4.7：破坏性工具执行的审计**只能在 host 落盘**——事实的 emitter 要有 renderer
    // 订阅才送达，而"用户没开着会话"同样必须留痕。判定与事件构造是纯函数（可单测），
    // 这里只负责接线；未开审计的装配拿到 undefined sink → 整体 no-op。
    onConversationActivityFact: ({ fact }) => {
      const destructiveAudit = destructiveToolAuditInputFromFact(fact);
      if (destructiveAudit) {
        void recordDestructiveToolAudit(appendAudit, destructiveAudit);
        return;
      }
      // FR-6.9：沙箱档位拒绝（今天=只读档下声明会写的工具被硬拦）同样必须留痕，
      // 理由与上面那条相同——"谁在什么时候想做什么、被哪条规则拦下"不能只在会话开着时才有。
      const sandboxDenial = sandboxDenialAuditInputFromFact(fact);
      if (sandboxDenial) void recordSandboxDenialAudit(appendAudit, sandboxDenial);
    },
    // 设置页的 HTTP 代理、No Proxy + 自定义 CA 按 spawn 时读取注入 agent 子进程 env，
    // 覆盖模型 API / MCP / Bash 出口流量并信任用户显式配置的证书；改动后下次启动 agent 生效。
    resolveSpawnEnv: async (context) => {
      const [settings] = await Promise.all([settingService.get(), providerRuntime.start()]);
      // 本地 Host 准备解析快照；远程 CLI 继续由自己的文件 loader 读取和迁移配置。
      if (!isDesktopAttachedRemote) await subagentsService.prepareRuntimeState(context);
      const agentNetwork =
        isDesktopAttachedRemote && options?.remoteAgentNetwork
          ? options.remoteAgentNetwork
          : {
              httpProxy: settings.httpProxy,
              noProxy: settings.httpProxyNoProxy,
            };
      const cuaPluginEnabled = isCuaEnabledForContext(context);
      let cuaProductHelperEnv: Record<string, string> = {};
      if (cuaPluginEnabled && (process.platform === "darwin" || process.platform === "win32")) {
        const brokerSocket =
          process.platform === "win32" ? getStableCuaPipeName() : resolveBrokerSocketPath();
        cuaProductHelperEnv = {
          [BROKER_SOCKET_ENV]: brokerSocket,
          [QUIN_CUA_PLUGIN_AUTHORITY_ENV_KEY]: randomBytes(16).toString("hex"),
        };
        if (process.platform === "win32") {
          const recipe = await resolveStableCuaWinRecipe();
          if (recipe) {
            cuaProductHelperEnv["QUIN_CUA_WIN_HELPER_RECIPE"] = JSON.stringify({
              ...recipe,
              hostPid: process.pid,
            });
          } else {
            cuaProductHelperEnv = {
              [BROKER_UNAVAILABLE_ENV]:
                "broker_unavailable: windows helper recipe could not be resolved",
            };
          }
        }
      }
      // Host 是旧配置迁移的唯一写入者。Agent spawn 前等待初始化完成，避免 Worker
      // 先拿到尚不存在的 provider_config.json 并发布短暂空 Registry。
      await providerConfigRuntime.start();
      return {
        ...buildAgentRuntimeEnv({
          httpProxy: agentNetwork.httpProxy,
          noProxy: agentNetwork.noProxy,
          caCertPath: settings.httpProxyCaCertPath,
        }),
        // 用量明细保留：null = 永久（Host 侧显式下发 0，覆盖继承的旧值）。
        ...buildAgentUsageRetentionEnv(settings.usageDataRetentionDays),
        // FR-6.13：**显式清掉桌面的凭据密钥**。桌面（main）会把 safeStorage 保护的密钥
        // 写进自己的 process.env，而 agent 继承 host 的 env——不清就会覆盖 agent 自己的
        // OS 钥匙串后端（CLI 侧已实现并真机验证），把桌面密钥的所有权扩散到 agent 的凭据上。
        // 空串在 CLI 侧等于"没配"（`env[KEY]?.trim()` 为假），于是 agent 走它自己的钥匙串。
        QUIN_CREDENTIAL_SECRET: "",
        // 把 host 解析出的权威 origin（含 settings 覆盖）下发给 agent，否则 agent 侧只按
        // env 推导，test env + 自定义端点时两侧信任判定的输入分叉、官方 MCP 整体 fail closed。
        ...buildAgentEndpointOriginEnv(await resolveCurrentQuinEndpointOrigin()),
        // broker 凭据（socket/token）注入 agent spawn env，让内置 quin-cua plugin 的
        // computer-use MCP server 经 __quin-plugin-host 恢复 token 后连上 broker。
        ...cuaProductHelperEnv,
        ...createNodeProviderRuntimePathEnv({
          // Built-in Active 路径按当前 Endpoint 隔离，不能通过同步的固定路径
          // getter 读取；Agent spawn 必须等待本轮 Endpoint Source 完成解析和物化。
          quinBuiltinFilePath: await providerConfigRuntime.resolveQuinBuiltinActiveFilePath(),
          personalFilePath: join(resolveAppConfigDir(), PERSONAL_PROVIDER_CONFIG_FILE_NAME),
        }),
      };
    },
    ...(!isDesktopAttachedRemote
      ? { readSubagentRuntimeConfig: subagentsService.readRuntimeConfig }
      : {}),
    // 创建归属预留：Host 在 CLI 首发之前分配 sessionId、固化项目归属与执行目录。
    // 归属必须早于 CLI 事实：sessions-index 投影以先落地的 project_id 为准，迟到写不覆盖。
    // 同一 (clientId, commandId) 重试幂等返回同一 sessionId，ACK 丢包后的重发不产生额外任务。
    prepareSessionCreation: async (target) => {
      const repository = await taskIndexRepo.getProjectRepository();
      const prepared = repository.reserveCreatedTask({
        task: {
          workspacePath: target.workspacePath,
          ...(target.workspaceIdentity !== undefined
            ? { workspaceIdentity: target.workspaceIdentity }
            : {}),
          ...(target.sessionId !== undefined ? { taskId: target.sessionId } : {}),
        },
        projectId: target.projectId,
        ...(target.creationCommand ? { creationCommand: target.creationCommand } : {}),
        ...(target.additionalDirectories !== undefined
          ? { additionalDirectories: target.additionalDirectories }
          : {}),
      });
      return { sessionId: prepared.taskId, additionalDirectories: prepared.additionalDirectories };
    },
    // 附加工作目录的权威来源：项目 roots 去掉本会话主目录（任务行缺失时回退到项目 roots）。
    // 会话未归属项目 → 空数组 → agent service 下发「无附加目录」，与迁移前行为一致。
    // 本地与 desktop-attached remote 两种装配都要给：远端 Host 才是它那些 workspace 的裁决者。
    resolveSessionDirectories: async (target) => {
      const repository = await taskIndexRepo.getProjectRepository();
      return repository.resolveSessionDirectories({ ...target, taskId: target.sessionId })
        .additionalDirectories;
    },
    ...(isDesktopAttachedRemote
      ? { sessionRuntimePreferencesAuthority: "external" as const }
      : {
          sessionRuntimePreferencesAuthority: "local" as const,
          resolveSessionRuntimePreferences: async (scope) => {
            // 预算已统一，不能把可选远端配置作为本地/手机 shared-host 建会话的前置条件。
            const settings = await settingService.get();
            const modelContextBudgetStrategy = DEFAULT_QUIN_MODEL_CONTEXT_BUDGET_STRATEGY;
            return {
              askUserQuestionAutoResolutionEnabled:
                settings.askUserQuestionAutoResolutionEnabled !== false,
              nativeSearchEnhancementsEnabled: settings.nativeSearchEnhancementsEnabled !== false,
              // auto 由 core 解析为 local；默认 off 保持完整工具目录。
              toolSearchMode: settings.toolSearchMode ?? "off",
              totalTokensReminderEnabled: settings.totalTokensReminderEnabled === true,
              agentAlwaysBackgroundEnabled: settings.agentAlwaysBackgroundEnabled !== false,
              memoryEnabled: settings.memoryEnabled === true,
              modelContextBudgetStrategy,
              // user-execution 只消费 Shell；共享默认策略是统一 result schema 的兼容占位，
              // 不会覆盖 runtime-materialization 阶段已经固定的 strategy。
              ...(scope === "user-execution" && settings.integratedTerminalShell
                ? { integratedTerminalShell: settings.integratedTerminalShell }
                : {}),
            };
          },
        }),
  });
  providerConnectivityAgentService = quinAgentService;
  providerDiscoveryAgentService = quinAgentService;
  // Helper health probe 短暂超时不应在 Computer Use turn 中途回收 Agent。resolver 会把 restart
  // 推迟到下一个 request/turn 边界；若 broker 确实已失效，当前 turn 会自然失败并由下一次请求恢复。
  hasActiveTurnRef = () => quinAgentService.hasActiveCuaOperationTurn();
  // desktop-continuous UI 直接订阅 quinSessionService，绕开 Quin task adapter 的
  // mapServiceEvent 路径，导致 task_complete 永远不会写回 sqlite，侧边栏 spinner 不停。
  // 在 services 层装配一个共享的 taskIndexRepo + syncer，session 任意入口都会唤醒
  // shadow 订阅，把 runtime 终态收敛进 sqlite。
  const quinTaskIndexSyncer = createQuinTaskIndexSyncer({
    agentService: quinAgentService,
    taskIndexRepo,
    // v4 命令只返回准入回执，退出保护必须消费权威会话状态而不是 RPC 在途数。
    reportActiveSessionCount: options?.taskRuntimeReporter?.onActiveSessionCountChanged
      ? (runningTaskCount) =>
          options.taskRuntimeReporter?.onActiveSessionCountChanged?.({ runningTaskCount })
      : undefined,
    // 新任务写入 tasks-index 后广播 `state:projects`：项目侧栏（桌面与手机）挂在
    // broadcast 上重读，缺这一跳时会出现「任务已入库、左侧列表不显示」。
    afterChange: () => {
      void publishProjectChange();
    },
  });
  // The plugin can be toggled at runtime. Do not let a previously created resolver continue
  // health-checking/restarting Helper after disable, and create it lazily after enable.
  // 动态 resolver：isPluginEnabled 与 helper 创建用同一个 isCuaEnabledForContext 门控（dev mode 一致），
  // 避免开发场景下 resolver pass-through 而 helper 已建的割裂。
  const defaultCuaProductMcpServerResolver = createDynamicCuaProductMcpServerResolver({
    isPluginEnabled: (context) => isCuaEnabledForContext(context),
    getResolver: async () => {
      // peek-only——resolver 属托管 host 体系，host 未建时返回 undefined（懒启动下
      // CUA 经 node_repl + 稳定 socket，不依赖此 resolver）；绝不在此 acquire。
      const helper = defaultCuaProductHelperLifecycle.peek()?.helper;
      return helper && isDefaultCuaProductHelperCurrent(helper) ? helper.resolver : undefined;
    },
    isResolverCurrent: (resolver) =>
      defaultCuaProductHelperLifecycle.peek()?.helper.resolver === resolver,
  });
  const cuaProductMcpServerResolver =
    options?.cuaProductMcpServerResolver ?? defaultCuaProductMcpServerResolver;
  const quinSessionService = createQuinSessionService({
    agentService: quinAgentService,
    taskIndexSyncer: quinTaskIndexSyncer,
    cuaProductMcpServerResolver,
  });
  const gitCommitMessageGenerator = new GitCommitMessageGenerator({
    currentModelProvider: {
      async readCurrentModel() {
        // Git sidecar 属于目标 Environment；初始模型直接读取同一 Host View，
        // 不再通过临时 Agent workspace state 反推模型与 reasoning。
        return (await providerRuntime.modelSelection.getView()).preferredSelection ?? null;
      },
    },
    textGenerator: {
      async generateText(params) {
        return await quinAgentService.generateWorkspaceText({
          workspacePath: params.workspacePath,
          ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
          selection: params.selection,
          prompt: params.prompt,
          querySource: params.querySource,
        });
      },
    },
    logger: createServiceLogger("git-commit-message"),
  });
  const gitService = createGitService({
    commitMessageGenerator: gitCommitMessageGenerator,
  });
  // task wrapper 由 Quin task service adapter 提供；核心 session 状态由 Quin Work agent server 维护。
  const quinTaskService = createQuinTaskServiceAdapter({
    quinAgentService,
    taskIndexRepo,
    taskIndexSyncer: quinTaskIndexSyncer,
    settingService,
    cuaProductMcpServerResolver,
    ...(appendAudit === undefined ? {} : { appendAudit }),
  });
  const botRemoteWorkspaceService = createBotRemoteWorkspaceService({
    parentPort: options?.parentPort,
    settingService,
    credentialService,
    // Bot 配置里旧线路身份（legacy alias）的归一只由 Host 判定的 R3 事实决定，services 不猜连接目录。
    resolveWorkspace: options?.resolveBotRemoteWorkspace,
  });
  const oauthService = createOAuthService(credentialService, {
    apiClient,
    onProviderLogout: handleOAuthProviderLogout,
  });
  const quinJwtLogoutLogger = createServiceLogger("quin-jwt-logout");
  quinJwtLogoutHandlerRef.current = (input, headers) => {
    // 条件退出本身已串行去重；不能丢弃等待旧候选期间到来的新凭据 401。
    void oauthService
      .logoutIfCurrentCredentialRequest(input, headers)
      .then((invalidated) => {
        // 401 分类后可能已完成新登录；只有队列内真正清理的旧会话才广播过期。
        if (invalidated) {
          void broadcastService.send({
            channel: QUIN_JWT_INVALID_BROADCAST_CHANNEL,
            payload: {},
          });
        }
      })
      .catch((error) => {
        quinJwtLogoutLogger.warn("Quin JWT logout failed", { error });
      });
  };
  // Desktop Host 曾从 Settings View 再扫描一次 Account Provider，既绕开
  // Registry 的 entitlement/executable 事实，也在多个套餐同时可见时无法唯一选择。
  // 闲时服务与 Host 派发必须共享同一个 Registry-backed 凭据解析闭包。
  const offPeakCredentialResolverDeps = {
    credentialService,
    accountRequestAuthService,
    resolveAccountProvider: async () => {
      await providerRuntime.start();
      // start 缓存的是首次就绪；账号后到或切换后必须读 Registry 最近完成的快照。
      const snapshot = providerRuntime.registryService.getSnapshot()!;
      const providers = snapshot.resolution.registryProviders.filter(
        (candidate) =>
          candidate.config.access.type === "zhipu-account" &&
          (candidate.config.access.mode === "individual-coding-plan" ||
            candidate.config.access.mode === "team-coding-plan"),
      );
      if (providers.length !== 1) return null;
      const provider = providers[0]!;
      const config = provider.config;
      const staticAccess = quinProviderAccountAccessSchema.parse(config.access.toJSON());
      const access = await accountRequestAuthService.resolveAccessCurrent(staticAccess);
      if (!access) return null;
      return {
        providerId: provider.providerId,
        access: quinAccountAccessSchema.parse(access),
        ...(config.api?.baseUrl ? { baseURL: config.api.baseUrl } : {}),
      };
    },
  };
  const buildOffPeakRequestAuthForTicket: OffPeakRequestAuthBuilder = async (ticketId) =>
    buildOffPeakRequestAuth({
      credentials: await resolveOffPeakCredentials(offPeakCredentialResolverDeps),
      ticketId,
    });
  const fileService = createFileService({
    workspaceFileSearchFilter: options?.workspaceFileSearchFilter,
  });
  // 项目 / 远端项目组织面：SQLite 已提交后广播，旧字段只在设置 owner 的锁内从最新目录派生。
  const publishProjectChange = async () => {
    await broadcastService.send({ channel: "state:projects", payload: {} });
  };
  // 受管 worktree：删除租约与 Agent 服务、终端服务共享同一实例（删除期间该目录下不能新建终端，
  // 也不能启动会话命令）；会话卸载与命令查询走 agent 服务的内部端口。
  const terminalService = createTerminalService({
    settingService,
    isCwdBlocked: (cwd) => worktreeRemovalGate.isRemoving(cwd),
  });
  const managedWorktrees = createManagedWorktreeServices({
    repository: () => taskIndexRepo.getProjectRepository(),
    git: createGitWorktreeRepo({
      commandProvider: createGitCommandProvider(),
      dataBaseDir: getDataBaseDir,
    }),
    removalGate: worktreeRemovalGate,
    runtime: {
      hasTerminalsUnder: async (path) =>
        (await terminalService.listTerminalIdsUnderPath({ path })).length > 0,
      releaseSessionsUnder: async (directory) => {
        if (!quinAgentService.releaseSessionsUnderDirectory)
          throw new Error("worktree.release-unsupported");
        return await quinAgentService.releaseSessionsUnderDirectory({ directory });
      },
      // 占用空间与存储页同一口径：lstat 求和，不跟随符号链接；低并发，避免大目录占满 IO（§3.10）。
      measureDirectory: async (path) => {
        let bytes = 0;
        let lastModifiedAt: number | null = null;
        await walkStorageRoot({
          rootPath: path,
          concurrency: 2,
          onEntry: (entry) => {
            bytes += entry.bytes;
            if (lastModifiedAt === null || entry.mtimeMs > lastModifiedAt)
              lastModifiedAt = entry.mtimeMs;
          },
        });
        return { bytes, lastModifiedAt };
      },
    },
    agent: {
      supportsWorktreeCwd: async (target) =>
        (await quinAgentService.supportsWorktreeCwd?.(target)) ?? false,
      // HOST_WORKTREE_COMMAND 只有本服务能设置，渲染进程经 RPC 无法携带。
      sendCommand: (command) =>
        quinAgentService.sendConversationCommandV4({ ...command, [HOST_WORKTREE_COMMAND]: true }),
      queryCommandResult: async (target) => {
        if (!quinAgentService.queryCommandResult) throw new Error("worktree.query-unsupported");
        return await quinAgentService.queryCommandResult(target);
      },
    },
    reportActivity: (activities) =>
      options?.worktreeActivityReporter?.onDidChangeWorktreeActivities(activities),
    afterChange: publishProjectChange,
  });
  const remoteProjectService = createRemoteProjectService({
    ...options?.remoteProjectConnection,
    controller: !options?.projectStorageHostId || options.projectStorageHostId === "local",
    database: () => taskIndexRepo.getOrganizationDatabase(),
    afterChange: publishProjectChange,
  });
  const projectService = createProjectService({
    directories: {
      home: async () => (await systemService.info()).homedir,
      read: (params) => fileService.readdir(params),
    },
    ownerHostId: options?.projectStorageHostId,
    // 远端 hostId 的目录解析由注入方给出；缺省时 createProjectService 直接判 host-offline。
    resolveHost: options?.resolveProjectHostService,
    repository: () => taskIndexRepo.getProjectRepository(),
    workspaceDirectory: join(getQuinDataRootDir(), "workspace"),
    afterChange: publishProjectChange,
    data: {
      repository: () => taskIndexRepo.getProjectDataRepository(),
      // CLI 侧的会话数据测量/清理（V4SessionData）尚未迁移到 Quin 的 agent 服务；
      // 端口按契约抛 data-unavailable，删除项目时会明确失败而不是静默丢数据。
      port: createProjectDataPort({
        agent: {
          measure: () => {
            throw new Error("project.data-unavailable");
          },
          purge: () => {
            throw new Error("project.data-unavailable");
          },
        },
        checkpointDirectory: (workspacePath) => getWorkspaceCheckpointDirectory(workspacePath),
      }),
    },
  });
  // 任务分组：与项目/远端入口共用组织态库。resolveTasks 只读所属 Host 的权威目录，
  // 不会为分组建立连接或启动 Agent（上游同语义）。
  const taskGroupService = createTaskGroupService({
    database: () => taskIndexRepo.getOrganizationDatabase(),
    resolveTasks: async (refs) => {
      const hostIds = [...new Set(refs.map((task) => task.hostId))];
      const results = await Promise.all(
        hostIds.map(async (hostId) => {
          const tree = await projectService.readTree({ hostId, includeDeletedTasks: true });
          const facts = new Map(
            [
              ...tree.tasks,
              ...(tree.deletedTasks ?? []).map((task) => ({ ...task, deleted: true })),
            ].map((task) => [groupTaskKey(task), task]),
          );
          return refs
            .filter((ref) => ref.hostId === hostId)
            .flatMap((ref) => {
              const fact = facts.get(groupTaskKey(ref));
              return fact && fact.hostId === ref.hostId && fact.workspacePath === ref.workspacePath
                ? [{ ...fact, ...ref }]
                : [];
            });
        }),
      );
      return results.flat();
    },
    afterChange: () => broadcastService.send({ channel: "state:task-groups", payload: {} }),
  });
  // 会话控制 facade（docs/plugins/extension-host.md §17.2）：只交给扩展网关，不注册进 ServiceCollection、
  // 不在任何 RPC 频道上，所以能力范围由扩展网关按调用方插件裁剪。
  appControlService = createAppControlService({
    sourceServerId: options?.projectStorageHostId ?? "local",
    // canonical 身份解析只由所属 Source Server 注入；桌面本地 Host 保持 undefined（按本地语义）。
    resolveWorkspaceIdentity:
      options?.projectStorageHostId && options.projectStorageHostId !== "local"
        ? async (workspacePath: string) =>
            (
              await options.sourceServerWorkspaceService!.resolveWorkspace({ workspacePath })
            ).canonicalWorkspaceKey
        : undefined,
    projects: projectService,
    discovery: createAppControlDiscoveryDirectory({
      sourceServerId: options?.projectStorageHostId ?? "local",
      projects: projectService,
      ...(!options?.projectStorageHostId || options.projectStorageHostId === "local"
        ? { remoteProjects: remoteProjectService }
        : {}),
      resolveSource: options?.resolveAppControlDiscoverySource,
    }),
    tasks: quinTaskService,
    agent: quinAgentService,
    models: providerRuntime.modelSelection,
    navigation: options?.appControlNavigation,
    prepareCreation: ({ projectId }) => projectService.prepareSession({ projectId }),
    reserveFork: async (target) => {
      // 分叉正文由 CLI 创建；产品归属仍经 Host 的既有原子预留 owner。
      (await taskIndexRepo.getProjectRepository()).reserveCreatedTask({
        task: target,
        projectId: target.projectId,
        forkedFromTaskId: target.forkedFromTaskId,
      });
    },
    // ACK 丢失后的重试沿用首次回执：按 (clientId, commandId) 查，不按项目当前主目录重新解析。
    findCreationReceipts: async (creationCommand) =>
      (await taskIndexRepo.getProjectRepository()).findCreationReceipts({ creationCommand }),
  });
  options?.onAppControlServiceCreated?.({
    service: appControlService,
    sourceServerId: options?.projectStorageHostId ?? "local",
  });
  const libraryPreviewRoot = resolve(resolveLibraryDir());
  const mediaPreviewService = createMediaPreviewService({
    fileService,
    authorizeLocalMediaPreviewPath: options?.authorizeLocalMediaPreviewPath,
    createLocalMediaPreviewUrl: buildLocalMediaPreviewUrl,
    // 只允许预览资料库目录内的文件：renderer 不能凭裸路径把授权面扩大到任意文件。
    // 判定在 Host 侧注入，避免 mediaPreview.ts 被 renderer 打包时引用 node:path。
    isFilePreviewPathAllowed: (path) => {
      const resolvedPath = resolve(path);
      const relativePath = relative(libraryPreviewRoot, resolvedPath);
      return relativePath === "" || (!relativePath.startsWith("..") && !isAbsolute(relativePath));
    },
  });
  const conversationShareClient = new ConversationShareHttpClient({
    // 分享运行时始终走真实 API；测试/Mock 场景应在 service 单测或 Web fixture 中显式注入，
    // 不能让开发环境默认生成仅存在于进程内存的 mock-share 链接。
    apiClient,
    baseUrl: buildRuntimeQuinApiUrl(process.env, "/api/v1"),
    tokenProvider: async (): Promise<string | null> => {
      const activeProvider = await oauthCredentialRepo.getActiveProvider();
      if (!activeProvider) {
        return null;
      }
      const tokenSet = await oauthCredentialRepo.loadTokenSet(activeProvider);
      return tokenSet?.quinJwtToken ?? tokenSet?.accessToken ?? null;
    },
  });
  const conversationShareService: IConversationShareServiceType = isDesktopAttachedRemote
    ? createUnsupportedConversationShareService({
        message: "Conversation publishing is not available for remote workspaces",
      })
    : new ConversationShareService({
        quinAgentService,
        quinSessionService,
        client: conversationShareClient,
        artifactSource: createLocalConversationShareArtifactSource(),
      });
  // 注册链上的懒工厂（如 OffPeak）会各自创建 tasks-index sqlite repo；先收集到本数组，
  // services 集合建好后在 return 前统一登记进 sharedSqliteRepos 侧表
  const sqliteReposToClose: Array<{ close(): void }> = [];
  // 聊天 Bot（需求 N4）：网关管绑定与路由决策，平台宿主管"凭据库 → 真在跑的连接"。
  // 两者必须在注册链之前建好——宿主需要网关做入站入口，网关需要宿主的 `sender` 做会话回答出口。
  //
  // 审计（FR-16.8）：turn 的受理与结束、审批决定、绑定变更都写进同一份审计日志。
  // 落点就是上面那个 `appendAudit`（唯一来源，见 FR-4.7）；没开审计（纯 CLI 装配）时
  // 这个端口是彻底 no-op——不建目录、不写盘，也不影响 bot 的任何结论。
  // 聊天 Bot（FR-16）：统一走 v3.14.3 上游迁移过来的 botsService（platform 宿主、
  // 渠道运行时与远程工作区桥都由它内部装配）。旧的双栈（gateway + platform host）已删除。
  const toolArtifactsService = createToolArtifactsService({
    taskScope: {
      listTasks: ({ workspacePath, workspaceIdentity }) =>
        taskIndexRepo.listTaskMetas({ workspacePath, workspaceIdentity }),
    },
  });
  const cuaActionConfirmationService = createCuaActionConfirmationService({
    broadcast: broadcastService,
    logger: createServiceLogger("cua-action-confirmation"),
  });
  const marketingAssets = createMarketingAssetRegistry({
    allowLoopback: QUIN_ENV === "test" || process.env.NODE_ENV === "development",
  });
  const services = new ServiceCollection()
    .register(ILocalFeatureConfigService, localFeatureConfigService)
    .register(
      IMarketingTouchService,
      createMarketingTouchService({
        apiClient,
        getToken: () => credentialService.load("quinjwttoken"),
        getDeviceMid: () => options?.deviceMid?.(),
        baseUrl: buildRuntimeQuinApiUrl(process.env, "/"),
        appVersion: QUIN_VERSION,
        onSnapshot: (snapshot) => marketingAssets.accept(snapshot),
      }),
    )
    .register(IFileService, fileService)
    .register(IMediaPreviewService, mediaPreviewService)
    .register(
      ICloudContentService,
      createCloudContentService({
        publishedAssets: marketingAssets,
        cacheRoot: join(getContentAppConfigDir(), "cache", "content-bundles", randomUUID()),
      }),
    )
    .register(IGitService, gitService)
    .register(IGitCheckpointService, gitCheckpointService)
    .register(ISystemService, systemService)
    .register(ITerminalService, terminalService)
    .register(IManagedWorktreeService, managedWorktrees.worktrees)
    .register(IManagedWorktreeInventoryService, managedWorktrees.inventory)
    .register(ISettingService, settingService)
    .register(IOnboardingRecordService, onboardingRecordService)
    // FR-3.9：出网记录是**进程内**数据，注册在 Host 侧；渲染层经同一通道读。
    .register(INetworkActivityService, createNetworkActivityService())
    // FR-20：工具产物清单（只读 CLI 落盘目录；本机 Host 才有）。
    // 会话集合取自任务索引本身而不是 `IQuinTaskService.listTasks`：后者带 provider 过滤，
    // 换了供应商的会话会被整批漏掉——产物在磁盘上，不该因为供应商变了就看不见。
    // 实例提前建：Bot 宿主的产物回传（FR-16.6）也要用它（同一份实现，不能建第二份）。
    .register(IToolArtifactsService, toolArtifactsService)
    // 宿主事实（沙箱副本占用 / 本地工作流存在性）：只读，供设置页显示"还差一步"。
    // 存储根用与工具产物清单**同一个**解析器，避免"清单读得到、事实读不到"。
    .register(
      IHostFactsService,
      createHostFactsService({
        // 读不到配置就当"没有存储根"：设置页显示零值，而不是整块崩掉。
        resolveStorageRoot: async () => {
          try {
            return await resolveQuinStorageRoot();
          } catch {
            return undefined;
          }
        },
      }),
    )
    .register(ICredentialService, credentialService)
    .register(IBroadcastService, broadcastService)
    .register(IQuinTaskService, quinTaskService)
    .register(IQuinAgentService, quinAgentService)
    .register(IQuinSessionService, quinSessionService)
    .register(IProjectService, projectService)
    .register(ITaskGroupService, taskGroupService)
    .register(IRemoteProjectService, remoteProjectService)
    .register(ICuaPermissionService, cuaPermissionService)
    .register(ICuaPipSessionService, cuaPipSessionService)
    .register(IConversationShareService, conversationShareService)
    .register(
      IBotsService,
      createBotsService({
        credentialService,
        quinTaskService,
        broadcastService,
        settingService,
        modelSelectionService: providerRuntime.modelSelection,
        remoteWorkspaceService: botRemoteWorkspaceService,
        // 远端与本地 Bot 都读取所属 Environment 的 Model Selection View。
        // 远端启动期不再轮询旧 Preset，避免重新制造一套模型候选事实。
        runStartupBackgroundTasks: !isDesktopAttachedRemote,
      }),
    )
    .register(
      IFileWatcherService,
      createFileWatcherService({ watchStarter: options.fileWatchStarter }),
    )
    .register(IOAuthService, oauthService)
    .register(
      IUsageStatsService,
      // 官方额度面已下线（FR-4.14 / D3），本服务只剩 agent 账本这一条本地链路，
      // 因此不再注入 apiClient / 账号鉴权 / 官方 MCP 凭证来源。
      // 额度查询读取本机 Provider 配置与凭据：providerSettings 提供 baseUrl / access.apiKey。
      // 包装层监听 agent 用量库写入并广播失效通知，让各窗口「今日」格跟手刷新。
      withAppUsageInvalidation(
        createUsageStatsService({
          quinAgentService,
          credentialService,
          providerSettings: providerRuntime.providerSettings,
        }),
        broadcastService,
      ),
    )
    .register(
      IClientConfigService,
      createClientConfigService({
        apiClient,
        resolveRequestContext: async () => ({
          endpointOrigin: await resolveCurrentQuinEndpointOrigin(),
          appVersion: QUIN_VERSION,
          platform: `${process.platform}-${process.arch}`,
        }),
      }),
    )
    .register(IClientScenesService, createClientScenesService({ apiClient }))
    .register(
      IOffPeakTaskService,
      (() => {
        // 闲时任务编排服务（与 automation 服务面独立）：
        // 单例属主在本集合，renderer 经 ProxyChannel 直连，host 派发经 getOptional 取同一实例。
        const offPeakLogger = createServiceLogger("off-peak");
        const resolveCredentials = () => resolveOffPeakCredentials(offPeakCredentialResolverDeps);
        const originResolver = createOffPeakOriginResolver({
          logger: offPeakLogger,
          resolveUpstream: () => resolveOffPeakMockUpstream(offPeakCredentialResolverDeps),
        });
        const offPeakTaskRepo = new OffPeakTaskRepo();
        // OffPeakTaskRepo 也持有 tasks-index.sqlite 连接；收集到链前数组，services 建好后统一登记
        // （工厂在注册链求值期执行，此时 services 常量尚未初始化，不能直接引用）
        sqliteReposToClose.push(offPeakTaskRepo);
        const offPeakTaskService = new OffPeakTaskService({
          repo: offPeakTaskRepo,
          client: createOffPeakServerClient({
            resolveOrigin: originResolver.resolveOrigin,
            resolveCredentials,
            logger: offPeakLogger,
          }),
          resolveCodingPlanSupport: () =>
            resolveOffPeakCodingPlanSupport(offPeakCredentialResolverDeps),
          resolveModelSelection: async (input) => {
            await providerRuntime.start();
            const support = await resolveOffPeakCodingPlanSupport(offPeakCredentialResolverDeps);
            const providerId = support.supported
              ? OFF_PEAK_PROVIDER_IDS[support.providerFamily]
              : undefined;
            const provider = providerId
              ? providerRuntime.registryService
                  .getView()
                  .providers.find((candidate) => candidate.providerId === providerId)
              : undefined;
            const modelId = input.modelId ?? provider?.models[0]?.modelId;
            if (!provider || !modelId) {
              return {
                ok: false as const,
                validation: {
                  ok: false as const,
                  code: "provider-not-found" as const,
                  providerId: OFF_PEAK_PROVIDER_IDS.zai,
                },
              };
            }
            // 旧行没有 Provider 身份；只能复用当前账号凭据链已裁定的 Account Family，
            // 不能靠 Registry/JSON 顺序在 Z.ai 与 BigModel 间猜测。
            const selection = {
              providerId: provider.providerId,
              modelId,
              ...(input.reasoningLevel
                ? { options: { reasoningLevel: input.reasoningLevel } }
                : {}),
            };
            const validation = providerRuntime.registryService.validateSelection(selection);
            return validation.ok
              ? { ok: true as const, selection }
              : { ok: false as const, validation };
          },
          logger: offPeakLogger,
          requestSchedulerWake: options?.onOffPeakSchedulerWakeRequested,
          stopRunningTask: async (params) => {
            await quinTaskService.stopGeneration({
              taskId: params.conversationId,
              workspacePath: params.workspacePath,
              ...(params.workspaceIdentity ? { workspaceIdentity: params.workspaceIdentity } : {}),
            });
          },
          onDispose: () => {
            void originResolver.close().catch(() => undefined);
          },
        });
        // 闲时任务已下线：不启动轮询同步，避免访问官方闲时网关。
        return offPeakTaskService;
      })(),
    )
    .register(
      IHighspeedCardService,
      (() => {
        const origin = resolveRuntimeQuinEndpointOrigin(process.env);
        const rawMockScenario = process.env.QUIN_HIGHSPEED_MOCK_SCENARIO;
        const mockScenarios = new Set<HighspeedMockScenario>([
          "hit-fast",
          "miss",
          "hit-after-timeout",
          "existing-foreign-task-card",
          "expired-card",
        ]);
        const mockScenario = mockScenarios.has(rawMockScenario as HighspeedMockScenario)
          ? (rawMockScenario as HighspeedMockScenario)
          : null;
        const resolveHighspeedLoginHeaders = async (): Promise<Record<string, string>> => {
          const jwt = (await credentialService.load("quinjwttoken"))?.trim() ?? "";
          if (!jwt) throw new Error("highspeed request requires quin jwt");
          return { Authorization: /^Bearer\s/i.test(jwt) ? jwt : `Bearer ${jwt}` };
        };
        const transport = mockScenario
          ? createHighspeedMockTransport({ scenario: mockScenario })
          : createHighspeedHttpTransport({
              drawUrl: `${origin}/api/v1/highspeed/draw`,
              healthyBaseUrl: `${origin}/api/v1/highspeed/`,
              logger: createServiceLogger("highspeed"),
              drawHeaders: async () => {
                const credentials = await resolveOffPeakCredentials(offPeakCredentialResolverDeps, {
                  allowMockCredentials: false,
                });
                const codingPlanAuthorization =
                  (
                    await credentialService.load(`oauth:${credentials.providerFamily}:access_token`)
                  )?.trim() ?? "";
                return buildHighspeedCodingPlanAuthHeaders({
                  quinJwt: credentials.jwt,
                  codingPlanAuthorization,
                  targetType:
                    credentials.organizationId && credentials.projectId ? "TEAM" : "PERSONAL",
                  ...(credentials.organizationId
                    ? { organizationId: credentials.organizationId }
                    : {}),
                  ...(credentials.projectId ? { projectId: credentials.projectId } : {}),
                });
              },
              healthyHeaders: resolveHighspeedLoginHeaders,
            });
        return new HighspeedCardService({
          transport,
          inferenceMode: mockScenario ? "session-default" : "highspeed",
          // 规则 11：draw 只对 Coding Plan 用户开放；mock 场景放行以便本地验证。
          resolveCodingPlanSupported: mockScenario
            ? async () => true
            : async () =>
                (await resolveOffPeakCodingPlanSupport(offPeakCredentialResolverDeps)).supported,
          // 规则 14：会话模型必须属于所选 Coding Plan Provider 的模型目录（Built-in Provider
          // Config 投影）才发起新 draw；mock 场景放行以便本地验证。
          resolveModelCovered: mockScenario
            ? async () => true
            : async (providerId, modelId) => {
                const view = await providerRuntime.modelSelection.getView();
                const provider = view.providers.find((item) => item.providerId === providerId);
                return provider?.models.some((model) => model.modelId === modelId) ?? false;
              },
          // 加速推理与 draw 走同一 highspeed 网关、同一 Coding Plan 双 JWT 契约：必须携带
          // quin JWT + Coding Plan 业务 JWT + Team 身份头。此前只发 quin JWT + 卡 ID，网关
          // 无法校验 Coding Plan 权益，返回 401 auth_failed。与 draw 头复用同一次 selected
          // connection 解析，避免把 ZAI 身份的卡打到 BigModel 加速 Provider。
          resolveInferenceAuth: async () => {
            const credentials = await resolveOffPeakCredentials(offPeakCredentialResolverDeps, {
              allowMockCredentials: false,
            });
            const codingPlanAuthorization =
              (
                await credentialService.load(`oauth:${credentials.providerFamily}:access_token`)
              )?.trim() ?? "";
            return {
              quinJwt: credentials.jwt,
              family: credentials.providerFamily,
              codingPlanAuthorization,
              targetType: credentials.organizationId && credentials.projectId ? "TEAM" : "PERSONAL",
              ...(credentials.organizationId ? { organizationId: credentials.organizationId } : {}),
              ...(credentials.projectId ? { projectId: credentials.projectId } : {}),
            };
          },
        });
      })(),
    )
    .register(ISkillsService, skillsService)
    .register(ISkillSyncService, createSkillSyncService())
    .register(IMcpSyncService, mcpSyncService)
    .register(
      IGenUiService,
      createGenUiService({ registerSandbox: options?.registerPluginSandbox }),
    )
    .register(IPluginUiBridgeService, pluginUiBridgeService)
    .register(IPluginUiSamplingService, pluginUiSamplingService)
    .register(IPluginUiAppToolsService, pluginUiAppToolsService)
    // 合并 MCP/Plugin Management 服务装配时误删了 plugin-sync 注册，
    // RemoteServiceAccess 仍会请求该频道，导致本地候选枚举超时、远端同步无法开始。
    .register(IPluginSyncService, pluginSyncService)
    // 数据同步：子智能体 / 命令 / 钩子共用的用户配置同步通道，本机与远端 Host 都经此注册。
    .register(IUserConfigSyncService, createUserConfigSyncService())
    .register(IPluginsService, createPluginsService({ isDesktopRuntime: true }))
    // 设置页插件管理薄服务——plugins/* 旧协议词的 host 侧唯一消费点。
    .register(
      IPluginManagementService,
      createPluginManagementService({
        quinAgentService,
        // 变更成功后重推扩展进程的插件清单（§3.4），配置与重置另通知该插件的扩展设置订阅者（§16.7）。
        onMutationSucceeded: options?.onPluginManagementMutated,
      }),
    )
    .register(ISubagentsService, subagentsService)
    .register(ICommandsService, commandsService)
    .register(IHooksService, hooksService)
    .register(IMemoryService, memoryService)
    .register(IIdentityService, createIdentityService())
    .register(ICanvasService, createCanvasService())
    .register(ILibraryService, createLibraryService({ toolArtifactsService }))
    // Computer Use 动作前确认（FR-7.7）：界面列出待确认并答复；宿主侧策略等它的结论。
    .register(ICuaActionConfirmationService, cuaActionConfirmationService)
    .register(IEvolutionService, createEvolutionService())
    .register(IOutputStyleService, createOutputStyleService())
    .register(ISettingsSyncService, createSettingsSyncService({ settingService }))
    .register(
      IFeedbackService,
      createFeedbackService({
        ...options?.feedback,
        apiClient,
        credentialService,
        oauthService,
      }),
    )
    .register(IPromptAttachmentTransferService, createLocalPromptAttachmentTransferService());

  // 即使初始配置关闭也必须登记 lifecycle disposer：terminal fence 需要早于任意延迟 setting/acquire
  // 恢复，不能把"当前还没有 Helper"误当成"不需要生命周期所有者"。dispose 时串行 stop host。
  registerManagedCuaHelperHostForDispose(services, {
    stop: async () => {
      await defaultCuaProductHelperLifecycle.dispose();
    },
  });
  registerHostApiNetworkTransportForDispose(services, hostApiNetworkTransport);
  // FR-10.7：退出前把挂起的延迟样本写一次。定期落盘是 5 秒一批，而定时器是 unref 的——
  // 不登记这一步，关 app 时最后几秒的样本会静默丢掉。
  registerCapabilityLatencyFlushForDispose(services, [textLatencyPersister]);
  // disposer 注册完成后才排预热。若 createLocalServices 中途抛错，不能留下一个无人持有、却会在当前
  // 调用栈结束后才创建的高权限 Helper；若返回后立即 dispose，terminal fence 会先于 acquire 生效。
  // Helper 懒启动：不预热——Helper 由 SDK 首次 CUA 调用拉起（spawn env 注入
  // 稳定 socket），或用户显式授权流（restartHelper）拉起。启动即零 Helper 常驻。

  accountRequestAuthServices.set(services, accountRequestAuthService);
  offPeakRequestAuthBuilders.set(services, buildOffPeakRequestAuthForTicket);
  const pluginUserOptionsReader = getInProcessPluginUserOptionsReader(quinAgentService);
  if (pluginUserOptionsReader) pluginUserOptionsReaders.set(services, pluginUserOptionsReader);

  providerRuntimes.set(services, providerRuntime);
  providerProvisioningSources.set(services, providerProvisioningSource);
  providerProvisioningTriggerDisposers.set(services, providerProvisioningDisposers);
  services
    .register(IProviderSettingsService, providerRuntime.providerSettings)
    .register(IModelSelectionService, providerRuntime.modelSelection);
  if (isDesktopAttachedRemote || options.providerProvisioningTargetEnabled === true) {
    services.register(
      IProviderProvisioningTargetService,
      createProviderProvisioningTarget({
        providerRuntime,
        personalRepository: providerConfigRuntime.personalRepository,
        accountProviderSource: accountProviderConfigSource,
        credentialService,
        settingService,
        personalConfigFilePath: join(resolveAppConfigDir(), PERSONAL_PROVIDER_CONFIG_FILE_NAME),
        stateFilePath: join(resolveAppConfigDir(), "runtime", "provider", "provisioning.json"),
        listProvisioningCredentialKeys: () =>
          listProviderProvisioningCredentialKeys(resolveCredentialFilePath(resolveAppConfigDir())),
      }),
    );
  }
  const log = createServiceLogger("provider-runtime");
  void providerRuntime.start().then(
    () => {
      const snapshot = providerRuntime.registryService.getSnapshot()!;
      log.info("Provider Registry 已就绪", {
        configRevision: snapshot.sourceRevisions.config,
        providerCount: snapshot.registry.providers.length,
      });
    },
    (error: unknown) => {
      log.error("Provider 配置事实初始化失败", error);
    },
  );

  // 见 sharedSqliteRepos 声明处注释：登记全部 tasks-index sqlite 句柄，dispose 链统一关闭
  sqliteReposToClose.push(taskIndexRepo);
  sharedSqliteRepos.set(services, sqliteReposToClose);
  if (options.auditLog !== undefined) {
    // FR-4.7 查看面只在宿主真的建了审计文件时注册。没建就**不注册**而不是"注册一个返回空数组的"：
    // 面板据此能区分"这次连接不提供审计"和"还没有审计事件"，后者看起来像是"什么都没发生过"。
    services.register(IAuditLogService, createAuditLogService({ log: options.auditLog }));
  }

  return services;
}



/** 独立 Server 共用的迁移屏障：Automation / OffPeak / TaskIndex 三个库在同一 host 身份下先跑完迁移。 */
export async function migrateApplicationStorage(
  settings?: Pick<AppSettings, "lastWorkspaceSession" | "recentProjects">,
  hostId?: string,
): Promise<{ backupSkipped: boolean }> {
  const automations = new AutomationRepo();
  const offPeak = new OffPeakTaskRepo();
  const tasks = new TaskIndexRepo(settings, hostId);
  try {
    await automations.ensureReady();
    await offPeak.ensureReady();
    await tasks.ensureReady();
    return {
      backupSkipped:
        tasks.migrationBackupSkipped ||
        automations.migrationBackupSkipped ||
        offPeak.migrationBackupSkipped,
    };
  } finally {
    tasks.close();
    offPeak.close();
    automations.close();
  }
}

/**
 * 独立 Source Server 的 Host services 装配：项目存储、workspace 身份与通道服务共用同一套
 * canonical 别名，与 Desktop 本地装配保持相同的服务集合语义。
 * 注：上游在此处初始化遥测 deviceMid，Quin 不整合遥测，故不包含该段。
 */
export async function createServerHostServices(options: {
  topicResourceRelayChannel?: NonNullable<Parameters<typeof createLocalServices>[0]>["topicResourceRelayChannel"];
  sourceServerId: string;
  quinBuiltinProviderConfigFilePath: string;
  providerProvisioningTargetEnabled?: boolean;
  /** 不传 = 独立 Server 自己持有密钥（环境变量 / 可推导回退）。 */
  credentialCipherProvider?: CredentialCipher;
  /** 正在进行的受管 worktree 操作（docs/git/worktree.md §6.4）：Core 列入运行中任务清单。 */
  worktreeActivityReporter?: NonNullable<
    Parameters<typeof createLocalServices>[0]
  >["worktreeActivityReporter"];
}) {
  const projectStorageHostId = remoteHostIdFromWorkspaceIdentity(
    buildServerRemoteWorkspaceIdentity({ serverId: options.sourceServerId, workspacePath: "/" }),
  );
  if (!projectStorageHostId) throw new Error("Invalid Source Server storage identity");
  await migrateApplicationStorage(await createSettingServiceWithMigrations().service.get(), projectStorageHostId);
  const workspaceAliasRepo = new SourceServerWorkspaceAliasRepo();
  const workspaceIdentityMapper = new SourceServerWorkspaceIdentityMapper();
  const sourceServerWorkspaceService = createSourceServerWorkspaceService(workspaceAliasRepo, {
    defaultWorkspaceIdentity: (workspacePath) =>
      buildServerRemoteWorkspaceIdentity({ serverId: options.sourceServerId, workspacePath }),
    onResolved: ({ workspacePath, canonicalWorkspaceKey }) => {
      workspaceIdentityMapper.register({
        stableIdentity: buildServerRemoteWorkspaceIdentity({
          serverId: options.sourceServerId,
          workspacePath,
        }),
        canonicalIdentity: canonicalWorkspaceKey,
      });
    },
  });
  const migrationFailedPathCount = await workspaceAliasRepo.getFailedPathCount();
  const services = createLocalServices({
    credentialCipherProvider: options.credentialCipherProvider,
    quinBuiltinProviderConfigFilePath: options.quinBuiltinProviderConfigFilePath,
    providerProvisioningTargetEnabled: options.providerProvisioningTargetEnabled,
    serviceAuthorityMode: "standalone-server",
    topicResourceRelayChannel: options.topicResourceRelayChannel,
    projectStorageHostId,
    sourceServerWorkspaceService,
    ...(options.worktreeActivityReporter
      ? { worktreeActivityReporter: options.worktreeActivityReporter }
      : {}),
  });
  return { services, workspaceIdentityMapper, migrationFailedPathCount };
}

export function disposeServiceResources(services: ServiceCollection): void {
  const content = services.getOptional(ICloudContentService);
  if (content && hasDisposeAllAndWait(content)) void content.disposeAllAndWait().catch(() => {});
  (
    services.getOptional(IGenUiService) as (IGenUiService & { dispose?(): void }) | undefined
  )?.dispose?.();
  // Bugfix: host process 退出前以前没有统一遍历本地服务做资源回收，
  // terminal/task wrapper 这类会拉起子进程的服务只能等宿主进程自己结束，时序上可能留下短暂残留。
  // 这里集中调用各服务的本地 disposeAll 钩子，把“退出 app = 回收所有托管资源”落成机械动作。
  const disposableServices = [
    services.getOptional(ITerminalService),
    services.getOptional(IQuinTaskService),
    services.getOptional(IQuinAgentService),
    services.getOptional(IQuinSessionService),
    services.getOptional(IBotsService),
    services.getOptional(IFileWatcherService),
    services.getOptional(ISubagentsService),
    services.getOptional(IOffPeakTaskService),
    // 释放 agent 用量库的 fs.watch 句柄（Windows 上悬着句柄会影响临时目录清理）。
    services.getOptional(IUsageStatsService),
  ].filter((service) => service !== undefined);

  for (const service of disposableServices) {
    if (hasDisposeAll(service)) {
      service.disposeAll();
    }
  }

  // 同步 best-effort：终止托管的 Computer Use Helper（不 await，避免阻断同步 dispose 路径）。
  const managedCuaHelperHost = managedCuaHelperHosts.get(services);
  if (managedCuaHelperHost) {
    void managedCuaHelperHost.stop().catch(() => {});
  }
  // 关闭共享 tasks-index sqlite 句柄（Windows 上悬着句柄会让后续目录清理撞 EBUSY）
  for (const repo of sharedSqliteRepos.get(services) ?? []) repo.close();
  sharedSqliteRepos.delete(services);
  // 落盘挂起的延迟账本（FR-10.7）：定期写 + unref 定时器的组合下，不 flush 就等于丢样本。
  flushCapabilityLatencyForDispose(services);
  providerRuntimes.get(services)?.dispose();
  for (const dispose of providerProvisioningTriggerDisposers.get(services) ?? []) dispose();
  providerProvisioningTriggerDisposers.delete(services);
  providerProvisioningSources.delete(services);
  managedHostApiNetworkTransports.get(services)?.dispose();
}

export async function disposeServiceResourcesAndWait(services: ServiceCollection): Promise<void> {
  (
    services.getOptional(IGenUiService) as (IGenUiService & { dispose?(): void }) | undefined
  )?.dispose?.();
  // app 关闭时 host 需要等 agent 进程树完成 graceful + force 清理。
  // 旧的同步 dispose 会在 host 退出时丢掉强杀 timer，导致 quin-cli/app-server 变成孤儿进程。
  const disposableServices = [
    services.getOptional(ICloudContentService),
    services.getOptional(ITerminalService),
    services.getOptional(IQuinTaskService),
    services.getOptional(IQuinAgentService),
    services.getOptional(IQuinSessionService),
    services.getOptional(IBotsService),
    services.getOptional(IFileWatcherService),
    services.getOptional(ISubagentsService),
    services.getOptional(IOffPeakTaskService),
    // 释放 agent 用量库的 fs.watch 句柄（Windows 上悬着句柄会影响临时目录清理）。
    services.getOptional(IUsageStatsService),
  ].filter((service) => service !== undefined);

  for (const service of disposableServices) {
    if (hasDisposeAllAndWait(service)) {
      await service.disposeAllAndWait();
    } else if (hasDisposeAll(service)) {
      service.disposeAll();
    }
  }

  // 等待托管的 Computer Use Helper 终止（best-effort）：Helper 是长生命周期高权限进程，服务释放语义必须显式
  // 收口它，不能只靠 launcher-pid watchdog / 进程退出兜底。
  const managedCuaHelperHost = managedCuaHelperHosts.get(services);
  if (managedCuaHelperHost) {
    await managedCuaHelperHost.stop().catch(() => {});
  }
  // 关闭共享 tasks-index sqlite 句柄（同 disposeServiceResources，异步收口路径也要释放）
  for (const repo of sharedSqliteRepos.get(services) ?? []) repo.close();
  sharedSqliteRepos.delete(services);
  // 落盘挂起的延迟账本（FR-10.7）：异步收口路径同样要 flush，否则"关得慢"反而丢样本。
  flushCapabilityLatencyForDispose(services);
  providerRuntimes.get(services)?.dispose();
  for (const dispose of providerProvisioningTriggerDisposers.get(services) ?? []) dispose();
  providerProvisioningTriggerDisposers.delete(services);
  providerProvisioningSources.delete(services);
  await managedHostApiNetworkTransports
    .get(services)
    ?.disposeAndWait()
    .catch(() => {});
}
export {
  AUDIT_LOG_DIRECTORY_NAME,
  AUDIT_LOG_SEGMENT_PREFIX,
  AUDIT_LOG_SEGMENT_SUFFIX,
  DEFAULT_AUDIT_SEGMENT_MAX_BYTES,
  createFileAuditLog,
} from "./audit/auditLog.js";
import { IAuditLogService } from "./audit/auditLogService.js";
import { ILocalFeatureConfigService } from "./features/localFeatureConfig.js";
import { createLocalFeatureConfigService } from "./features/localFeatureConfigService.js";
import { createAuditLogService } from "./audit/auditLogServiceImpl.js";
export {
  AUDIT_QUERY_DEFAULT_LIMIT,
  AUDIT_QUERY_MAX_LIMIT,
  IAuditLogService,
} from "./audit/auditLogService.js";
export { AuditEventClass, AuditOutcome } from "./audit/events.js";
import type { AuditEvent } from "./audit/events.js";
import { destructiveToolAuditInputFromFact } from "./audit/destructiveToolAuditFact.js";
import { recordDestructiveToolAudit } from "./audit/destructiveToolAudit.js";
import { recordCuaActionAudit, type CuaActionAuditInput } from "./audit/cuaActionAudit.js";
import {
  recordSandboxDenialAudit,
  sandboxDenialAuditInputFromFact,
} from "./audit/sandboxDenialAudit.js";
import type { AuditLog } from "./audit/auditLog.js";
export type { AuditLog, AuditQuery } from "./audit/auditLog.js";
export type { AuditEvent };
export {
  PASSWORD_HASH_ALGORITHM,
  PASSWORD_HASH_KEY_LENGTH,
  PASSWORD_HASH_SALT_BYTES,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SCRYPT_PARAMS,
  hashPassword,
  isSupportedPasswordHash,
  verifyPassword,
} from "./accounts/passwordHash.js";
export type { PasswordHashVerification } from "./accounts/passwordHash.js";
export {
  ACCOUNTS_SCHEMA_V1,
  ACCOUNTS_SCHEMA_VERSION,
  ACCOUNTS_SCHEMA_VERSION_KEY,
} from "./accounts/schema.js";
export {
  AccountsError,
  DEFAULT_SESSION_TTL_MS,
  createAccountsStore,
  normalizeAccountLogin,
  prepareAccountsDatabasePath,
} from "./accounts/userRepo.js";
export type {
  AccountRole,
  AccountSession,
  AccountUser,
  AccountsStore,
  CreateUserInput,
} from "./accounts/userRepo.js";
export { TEAM_ROLES, TeamError, hasAtLeastTeamRole, isTeamRole } from "./accounts/teamRepo.js";
export { TEAM_MEMBER_LIMIT } from "./accounts/teamMemberLimit.js";
export type { Project, Team, TeamMember, TeamRepository, TeamRole } from "./accounts/teamRepo.js";
export {
  DEFAULT_INVITE_MAX_USES,
  DEFAULT_INVITE_TTL_MS,
  InviteError,
  createInviteRepository,
  inviteStatus,
} from "./accounts/inviteRepo.js";
export type {
  InviteRedemption,
  InviteRepository,
  TeamInvite,
  TeamInviteStatus,
} from "./accounts/inviteRepo.js";
export {
  ACCOUNTS_DATABASE_FILE_NAME,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  createAccountAuthService,
  verifyAccountPassword,
} from "./accounts/accountAuthService.js";
export type {
  AccountAuthService,
  AccountLoginResult,
  AccountPasswordChangeResult,
  CreateAccountAuthServiceOptions,
} from "./accounts/accountAuthService.js";
export { localRuntimeNetworkCapture } from "./agent-runtime/localRuntimeNetworkCapture.js";
export { createCodingPlanSubscriptionService } from "./coding-plan-subscription/codingPlanSubscriptionService.js";

export { createSourceServerWorkspaceService } from "./source-server-workspace/sourceServerWorkspaceService.js";
// 数据同步的 Node 实现（读写 ~/.quin 下的配置与插件目录），不能进浏览器 barrel。
export {
  createDeviceSyncStateService,
  createUserConfigSyncService,
} from "./data-sync/node.js";
export {
  SourceServerWorkspaceIdentityChannelServer,
  SourceServerWorkspaceIdentityMapper,
} from "./source-server-workspace/sourceServerWorkspaceIdentityChannelServer.js";
export { SourceServerWorkspaceAliasRepo } from "./session/sourceServerWorkspaceAliasRepo.js";
export { migrateControllerRemoteWorkspaceIdentity } from "./session/controllerRemoteIdentityMigration.js";
// 成员关系装配只属于 Node/Host：它读凭据并写 remote_project_entries，不能进浏览器入口。
export {
  createRemoteProjectConnectionAdmission,
  createRemoteProjectService,
  findRemoteProjectHostIdForProfile,
  prepareRemoteServerConnection,
  remoteProjectHostIdForProfile,
  remoteProjectHostIdForTarget,
} from "./remote-projects/index.js";
// 窗口 Host 的目录决策与远端项目身份登记：只依赖公共契约，Node 入口导出给 desktop/Server Core 复用。
export { createProjectWorkspaceNavigation } from "./project-workspace-navigation/index.js";
export type {
  ProjectNavigationPort,
  ProjectNavigationRequest,
  ProjectNavigationResult,
} from "./project-workspace-navigation/index.js";
export {
  bindRemoteProjectIdentities,
  createRemoteIdentityRegistrationCache,
} from "./project/index.js";
// 握手缺失 virtualProjects 的旧 Server 只能合成只读单根项目视图；装配器（desktop/Server Core）需要它。
export { createLegacySingleRootProjectService } from "./project/legacy-single-root.js";
export type {
  ControllerRemoteIdentityMigrationOptions,
  ControllerRemoteIdentityMigrationReport,
} from "./session/controllerRemoteIdentityMigration.js";
export { scopeConversationShareServiceForAttachment } from "./conversation-share/conversationShareConnectionScope.js";
export { createHostProviderProvisioningStatus } from "./provider-provisioning-status/node.js";
export { createWindowHostExtensions, type WindowHostExtensions } from "./extensions/node.js";
