import type { RefObject } from "react";
import type {
  QuinProvider,
  QuinTaskRuntimeStatus,
  QuinTaskMeta,
  GitChangeSourceId,
  DesktopWindowChromeState,
  IPlatformService,
  RemoteTarget,
  SourceServerUpdateTarget,
  RemoteWorkspaceSessionEntry,
  UpdateStatePayload,
  UserInfo,
} from "@quin/shared";
import type { IFeedbackService, IServiceAccessor } from "@quin/services";
import type { SavedWorkflowsOpenTarget } from "@/settings/saved-workflows/SavedWorkflowsSection.js";
import type { SavedWorkflowHubTarget } from "@/v4/savedWorkflowHubContext.js";
import type { WebRemoteControlWorkspaceSwitcherApi } from "@/root/types.js";
import type { WebRemoteControlTerminalTransportState } from "@/root/types.js";
import type { BrowserNavigationRequest, RecentClosedSidePaneTab } from "@/hooks/useAppPanels.js";
import type { CodeViewerSource } from "@/lib/codeViewer.js";
import type { AssistantPreviewCardsAutoOpenRequest } from "@/lib/assistantPreviewCards.js";
import type {
  BrowserSidePaneMetadata,
  OpenScopedSubagentSideTabRequest,
  OpenBackgroundBashSideTabRequest,
  OpenSelectionSideChatRequest,
  OpenScopedPlanDetailSideTabRequest,
  OpenScopedWorkflowRunSideTabRequest,
  OpenScopedWorkflowActorSessionSideTabRequest,
  OpenScopedWorkflowArtifactSideTabRequest,
  OpenScopedAttachmentPreviewSideTabRequest,
  OpenScopedWorkflowWorkspaceSideTabRequest,
  WorkspaceSidePaneState,
} from "@/lib/workspaceSidePane.js";
import type { TreemappingSidePaneTab } from "@/lib/workspaceSidePane.js";
import type { WorkspaceQuinUIState } from "@/store/quinSessionStore.js";
import type { RemoteConnectionLogEntry } from "@/hooks/useRemoteConnectionLogs.js";
import type { Theme } from "@/useTheme.js";
import type {
  ChatSearchResultHighlightRequest,
  ChatViewSummaryPanelVariant,
  ConversationFindMatchState,
} from "@/v4/legacyChatViewTypes.js";
import type {
  ComposerMentionPrefill,
  GroupedDraftTaskPlacement,
} from "@/store/quinSessionStoreTypes.js";
import type { TaskFindDialogProps } from "@/quickpick/TaskFindDialog.js";
import type { AutomationsNavigationTab, OpenAutomationsMain } from "@/lib/taskNavigationHistory.js";

export interface WorkspaceShellQuinState {
  activeTaskId: WorkspaceQuinUIState["activeTaskId"];
  draftFocusVersion: WorkspaceQuinUIState["draftFocusVersion"];
  modelSwitchPending: WorkspaceQuinUIState["modelSwitchPending"];
  modelSwitchStage: WorkspaceQuinUIState["modelSwitchStage"];
  selectedProvider: WorkspaceQuinUIState["selectedProvider"];
  optimisticTaskListByTaskId: WorkspaceQuinUIState["optimisticTaskListByTaskId"];
  workspaceInit: WorkspaceQuinUIState["workspaceInit"];
  taskStatus: QuinTaskRuntimeStatus;
  taskError: string | null;
}

export interface CreateTaskOptions {
  /**
   * 发起方租约：异步准备期间取消或换了草稿后不得继续导航。
   * 单机路径全程同步，保留该契约让远端项目入口（企业版）复用同一调用形状。
   */
  isCurrent?: () => boolean;
  /** 远端项目入口的成员身份；单机不需要。 */
  remoteProjectMembershipId?: string;
  /** 只在目标准备和新草稿导航完成后通知发起界面；不自动发送。 */
  onComplete?: () => void;
  onError?: (error: unknown) => void;
  /** 新草稿所在的 Host；单机缺省即 local。 */
  hostId?: string;
  /** 仅分组组织意图，不决定执行项目或 cwd。 */
  taskGroupId?: string | null;
  /**
   * 创建项目后的当前草稿交接（文字 + 附件），仅在 renderer 内存中传递。
   * 单机路径还没消费它——Root 在切项目时会重建草稿，交接留给企业版/手机链路。
   */
  initialComposerDraft?: unknown;
  /** 异步预填只能提交到解析 Skill 时的同一新任务目标。 */
  expectedWorkspaceKey?: string;
  provider?: QuinProvider;
  groupedDraftPlacement?: GroupedDraftTaskPlacement;
  /** 新草稿输入框预填文本；只写草稿，不自动发送。 */
  initialPrompt?: string;
  /** 与 initialPrompt canonical 前缀对应的结构化 mention；仅用于编辑器展示。 */
  initialPromptMention?: ComposerMentionPrefill;
  /** 新任务落在哪个 workspace；缺省取活动 workspace。 */
  targetWorkspace?: { workspacePath: string; workspaceIdentity?: string };
  /**
   * 新草稿的项目归属：字符串 = 具体项目，null = 显式未归类，
   * 缺省 = 由当前草稿归属决定（沿用或继承，不在入口静默清空）。
   * 远端 workspace 的草稿必须先有归属才能预热与首发。
   */
  projectId?: string | null;
}

export type CreateTaskRequest = QuinProvider | CreateTaskOptions;


export interface RemoteWorkspaceRecoveryStatus {
  mode: "automatic" | "manual";
  attempt?: number;
  limit?: number;
}

/** 仅用于 Renderer 连接反馈，不传入 Host 的恢复/遥测协议。 */
export interface RemoteConnectionFeedbackOptions {
  announceReusedConnection?: boolean;
}

export type DeviceAdditionResult =
  | { kind: "connected"; sourceServerId: string | undefined }
  | { kind: "cancelled"; background?: boolean };

/** 仅当前 renderer 内存中的原 owner 引用；不序列化草稿或凭据。 */
export interface DeviceAdditionReturnTarget {
  /**
   * 已有设备连接留在原项目页；只有新增设备往返设置。
   * data-sync：从「设置 → 数据同步」发起（连接已有设备或新增设备），完成后留在数据同步页，
   * 不跳到「远程设备」页。
   */
  kind: "connect-device" | "add-device" | "data-sync";
  isCurrent(): boolean;
  /** 只投递连接层可见性；原 owner 决定自己的提交门禁。 */
  onVisibilityChange?(visible: boolean): void;
  /** 返回导航前由原 owner 校验异步成员资格；Root 随后重验原意图。 */
  canFinish?(result: DeviceAdditionResult): Promise<boolean>;
  finish(result: DeviceAdditionResult): void | Promise<void>;
}

export interface RemoteConnectionOpenPreference {
  returnTarget?: DeviceAdditionReturnTarget;
  /** 完成意图由发起入口确定；凭据、安装和重试不得替换它。 */
  completion?: "device-management";
  /** 原地重连交接的失败/等待事实；打开时只展示，不自动重发。 */
  initialFailure?: {
    code?: string;
    message: string;
    logs?: RemoteConnectionLogEntry[];
    profileId?: string;
    /** 交接前固定的非敏感失败身份，不从最新 Profile 重建。 */
    failedTarget?: SourceServerUpdateTarget;
    resolvedWslTarget?: Required<Extract<RemoteTarget, { kind: "wsl" }>>;
  };
  /** 已有项目的连接意图；安装、升级和凭据交互结束后仍打开该目录。 */
  preferredDirectoryPath?: string;
  preferredWorkspaceTabId?: string;
  /** 未加载 tab 的已保存项目；完成后恢复该入口，不进入新建项目选择。 */
  preferredProjectEntryId?: string;
  preferredTarget?: RemoteTarget;
  preferredKind?: RemoteTarget["kind"];
  preferredWslDistro?: string;
  preferredSourceServerId?: string;
  /** 用户从设备/连接记录点击“连接”时精确选择的 Profile；弹窗消费后直达第 4 步。 */
  preferredProfileId?: string;
}

export interface AppProps {
  services: IServiceAccessor;
  baseFeedbackService: IFeedbackService;
  onConnectRemote: (options: RemoteTarget, requestId?: string) => Promise<string>;
  onSelectRemoteProject: (
    sessionId: string,
    path: string,
    localWorkspacePath?: string,
  ) => Promise<void>;
  onCancelRemoteProject: (sessionId: string) => Promise<void>;
  onReconnectRemoteWorkspace: (workspaceKey: string) => Promise<void>;
  onLogout?: () => void;
  onLogin?: () => void;
  user?: UserInfo | null;
  reconnectingRemoteWorkspaceKeys: string[];
  remoteWorkspaceErrorByWorkspaceKey: Record<string, string>;
  reconnectingRemoteWorkspaceLogsByWorkspaceKey?: Record<string, RemoteConnectionLogEntry[]>;
  remoteConnectionLogs?: RemoteConnectionLogEntry[];
  onCreateTask: (request?: CreateTaskRequest) => void;
  onCreateConversationTask?: () => void;
  onResolveConversationWorkspace?: () => Promise<string>;
  onOpenWorkspace: () => void;
  onOpenFolderFromWorkspaceMenu: () => void;
  onOpenRemoteWorkspace?: () => void;
  onCreateScratchWorkspace: (name: string) => Promise<string | null>;
  remoteConnectionInProgress?: boolean;
  onReturnToWorkspace?: () => void;
  allowOpenWorkspace?: boolean;
  webRemoteControlWorkspaceSwitcher?: WebRemoteControlWorkspaceSwitcherApi;
  initialWebRemoteControlMobileNavigationIntent?: import("@quin/shared").WebRemoteControlMobileNavigationIntent;
  initialWebRemoteControlWorkspaceList?: import("@quin/shared").WebRemoteControlWorkspaceListResult;
  webRemoteControlTerminalTransportState?: WebRemoteControlTerminalTransportState;
  allowRemoteWorkspace?: boolean;
  remoteWorkspaceSessions?: RemoteWorkspaceSessionEntry[];
  workspaceAbsPath: string;
  workspaceRemoteSessionId?: string;
  workspaceIdentity?: string;
  isWorkspaceVisible?: boolean;
  isDesktop?: boolean;
  isMacDesktop?: boolean;
  isWindowsDesktop?: boolean;
  supportsEmbeddedBrowser?: boolean;
}

export interface GitChangeSummary {
  added: number;
  removed: number;
}

export type WorkspaceMainView = "chat" | "automations" | "plugin-store" | "library" | "meeting";

export interface WorkspaceShellLayoutProps extends Omit<AppProps, "baseFeedbackService"> {
  workspaceReadOnlyReason?: string;
  workspaceMainView: WorkspaceMainView;
  pluginStoreOpenVersion: number;
  openAutomationId: string | null;
  openAutomationTab: AutomationsNavigationTab | null;
  /** 中枢深链：落到某个已保存工作流的详情页；定位后由 `onOpenWorkflowConsumed` 清空。 */
  openWorkflow: SavedWorkflowsOpenTarget | null;
  onOpenWorkflowConsumed: () => void;
  /**
   * 完成卡「已保存」芯片 → 中枢那一页（docs/dynamic-workflow/transcript-and-notifications.md
   * 「Saving the run, and running it again」）：切到自动化主视图的「工作流」标签并设深链。
   */
  onOpenSavedWorkflowInHub: (target: SavedWorkflowHubTarget) => void;
  onWorkspaceMainViewChange: (view: WorkspaceMainView) => void;
  onOpenAutomationConsumed: () => void;
  handleOpenAutomations: OpenAutomationsMain;
  handleOpenPluginStore: () => void;
  handleManageInstalledPlugins: () => void;
  workspaceShellQuinState: WorkspaceShellQuinState;
  theme: Theme;
  isMacFullscreen: boolean;
  desktopWindowChromeState: DesktopWindowChromeState | null;
  macWindowControlsLeftPaddingPx: number;
  windowsWindowControlsRightPaddingPx: number;
  updateReadyVersion: string | null;
  updateState: UpdateStatePayload | null;
  sidebarContainerRef: RefObject<HTMLElement | null>;
  toggleSidebarShortcutLabel: string;
  newTaskShortcutLabel: string;
  goBackShortcutLabel: string;
  goForwardShortcutLabel: string;
  toggleSidePaneShortcutLabel: string;
  /** Side Pane 完整视图快捷键展示文案；缺省表示平台不提供入口（Web / 手机远控）。 */
  toggleSidePaneFullViewShortcutLabel?: string;
  /** Side Pane 完整视图 controller（docs/ui/side-pane-full-view.md）；缺省表示不支持。 */
  sidePaneFullView?: import("@/side-pane-full-view/index.js").SidePaneFullViewController;
  canGoBack: boolean;
  canGoForward: boolean;
  canTaskNavBack: boolean;
  canTaskNavForward: boolean;
  /** 当前激活的是设置 tab；标题栏后退据此优先走导航历史（而不是再打开设置）。 */
  settingsTabActive: boolean;
  isTerminalOpen: boolean;
  isSidebarVisible: boolean;
  isBrowserOpen: boolean;
  supportsEmbeddedBrowser: boolean;
  isGitOpen: boolean;
  isSidePaneOpen: boolean;
  sidePaneState: WorkspaceSidePaneState | null;
  recentClosedSidePaneTabs: RecentClosedSidePaneTab[];
  shellPanelIds: string[];
  projectName: string;
  workspaceTabs: Array<{
    workspacePath: string;
    label: string;
    remoteSessionId?: string;
    remoteTarget?: import("@quin/shared").RemoteTarget;
    workspaceIdentity?: string;
    workspacePurpose?: import("@quin/shared").WorkspacePurpose;
    localWorkspacePath?: string;
    availability?: import("@/store/tabStore.js").WorkspaceAvailability;
  }>;
  activeTaskId: string | null;
  /** 右侧栏按对话隔离的归属 id：草稿态 = draftSessionId，正式态 = activeTaskId（两者同值衔接）。 */
  sidePaneOwnerId: string | null;
  activeTraceId: string | null;
  activeSessionId: string | null;
  activeTaskProvider: QuinProvider | null;
  resolvedActiveTaskMeta?: QuinTaskMeta | null;
  activeTaskTitle: string;
  activeTaskChangeSummary: ReturnType<
    typeof import("@/lib/taskChangeSummary.js").getTaskChangeSummary
  >;
  gitWorktreeReviewSourceId: GitChangeSourceId | null;
  gitWorktreeChangeSummary: GitChangeSummary;
  activeGitSourceId: GitChangeSourceId;
  gitState: ReturnType<typeof import("@/hooks/useGitRepository.js").useGitRepository>;
  browserNavigationRequest: BrowserNavigationRequest | null;
  browserRestoreUrls: Record<string, string>;
  providerConfigFile: ReturnType<
    typeof import("@/hooks/useWorkspaceProviderConfigFile.js").useWorkspaceProviderConfigFile
  >;
  taskNativeSessionLogFile: ReturnType<
    typeof import("@/hooks/useTaskNativeSessionLogFile.js").useTaskNativeSessionLogFile
  >;
  taskSessionFile: ReturnType<
    typeof import("@/hooks/useTaskSessionFilePath.js").useTaskSessionFilePath
  >;
  testMessages: import("@/lib/taskChatMessageTypes.js").TaskChatMessage[] | null;
  conversationFindActiveIndex: number;
  conversationFindNavigationRequestId: number;
  conversationFindQuery: string;
  onConversationFindMatchStateChange: (state: ConversationFindMatchState) => void;
  searchResultHighlightRequest?: ChatSearchResultHighlightRequest | null;
  onSearchResultHighlightDone?: (requestId: number) => void;
  fileChangeFindActiveIndex: number;
  fileChangeFindNavigationRequestId: number;
  fileChangeFindQuery: string;
  onFileChangeFindMatchCountChange: (count: number) => void;
  appLogoUrl: string;
  platform: IPlatformService;
  reloadSessionDisabled: boolean;
  reloadSessionPending: boolean;
  handleReloadSession: (options?: {
    resumeTaskId?: string | null;
    provider?: QuinProvider | null;
  }) => Promise<void>;
  handleSelectTask: (
    targetWorkspacePath: string,
    taskId: string,
    targetWorkspaceIdentity?: string,
    expectedUnreadAt?: number,
  ) => void;
  handleTaskNavBack: () => void;
  handleTaskNavForward: () => void;
  handleStartDraftInWorkspace: (
    targetWorkspacePath: string,
    targetWorkspaceIdentity?: string,
    targetWorkspacePurpose?: import("@quin/shared").WorkspacePurpose,
    /** 草稿归属：手机端项目行显式交付；缺省沿用持久化作用域，不改写既有归属。 */
    options?: { projectId?: string | null },
  ) => void;
  handleOpenCommandCenter: () => void;
  handleRefreshGit: () => void;
  handleBrowserUrlChange: (tabId: string, url: string) => void;
  handleBrowserPageMetadataChange: (tabId: string, metadata: BrowserSidePaneMetadata) => void;
  handleToggleSidebar: () => void;
  handleToggleTerminal: () => void;
  handleToggleBrowser: () => void;
  handleOpenBrowserTab: () => void;
  handleOpenBrowserPermissionSettings: (origin: string) => void;
  handleOpenTreemapping: (source?: TreemappingSidePaneTab["source"]) => void;
  handleOpenCanvas: () => void;
  handleOpenAudit: () => void;
  handleOpenLibrary: () => void;
  /** 打开会议助手主视图（左侧导航入口）。 */
  handleOpenMeeting: () => void;
  handleOpenWhiteboard: () => void;
  handleOpenDeveloperTools: () => void;
  /** 新建起始页标签（搜索 + 工具入口 + 最近访问）。 */
  handleOpenNewSidePaneTab: () => void;
  handleOpenTerminalTab: () => void;
  /** 打开文件浏览 tab（侧栏「查看文件」与消息里的目录链接都落到这里）；每次调用追加新 tab。 */
  handleOpenWorkspaceFileTree: (
    request: import("@/lib/workspaceSidePane.js").OpenWorkspaceFileTreeSideTabRequest,
  ) => void;
  handleToggleGit: () => void;
  handleOpenGitReview: (sourceId?: GitChangeSourceId) => void;
  handleToggleSidePane: () => void;
  handleOpenBrowserUrl: (url: string) => void;
  handleOpenCodeViewer: (source: CodeViewerSource) => void;
  /** 文件链接定位执行后回报（tabId + 请求 id），由侧边面板状态记到 tab 上。 */
  handleCodeViewerFocusRequestApplied: (tabId: string, requestId: string) => void;
  handleAutoOpenAssistantPptx: (request: AssistantPreviewCardsAutoOpenRequest) => void;
  handleOpenBackgroundBash: (request: OpenBackgroundBashSideTabRequest) => void;
  handleOpenSubagentSession: (request: OpenScopedSubagentSideTabRequest) => void;
  handleOpenSubagentDirectory: (
    request: import("@/lib/workspaceSidePane.js").OpenScopedSubagentDirectorySideTabRequest,
  ) => void;
  handleSyncSubagentSessionTabs: (
    request: import("@/lib/workspaceSidePane.js").SyncSubagentSessionTabsRequest,
  ) => void;
  handleOpenSelectionSideChat: (request: OpenSelectionSideChatRequest) => void;
  handleOpenPlanDetail: (request: OpenScopedPlanDetailSideTabRequest) => void;
  handleOpenWorkflowRun: (request: OpenScopedWorkflowRunSideTabRequest) => void;
  handleOpenWorkflowRunDirectory: (
    request: import("@/lib/workspaceSidePane.js").OpenScopedWorkflowRunDirectorySideTabRequest,
  ) => void;
  handleOpenWorkflowActorSession: (
    request: OpenScopedWorkflowActorSessionSideTabRequest,
  ) => void;
  handleOpenWorkflowWorkspace: (request: OpenScopedWorkflowWorkspaceSideTabRequest) => void;
  handleOpenWorkflowArtifact: (request: OpenScopedWorkflowArtifactSideTabRequest) => void;
  handleOpenAttachmentPreview: (
    request: OpenScopedAttachmentPreviewSideTabRequest,
  ) => void;
  handleCloseCodeViewer: () => void;
  handleCloseGit: () => void;
  handleActivateSidePaneTab: (tabId: string) => void;
  handleReorderSidePaneTab: (activeTabId: string, overTabId: string) => void;
  handleCloseSidePaneTab: (tabId: string) => void;
  handleCloseOtherSidePaneTabs: (tabId: string) => void;
  handleCloseAllSidePaneTabs: () => void;
  handleReopenClosedSidePaneTab: (tabId: string) => void;
  handleBrowserNavigationRequestHandled: (requestId: string) => void;
  setIsTerminalOpen: (open: boolean) => void;
  setGitSelectedSourceId: (value: GitChangeSourceId) => void;
  taskFindDialogProps: TaskFindDialogProps;
}
