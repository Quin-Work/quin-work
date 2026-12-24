/* eslint-disable max-lines -- 通信频道和请求响应映射必须集中定义，避免跨进程 channel 字符串散落。 */
import type {
  ResourceUsageSnapshot,
  LoadCliMcpFromUserDirectoryRequest,
  LoadCliMcpFromUserDirectoryResult,
  MigrateLegacyCommonMcpRequest,
  MigrateLegacyCommonMcpResult,
  SaveCliMcpToUserDirectoryRequest,
  MobilePairingStatus,
  ExternalImportInspectRequest,
  ExternalImportInspectResult,
  ExternalImportRunRequest,
  ExternalImportRunResult,
  ExternalImportScanSessionsRequest,
  ExternalImportScanSessionsResult,
  ExternalImportCategoryScanRequest,
  ExternalImportCategoryScanResult,
  ExternalImportCategoryCommitRequest,
  ExternalImportCategoryCommitResult,
} from "./index.js";
import type { OAuthStateRegistration } from "./oauth.js";
import type {
  LauncherRelocatePayload,
  LauncherRuntimeState,
  LauncherHotkeyStatus,
  LauncherHotkeyForwardPayload,
  LauncherAttachPayload,
  LauncherListSlashCommandsPayload,
  LauncherListSlashCommandsResult,
  LauncherSubmitTaskPayload,
  LauncherSubmitTaskResult,
  LauncherSummonPayload,
  LauncherToastPayload,
  LauncherTranscribeVoicePayload,
  LauncherTranscribeVoiceResult,
  LauncherWillHidePayload,
  RecordingCommand,
  RecordingStatePayload,
  RecordingStopRequest,
  RecordingStopResult,
  ScreenshotCaptureStartPayload,
  ScreenshotFreezeResult,
  ScreenshotHistoryEntry,
  ScreenshotOCRRequest,
  ScreenshotOcrResult,
  ScreenshotPinRequest,
  ScreenshotPinActionResult,
  ScreenshotPinActionRequest,
  ScreenshotPinCommand,
  ScreenshotPinManagerActionRequest,
  ScreenshotPinManagerActionResult,
  ScreenshotPinManagerItem,
  ScreenshotPinResult,
  ScreenshotRect,
  ScreenshotSaveRequest,
  ScreenshotSaveResult,
  ScreenshotScrollCaptureStartRequest,
  ScreenshotScrollStatePayload,
  ScreenshotScrollFramePayload,
} from "./launcher.js";
import type {
  WebRemoteControlContext,
  WebRemoteControlReconnectWorkspaceRequest,
  WebRemoteControlReconnectWorkspaceResult,
  WebRemoteControlStartOperationResult,
  WebRemoteControlStatus,
  WebRemoteControlTaskTarget,
  WebRemoteControlWorkspaceTarget,
} from "./web-remote-control.js";
import type { AppSettings, Locale } from "./protocol.js";
import type { StorageCleanRequest, StorageCleanResult, StorageUsageSnapshot } from "./storage.js";
import type {
  RendererActionTraceBatchV1,
  RendererActionTraceConfigV1,
} from "./rendererActionTrace.js";
import type {
  CancelPendingRemoteConnectionRequest,
  BindRemoteWorkspaceSessionContextRequest,
  BotRemoteWorkspaceReconnectedEvent,
  BrowserViewScreenshotSurfacePreparePayload,
  BrowserViewScreenshotSurfaceReadyPayload,
  BrowserViewScreenshotSurfaceReleasePayload,
  BrowserViewCloseTabNotification,
  BrowserViewCloseTabRequest,
  BrowserViewResidencyReportPayload,
  BrowserViewResidencyTransitionPayload,
  BrowserViewRestoredTabShell,
  BrowserViewRestoreTabsRequest,
  BrowserViewViewportChangedPayload,
  ConnectRemoteRequest,
  DesktopCommandId,
  DesktopTitleBarTheme,
  DockerContainerInfo,
  EmbeddedBrowserOpenUrlRequest,
  EmbeddedBrowserPermissionPromptEvent,
  EmbeddedBrowserPermissionResolveRequest,
  EmbeddedBrowserSitePermissionUpdateRequest,
  EmbeddedBrowserSitePermissionResetRequest,
  EmbeddedBrowserSitePermissionsSnapshot,
  EditorInfo,
  CaptureBrowserGuestPageRequest,
  CaptureBrowserGuestPageResult,
  CreateTempTextAttachmentRequest,
  CreateTempTextAttachmentResult,
  MaterializeWorkflowArtifactFileRequest,
  MaterializeWorkflowArtifactFileResult,
  SaveFileRequest,
  SaveFileResult,
  PrintPageToPdfResult,
  OpenInEditorOptions,
  PostUpdateReleaseNotesPayload,
  RemoteSessionClosedEvent,
  SSHConfigAliasOption,
  TaskNotificationPayload,
  WSLDistro,
  UpdateCheckResultPayload,
  UpdateStatePayload,
  DesktopZoomState,
  DesktopWindowChromeState,
  WindowControlsOverlayMetrics,
  WindowControlsOverlayReadyPayload,
} from "./platform.js";
import type { BrowserViewportSize } from "./browser-use/command-metadata.js";
import type {
  CuaAccessibilitySettingsResult,
  OpenCuaPermissionOnboardingOptions,
  PrepareCuaHelperPermissionDragResult,
} from "./cuaAccessibilitySettings.js";
import type {
  VoiceGlobalHotkeyRegistration,
  VoiceGlobalHotkeyTriggeredPayload,
} from "./voice-global-hotkey.js";

// ============================================================================
// RPC 服务频道 —— 通过 ChannelServer/ChannelClient 传输
// ============================================================================

/** RPC 服务频道名。与 ServiceDescriptor.channelName 对应。 */
export const ServiceChannels = {
  File: "file",
  MediaPreview: "media-preview",
  System: "system",
  Terminal: "terminal",
  /** Git 服务 */
  Git: "git",
  /** Git checkpoint 服务 */
  GitCheckpoint: "git-checkpoint",
  Setting: "setting",
  /** 凭据管理（从 main IPC 迁移到 host RPC） */
  Credential: "credential",
  /** Computer Use Helper macOS 权限服务 */
  CuaPermission: "cua-permission",
  /** producer-owned PiP session presentation client */
  CuaPipSession: "cua-pip-session",
  /** Coding Plan 订阅服务（上游 v3.15.1；desktop 远端连接装配在用） */
  CodingPlanSubscription: "coding-plan-subscription",
  /** 跨窗口广播 */
  Broadcast: "broadcast",
  /** Quin task wrapper 服务 */
  QuinTask: "quin-task",
  /** 窗口 Host 聚合 workspace/task 投影与列表写路由 */
  WindowController: "window-controller",
  /** Quin Protocol agent 服务 */
  QuinAgent: "quin-agent",
  /** Quin session 应用服务 */
  QuinSession: "quin-session",
  /** 会话分享发布、预览与 continuation API 编排 */
  ConversationShare: "conversation-share",
  /** 文件系统监视服务 */
  FileWatcher: "file-watcher",
  /** OAuth 认证服务 */
  OAuth: "oauth",
  /** 新 Provider Config 的设置读写 Facade */
  ProviderSettings: "provider-settings",
  /** 新 Provider Registry 的模型选择 Facade */
  ModelSelection: "model-selection",
  /** 远端 Environment 内部 Provider Provisioning target */
  ProviderProvisioningTarget: "provider-provisioning-target",
  /** 设备侧配置下发进度（数据同步的设备配置页） */
  ProviderProvisioningStatus: "provider-provisioning-status",
  /** 本地 usage 统计服务 */
  UsageStats: "usage-stats",
  ClientConfig: "client-config",
  /** Quin 客户端场景配置服务 */
  ClientScenes: "client-scenes",
  CloudContent: "cloud-content",
  MarketingTouch: "marketing-touch",
  /** Skills 管理服务 */
  Skills: "skills",
  /** SSH 远程 skills 同步服务 */
  SkillSync: "skill-sync",
  /** 设备同步状态（数据同步：某设备上次推送结果） */
  DeviceSyncState: "device-sync-state",
  /** 用户配置同步（数据同步：远端设备配置面） */
  UserConfigSync: "user-config-sync",
  /** SSH 远程 MCP 同步服务 */
  McpSync: "mcp-sync",
  /** SSH 远程 plugin 同步服务 */
  PluginSync: "plugin-sync",
  /** 插件管理服务 */
  Plugins: "plugins",
  /** 设置页插件管理服务（UI 平台能力面收敛，不再直触 quinAgentService） */
  PluginManagement: "plugin-management",
  /** 插件 UI 沙箱桥：host 读取 ui:// 资源并向 main 登记、代理 UI 发起的工具调用 */
  PluginUiBridge: "plugin-ui-bridge",
  PluginUiSampling: "plugin-ui-sampling",
  PluginUiAppTools: "plugin-ui-app-tools",
  /** Subagents 管理服务 */
  Subagents: "subagents",
  /** Commands 管理服务 */
  Commands: "commands",
  /** Hooks 管理服务 */
  Hooks: "hooks",
  /** Memory 管理服务 */
  Memory: "memory",
  /** 称呼与身份：身份文件读写与外部变更通知（FR-19） */
  Identity: "identity",
  /** 无限画布：画布文档的读写与列表（FR-20） */
  Canvas: "canvas",
  /** 资料库：目录树 / 稳定文本 / 修订 / 检索（WorkBuddy 对齐） */
  Library: "library",
  /** Computer Use 动作前确认（PRD FR-7.7）：待确认动作的列出与答复 */
  CuaActionConfirmation: "cua-action-confirmation",
  /** 聊天 Bot 的平台连接：凭据配置、连接状态与重连（需求 N4） */
  BotPlatforms: "bot-platforms",
  /** 进化（提案 / 回放证据 / 应用与回滚） */
  Evolution: "evolution",
  /** OutputStyle 管理服务 */
  OutputStyle: "output-style",
  /** 首次启动设置同步服务 */
  SettingsSync: "settings-sync",
  /** Bots 远程聊天控制服务 */
  Bots: "bots",
  /** 用户反馈工单服务 */
  Feedback: "feedback",
  /** Composer 附件在 host-local 与 remote runtime 之间的预传服务 */
  PromptAttachmentTransfer: "prompt-attachment-transfer",
  /** 闲时任务管理服务（与 automation 服务面独立） */
  OffPeakTask: "off-peak-task",
  /** Highspeed 加速卡抽取与分享服务 */
  HighspeedCard: "highspeed-card",
  /** Onboarding 完成记录服务（本地持久化，后续上传服务器） */
  OnboardingRecord: "onboarding-record",
  /** Host 出网记录（FR-3.9 隐私仪表盘的数据面；进程内、不落盘） */
  NetworkActivity: "network-activity",
  /** 工具产物清单（FR-20 画布要用的枚举面；只读，读的是 CLI 落盘的产物目录） */
  ToolArtifacts: "tool-artifacts",
  /** 审计事件查询（FR-4.7 的查看面；只读，写入口只有 Host 侧那一个 appendAudit） */
  AuditLog: "audit-log",
  /**
   * 本机功能灰度面（闲时任务 / 动态工作流）：官方灰度开关下线后改读环境变量，
   * 而不是读官方 client/configs 曝光配置。未配置即关闭（与旧的 fail-closed 一致）。
   */
  LocalFeatureConfig: "local-feature-config",
  /**
   * 宿主事实（沙箱副本占用、本地工作流模板存在性）：只读，读的是 CLI 写在磁盘上的那些目录。
   * 与 `ToolArtifacts` 同类——渲染进程读不到本机目录，需要一个面把它送上去。
   */
  HostFacts: "host-facts",
  /** Source Server 的 workspace 身份解析通道（R3）。 */
  SourceServerWorkspace: "source-server-workspace",
  /** Source Server 设备管理（增删改、连接状态机）。 */
  SourceServerManagement: "source-server-management",
  /** 远端项目目录：设备下项目的列举、绑定与工作区设置。 */
  RemoteProjects: "remote-projects",
  /** 项目服务：本 Host 权威项目树与项目目录管理。 */
  Project: "project",
  /** 受管 worktree 的创建编排（新建任务、fork、重试、放弃、起点），由 worktree 所在设备的 Host 提供。 */
  ManagedWorktrees: "managed-worktrees",
  /** 受管 worktree 的设备级管理（设置页列表、占用空间、异步删除），由 worktree 所在设备的 Host 提供。 */
  ManagedWorktreeInventory: "managed-worktree-inventory",
  /** 会话分组：跨项目任务分组成员与顺序。 */
  TaskGroups: "task-groups",
  /** 桌面 Host 的扩展门面（docs/plugins/extension-host.md）：贡献表、扩展进程状态、命令、重新加载（仅本机注册） */
  Extensions: "extensions",
  /** 桌面 Host 的扩展视图门面（docs/plugins/extension-host.md §8）：视图实例、页面请求与通知、views.open（仅本机注册） */
  ExtensionViews: "extension-views",
  /** 桌面 Host 的扩展授权门面（docs/plugins/extension-host.md §17.7）：授予、撤销、授权状态、启用确认、最近操作（仅本机注册） */
  ExtensionGrants: "extension-grants",
} as const;

export type ServiceChannelName = (typeof ServiceChannels)[keyof typeof ServiceChannels];

// ============================================================================
// 平台频道 —— 仅 Desktop main 进程能处理的操作（Electron IPC）
// ============================================================================

/** Electron IPC 频道名。仅在 preload ↔ main 之间使用。 */
export const PlatformChannels = {
  /** Renderer → Main：在指定坐标弹出标题栏原生菜单（文件/编辑/视图/帮助） */
  PopupAppMenu: "quin:popup-app-menu",
  /** Main → Renderer：原生菜单触发的界面动作（切换侧栏/终端/侧面板、新建任务） */
  DesktopMenuCommand: "quin:desktop-menu-command",
  /** renderer → main：释放插件 UI 沙箱（关闭 ports、撤 protocol handler、清 partition） */
  PluginSandboxDispose: "quin:plugin-sandbox-dispose",
  PluginSandboxCopyImage: "quin:plugin-sandbox-copy-image",
  /** renderer → main：一次性消费插件 UI 沙箱 guest 的用户手势 token */
  PluginSandboxConsumeUserGesture: "quin:plugin-sandbox-consume-user-gesture",
  /** renderer → main：查询自身 webContents id，作为沙箱登记的 owner */
  PluginSandboxOwnerWebContentsId: "quin:plugin-sandbox-owner-web-contents-id",
  /** 打开系统目录选择框 */
  SelectDirectory: "quin:select-directory",
  /** Renderer → Main：登记并执行数据目录迁移。 */
  UpdateDataBaseDir: "quin:update-data-base-dir",
  /** 打开系统文件选择框 */
  SelectFile: "quin:select-file",
  /** 打开系统多文件选择框 */
  SelectFiles: "quin:select-files",
  /** Renderer → Main：写入宿主 ~/.quin 临时文本附件 */
  CreateTempTextAttachment: "quin:create-temp-text-attachment",
  /** Renderer → Main：把 dwf 产物某一版的字节落成本机副本（「作为文件打开」） */
  MaterializeWorkflowArtifactFile: "quin:materialize-workflow-artifact-file",
  /** Renderer → Main：通过原生另存为对话框保存文件 */
  SaveFile: "quin:save-file",
  /** Renderer → Main：用 Chromium 打印引擎把当前页面 print 媒体版面导出为 PDF */
  PrintToPdf: "quin:print-to-pdf",
  /** Main → Renderer：转发远程连接过程日志 */
  RemoteConnectionLog: "quin:remote-connection-log",
  /** Main → Renderer：远程 workspace session 已关闭 */
  RemoteSessionClosed: "quin:remote-session-closed",
  /** Main → Renderer：Bot 已触发远端 workspace 重连成功 */
  BotRemoteWorkspaceReconnected: "quin:bot-remote-workspace-reconnected",
  /** Renderer → Main：开启手机扫码配对（拉起 bundled CLI 的局域网 web 服务） */
  MobilePairingStart: "quin:mobile-pairing-start",
  /** Renderer → Main：停止手机扫码配对 */
  MobilePairingStop: "quin:mobile-pairing-stop",
  /** Renderer → Main：轮换令牌并重启配对服务（刷新二维码） */
  MobilePairingRefresh: "quin:mobile-pairing-refresh",
  /** Main → Renderer：手机扫码配对状态变化 */
  MobilePairingStatus: "quin:mobile-pairing-status",
  /** Renderer → Main：查询手机扫码配对当前状态（对话框打开时先查再决定是否启动，避免重启换令牌） */
  MobilePairingGetStatus: "quin:mobile-pairing-get-status",
  /**
   * Main → Renderer：本窗口失去焦点。
   * renderer 自己的 window blur 在后台窗口可能被调度器推迟到重新可见时才处理，
   * 由 main 的 browser-window-blur 转发才能保证模态弹窗「点别处立刻关」。
   */
  WindowBlur: "quin:window-blur",
  /** Renderer → Main：检测可导入的外部编码工具会话 */
  ExternalImportInspect: "quin:external-import-inspect",
  /** Renderer → Main：扫描某个来源的会话记录归属，供导入前做工作区匹配 */
  ExternalImportScanSessions: "quin:external-import-scan-sessions",
  /** Renderer → Main：执行外部会话记录导入 */
  ExternalImportRun: "quin:external-import-run",
  /** Renderer → Main：扫描某来源某一类目的新增可导入条目 */
  ExternalImportScanCategory: "quin:external-import-scan-category",
  /** Renderer → Main：renderer 落库成功后提交导入台账键 */
  ExternalImportCommitCategory: "quin:external-import-commit-category",
  /** Renderer → Main：写入系统剪贴板（Electron 下不受 renderer clipboard 许可限制） */
  WriteClipboardText: "quin:write-clipboard-text",
  /** Renderer → Main：为皮肤壁纸路径登记本机媒体白名单（返回规范化路径） */
  AuthorizeSkinMedia: "quin:authorize-skin-media",
  /** 检查目录是否已在其他窗口打开，如果是则激活该窗口 */
  ActivateOrSetWorkspace: "quin:activate-or-set-workspace",
  /** 建立 SSH 远程连接 */
  ConnectRemote: "quin:connect-remote",
  /** Desktop Renderer → Main：为在线 Source 创建配置专用 attachment */
  RequestSourceSettingsAttachment: "quin:request-source-settings-attachment",
  /** 取消当前窗口正在进行中的远程连接 */
  CancelPendingRemoteConnection: "quin:cancel-pending-remote-connection",
  /** Renderer → Main：绑定远程 logical session 的 canonical workspace context */
  BindRemoteWorkspaceSessionContext: "quin:bind-remote-workspace-session-context",
  /** 为当前 workspace 开启 Web 远程控制 */
  StartWebRemoteControl: "quin:start-web-remote-control",
  ResetWebRemoteControlPairing: "quin:reset-web-remote-control-pairing",
  /** 关闭当前窗口的 Web 远程控制 */
  StopWebRemoteControl: "quin:stop-web-remote-control",
  /** 查询当前窗口的 Web 远程控制状态 */
  GetWebRemoteControlStatus: "quin:get-web-remote-control-status",
  /** Main → Renderer：当前窗口 Web 远程控制状态变化 */
  WebRemoteControlStatusChanged: "quin:web-remote-control-status-changed",
  /** 释放当前窗口里的远程 session */
  DisposeRemoteSession: "quin:dispose-remote-session",
  /** Renderer → Main：检查本机 Docker daemon 是否可用 */
  IsDockerAvailable: "quin:is-docker-available",
  /** Renderer → Main：列出本机可用的 WSL 发行版 */
  ListWSLDistros: "quin:list-wsl-distros",
  /** Renderer → Main：列出当前可连接的 Docker 容器 */
  ListDockerContainers: "quin:list-docker-containers",
  /** Renderer → Main：列出 SSH config 里可用于快速填表的 alias */
  ListSSHConfigAliases: "quin:list-ssh-config-aliases",
  /** Renderer → Main：从用户目录加载 CLI MCP 配置 */
  LoadMcpFromUserDirectory: "quin:load-mcp-from-user-directory",
  /** Renderer → Main：保存 CLI MCP 配置到用户目录 */
  SaveMcpToUserDirectory: "quin:save-mcp-to-user-directory",
  /** Renderer → Main：查询"关闭驻留托盘"能力（Linux 置灰判断；spec：docs/desktop/linux-close-to-tray.md） */
  GetCloseToTrayCapability: "quin:get-close-to-tray-capability",
  /** Renderer 日志转发到 main 进程统一存储 */
  Log: "quin:log",
  /** Renderer → Main：同步当前窗口所有 tab 的 workspace 路径 */
  SyncWindowTabs: "quin:sync-window-tabs",
  /** Renderer → Main：同步当前窗口可供 Web 远程控制切换的 workspace */
  SyncWebRemoteControlWorkspaces: "quin:sync-web-remote-control-workspaces",
  /** Renderer → Main：同步当前窗口可供 Web 远程控制展示的 task 快照 */
  SyncWebRemoteControlTasks: "quin:sync-web-remote-control-tasks",
  /** Main → Renderer：手机端请求重连当前窗口里的远程 workspace */
  WebRemoteControlReconnectWorkspace: "quin:web-remote-control-reconnect-workspace",
  /** Renderer → Main：同步当前窗口的未读 task 数 */
  SyncWindowUnreadCount: "quin:sync-window-unread-count",
  /** Renderer → Main：当前窗口 active task，只更新 Main 的临时焦点映射。 */
  SyncActiveTaskSession: "quin:sync-active-task-session",
  /** Renderer → Main：同步 main 进程需即时感知的应用设置 */
  SyncAppSettings: "quin:sync-app-settings",
  /** Renderer → Main：快捷键设置页录制态开关；true = main 暂时摘除可配置菜单 accelerator */
  SetShortcutRecordingActive: "quin:set-shortcut-recording-active",
  /** Main → Renderer：聚焦到指定 workspace 路径的 tab */
  FocusTab: "quin:focus-tab",
  /** Main → Renderer：菜单触发新建 tab */
  NewTab: "quin:new-tab",
  /** Main → Renderer：菜单或快捷键请求关闭当前上下文 */
  CloseActiveContextRequest: "quin:close-active-context-request",
  /** Main → Renderer：内置 webview 请求打开新的浏览器 tab */
  OpenBrowserUrl: "quin:open-browser-url",
  /** Main → Renderer：内置浏览器网页权限/屏幕共享源/设备选择弹窗请求 */
  EmbeddedBrowserPermissionPrompt: "quin:embedded-browser-permission-prompt",
  /** Renderer → Main：用户对内置浏览器权限弹窗的决策回传 */
  EmbeddedBrowserPermissionResolve: "quin:embedded-browser-permission-resolve",
  /** Main → Renderer：agent 首次 browser 命令建好受控 view，通知 renderer 自动开 browser-use tab */
  BrowserViewReady: "quin:browser-view-ready",
  /** Main → Renderer：agent 正在操作某个 browser-use tab，renderer 临时显示状态图标 */
  BrowserViewOperation: "quin:browser-view-operation",
  /** Main → Renderer：browser visibility capability 显示/隐藏 IAB 右侧面板 */
  BrowserViewVisibility: "quin:browser-view-visibility",
  /** Main → Renderer：Agent 设置/重置目标 tab viewport */
  BrowserViewViewportChanged: "quin:browser-view-viewport-changed",
  /** Main → Renderer：截图前请求 owner renderer 准备后台 guest 合成表面。 */
  BrowserViewScreenshotSurfacePrepare: "quin:browser-view-screenshot-surface-prepare",
  /** Renderer → Main：目标 guest 连续两个 animation frame 的 viewport 已稳定。 */
  BrowserViewScreenshotSurfaceReady: "quin:browser-view-screenshot-surface-ready",
  /** Main → Renderer：截图结束或准备失败，释放临时后台合成层。 */
  BrowserViewScreenshotSurfaceRelease: "quin:browser-view-screenshot-surface-release",
  /** Main → Renderer：agent close 命令 detach 受控 guest 后，通知 renderer 卸载对应 tab */
  BrowserViewCloseTab: "quin:browser-view-close-tab",
  /** 可信宿主导航自己承载的 guest；main 负责本地 HTML 的目录授权与签名。 */
  BrowserViewLoadUrl: "quin:browser-view-load-url",
  /** 宿主的特权动作（外部打开、设计写回）用页面地址换 main 验签还原的源 HTML 地址。 */
  BrowserPreviewSourceUrl: "quin:browser-preview-source-url",
  /** Renderer → Main：本地语音引擎状态。 */
  VoiceEngineStatus: "quin:voice-engine-status",
  /** Renderer → Main：下载引擎与模型（进度经 VoiceEngineProgress 广播）。 */
  VoiceEngineDownload: "quin:voice-engine-download",
  /** Renderer → Main：只补下载声纹模型 CAM++（老用户升级后缺模型时用）。 */
  VoiceEngineEnsureSpeakerModel: "quin:voice-engine-ensure-speaker-model",
  /** Renderer → Main：删除已下载的引擎与模型。 */
  VoiceEngineRemove: "quin:voice-engine-remove",
  /** Renderer → Main：16 kHz 单声道 PCM 本地识别。 */
  VoiceEngineTranscribe: "quin:voice-engine-transcribe",
  /** Main → Renderer：下载进度。 */
  VoiceEngineProgress: "quin:voice-engine-progress",
  /** Renderer → Main：远程 ASR「测试连接」（发一段短探测音频并测延迟）。 */
  VoiceRemoteAsrTest: "quin:voice-remote-asr-test",
  /** Renderer → Main：会议列表（可带搜索词）。 */
  MeetingList: "quin:meeting-list",
  /** Renderer → Main：会议详情（会议 + 片段 + 纪要 + 待办）。 */
  MeetingDetail: "quin:meeting-detail",
  /** Renderer → Main：新建会议并开始采集；返回会议记录。 */
  MeetingStart: "quin:meeting-start",
  /** Renderer → Main：切换会议状态（暂停 / 恢复 / 结束）。 */
  MeetingSetStatus: "quin:meeting-set-status",
  /** Renderer → Main：重命名会议。 */
  MeetingRename: "quin:meeting-rename",
  MeetingListGroups: "quin:meeting-list-groups",
  MeetingCreateGroup: "quin:meeting-create-group",
  MeetingUpdate: "quin:meeting-update",
  /** Renderer → Main：删除会议（含片段/纪要/待办）。 */
  MeetingDelete: "quin:meeting-delete",
  /** Renderer → Main：喂入一路 16 kHz 单声道 PCM（local = 麦克风，remote = 系统回放）。 */
  MeetingFeedAudio: "quin:meeting-feed-audio",
  /** Renderer → Main：保存纪要正文（P3）。 */
  MeetingSaveSummary: "quin:meeting-save-summary",
  /** Renderer → Main：用当前模型生成纪要（P3）。 */
  MeetingGenerateSummary: "quin:meeting-generate-summary",
  /** Renderer → Main：保存待办列表（P3）。 */
  MeetingSaveTodos: "quin:meeting-save-todos",
  /** Renderer → Main：导出一场会议（markdown / html-doc / pdf）。 */
  MeetingExport: "quin:meeting-export",
  /** Renderer → Main：会议助手设置快照（检测开关、白名单、保留策略等）。 */
  MeetingSettings: "quin:meeting-settings",
  /** Renderer → Main：更新会议助手设置。 */
  MeetingUpdateSettings: "quin:meeting-update-settings",
  /** Main → Renderer：采集实时事件（状态 / 新片段 / 错误）。 */
  MeetingEvent: "quin:meeting-event",
  /** Main → Renderer：检测到会议应用正在占用麦克风（只提示，绝不自动录）。 */
  MeetingDetected: "quin:meeting-detected",
  /** Renderer → Main：说话人改名（空串 = 清除手填名）。 */
  MeetingSpeakerRename: "quin:meeting-speaker-rename",
  /** Renderer → Main：手动合并两个说话人。 */
  MeetingSpeakerMerge: "quin:meeting-speaker-merge",
  /** Renderer → Main：改派片段说话人（null = 清空）。 */
  MeetingSpeakerAssignSegment: "quin:meeting-speaker-assign-segment",
  /** Renderer → Main：撤销最近一条说话人/逐字稿操作。 */
  MeetingSpeakerUndo: "quin:meeting-speaker-undo",
  /** Renderer → Main：保存说话人猜名。 */
  MeetingSpeakerSaveGuess: "quin:meeting-speaker-save-guess",
  /** Renderer → Main：否决说话人猜名。 */
  MeetingSpeakerRejectGuess: "quin:meeting-speaker-reject-guess",
  /** Renderer → Main：把说话人声纹登记进跨会议声纹库。 */
  MeetingSpeakerRegisterVoice: "quin:meeting-speaker-register-voice",
  /** Renderer → Main：采用声纹库建议匹配。 */
  MeetingSpeakerUseSuggestion: "quin:meeting-speaker-use-suggestion",
  /** Renderer → Main：声纹库列表。 */
  MeetingVoiceLibraryList: "quin:meeting-voice-library-list",
  /** Renderer → Main：声纹库改名。 */
  MeetingVoiceLibraryRename: "quin:meeting-voice-library-rename",
  /** Renderer → Main：删除声纹库条目。 */
  MeetingVoiceLibraryRemove: "quin:meeting-voice-library-remove",
  /** Renderer → Main：编辑逐字稿片段文本。 */
  MeetingSegmentEdit: "quin:meeting-segment-edit",
  /** Renderer → Main：删除逐字稿片段。 */
  MeetingSegmentRemove: "quin:meeting-segment-remove",
  /** Renderer → Main：取消即将触发的自动结束。 */
  MeetingAutoEndCancel: "quin:meeting-auto-end-cancel",
  /** Main → Renderer：guest 内导航是下载响应（不会提交页面），用于区分网络失败与下载。 */
  BrowserViewDownloadStarted: "quin:browser-view-download-started",
  /** Main → Renderer：预算淘汰时卸载 guest，但保留 logical tab shell。 */
  BrowserViewSuspend: "quin:browser-view-suspend",
  /** Main → Renderer：为 suspended shell 重新挂载 guest。 */
  BrowserViewRestore: "quin:browser-view-restore",
  /** Main → Renderer：菜单触发新建任务 */
  NewTask: "quin:new-task",
  /** Main → Renderer：菜单触发打开工作区 */
  OpenWorkspace: "quin:open-workspace",
  /** Main → Renderer：deep link 直接打开指定本地工作区目录 */
  OpenWorkspacePath: "quin:open-workspace-path",
  /** Main → Renderer：系统「用 Quin 打开」的文件，放进当前会话输入框作为附件 */
  OpenAttachmentPaths: "quin:open-attachment-paths",
  /** Main → Renderer：打开内置反馈对话框 */
  OpenFeedbackDialog: "quin:open-feedback-dialog",
  /** Main → Renderer：打开我的工单面板 */
  OpenTicketsPanel: "quin:open-tickets-panel",
  /** Main → Renderer：打开设置页并定位到指定分区（当前用于桌宠菜单的「设置…」） */
  OpenSettingsSection: "quin:open-settings-section",
  /** Main → Renderer：窗口全屏状态变化 */
  WindowFullscreenChanged: "quin:window-fullscreen-changed",
  /** Renderer → Main：读取窗口最大化状态与系统原生圆角能力 */
  GetDesktopWindowChromeState: "quin:get-desktop-window-chrome-state",
  /** Main → Renderer：窗口最大化状态与系统原生圆角能力变化 */
  DesktopWindowChromeStateChanged: "quin:desktop-window-chrome-state-changed",
  /** Main → Renderer：原生窗口控制区安全边距变化 */
  WindowControlsOverlayChanged: "quin:window-controls-overlay-changed",
  /** Preload → Main：preload 已同步读到当前窗口控制区安全边距 */
  WindowControlsOverlayReady: "quin:window-controls-overlay-ready",
  /** 获取资源管理器快照（CPU / 内存，按基础服务、内置插件、社区插件归类） */
  GetResourceUsageSnapshot: "quin:get-resource-usage-snapshot",
  SetResourceUsageSamplingActive: "quin:set-resource-usage-sampling-active",
  GetNetworkCaptureSnapshot: "quin:get-network-capture-snapshot",
  ClearNetworkCapture: "quin:clear-network-capture",
  /** 打开资源管理器窗口（其他窗口触发） */
  OpenResourceManager: "quin:open-resource-manager",
  /** 资源管理器「存储」tab：开始扫描本机 .quin 占用（main 持有 StorageService，Worker 线程遍历） */
  StorageStartScan: "quin:storage-start-scan",
  /** 资源管理器「存储」tab：取消扫描 */
  StorageCancelScan: "quin:storage-cancel-scan",
  /** 资源管理器「存储」tab：读取最近一次快照 */
  StorageGetSnapshot: "quin:storage-get-snapshot",
  /** 资源管理器「存储」tab：按类别清理 */
  StorageClean: "quin:storage-clean",
  /** 资源管理器「存储」tab：在系统文件管理器中定位数据根内的路径 */
  StorageRevealPath: "quin:storage-reveal-path",
  /** Main → 资源管理器 renderer：扫描进度快照推送 */
  StorageScanProgress: "quin:storage-scan-progress",
  /** Renderer → Main：打开外部 URL（用于 OAuth 跳转浏览器） */
  OpenExternal: "quin:open-external",
  /** Renderer → Main：查询当前语言下是否存在可用的用户社群入口 */
  CanOpenCommunity: "quin:can-open-community",
  /** Renderer → Main：在系统文件管理器中打开路径 */
  OpenInFileManager: "quin:open-in-file-manager",
  /** Renderer → Main：使用系统默认应用打开本地文件 */
  OpenExternalFile: "quin:open-external-file",
  /** Renderer → Main：打开 Quin Computer Use 权限引导 */
  OpenCuaPermissionOnboarding: "quin:open-cua-permission-onboarding",
  /** Renderer → Main：取消当前 renderer 发起的一次权限引导 participant */
  CancelCuaPermissionOnboarding: "quin:cancel-cua-permission-onboarding",
  /**
   * Renderer → Main：预热并缓存已验证的 Helper 路径 + bundle 指纹。
   * 必须在拖拽浮窗挂载时调用 —— dragstart 链路里不允许任何异步 I/O。
   */
  PrepareCuaHelperPermissionDrag: "quin:prepare-cua-helper-permission-drag",
  /** Renderer → Main：把已验证的 Helper.app 同步拖出到 macOS 权限列表 */
  StartCuaHelperPermissionDrag: "quin:start-cua-helper-permission-drag",
  /**
   * Renderer → Main：拖拽手势结束。
   * 拖完授权即完成，浮窗该让位（用户此时要看设置页和系统的重启提示）。必须等 dragend 而不是
   * 在 dragstart 里就收窗：startDrag 只是把 drag session 交给 OS，非阻塞，drag source
   * 立刻消失可能打断正在进行的拖拽。
   */
  NotifyCuaHelperPermissionDragEnded: "quin:notify-cua-helper-permission-drag-ended",
  /** Renderer → Main：上报 OAuth state 用于 deep link 路由 */
  OAuthRegisterState: "quin:oauth-register-state",
  /** Main → Renderer：转发 deep link URL */
  OAuthCallback: "quin:oauth-callback",
  /** Main → Renderer：转发支付 deep link URL */
  PaymentCallback: "quin:payment-callback",
  /** Main → Renderer：外部分享页请求导入 share code。 */
  ShareImport: "quin:share-import",
  /** Renderer → Main：发送一帧协同数据（FR-5）。桌面端由主进程当进程内房间 hub。 */
  CollabSend: "quin:collab-send",
  /** Main → Renderer：转发协同帧（别的窗口的更新/服务端回应）。 */
  CollabFrame: "quin:collab-frame",
  /** Renderer → Main：OAuth 回调已处理完成，可继续后置启动流程 */
  OAuthCallbackHandled: "quin:oauth-callback-handled",
  /** Renderer → Main：renderer 已就绪，可接收缓存的 deep link */
  RendererReady: "quin:renderer-ready",
  /** Renderer → Main：读取 Renderer 用户操作 Trace 灰度配置。 */
  GetRendererActionTraceConfig: "quin:get-renderer-action-trace-config",
  /** Main → Renderer：Renderer 用户操作 Trace 灰度配置变化。 */
  RendererActionTraceConfigChanged: "quin:renderer-action-trace-config-changed",
  /** Renderer → Main：发送已结束的 ui_action batch。 */
  ReportRendererActionTraceBatch: "quin:report-renderer-action-trace-batch",
  /** Renderer → Main：触发任务完成/失败的系统通知 */
  ShowTaskNotification: "quin:show-task-notification",
  /** Main → Preload：通知 renderer 播放任务通知提示音 */
  TaskNotificationSound: "quin:task-notification-sound",
  /** Main → Preload：用户点击了系统通知，携带 taskId 让 renderer 跳转到对应任务 */
  TaskNotificationClick: "quin:task-notification-click",
  /** Renderer → Main：导出日志（打包 ~/.quin/v2 及外部 agent 日志为 zip 并在 Finder 中显示） */
  ExportLogs: "quin:export-logs",
  /** Renderer → Main：截取当前窗口作为反馈附件 */
  CaptureWindowScreenshot: "quin:capture-window-screenshot",
  /**
   * Renderer → Main：`<webview>` guest dom-ready 后上报 webContentsId，
   * main 用 BrowserGuestManager attach 该 guest（fire-and-forget）。CDP-on-guest pivot。
   */
  BrowserViewAttachGuest: "quin:browser-view-attach-guest",
  /** Renderer → Main：重建 `<webview>` 前主动断开旧 guest 的 CDP。 */
  BrowserViewDetachGuest: "quin:browser-view-detach-guest",
  /** Renderer → Main：用户显式关闭 Browser tab。 */
  BrowserViewCloseTabFromRenderer: "quin:browser-view-close-tab-from-renderer",
  /** Renderer → Main：上报 Browser tab residency/display facts。 */
  BrowserViewReportResidency: "quin:browser-view-report-residency",
  /** Renderer → Main：指定 generation 的 guest 已卸载。 */
  BrowserViewSuspendReady: "quin:browser-view-suspend-ready",
  /** Renderer → Main：用户访问 suspended tab，请求恢复。 */
  BrowserViewEnsureResident: "quin:browser-view-ensure-resident",
  /** Renderer → Main：读取 workspace/task 的持久化 logical shells。 */
  BrowserViewRestoreTabs: "quin:browser-view-restore-tabs",
  /** Renderer → Main：自由尺寸拖拽/开关回写目标 guest viewport */
  BrowserViewUpdateViewport: "quin:browser-view-update-viewport",
  /** Embedded Browser preload → Main：在网页原生 Dialog 创建前同步请求可信系统框。 */
  EmbeddedBrowserJavaScriptDialog: "quin:embedded-browser-javascript-dialog",
  /** Renderer → Main：把自动发现的本机 Chrome Profile 数据一次性导入内置浏览器分区。 */
  ImportChromeBrowserData: "quin:import-chrome-browser-data",
  /** Renderer → Main：清理内置浏览器缓存或全部站点数据。 */
  ClearEmbeddedBrowserData: "quin:clear-embedded-browser-data",
  /** Renderer → Main：读取浏览器扩展连接器状态（设置页「浏览器控制 → 默认浏览器」）。 */
  GetChromeExtensionBridgeStatus: "quin:get-chrome-extension-bridge-status",
  /** Main → Renderer：Chrome 扩展连接或断开后推送最新状态。 */
  ChromeExtensionBridgeStatusChanged: "quin:chrome-extension-bridge-status-changed",
  /** Renderer → Main：同步随包扩展到稳定目录并在文件管理器中打开。 */
  OpenChromeExtensionDirectory: "quin:open-chrome-extension-directory",
  /** Renderer → Main：打开所选浏览器的扩展页；macOS 直接打开，其他平台复制地址。 */
  OpenBrowserExtensionsPage: "quin:open-browser-extensions-page",
  /** Renderer → Main：读取内置浏览器站点权限记录（设置页「网站权限」） */
  GetEmbeddedBrowserSitePermissions: "quin:get-embedded-browser-site-permissions",
  /** Renderer → Main：修改/删除单条站点权限（state="ask" 表示删除） */
  SetEmbeddedBrowserSitePermission: "quin:set-embedded-browser-site-permission",
  /** Renderer → Main：清空全部站点权限记录 */
  ClearEmbeddedBrowserSitePermissions: "quin:clear-embedded-browser-site-permissions",
  /** Renderer → Main：重置单个站点的全部权限记录（站点权限设置标签页「重置」） */
  ResetEmbeddedBrowserSitePermission: "quin:reset-embedded-browser-site-permission",
  /** Main → Renderer：通知有新版本已下载完毕，可以重启安装 */
  UpdateReady: "quin:update-ready",
  /** Main → Renderer：用户手动点击"检查更新"后的结果反馈（toast 用） */
  UpdateCheckResult: "quin:update-check-result",
  /** Main → Renderer：自动更新持续状态变化（菜单 UI 用） */
  UpdateStateChanged: "quin:update-state-changed",
  /** Renderer → Main：主动获取当前自动更新状态（菜单打开时补偿事件丢失） */
  GetUpdateState: "quin:get-update-state",
  /** Renderer → Main：开始下载当前已发现的自动更新 */
  DownloadUpdate: "quin:download-update",
  /** Renderer → Main：取消当前正在下载的自动更新 */
  CancelUpdateDownload: "quin:cancel-update-download",
  /** Renderer → Main：打开独立自动更新窗口 */
  OpenUpdateStatusWindow: "quin:open-update-status-window",
  /** Renderer → Main：读取自动更新偏好 */
  GetAutoUpdatePreferences: "quin:get-auto-update-preferences",
  /** Renderer → Main：写入“自动下载并安装更新”偏好 */
  SetAutoDownloadAndInstallUpdates: "quin:set-auto-download-and-install-updates",
  /** Renderer → Main：查询桌面端正在运行的会话数量 */
  GetDesktopSessionActivity: "quin:get-desktop-session-activity",
  /** Renderer → Main：读取当前窗口页面缩放档位 */
  GetDesktopZoomLevel: "quin:get-desktop-zoom-level",
  /** Main → Renderer：当前窗口页面缩放档位变化 */
  DesktopZoomLevelChanged: "quin:desktop-zoom-level-changed",
  /** Renderer → Main：读取开发态 stdio tap proxy 开关状态 */
  GetQuinStdioTapDevState: "quin:get-quin-stdio-tap-dev-state",
  /** Main → Renderer：本地 setting.json 已由 main 进程更新 */
  SettingsChanged: "quin:settings-changed",
  /** Main → Renderer：应用语言已切换 */
  ApplicationLocaleChanged: "quin:application-locale-changed",
  /** Renderer → Main：读取宿主系统语言 */
  GetSystemLocale: "quin:get-system-locale",
  /** Main → Renderer：更新安装后的版本说明 */
  PostUpdateReleaseNotes: "quin:post-update-release-notes",
  /** Renderer → Main：确认版本说明已读 */
  AcknowledgePostUpdateReleaseNotes: "quin:ack-post-update-release-notes",
  /** Renderer → Main：跳过当前已发现的自动更新版本 */
  SkipUpdateVersion: "quin:skip-update-version",
  /** Renderer → Main：用户确认重启安装更新 */
  QuitAndInstallUpdate: "quin:quit-and-install-update",
  /** Renderer → Main：获取系统中已安装的编辑器/终端列表（含图标） */
  GetInstalledEditors: "quin:get-installed-editors",
  /** Renderer → Main：列出可打开某文件的系统应用（含图标） */
  GetFileApplications: "quin:get-file-applications",
  /** Renderer → Main：用指定系统应用打开文件/定位文件 */
  OpenFileWithApplication: "quin:open-file-with-application",
  /** Renderer → Main：按 bundle id 获取系统应用图标 */
  GetApplicationIcon: "quin:get-application-icon",
  /** Renderer → Main：用指定编辑器打开路径 */
  OpenInEditor: "quin:open-in-editor",
  CaptureBrowserGuestPage: "quin:capture-browser-guest-page",
  /** Renderer → Main：执行桌面窗口级命令 */
  ExecuteDesktopCommand: "quin:execute-desktop-command",
  /** Renderer → Main：同步应用菜单语言，用于重建原生菜单 */
  SetApplicationLocale: "quin:set-application-locale",
  /** Renderer → Main：保存 Agent 回复语言（空串清除）；Main 写盘后推送给各窗口 Host */
  SetReplyLanguage: "quin:set-reply-language",
  /** Renderer → Main：同步标题栏亮暗色，用于原生窗口控制按钮配色 */
  SetTitleBarTheme: "quin:set-title-bar-theme",
  /** Renderer → Main：迁移旧版 Common MCP 配置 */
  MigrateLegacyCommonMcp: "quin:migrate-legacy-common-mcp",
  /** Renderer → Main：获取当前设备的稳定标识符（deviceMid） */
  GetDeviceId: "quin:get-device-id",
  /**
   * Renderer → Main：注册 / 注销语音全局热键（FR-14.14 ③）。accelerator 缺省或空串 = 注销。
   * 返回值如实区分 registered / unavailable（被系统或别的应用占用）/ invalid。
   */
  SetVoiceGlobalHotkey: "quin:set-voice-global-hotkey",
  /** Renderer → Main：查询当前全局热键注册状态（不改变注册，用于对账）。 */
  GetVoiceGlobalHotkey: "quin:get-voice-global-hotkey",
  /** Main → Renderer：全局热键被按下（应用未聚焦时同样到达持有注册的那一个窗口）。 */
  VoiceHotkeyTriggered: "quin:voice-hotkey-triggered",
  /** Renderer → Main：执行一条预装工具管理命令（准备/取消/删除/同步入口/开关）。 */
  ExecutePreinstalledToolsCommand: "quin:preinstalled-tools:command",
  /** Renderer → Main：读取预装工具完整状态快照。 */
  GetPreinstalledToolsState: "quin:preinstalled-tools:get-state",
  /** Main → Renderer：预装工具状态快照推送。 */
  PreinstalledToolsState: "quin:preinstalled-tools:state",
  // ---- 桌面启动器（Launcher） ----
  /** 启动器渲染层 → Main：首帧就绪（Main 可开始投递 summon/relocate）。 */
  LauncherRendererReady: "quin:launcher-renderer-ready",
  /** 启动器渲染层 → Main：请求隐藏窗口（退出动画完成）。 */
  LauncherHide: "quin:launcher-hide",
  /** 启动器渲染层 → Main：完成 relocate 后回报。 */
  LauncherRelocateReady: "quin:launcher-relocate-ready",
  /** 启动器渲染层 → Main：读取当前状态（快捷键、平台、能力、设置摘要）。 */
  LauncherGetState: "quin:launcher-get-state",
  /** 启动器渲染层 → Main：提交任务（经 Host 正式入列任务列表）。 */
  LauncherSubmitTask: "quin:launcher-submit-task",
  /** 启动器渲染层 → Main：听写转写（复用 Quin Work 语音体系）。 */
  LauncherTranscribeVoice: "quin:launcher-transcribe-voice",
  /** 启动器渲染层 → Main：查询当前工作区可用的斜杠命令（经 Host 订阅工作区事件）。 */
  LauncherListSlashCommands: "quin:launcher-list-slash-commands",
  /** 启动器渲染层 → Main：打开并跳转到指定任务。 */
  LauncherOpenTask: "quin:launcher-open-task",
  /** Main → 启动器渲染层：展示并定位胶囊。 */
  LauncherSummon: "quin:launcher-summon",
  /** Main → 启动器渲染层：即将隐藏（播退出动画）。 */
  LauncherWillHide: "quin:launcher-will-hide",
  /** Main → 启动器渲染层：显示器变化后重新定位。 */
  LauncherRelocate: "quin:launcher-relocate",
  /** Main → 启动器渲染层：从 mini 态恢复完整编辑态。 */
  LauncherResummon: "quin:launcher-resummon",
  /** Main → 启动器渲染层：显示一条 Toast。 */
  LauncherToast: "quin:launcher-toast",
  /** Main → 启动器渲染层：听写开始 / 停止（长按热键触发）。 */
  LauncherDictation: "quin:launcher-dictation",
  /** 启动器渲染层 → Main：首次引导卡已展示（写入设置只展示一次）。 */
  LauncherOnboardingSeen: "quin:launcher-onboarding-seen",
  /** Main → 启动器渲染层：外部附加附件（独立截图「回到启动器」）。 */
  LauncherAttach: "quin:launcher-attach",
  /** Main → 主窗工作区：主窗聚焦时把启动器热键 down/up 转发给工作区。 */
  LauncherHotkeyForwarded: "quin:launcher-hotkey-forwarded",
  /** Renderer → Main：读取启动器热键的真实注册状态（设置页提示未授权/失败）。 */
  GetLauncherHotkeyStatus: "quin:get-launcher-hotkey-status",
  /** Renderer → Main：强制重新注册启动器热键（授权后或「重新检测」按钮）。 */
  RetryLauncherHotkey: "quin:retry-launcher-hotkey",
  /** Renderer → Main：打开 macOS「辅助功能」系统设置页。 */
  OpenLauncherAccessibilitySettings: "quin:open-launcher-accessibility-settings",
  /** Main → Renderer：启动器热键状态变化（授权后自动恢复等）。 */
  LauncherHotkeyStatusChanged: "quin:launcher-hotkey-status-changed",
  // ---- 截图（Screenshot） ----
  ScreenshotRendererReady: "quin:screenshot-renderer-ready",
  /** Main → 截图渲染层：开始一次截图（启动器入口或独立入口）。 */
  ScreenshotCaptureStart: "quin:screenshot-capture-start",
  /** 截图渲染层 → Main：请求冻结帧。 */
  ScreenshotCaptureFreeze: "quin:screenshot-capture-freeze",
  /** Main → 截图渲染层：冻结帧结果。 */
  ScreenshotFreezeResult: "quin:screenshot-freeze-result",
  ScreenshotSave: "quin:screenshot-save",
  ScreenshotDownload: "quin:screenshot-download",
  ScreenshotPin: "quin:screenshot-pin",
  /** 贴图窗口 → Main：滚轮缩放 / 不透明度 / 点击穿透 / 右键菜单等动作。 */
  ScreenshotPinAction: "quin:screenshot-pin-action",
  /** 贴图管理窗口 → Main：列出当前打开的贴图。 */
  ScreenshotPinManagerList: "quin:screenshot-pin-manager-list",
  /** 贴图管理窗口 → Main：批量复制/保存/关闭/排序贴图。 */
  ScreenshotPinManagerAction: "quin:screenshot-pin-manager-action",
  /** Main → 贴图窗口：更新不透明度等命令。 */
  ScreenshotPinCommand: "quin:screenshot-pin-command",
  ScreenshotOcr: "quin:screenshot-ocr",
  ScreenshotCancel: "quin:screenshot-cancel",
  /** 区域录制选区渲染层 → Main：已框选录制区域（主进程回传给录屏服务）。 */
  ScreenshotRegionSelected: "quin:screenshot-region-selected",
  ScreenshotScrollStart: "quin:screenshot-scroll-start",
  /** 截图渲染层 → Main：停止正在进行的滚动截图。 */
  ScreenshotScrollStop: "quin:screenshot-scroll-stop",
  ScreenshotScrollState: "quin:screenshot-scroll-state",
  /** Main → 截图渲染层：滚动截图的一帧（选区 PNG + 新增行数）。 */
  ScreenshotScrollFrame: "quin:screenshot-scroll-frame",
  ScreenshotHistoryList: "quin:screenshot-history-list",
  /** 截图渲染层 → Main：把历史记录中的图片重新贴到屏幕。 */
  ScreenshotHistoryPin: "quin:screenshot-history-pin",
  /** 截图渲染层 → Main：删除一条截图历史记录（只删索引，不删已保存文件）。 */
  ScreenshotHistoryDelete: "quin:screenshot-history-delete",
  /** 独立截图渲染层 → Main：独立截图首次引导已展示（写入 screenshotOnboardingSeen）。 */
  ScreenshotOnboardingSeen: "quin:screenshot-onboarding-seen",
  /** 独立截图渲染层 → Main：「复制并回到启动器」：携带选区 PNG 唤起启动器并回填附件。 */
  ScreenshotOpenLauncher: "quin:screenshot-open-launcher",
  // ---- 录屏（Recording） ----
  RecordingRendererReady: "quin:recording-renderer-ready",
  RecordingCommand: "quin:recording-command",
  RecordingState: "quin:recording-state",
  RecordingStop: "quin:recording-stop",
} as const;

export type PlatformChannelName = (typeof PlatformChannels)[keyof typeof PlatformChannels];

export { DesktopPetChannels } from "./desktop-pet.js";

// ============================================================================
// 内置 WebView 频道 —— 固定 guest preload ↔ embedder renderer
// ============================================================================

/** Electron `<webview>` 的 `sendToHost` / `ipc-message` 频道，不经过 main process。 */
export const EmbeddedBrowserWebviewChannels = {
  /** Guest 无法继续消费某方向的滚动时，把二维 delta 转交自由尺寸画布。 */
  WheelBoundary: "quin:embedded-browser-wheel-boundary",
  /**
   * 设计运行时的页面事件（docs/browser-use/2026-11-03-browser-design-mode-spec.md）：页面主世界
   * window.postMessage 带命名空间的信封，preload 校验后把 events 数组转给宿主。
   */
  DesignEvents: "quin:embedded-browser-design-events",
  /**
   * 页面上按下 Cmd/Ctrl + Z（Shift 为重做），且按键当下的目标不是可编辑元素：preload 隔离世界只认 isTrusted 的按键，
   * 页面脚本发不出这条，设计工具据此撤销 / 重做源码写回。
   */
  DesignUndoShortcut: "quin:embedded-browser-design-undo-shortcut",
} as const;

/** 设计运行时 postMessage 信封：`{ [messageKey]: 1, events: unknown[] }`；events 序列化后超过上限（UTF-8 字节）的消息 preload 直接丢弃。 */
export const EMBEDDED_BROWSER_DESIGN_BRIDGE = {
  messageKey: "__quinDesign",
  maxMessageBytes: 256 * 1024,
} as const;

export interface EmbeddedBrowserWheelBoundaryPayload {
  deltaX: number;
  deltaY: number;
}

// ============================================================================
// Coding Plan WebView 频道 —— 官网页 preload ↔ App renderer
// ============================================================================

/**
 * Electron `<webview>`（partition=persist:quin-coding-plan）的 `sendToHost` / `ipc-message` 频道。
 * 官网页通过 preload 注入的 window.quinBridge 调用，不经过 main process。
 */
export const CodingPlanWebviewChannels = {
  /** 官网页购买成功后通知 App 刷新 entitlements 并关闭 webview。 */
  PurchaseComplete: "quin:coding-plan-purchase-complete",
} as const;

/**
 * 插件 UI 沙箱 guest（partition=plugin-sandbox:<id>）的 main → guest preload 频道。
 * preload 只把 MessagePort 组经 window.postMessage 转交给受信 shell，不暴露任何 contextBridge API。
 */
export const PluginSandboxChannels = {
  /** main → guest：{ sandboxId, initId, names } + port1[]，shell 据此建立宿主端口 */
  Init: "quin:plugin-sandbox-init",
} as const;

/** 购买完成回传 payload。provider 与官网 CodingPlanProvider / auth-ready 事件 detail.provider 同构。 */
export interface CodingPlanPurchaseCompletePayload {
  provider: "zai" | "bigmodel";
  /** 客户端时间戳，用于 App 侧去重/日志，不参与判等。 */
  timestamp: number;
}

/**
 * 官网页 window.__quinLang__ 的取值，与 App IntlProvider 的 Locale 一致。
 * App locale 变化时通过 executeJavaScript 重写此变量并派发 lang-change 事件。
 */
export type CodingPlanWebviewLocale = "zh-CN" | "en-US";

/**
 * 官网页 lang-change 事件 detail。App 用 executeJavaScript 在 main world 派发
 * `quin-coding-plan-lang-change` CustomEvent，website 侧（quinBridge.onLangChange 或
 * 直接 window.addEventListener）订阅后切换 copy。
 */
export interface CodingPlanWebviewLangChangeDetail {
  locale: CodingPlanWebviewLocale;
}

// ============================================================================
// 内部传输频道 —— 框架级别的通信
// ============================================================================
/** 内部传输频道。用于 MessagePort 转发等框架级通信。 */
export const InternalChannels = {
  DatabaseStartupState: "quin:database-startup-state",
  DatabaseStartupControl: "quin:database-startup-control",
  /** main → renderer 转发 MessagePort（通过 webContents.postMessage） */
  ServicePort: "quin:service-port",
  /** main → renderer 转发窗口 Host 的 scoped MessagePort */
  ScopedServicePort: "quin:scoped-service-port",
  /** main → Renderer 转发 Source 配置专用 attachment 的 MessagePort */
  SourceSettingsServicePort: "quin:source-settings-service-port",
  /** renderer → main：scoped MessagePort 已注册，可安全切换 attachment */
  ScopedServicePortReady: "quin:scoped-service-port-ready",
  /** preload → renderer：主进程已确认系统通知展示，renderer 可播放提示音 */
  TaskNotificationSound: "quin:task-notification-sound",
  /** main → 宿主 renderer：插件 UI 沙箱的 MessagePort 组（port2[]），payload { sandboxId, initId, names } */
  PluginSandboxPorts: "quin:plugin-sandbox-ports",
} as const;

/** @deprecated `/ws` 已忽略该头；保留常量仅供旧客户端兼容。 */
export const QUIN_RPC_CLIENT_MODE_HEADER = "x-quin-rpc-client-mode";
/** desktop 先经受保护 HTTP endpoint 申请，再在 `/ws/host` 握手时一次性消费。 */
export const QUIN_RPC_HOST_CAPABILITY_HEADER = "x-quin-rpc-host-capability";

// ============================================================================
// 进程间消息类型 —— main ↔ host process 之间的 postMessage
// ============================================================================

/** main → host process 的初始化消息类型 */
export const HostMessageTypes = {
  DatabaseStartupControl: "database-startup-control",
  /** 初始化本地服务 */
  InitLocal: "init-local",
  /** main → window Host：在当前窗口建立一个远程 logical session */
  ConnectRemoteWorkspace: "connect-remote-workspace",
  /** main → window Host：取消尚未完成的远程连接 */
  CancelRemoteWorkspaceConnect: "cancel-remote-workspace-connect",
  /** main → window Host：为 logical session 绑定 canonical workspace 身份 */
  BindRemoteWorkspaceContext: "bind-remote-workspace-context",
  /** main → window Host：取消一次尚未完成的 workspace 绑定 */
  CancelRemoteWorkspaceBind: "cancel-remote-workspace-bind",
  /** main → window Host：释放一个远程 logical session */
  DisposeRemoteWorkspaceSession: "dispose-remote-workspace-session",
  /**
   * main → window Host：按项目/任务意图准备 workspace 目录与远端 scope。
   * Renderer 与手机只提交意图，目录分配与 admission 由窗口 Host 完成。
   */
  PrepareProjectWorkspace: "prepare-project-workspace",
  /** Main → 发起窗口的 Host：执行已准入的数据目录迁移。 */
  UpdateDataBaseDir: "update-data-base-dir",
  /** main → host：复用现有服务，对新的 RPC MessagePort 暴露服务 */
  AttachServicePort: "attach-service-port",
  /** main → host：精确释放一个 RPC MessagePort attachment */
  DetachServicePort: "detach-service-port",
  /** 窗口关闭，清理资源 */
  Dispose: "dispose",
  /** 广播消息中转 */
  Broadcast: "broadcast",
  /** main → host：跨窗口原子 claim 结果 */
  BroadcastClaimResult: "broadcast-claim-result",
  /** main → host：task realtime invalidation delivery */
  TaskRealtimeDeliver: "task-realtime-deliver",
  /** main → host：task run lease acquire result */
  TaskRunLeaseResult: "task-run-lease-result",
  /** main → host：deliver owner-only task command */
  TaskOwnerCommandDeliver: "task-owner-command-deliver",
  /** main → host：deliver owner command result to requester */
  TaskOwnerCommandResult: "task-owner-command-result",
  /** main → host：Bot 远端 workspace 重连结果 */
  BotRemoteWorkspaceReconnectResult: "bot-remote-workspace-reconnect-result",
  /** main → host：Bot 远端 workspace 连接状态查询结果 */
  BotRemoteWorkspaceConnectionStatusResult: "bot-remote-workspace-connection-status-result",
  /** main → host：Bot 远端 workspace runtime RPC 端口 */
  BotRemoteWorkspaceRuntimePort: "bot-remote-workspace-runtime-port",
  /** main → host：把 session message 投递到该 host 管理的目标 session */
  SessionMessageDeliver: "session-message-deliver",
  /** main → host：把 session message 投递结果回写到源 session */
  SessionMessageDeliveryResult: "session-message-delivery-result",
  /** main → host：反馈日志归档创建结果 */
  FeedbackLogArchiveResult: "feedback-log-archive-result",
  /** main → host：定时任务到点派发；会话内 cron 复用 targetTaskId，历史未绑定任务才建 session */
  CronRun: "cron-run",
  /** main → host：闲时任务派发；首跑 createTask 新建 session，续跑带 conversationId/sessionId resume */
  OffPeakRun: "off-peak-run",
  /** main → host：browser-use 命令执行结果（CDP 执行完回传，按 requestId 关联） */
  BrowserExecuteResult: "browser-execute-result",
  /** main → host：Chrome 扩展 backend 列表变化（完整快照，Host 用于 interaction/browserList） */
  BrowserExtensionBackendsChanged: "browser-extension-backends-changed",
  /** main → host：本地视频 canonical path 授权结果 */
  LocalMediaPreviewPathAuthorizeResult: "local-media-preview-path-authorize-result",
  /** main → host：凭据加解密结果（按 requestId 关联到 Host 侧桥上的一次等待） */
  CredentialCipherResult: "credential-cipher-result",
  /** main → host：插件 UI 沙箱登记结果（PluginSandboxRegisterResultPayload） */
  PluginSandboxRegisterResult: "plugin-sandbox-register-result",
  /** Main → Host：全局前台 Quin Work 窗口派生的 producer focus fact。 */
  CuaPipFocusChanged: "cua-pip-focus-changed",
  /** main → host：要求 Host 现读本地 Source，并同步指定 Remote Environment。 */
  ProviderProvisioningExecute: "provider-provisioning-execute",
  /** Host → Renderer：设备配置下发结果 */
  ProviderProvisioningLaneResult: "provider-provisioning-lane-result",
  /** main → host：资源管理器请求 Host 采样其后代进程（Agent / MCP / 终端）的 CPU 与内存 */
  ResourceUsageSnapshotRequest: "resource-usage-snapshot-request",
  ResourceUsageSnapshotCancel: "resource-usage-snapshot-cancel",
  NetworkCapture: "network-capture",
  /** main → host：Agent 回复语言变化（Host 内存持有，应答 CLI 的 session/readReplyLanguage） */
  ReplyLanguageChanged: "reply-language-changed",
  /** main → host：启动器查询工作区斜杠命令（订阅 Agent 的 workspace_slash_commands_update） */
  LauncherListSlashCommands: "launcher-list-slash-commands",
  /** main → host：启动器提交任务（正式建会话 + 首条消息），按 requestId 回执 */
  LauncherSubmitTask: "launcher-submit-task",
  /** main → host：启动器听写转写（走 provider 的语音识别（ASR）能力） */
  LauncherTranscribeVoice: "launcher-transcribe-voice",
  /** main → host：查询语音识别（ASR provider）是否就绪 */
  LauncherTranscriptionReady: "launcher-transcription-ready",
  /** main → host：OCR 远程模式（用户配置的视觉多模态模型） */
  ScreenshotOcrRemote: "screenshot-ocr-remote",
} as const;

/** host process → main process 的反馈消息类型 */
export const HostResponseTypes = {
  DatabaseStartupState: "database-startup-state",
  /** window Host → main：按 requestId 上报远程连接过程日志 */
  RemoteWorkspaceConnectionLog: "remote-workspace-connection-log",
  /** window Host → main：远程 logical session 已建立 */
  RemoteWorkspaceConnected: "remote-workspace-connected",
  /** window Host → main：远程 logical session 建立失败 */
  RemoteWorkspaceConnectFailed: "remote-workspace-connect-failed",
  /** window Host → main：已连接的远程 logical session 关闭 */
  RemoteWorkspaceClosed: "remote-workspace-closed",
  /** window Host → main：logical session 的 workspace 身份绑定完成（每个 requestId 恰好回一次） */
  RemoteWorkspaceContextBound: "remote-workspace-context-bound",
  /** window Host → main：workspace 身份绑定失败或被取消（每个 requestId 恰好回一次） */
  RemoteWorkspaceContextBindFailed: "remote-workspace-context-bind-failed",
  /** window Host → main：项目导航的目录/远端 scope 准备结果（按 requestId 关联） */
  ProjectWorkspacePrepared: "project-workspace-prepared",
  /** 发起窗口的 Host → Main：通知登记的迁移已完成或失败。 */
  DataBaseDirUpdateResult: "data-base-dir-update-result",
  /** host 进程日志上报 */
  Log: "log",
  /** host 内拉起新的 agent 子进程 */
  AgentProcessSpawned: "agent-process-spawned",
  /** host 内 agent runtime 首次通过模型执行门禁 */
  AgentProcessReady: "agent-process-ready",
  /** host 内的 agent 子进程退出 */
  AgentProcessExited: "agent-process-exited",
  /** host 内的 agent 子进程启动失败 */
  AgentProcessError: "agent-process-error",
  AgentProcessException: "agent-process-exception",
  /** host → main：host 进程自采的 CPU / RSS / heap 资源样本（本地诊断） */
  HostResourceSample: "host-resource-sample",
  /** host → main：手机远控的 Host 侧 RPC relay 已就绪（main 转交给 @quin/server 代理） */
  MobileRelayReady: "mobile-relay-ready",
  /** host → main：资源管理器采样结果（按 requestId 关联） */
  ResourceUsageSnapshotResult: "resource-usage-snapshot-result",
  NetworkCaptureBatch: "network-capture-batch",
  /** host 内当前正在执行 prompt 的 agent session 数量变化 */
  AgentRunningTaskCountChanged: "agent-running-task-count-changed",
  /** host 内阻止退出的事项变化（例如正在创建的 worktree） */
  QuitBlockersChanged: "quit-blockers-changed",
  /** host 内指定 workspace 当前仍未 terminal 的 task 数量变化 */
  WorkspaceRunningTaskCountChanged: "workspace-running-task-count-changed",
  /** host → main：Windows desktop-local CUA turn 的操作提示状态 */
  CuaOperationState: "cua-operation-state",
  /** host → main：workspace generation 已可安全 attach */
  RemoteWorkspaceAcquired: "remote-workspace-acquired",
  /** 广播消息 */
  Broadcast: "broadcast",
  /** host → main：申请跨窗口原子 claim */
  BroadcastClaimRequest: "broadcast-claim-request",
  /** host → main：把临时 claim reservation 提交为永久 claim */
  BroadcastClaimCommit: "broadcast-claim-commit",
  /** host → main：按 token 释放尚未提交的 claim reservation */
  BroadcastClaimRelease: "broadcast-claim-release",
  /** host → main：发布 task realtime invalidation */
  TaskRealtimePublish: "task-realtime-publish",
  /** host → main：发布 task stream mirror op */
  TaskStreamOpPublish: "task-stream-op-publish",
  /** host → main：申请 task run lease */
  TaskRunLeaseAcquire: "task-run-lease-acquire",
  /** host → main：释放 task run lease */
  TaskRunLeaseRelease: "task-run-lease-release",
  /** host → main：observer 请求 owner 执行 task command */
  TaskOwnerCommandRequest: "task-owner-command-request",
  /** host → main：owner 返回 task command result */
  TaskOwnerCommandResult: "task-owner-command-result",
  /** host → main：Bot 请求创建远端 workspace session */
  BotRemoteWorkspaceReconnectRequest: "bot-remote-workspace-reconnect-request",
  /** host → main：Bot 查询当前窗口是否已有远端 workspace session */
  BotRemoteWorkspaceConnectionStatusRequest: "bot-remote-workspace-connection-status-request",
  /** host → main：Bot 请求远端 workspace runtime RPC 端口 */
  BotRemoteWorkspaceRuntimePortRequest: "bot-remote-workspace-runtime-port-request",
  /** host → main：Agent 请求向另一个 session 发送消息 */
  SessionMessageSendRequested: "session-message-send-requested",
  /** host → main：声明一个 Quin Agent session 当前归属该 host */
  SessionRouteAnnounce: "session-route-announce",
  /** host → main：目标 host 完成本地 session message 投递 */
  SessionMessageDeliverResult: "session-message-deliver-result",
  /** host → main：请求 main 复用导出日志逻辑创建反馈日志归档 */
  FeedbackLogArchiveRequest: "feedback-log-archive-request",
  /** host → main：定时任务派发结果（成功回填 taskId/sessionId，失败带 transient/permanent） */
  CronRunResult: "cron-run-result",
  /** host → main：闲时任务派发结果（成功回填 conversationId/sessionId，失败带 transient/permanent） */
  OffPeakRunResult: "off-peak-run-result",
  /** host → main：manual run 已落库，请立即唤醒 scheduler 认领派发 */
  CronSchedulerWakeRequest: "cron-scheduler-wake-request",
  /** host → main：闲时任务翻 schedulable，请立即唤醒 scheduler 认领派发（与 cron 消息独立） */
  OffPeakSchedulerWakeRequest: "off-peak-scheduler-wake-request",
  /** host → main：执行一条 browser-use 命令（main 用 WebContentsView+CDP 执行，按 requestId 关联） */
  BrowserExecuteRequest: "browser-execute-request",
  /** host → main：请求授权 Agent 已精确校验的本地视频路径 */
  LocalMediaPreviewPathAuthorizeRequest: "local-media-preview-path-authorize-request",
  /** host → main：请求一次凭据加解密；系统主密钥留在 Main，不进载荷 */
  CredentialCipherRequest: "credential-cipher-request",
  /** host → main：登记已校验的插件 UI HTML 与 CSP，换取 sandbox 句柄（PluginSandboxRegisterRequestPayload） */
  PluginSandboxRegisterRequest: "plugin-sandbox-register-request",
  /** host → main：本地 Provisioning Source 成功持久化。 */
  ProviderProvisioningSourceChanged: "provider-provisioning-source-changed",
  /** host → main：一次 Remote Environment 同步执行完毕。 */
  ProviderProvisioningExecutionResult: "provider-provisioning-execution-result",
  /** Renderer → Host：设备配置下发请求 */
  ProviderProvisioningLaneRequest: "provider-provisioning-lane-request",
  /** host → main：启动器查询斜杠命令结果（按 requestId 关联） */
  LauncherListSlashCommandsResult: "launcher-list-slash-commands-result",
  /** host → main：启动器提交任务结果（按 requestId 关联） */
  LauncherSubmitTaskResult: "launcher-submit-task-result",
  /** host → main：启动器听写转写结果（按 requestId 关联） */
  LauncherTranscribeVoiceResult: "launcher-transcribe-voice-result",
  /** host → main：语音识别（ASR provider）就绪状态（按 requestId 关联） */
  LauncherTranscriptionReadyResult: "launcher-transcription-ready-result",
  /** host → main：OCR 远程模式结果（按 requestId 关联） */
  ScreenshotOcrRemoteResult: "screenshot-ocr-remote-result",
} as const;

// ============================================================================
// 平台频道类型映射 —— request/response 类型安全
// ============================================================================

/** 平台频道的请求/响应类型映射 */
export interface PlatformChannelMap {
  [PlatformChannels.SelectDirectory]: {
    request: void;
    response: string | null;
  };
  [PlatformChannels.UpdateDataBaseDir]: {
    request: string | undefined;
    response: void;
  };
  [PlatformChannels.SelectFile]: {
    request: void;
    response: string | null;
  };
  [PlatformChannels.SelectFiles]: {
    request: void;
    response: string[];
  };
  [PlatformChannels.CreateTempTextAttachment]: {
    request: CreateTempTextAttachmentRequest;
    response: CreateTempTextAttachmentResult;
  };
  [PlatformChannels.MaterializeWorkflowArtifactFile]: {
    request: MaterializeWorkflowArtifactFileRequest;
    response: MaterializeWorkflowArtifactFileResult;
  };
  [PlatformChannels.SaveFile]: {
    request: SaveFileRequest;
    response: SaveFileResult;
  };
  [PlatformChannels.PrintToPdf]: {
    request: void;
    response: PrintPageToPdfResult;
  };
  [PlatformChannels.RemoteConnectionLog]: {
    request: {
      label: string;
      requestId?: string;
      sessionId?: string;
      level: "info" | "warn" | "error";
      source: string;
      message: string;
      timestamp: string;
    };
    response: void;
  };
  [PlatformChannels.RemoteSessionClosed]: {
    request: RemoteSessionClosedEvent;
    response: void;
  };
  [PlatformChannels.BotRemoteWorkspaceReconnected]: {
    request: BotRemoteWorkspaceReconnectedEvent;
    response: void;
  };
  [PlatformChannels.MobilePairingStart]: {
    request: { workspacePath: string };
    response: MobilePairingStatus;
  };
  [PlatformChannels.MobilePairingStop]: {
    request: void;
    response: MobilePairingStatus;
  };
  [PlatformChannels.MobilePairingRefresh]: {
    request: { workspacePath: string };
    response: MobilePairingStatus;
  };
  [PlatformChannels.MobilePairingStatus]: {
    request: MobilePairingStatus;
    response: void;
  };
  [PlatformChannels.ExternalImportInspect]: {
    request: ExternalImportInspectRequest | undefined;
    response: ExternalImportInspectResult;
  };
  [PlatformChannels.ExternalImportScanSessions]: {
    request: ExternalImportScanSessionsRequest;
    response: ExternalImportScanSessionsResult;
  };
  [PlatformChannels.ExternalImportRun]: {
    request: ExternalImportRunRequest;
    response: ExternalImportRunResult;
  };
  [PlatformChannels.ExternalImportScanCategory]: {
    request: ExternalImportCategoryScanRequest;
    response: ExternalImportCategoryScanResult;
  };
  [PlatformChannels.ExternalImportCommitCategory]: {
    request: ExternalImportCategoryCommitRequest;
    response: ExternalImportCategoryCommitResult;
  };
  [PlatformChannels.WriteClipboardText]: {
    request: { text: string };
    response: { ok: boolean };
  };
  [PlatformChannels.AuthorizeSkinMedia]: {
    request: { path: string };
    response: { path: string };
  };
  [PlatformChannels.ActivateOrSetWorkspace]: {
    request: string;
    response: { activated: boolean };
  };
  [PlatformChannels.OpenWorkspacePath]: {
    request: string;
    response: void;
  };
  [PlatformChannels.OpenAttachmentPaths]: {
    request: string[];
    response: void;
  };
  [PlatformChannels.ConnectRemote]: {
    request: ConnectRemoteRequest;
    response: { success: boolean; error?: string; sessionId?: string };
  };
  [PlatformChannels.RequestSourceSettingsAttachment]: {
    request: { sourceServerId: string };
    response: { attachmentId: string };
  };
  [PlatformChannels.CancelPendingRemoteConnection]: {
    request: CancelPendingRemoteConnectionRequest;
    response: void;
  };
  [PlatformChannels.BindRemoteWorkspaceSessionContext]: {
    request: BindRemoteWorkspaceSessionContextRequest;
    response: void;
  };
  [PlatformChannels.StartWebRemoteControl]: {
    request: WebRemoteControlContext;
    response: WebRemoteControlStartOperationResult;
  };
  [PlatformChannels.ResetWebRemoteControlPairing]: {
    request: WebRemoteControlContext;
    response: WebRemoteControlStartOperationResult;
  };
  [PlatformChannels.StopWebRemoteControl]: {
    request: void;
    response: void;
  };
  [PlatformChannels.GetWebRemoteControlStatus]: {
    request: void;
    response: WebRemoteControlStatus;
  };
  [PlatformChannels.WebRemoteControlStatusChanged]: {
    request: WebRemoteControlStatus;
    response: void;
  };
  [PlatformChannels.DisposeRemoteSession]: {
    request: string;
    response: void;
  };
  [PlatformChannels.IsDockerAvailable]: {
    request: void;
    response: boolean;
  };
  [PlatformChannels.ListWSLDistros]: {
    request: void;
    response: WSLDistro[];
  };
  [PlatformChannels.ListDockerContainers]: {
    request: void;
    response: DockerContainerInfo[];
  };
  [PlatformChannels.ListSSHConfigAliases]: {
    request: void;
    response: SSHConfigAliasOption[];
  };
  [PlatformChannels.LoadMcpFromUserDirectory]: {
    request: LoadCliMcpFromUserDirectoryRequest;
    response: LoadCliMcpFromUserDirectoryResult;
  };
  [PlatformChannels.SaveMcpToUserDirectory]: {
    request: SaveCliMcpToUserDirectoryRequest;
    response: { success: boolean; error?: string };
  };
  [PlatformChannels.MigrateLegacyCommonMcp]: {
    request: MigrateLegacyCommonMcpRequest;
    response: MigrateLegacyCommonMcpResult;
  };
  [PlatformChannels.Log]: {
    request: { level: "info" | "warn" | "error"; args: unknown[] };
    response: void;
  };
  [PlatformChannels.SyncWebRemoteControlWorkspaces]: {
    request: WebRemoteControlWorkspaceTarget[];
    response: void;
  };
  [PlatformChannels.SyncWebRemoteControlTasks]: {
    request: WebRemoteControlTaskTarget[];
    response: void;
  };
  [PlatformChannels.WebRemoteControlReconnectWorkspace]: {
    request: WebRemoteControlReconnectWorkspaceRequest;
    response: WebRemoteControlReconnectWorkspaceResult;
  };
  [PlatformChannels.SyncWindowUnreadCount]: {
    request: number;
    response: void;
  };
  [PlatformChannels.SyncAppSettings]: {
    request: Partial<AppSettings>;
    response: void;
  };
  [PlatformChannels.GetResourceUsageSnapshot]: {
    request: void;
    response: ResourceUsageSnapshot;
  };
  [PlatformChannels.SetResourceUsageSamplingActive]: {
    request: boolean;
    response: void;
  };
  [PlatformChannels.StorageStartScan]: {
    request: void;
    response: { jobId: string };
  };
  [PlatformChannels.StorageCancelScan]: {
    request: string;
    response: void;
  };
  [PlatformChannels.StorageGetSnapshot]: {
    request: void;
    response: StorageUsageSnapshot | null;
  };
  [PlatformChannels.StorageClean]: {
    request: StorageCleanRequest;
    response: StorageCleanResult;
  };
  [PlatformChannels.StorageRevealPath]: {
    request: string;
    response: void;
  };
  [PlatformChannels.OpenExternal]: {
    request: string;
    response: void;
  };
  [PlatformChannels.OpenBrowserUrl]: {
    request: EmbeddedBrowserOpenUrlRequest;
    response: void;
  };
  [PlatformChannels.EmbeddedBrowserPermissionPrompt]: {
    request: EmbeddedBrowserPermissionPromptEvent;
    response: void;
  };
  [PlatformChannels.EmbeddedBrowserPermissionResolve]: {
    request: EmbeddedBrowserPermissionResolveRequest;
    response: void;
  };
  [PlatformChannels.GetEmbeddedBrowserSitePermissions]: {
    request: void;
    response: EmbeddedBrowserSitePermissionsSnapshot;
  };
  [PlatformChannels.SetEmbeddedBrowserSitePermission]: {
    request: EmbeddedBrowserSitePermissionUpdateRequest;
    response: EmbeddedBrowserSitePermissionsSnapshot;
  };
  [PlatformChannels.ClearEmbeddedBrowserSitePermissions]: {
    request: void;
    response: EmbeddedBrowserSitePermissionsSnapshot;
  };
  [PlatformChannels.ResetEmbeddedBrowserSitePermission]: {
    request: EmbeddedBrowserSitePermissionResetRequest;
    response: EmbeddedBrowserSitePermissionsSnapshot;
  };
  [PlatformChannels.BrowserViewReady]: {
    request: {
      workspaceKey: string;
      remoteSessionId?: string;
      sessionId: string;
      tabId: string;
      browserId: string;
      browserGeneration: number;
    };
    response: void;
  };
  [PlatformChannels.BrowserViewVisibility]: {
    request: {
      visible: boolean;
      workspaceKey: string;
      remoteSessionId: string | undefined;
      sessionId: string;
      tabId?: string;
      browserId: string;
      browserGeneration: number;
    };
    response: void;
  };
  [PlatformChannels.BrowserViewViewportChanged]: {
    request: BrowserViewViewportChangedPayload;
    response: void;
  };
  [PlatformChannels.BrowserViewScreenshotSurfacePrepare]: {
    request: BrowserViewScreenshotSurfacePreparePayload;
    response: void;
  };
  [PlatformChannels.BrowserViewScreenshotSurfaceReady]: {
    request: BrowserViewScreenshotSurfaceReadyPayload;
    response: void;
  };
  [PlatformChannels.BrowserViewScreenshotSurfaceRelease]: {
    request: BrowserViewScreenshotSurfaceReleasePayload;
    response: void;
  };
  [PlatformChannels.BrowserViewCloseTab]: {
    request: BrowserViewCloseTabNotification;
    response: void;
  };
  [PlatformChannels.BrowserViewSuspend]: {
    request: BrowserViewResidencyTransitionPayload;
    response: void;
  };
  [PlatformChannels.BrowserViewRestore]: {
    request: BrowserViewResidencyTransitionPayload;
    response: void;
  };
  [PlatformChannels.CanOpenCommunity]: {
    request: Locale;
    response: boolean;
  };
  [PlatformChannels.OpenInFileManager]: {
    request: string;
    response: { success: boolean; error?: string };
  };
  [PlatformChannels.OpenExternalFile]: {
    request: string;
    response: { success: boolean; error?: string };
  };
  [PlatformChannels.OpenCuaPermissionOnboarding]: {
    request: OpenCuaPermissionOnboardingOptions | undefined;
    response: CuaAccessibilitySettingsResult;
  };
  [PlatformChannels.PrepareCuaHelperPermissionDrag]: {
    request: undefined;
    response: PrepareCuaHelperPermissionDragResult;
  };
  // 单向 send（不是 invoke）：dragstart 必须同步发起，等不了 invoke 的往返。
  [PlatformChannels.StartCuaHelperPermissionDrag]: {
    request: undefined;
    response: void;
  };
  [PlatformChannels.NotifyCuaHelperPermissionDragEnded]: {
    request: undefined;
    response: void;
  };
  [PlatformChannels.CancelCuaPermissionOnboarding]: {
    request: { operationId: string };
    response: void;
  };
  [PlatformChannels.OAuthRegisterState]: {
    request: OAuthStateRegistration;
    response: void;
  };
  [PlatformChannels.OAuthCallback]: {
    request: string;
    response: void;
  };
  [PlatformChannels.PaymentCallback]: {
    request: string;
    response: void;
  };
  [PlatformChannels.ShareImport]: {
    request: { shareCode: string };
    response: void;
  };
  // 协同帧用"编码后的字符串"过 IPC：`packages/shared` 不该依赖 `@quin/collab`
  // （依赖方向是 collab ← shared 的使用方），而字符串既能校验也能直接进日志。
  [PlatformChannels.CollabSend]: {
    request: { payload: string };
    response: { error?: string; ok: boolean };
  };
  [PlatformChannels.CollabFrame]: {
    request: { payload: string };
    response: void;
  };
  [PlatformChannels.OAuthCallbackHandled]: {
    request: void;
    response: void;
  };
  [PlatformChannels.RendererReady]: {
    request: void;
    response: void;
  };
  [PlatformChannels.GetRendererActionTraceConfig]: {
    request: void;
    response: RendererActionTraceConfigV1;
  };
  [PlatformChannels.RendererActionTraceConfigChanged]: {
    request: RendererActionTraceConfigV1;
    response: void;
  };
  [PlatformChannels.ReportRendererActionTraceBatch]: {
    request: RendererActionTraceBatchV1;
    response: void;
  };
  [PlatformChannels.ShowTaskNotification]: {
    request: TaskNotificationPayload;
    response: void;
  };
  [PlatformChannels.TaskNotificationSound]: {
    request: void;
    response: void;
  };
  [PlatformChannels.TaskNotificationClick]: {
    request: string;
    response: void;
  };
  [PlatformChannels.WindowFullscreenChanged]: {
    request: boolean;
    response: void;
  };
  [PlatformChannels.GetDesktopWindowChromeState]: {
    request: void;
    response: DesktopWindowChromeState;
  };
  [PlatformChannels.DesktopWindowChromeStateChanged]: {
    request: DesktopWindowChromeState;
    response: void;
  };
  [PlatformChannels.WindowControlsOverlayChanged]: {
    request: WindowControlsOverlayMetrics;
    response: void;
  };
  [PlatformChannels.WindowControlsOverlayReady]: {
    request: WindowControlsOverlayReadyPayload;
    response: void;
  };
  [PlatformChannels.ExportLogs]: {
    request: void;
    response: { success: boolean; path?: string; error?: string };
  };
  [PlatformChannels.CaptureWindowScreenshot]: {
    request: void;
    response: {
      dataBase64: string;
      filename: string;
      contentType: string;
      size: number;
    } | null;
  };
  // CDP-on-guest pivot：renderer `<webview>` 上报 guest webContentsId → main attach。
  [PlatformChannels.BrowserViewAttachGuest]: {
    request: {
      key: string;
      webContentsId: number;
      active?: boolean;
      workspaceKey?: string;
      remoteSessionId?: string;
      sessionId?: string;
      residencyGeneration?: number;
    };
    response: void;
  };
  [PlatformChannels.BrowserViewDetachGuest]: {
    request: { key: string; webContentsId: number };
    response: boolean;
  };
  [PlatformChannels.BrowserViewCloseTabFromRenderer]: {
    request: BrowserViewCloseTabRequest;
    response: void;
  };
  [PlatformChannels.BrowserViewReportResidency]: {
    request: BrowserViewResidencyReportPayload;
    response: void;
  };
  [PlatformChannels.BrowserViewSuspendReady]: {
    request: { tabId: string; generation: number };
    response: void;
  };
  [PlatformChannels.BrowserViewEnsureResident]: {
    request: BrowserViewCloseTabRequest;
    response: void;
  };
  [PlatformChannels.BrowserViewRestoreTabs]: {
    request: BrowserViewRestoreTabsRequest;
    response: BrowserViewRestoredTabShell[];
  };
  [PlatformChannels.BrowserViewUpdateViewport]: {
    request: { tabId: string; viewport: BrowserViewportSize | null };
    response: void;
  };
  [PlatformChannels.EmbeddedBrowserJavaScriptDialog]: {
    request: {
      type: "alert" | "confirm";
      message: string;
    };
    response: {
      handled: boolean;
      value?: boolean;
    };
  };
  [PlatformChannels.UpdateReady]: {
    request: string;
    response: void;
  };
  [PlatformChannels.UpdateCheckResult]: {
    request: UpdateCheckResultPayload;
    response: void;
  };
  [PlatformChannels.UpdateStateChanged]: {
    request: UpdateStatePayload;
    response: void;
  };
  [PlatformChannels.GetUpdateState]: {
    request: void;
    response: UpdateStatePayload;
  };
  [PlatformChannels.DownloadUpdate]: {
    request: void;
    response: void;
  };
  [PlatformChannels.CancelUpdateDownload]: {
    request: void;
    response: void;
  };
  [PlatformChannels.OpenUpdateStatusWindow]: {
    request: void;
    response: void;
  };
  [PlatformChannels.GetAutoUpdatePreferences]: {
    request: void;
    response: {
      autoDownloadAndInstallUpdates: boolean;
    };
  };
  [PlatformChannels.SetAutoDownloadAndInstallUpdates]: {
    request: boolean;
    response: void;
  };
  [PlatformChannels.SettingsChanged]: {
    request: void;
    response: void;
  };
  [PlatformChannels.ApplicationLocaleChanged]: {
    request: Locale;
    response: void;
  };
  [PlatformChannels.GetSystemLocale]: {
    request: void;
    response: Locale;
  };
  [PlatformChannels.GetDesktopSessionActivity]: {
    request: void;
    response: {
      runningAgentSessionCount: number;
    };
  };
  [PlatformChannels.GetDesktopZoomLevel]: {
    request: void;
    response: DesktopZoomState;
  };
  [PlatformChannels.DesktopZoomLevelChanged]: {
    request: DesktopZoomState;
    response: void;
  };
  [PlatformChannels.PostUpdateReleaseNotes]: {
    request: PostUpdateReleaseNotesPayload;
    response: void;
  };
  [PlatformChannels.AcknowledgePostUpdateReleaseNotes]: {
    request: string;
    response: void;
  };
  [PlatformChannels.SkipUpdateVersion]: {
    request: string;
    response: void;
  };
  [PlatformChannels.QuitAndInstallUpdate]: {
    request: void;
    response: void;
  };
  [PlatformChannels.GetInstalledEditors]: {
    request: void;
    response: EditorInfo[];
  };
  [PlatformChannels.GetApplicationIcon]: {
    request: string | import("./platform.js").ApplicationIconRequest;
    response: import("./platform.js").ApplicationIconInfo | null;
  };
  [PlatformChannels.CaptureBrowserGuestPage]: {
    request: CaptureBrowserGuestPageRequest;
    response: CaptureBrowserGuestPageResult;
  };
  [PlatformChannels.OpenInEditor]: {
    request: { editorId: string; path: string; options?: OpenInEditorOptions };
    response: { success: boolean; error?: string };
  };
  [PlatformChannels.CloseActiveContextRequest]: {
    request: void;
    response: void;
  };
  [PlatformChannels.ExecuteDesktopCommand]: {
    request: DesktopCommandId;
    // 返回值直通 main 进程 handler 的 return（GetCuaOsSupport 返回 CuaOsSupport），
    // 与 renderer 侧 IPlatformService.executeDesktopCommand 的 Promise<unknown> 对齐。
    response: unknown;
  };
  [PlatformChannels.SetApplicationLocale]: {
    request: Locale;
    response: void;
  };
  [PlatformChannels.SetReplyLanguage]: {
    request: string;
    response: void;
  };
  [PlatformChannels.SetTitleBarTheme]: {
    request: DesktopTitleBarTheme;
    response: void;
  };
  [PlatformChannels.SetVoiceGlobalHotkey]: {
    // 缺省 / 空串 = 注销；main 侧用 shared 的解析器二次校验（renderer 传来的东西一律不可信）。
    request: { accelerator?: string };
    response: VoiceGlobalHotkeyRegistration;
  };
  [PlatformChannels.GetVoiceGlobalHotkey]: {
    request: void;
    response: VoiceGlobalHotkeyRegistration;
  };
  [PlatformChannels.VoiceHotkeyTriggered]: {
    request: VoiceGlobalHotkeyTriggeredPayload;
    response: void;
  };
  // ---- 桌面启动器（Launcher） ----
  [PlatformChannels.LauncherRendererReady]: { request: void; response: void };
  [PlatformChannels.LauncherHide]: { request: number | undefined; response: void };
  [PlatformChannels.LauncherRelocateReady]: { request: void; response: void };
  [PlatformChannels.LauncherGetState]: { request: void; response: LauncherRuntimeState };
  [PlatformChannels.LauncherSubmitTask]: {
    request: LauncherSubmitTaskPayload;
    response: LauncherSubmitTaskResult;
  };
  [PlatformChannels.LauncherTranscribeVoice]: {
    request: LauncherTranscribeVoicePayload;
    response: LauncherTranscribeVoiceResult;
  };
  [PlatformChannels.LauncherOpenTask]: {
    request: { workspacePath: string; workspaceIdentity?: string; taskId: string };
    response: { ok: boolean; error?: string };
  };
  [PlatformChannels.LauncherListSlashCommands]: {
    request: LauncherListSlashCommandsPayload;
    response: LauncherListSlashCommandsResult;
  };
  [PlatformChannels.LauncherSummon]: { request: LauncherSummonPayload; response: void };
  [PlatformChannels.LauncherWillHide]: { request: LauncherWillHidePayload; response: void };
  [PlatformChannels.LauncherRelocate]: { request: LauncherRelocatePayload; response: void };
  [PlatformChannels.LauncherResummon]: { request: void; response: void };
  [PlatformChannels.LauncherToast]: { request: LauncherToastPayload; response: void };
  [PlatformChannels.LauncherAttach]: { request: LauncherAttachPayload; response: void };
  [PlatformChannels.LauncherHotkeyForwarded]: {
    request: LauncherHotkeyForwardPayload;
    response: void;
  };
  [PlatformChannels.GetLauncherHotkeyStatus]: {
    request: void;
    response: LauncherHotkeyStatus;
  };
  [PlatformChannels.RetryLauncherHotkey]: {
    request: void;
    response: LauncherHotkeyStatus;
  };
  [PlatformChannels.OpenLauncherAccessibilitySettings]: {
    request: void;
    response: void;
  };
  [PlatformChannels.LauncherHotkeyStatusChanged]: {
    request: LauncherHotkeyStatus;
    response: void;
  };
  // ---- 截图（Screenshot） ----
  [PlatformChannels.ScreenshotRendererReady]: { request: void; response: void };
  [PlatformChannels.ScreenshotCaptureStart]: {
    request: ScreenshotCaptureStartPayload;
    response: void;
  };
  [PlatformChannels.ScreenshotCaptureFreeze]: {
    request: { displayId?: number };
    response: ScreenshotFreezeResult;
  };
  [PlatformChannels.ScreenshotFreezeResult]: {
    request: ScreenshotFreezeResult;
    response: void;
  };
  [PlatformChannels.ScreenshotSave]: {
    request: ScreenshotSaveRequest;
    response: ScreenshotSaveResult;
  };
  [PlatformChannels.ScreenshotDownload]: {
    request: ScreenshotSaveRequest;
    response: ScreenshotSaveResult;
  };
  [PlatformChannels.ScreenshotPin]: {
    request: ScreenshotPinRequest;
    response: ScreenshotPinResult;
  };
  [PlatformChannels.ScreenshotPinAction]: {
    request: ScreenshotPinActionRequest;
    response: ScreenshotPinActionResult;
  };
  [PlatformChannels.ScreenshotPinCommand]: {
    request: ScreenshotPinCommand;
    response: void;
  };
  [PlatformChannels.ScreenshotPinManagerList]: {
    request: void;
    response: ScreenshotPinManagerItem[];
  };
  [PlatformChannels.ScreenshotPinManagerAction]: {
    request: ScreenshotPinManagerActionRequest;
    response: ScreenshotPinManagerActionResult;
  };
  [PlatformChannels.ScreenshotOcr]: {
    request: ScreenshotOCRRequest;
    response: ScreenshotOcrResult;
  };
  [PlatformChannels.ScreenshotCancel]: {
    request: { reason?: string };
    response: void;
  };
  [PlatformChannels.ScreenshotRegionSelected]: {
    request: { selection: ScreenshotRect };
    response: void;
  };
  [PlatformChannels.ScreenshotScrollStart]: {
    request: ScreenshotScrollCaptureStartRequest;
    response: { ok: boolean; error?: string };
  };
  [PlatformChannels.ScreenshotScrollStop]: {
    request: void;
    response: { ok: boolean };
  };
  [PlatformChannels.ScreenshotScrollState]: {
    request: ScreenshotScrollStatePayload;
    response: void;
  };
  [PlatformChannels.ScreenshotScrollFrame]: {
    request: ScreenshotScrollFramePayload;
    response: void;
  };
  [PlatformChannels.ScreenshotHistoryList]: {
    request: void;
    response: ScreenshotHistoryEntry[];
  };
  [PlatformChannels.ScreenshotHistoryPin]: {
    request: { id: string };
    response: ScreenshotPinResult;
  };
  [PlatformChannels.ScreenshotHistoryDelete]: {
    request: { id: string };
    response: ScreenshotHistoryEntry[];
  };
  [PlatformChannels.ScreenshotOnboardingSeen]: { request: void; response: void };
  [PlatformChannels.ScreenshotOpenLauncher]: {
    request: { png: Uint8Array };
    response: { ok: boolean; error?: string };
  };
  // ---- 录屏（Recording） ----
  [PlatformChannels.RecordingRendererReady]: { request: void; response: void };
  [PlatformChannels.RecordingCommand]: { request: RecordingCommand; response: void };
  [PlatformChannels.RecordingState]: { request: RecordingStatePayload; response: void };
  [PlatformChannels.RecordingStop]: {
    request: RecordingStopRequest;
    response: RecordingStopResult;
  };
}
