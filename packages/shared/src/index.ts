/* oxlint-disable eslint(max-lines) -- 对外 barrel：上游 v3.15.1 与 Quin 的导出面并集后超过 400 行，拆分反而让「公开 API 唯一入口」变成两处维护。 */
export { cloudContentPayloadSchema, contentBundleSchema } from "./cloudContent.js";
export * from "./networkCapture.js";
export * from "./userInstructions.js";
export * from "./mobileLog.js";
export * from "./source-server/index.js";
export type {
  CloudContentPayload,
  CloudContentBundle,
  CloudContentHeroType,
} from "./cloudContent.js";
export type {
  FileBinaryPreview,
  FileEntry,
  FileMediaPreview,
  FileStat,
  FileTextSlice,
  FileWatchEvent,
  WorkspaceFileEntry,
  SystemInfo,
  AppSettings,
  ElectronReleaseChannel,
  IntegratedTerminalShellDialect,
  IntegratedTerminalShellOption,
  IntegratedTerminalShellSelection,
  Locale,
  LocalePreference,
  QuinInteractionBehavior,
  TabId,
  TabState,
  ResourceUsageCategory,
  ResourceUsageBaseGroupKey,
  ResourceUsageProcess,
  HostResourceUsageProcess,
  ResourceUsageSnapshot,
  RemoteTargetSnapshot,
  RemoteWorkspaceSessionEntry,
  PersistedWorkspaceSessionEntry,
} from "./protocol.js";
export type { WorkspacePurpose } from "./workspacePurpose.js";
export { DEFAULT_LOCALE } from "./protocol.js";
export {
  SUPPORTED_LOCALES,
  LOCALE_NATIVE_NAMES,
  resolveBilingualLocale,
  isSupportedLocale,
  resolveLocaleFromLanguageTag,
  resolveLocaleFromLanguageTags,
  textDirectionForLanguageTag,
  textDirectionForLocale,
} from "./locale.js";
export type { TextDirection } from "./locale.js";
export * from "./voice-engine.js";
export { QUIN_VERSION, QUIN_COMMIT, QUIN_BUILD_TIME } from "./version.js";
export type { HelloMessage, HelloAckMessage } from "./handshake.js";
export type { QuinEnv, QuinProductFlavor } from "./env.js";
export type { RemoteAssetInstallMode } from "./remoteAssetInstallMode.js";
export type {
  RemoteResourcePackageId,
  RemoteResourcePackageSelection,
} from "./remoteResourcePackages.js";
export type {
  DockerConnectOptions,
  RemoteTarget,
  RemoteUsageRemoteKind,
  RemoteWorkspaceConnectTrigger,
  ServerConnectOptions,
  SSHConnectOptions,
  WSLConnectOptions,
} from "./remoteTarget.js";
export { stripRemoteTargetSecrets } from "./remoteTarget.js";
export { buildSshRemoteHostKey } from "./remoteSshHostKey.js";
export { buildRemoteEnvironmentKey } from "./remoteEnvironmentKey.js";
export type {
  ShortcutChannel,
  ShortcutCommandEntry,
  ShortcutCommandId,
  ShortcutPlatform,
  ParsedShortcutBinding,
} from "./shortcutCommands.js";
export {
  LAUNCHER_SHORTCUT_COMMAND_ID,
  SHORTCUT_COMMANDS,
  detectShortcutPlatform,
  getDefaultShortcutBindings,
  isValidShortcutBinding,
  normalizeShortcutKey,
  parseShortcutBinding,
  serializeShortcutBinding,
  toElectronAccelerator,
} from "./shortcutCommands.js";
export {
  QUIN_ENV,
  QUIN_PRODUCT_FLAVOR,
  QUIN_APP_VERSION_ENV,
  QUIN_BUILD_COMMIT_ID_ENV,
  RUNTIME_QUIN_DEBUG,
  QUIN_AUTO_UPDATE_ENABLED,
  normalizeQuinEnv,
  normalizeQuinProductFlavor,
} from "./env.js";
export * from "./errors.js";
export * from "./rendererActionTrace.js";
export * from "./validation.js";
export * from "./api.js";
export * from "./quin-protocol/index.js";
export * from "./account-provider-state.js";
// re-home：旧协议承重面的幸存文件（消费者继续走 barrel，零感知）
export * from "./quin-protocol-legacy-types.js";
export * from "./quin-task-types-core.js";
export * from "./task-realtime-core.js";
export * from "./remote-workspace-identity.js";
export * from "./quin-api-retry-status.js";
export * from "./quin-network-debug-status.js";
export * from "./networkPolicy.js";
export * from "./tool-artifacts.js";
export * from "./networkActivity.js";
export * from "./quin-session-visible-content.js";
export * from "./official-mcp-auth.js";
export * from "./official-mcp-tool-error.js";
export * from "./conversation-message-projection-policy.js";
export * from "./conversation-share.js";
export * from "./conversation-share-content.js";
export * from "./conversation-share-tool-presentation.js";
export * from "./conversation-preview-artifacts.js";
export * from "./quin-session-task-status.js";
export * from "./quin-session-content-profile.js";
export * from "./quin-tool-projection-memory.js";
export * from "./quin-slash-command-help.js";
export * from "./quinEndpoint.js";
export * from "./quin-source-headers.js";
export * from "./quin-agent-policy.js";
export * from "./quin-media-policy.js";
export * from "./media-preview.js";
export * from "./plugin-display-name.js";
export * from "./quin-agent-runtime.js";
export * from "./runtimeEnv.js";
export * from "./dynamic-workflow-feature.js";
export * from "./markdown-artifact-images.js";
export * from "./serviceAuthority.js";
export * from "./server-remote.js";

export interface ICredentialStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  delete(key: string): Promise<void>;
}

export * from "./test-ids.js";
export * from "./launcher.js";
export * from "./scrollCapture.js";

export * from "./test-ids-workflow.js";
export * from "./channels.js";
export * from "./storage.js";
export * from "./oauth.js";
export * from "./cuaBroadcastChannels.js";
export * from "./usageBroadcastChannels.js";
export * from "./nativeClientSdk.js";
export * from "./desktopMenu.js";
export * from "./feedback.js";
export * from "./e2e-test-bridge.js";
export * from "./remoteAppConfig.js";
export * from "./helpAppConfig.js";
export * from "./remoteAssetInstallMode.js";
export * from "./onboardingRecord.js";
export * from "./remoteResourcePackages.js";
export * from "./plan-identity.js";
export {
  BROWSER_SCREENSHOT_SURFACE_PREPARE_TIMEOUT_MS,
  BROWSER_VIEW_RESTORE_BOOTSTRAP_URL,
  BROWSER_LOCAL_PREVIEW_SCHEME,
  browserPreviewSourceUrl,
  LOCAL_MEDIA_PREVIEW_SCHEME,
  DesktopCommandIds,
  buildLocalMediaPreviewUrl,
  createOpenInEditorRemoteTarget,
  type CaptureBrowserGuestPageClip,
  type CaptureBrowserGuestPageRequest,
  type CaptureBrowserGuestPageResult,
  type FileApplicationInfo,
  type FileApplicationTarget,
  type RemoteWorkspaceBindScope,
} from "./platform.js";
export type { LaunchMarks } from "./launchMarks.js";
export { LAUNCH_MARKS_QUERY_KEY, parseLaunchMarks, serializeLaunchMarks } from "./launchMarks.js";
export type {
  CancelPendingRemoteConnectionRequest,
  BindRemoteWorkspaceSessionContextRequest,
  BotRemoteWorkspaceReconnectedEvent,
  BrowserTabResidencyState,
  BrowserViewCloseTabNotification,
  BrowserViewCloseTabRequest,
  BrowserViewOperationPayload,
  BrowserViewResidencyReportPayload,
  BrowserViewResidencyTransitionPayload,
  BrowserViewRestoredTabShell,
  BrowserViewRestoreTabsRequest,
  BrowserViewScreenshotSurfacePreparePayload,
  BrowserViewScreenshotSurfaceReadyPayload,
  BrowserViewScreenshotSurfaceReleasePayload,
  BrowserViewSurfaceScaleMode,
  BrowserViewViewportChangedPayload,
  ChromeBrowserDataImportError,
  ChromeBrowserDataImportOptions,
  ChromeBrowserDataImportResult,
  ChromeExtensionBridgeStatus,
  ChromeExtensionDirectoryOpenResult,
  BrowserExtensionsPageOpenResult,
  ConnectRemoteRequest,
  CreateTempTextAttachmentRequest,
  CreateTempTextAttachmentResult,
  MaterializeWorkflowArtifactFileRequest,
  MaterializeWorkflowArtifactFileResult,
  SaveFileRequest,
  SaveFileResult,
  PrintPageToPdfResult,
  DesktopAppMenuId,
  DesktopAppMenuPosition,
  DesktopCloseToTrayCapability,
  DesktopCommandId,
  DesktopMenuCommand,
  CuaOsSupport,
  DesktopWindowChromeState,
  DesktopTitleBarTheme,
  DesktopZoomState,
  DockerContainerInfo,
  EditorInfo,
  ApplicationIconInfo,
  ApplicationIconLocator,
  ApplicationIconRequest,
  BrowserGuestAttachRejectReason,
  BrowserGuestAttachResult,
  EmbeddedBrowserDataClearResult,
  EmbeddedBrowserOpenUrlRequest,
  EmbeddedBrowserPermissionDeviceOption,
  EmbeddedBrowserPermissionPromptEvent,
  EmbeddedBrowserPermissionResolution,
  EmbeddedBrowserPermissionResolveRequest,
  EmbeddedBrowserPermissionScreenOption,
  EmbeddedBrowserSitePermissionResetRequest,
  EmbeddedBrowserSitePermissionUpdateRequest,
  EmbeddedBrowserSitePermissionsSnapshot,
  IPlatformService,
  OpenInEditorRemoteTarget,
  OpenInEditorOptions,
  PostUpdateReleaseNotesPayload,
  RemoteConnectionRuntimeLog,
  RemoteSessionClosedEvent,
  RemoteServiceSession,
  SSHConfigAliasOption,
  TaskNotificationPayload,
  UpdateCheckResultPayload,
  UpdateStatePayload,
  WSLDistro,
  QuinStdioTapDevState,
  WindowControlsOverlayMetrics,
  WindowControlsOverlayReadyPayload,
  MobilePairingStatus,
  ExternalImportSourceId,
  ExternalImportSessionStatus,
  ExternalImportSessionBlockReason,
  ExternalImportSourceStatus,
  ExternalImportInspectRequest,
  ExternalImportInspectResult,
  ExternalImportedSessionMessage,
  ExternalImportedSessionCandidate,
  ExternalImportedSession,
  ExternalImportScanSessionsRequest,
  ExternalImportScanSessionsResult,
  ExternalImportRunRequest,
  ExternalImportRunResult,
  ExternalImportPlatformCapability,
  ExternalImportCategoryId,
  ExternalImportCategoryStatus,
  ExternalImportCategoryItem,
  ExternalImportProjectItem,
  ExternalImportAutomationItem,
  ExternalImportAutomationTrigger,
  ExternalImportMemoryItem,
  ExternalImportMemoryType,
  ExternalImportCapabilityItem,
  ExternalImportCapabilityKind,
  ExternalImportCategoryScanRequest,
  ExternalImportCategoryScanResult,
  ExternalImportCategoryCommitRequest,
  ExternalImportCategoryCommitResult,
  ExternalImportSessionReport,
  /** 显式 App 导航契约（桌面桥与 ui 导航 owner 共用）。 */
  AppNavigationTarget,
  AppNavigationResult,
  AppNavigationHandler,
} from "./platform.js";
export {
  EXTERNAL_IMPORT_SESSION_SOURCE,
  externalSessionImportSourceSchema,
} from "./externalImportSources.js";
export type { ExternalSessionImportSource } from "./externalImportSources.js";
export type {
  SkinZoneKey,
  SkinEffect,
  SkinSettings,
  SkinInputGlowSettings,
  SkinGlowStateSettings,
  SkinStatusColorSettings,
} from "./skin.js";
export {
  SKIN_ZONE_KEYS,
  SKIN_EFFECTS,
  SKIN_GLOW_PALETTES,
  DEFAULT_SKIN_SETTINGS,
  DEFAULT_SKIN_GLOW_SETTINGS,
  DEFAULT_SKIN_STATUS_COLORS,
  skinSettingsSchema,
  skinInputGlowSchema,
  skinStatusColorSchema,
} from "./skin.js";
export type {
  CuaAccessibilitySettingsResult,
  CuaPermissionKind,
  OpenCuaPermissionOnboardingOptions,
  PrepareCuaHelperPermissionDragResult,
} from "./cuaAccessibilitySettings.js";
export type { QuinTaskCreateResult } from "./quin-task-types.js";
export * from "./quin-task-types.js";
export * from "./automation-types.js";
export * from "./off-peak-types.js";
export * from "./off-peak-execution.js";
export * from "./background-task-control-merge.js";
export * from "./background-task-controls.js";
export * from "./background-task-notifications.js";
export * from "./background-bash-jobs.js";
export * from "./quin-agent-model-state.js";
export * from "./task-realtime.js";
export { formatTimestamp, formatLogPrefix } from "./log-format.js";
export * from "./model-provider-types.js";
export * from "./model-provider-family.js";
export * from "./provider-family-connection-selection.js";
export * from "./provider-provisioning.js";
export * from "./custom-model-value.js";
export * from "./model-selection-types.js";
export * from "./model-selection-key.js";
export * from "./model-selection.js";
export * from "./legacy-model-provider-identity.js";
export * from "./official-glm-model-id.js";
export * from "./skills-types.js";
export * from "./skill-sync.js";
export * from "./mcp-sync.js";
export * from "./plugin-sync.js";
export * from "./remote-sync.js";
export * from "./plugin-types.js";
export * from "./plugin-ui-contributions.js";
export * from "./memory-lifecycle.js";
export * from "./collab/timeline-annotations.js";
export * from "./subagents-types.js";
export * from "./settings-source.js";
export * from "./settings-errors.js";
export * from "./app-runtime-preferences.js";
export * from "./command-types.js";
export * from "./plugin-marketplaces.js";
// 官方插件「可发现」判定的唯一实现（商店可见性 / 宿主型插件 / 官方 id 格式）。
export * from "./plugin-store-visibility.js";
export * from "./lineChangeStat.js";
export * from "./process-names.js";
export * from "./mcp.js";
export * from "./workspace-mcp-trust.js";
export * from "./runtime-tool-runtime.js";
export * from "./git.js";
export * from "./bots.js";
export * from "./assistant-message-parts.js";
export * from "./quinPersistedMessageMerge.js";
export * from "./assistant-presentation.js";
export * from "./tool-call-summary.js";
export * from "./tool-identity.js";
export * from "./streaming-tool-input-preview.js";
export * from "./tool-plan-adapter.js";
export * from "./permission-request-preview.js";
export * from "./web-remote-control.js";
export * from "./web-remote-control-heartbeat.js";
export * from "./web-remote-control-rpc-transport.js";
export * from "./settings-sync.js";
export * from "./uuid.js";
export * from "./usage-stats.js";
export * from "./usage-balance.js";
export * from "./usage-budget.js";
export * from "./usage-routing.js";
export * from "./image-safety-settings.js";
export * from "./cli-paths.js";
export * from "./sandbox.js";
export * from "./usage-export.js";
export * from "./provider-model-discovery.js";
export * from "./coding-plan-subscription.js";
export * from "./forceUpdate.js";
export * from "./intranetProbe.js";
export * from "./intranetDefaults.js";
export * from "./hooks.js";
export * from "./memory.js";
export * from "./output-style.js";
export * from "./openrouter-attribution.js";
export * from "./workspaceSessionRestore.js";
export * from "./skill-scan-policy.js";
export * from "./browser-use/index.js";

export * from "./coding-plan-reset.js";
export * from "./highspeed.js";
export {
  parseSubagentMarkdownSelection,
  formatSubagentMarkdownModel,
} from "./subagent-markdown-selection.js";
export * from "./memoryDiagnostics.js";
export * from "./database-startup.js";
export * from "./execution-state.js";

export { bashOutputDisplaySchema } from "./bash-output-display.js";

export * from "./subagent-runtime-config.js";

export * from "./subagent-profile.js";
export { parseAgentProfileFromMarkdown } from "./subagent-profile-parser.js";

export * from "./localTtft.js";
export * from "./pluginStoreOrder.js";
export * from "./clientConfig.js";
export * from "./pluginStoreOrdering.js";
export * from "./marketingTouch.js";
export * from "./rewardsEmbedded.js";
export * from "./rewardsBridge.js";
export * from "./session-debug.js";
export { redactFeedbackText } from "./feedbackPrivacy.js";
export * from "./model-pricing.js";
export * from "./csp.js";
export * from "./image-generation.js";
export * from "./generation-payload.js";
export * from "./video-generation.js";
export * from "./speech-generation.js";
export * from "./transcription.js";
export * from "./media-capability-endpoints.js";
export * from "./media-usage.js";

export * from "./persona.js";
export * from "./voice-settings.js";
export * from "./voice-global-hotkey.js";
export * from "./voice-remote-asr.js";
export * from "./voice-text.js";
export * from "./meeting.js";
export * from "./meeting-speakers.js";
export * from "./meeting-settings.js";
export * from "./meeting-summary.js";
export * from "./meeting-export.js";
export * from "./canvas-board.js";

export * from "./web-push.js";
export * from "./prompt-polish.js";
export { API_KEY_USAGE_SCENE, type ApiKeyCreationUsageScene } from "./api-key-usage-scene.js";
export {
  projectAccessTokenFingerprint,
  ProjectAccessTokenTransientError,
} from "./project-access-token.js";
export {
  ProjectAccessTokenClient,
  type ProjectAccessTokenInput,
  type ProjectAccessTokenMaterial,
} from "./project-access-token-client.js";

export * from "./conversationSelection.js";
export * from "./attachment-source.js";

export * from "./channel-mention.js";

export {
  requestSecuritySensitiveHeaders,
  isRequestSecurityFailure,
} from "./request-security-edition/policy.js";
export * from "./request-security-edition/verification-policy.js";

export * from "./desktop-pet.js";
export * from "./desktop-pet-atlas.js";
export {
  DESKTOP_PET_PERCENT_MAX,
  DESKTOP_PET_PERCENT_MIN,
  desktopPetPercentToScale,
  desktopPetScaleToPercent,
} from "./desktopPetScale.js";
