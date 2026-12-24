/* eslint-disable max-lines -- 跨端 platform contract 集中声明 renderer 能力；OAuth 与 browser lifecycle 必须保持 desktop/web 类型合同，本 MR 不拆分平台边界。 */
import type {
  VoiceEngineModel,
  VoiceEngineProgressPayload,
  VoiceEngineStatusPayload,
} from "./voice-engine.js";
import type { LauncherHotkeyForwardPayload, LauncherHotkeyStatus } from "./launcher.js";
import type {
  VoiceRemoteAsrTestRequest,
  VoiceRemoteAsrTestResult,
} from "./voice-remote-asr.js";
import type {
  DockerConnectOptions,
  RemoteTarget,
  RemoteWorkspaceConnectTrigger,
  SSHConnectOptions,
  WSLConnectOptions,
} from "./remoteTarget.js";
import type { PluginSandboxPlatformPort } from "./mcp-apps/contract.js";
import type {
  LoadCliMcpFromUserDirectoryRequest,
  LoadCliMcpFromUserDirectoryResult,
  MigrateLegacyCommonMcpRequest,
  MigrateLegacyCommonMcpResult,
  SaveCliMcpToUserDirectoryRequest,
} from "./mcp.js";
import type { OAuthStateRegistration } from "./oauth.js";
import type {
  WebRemoteControlContext,
  WebRemoteControlReconnectWorkspaceResult,
  WebRemoteControlStartOperationResult,
  WebRemoteControlStatus,
  WebRemoteControlTaskTarget,
  WebRemoteControlReconnectWorkspaceRequest,
  WebRemoteControlWorkspaceTarget,
} from "./web-remote-control.js";
import type { AppSettings, Locale } from "./protocol.js";
import type {
  MeetingAudioSource,
  MeetingCaptureEvent,
  MeetingDetail,
  MeetingGroup,
  MeetingListEntry,
  MeetingListQuery,
  MeetingRecord,
  MeetingSegment,
  MeetingSpeaker,
  MeetingSummaryTemplate,
  MeetingTodo,
  MeetingVoiceProfile,
} from "./meeting.js";
import type { MeetingSettings } from "./meeting-settings.js";
import type {
  PreinstalledToolsCommand,
  PreinstalledToolsState,
} from "./preinstalled-tools/contract.js";
import type {
  ExtensionNotificationClick,
  ExtensionNotificationPayload,
  NotificationsShowResult,
} from "./extension-host/notifications.js";
import type {
  RendererActionTraceBatchV1,
  RendererActionTraceConfigV1,
} from "./rendererActionTrace.js";
import type {
  CuaAccessibilitySettingsResult,
  OpenCuaPermissionOnboardingOptions,
  PrepareCuaHelperPermissionDragResult,
} from "./cuaAccessibilitySettings.js";
import type { BrowserViewportSize } from "./browser-use/command-metadata.js";
import type { BrowserUseExtensionBrowser } from "./browser-use/backend.js";
import type {
  PostUpdateReleaseNotesPayload,
  UpdateCheckResultPayload,
  UpdateStatePayload,
} from "./update.js";
import type {
  VoiceGlobalHotkeyRegistration,
  VoiceGlobalHotkeyTriggeredPayload,
} from "./voice-global-hotkey.js";
import type {
  DesktopPetActionResult,
  DesktopPetAvailability,
  DesktopPetTheme,
  PetTask,
} from "./desktop-pet.js";
import type { SettingsSyncAgent } from "./settings-sync.js";
export type {
  PostUpdateReleaseNotesPayload,
  UpdateCheckResultPayload,
  UpdateStatePayload,
} from "./update.js";

/** 可信 App 导航目标：只带 workspace 坐标与任务 ID，不含任何连接或身份绑定能力。 */
export interface AppNavigationTarget {
  workspacePath: string;
  workspaceIdentity?: string;
  taskId: string;
}

/** 导航 owner 完成实际打开后才能返回 opened；校验通过不算导航。 */
export type AppNavigationResult =
  | { status: "opened"; uiTarget?: string }
  | { status: "unavailable"; reason?: string; uiTarget?: string };

export type AppNavigationHandler = (
  target: AppNavigationTarget,
  signal: AbortSignal,
) => Promise<AppNavigationResult>;

export interface TaskNotificationPayload {
  taskId: string;
  status: "completed" | "failed" | "permission_request" | "elicitation_request" | "feedback_update";
  requestId?: string;
  title: string;
  body: string;
}

/** Main 将一次能够定位真实 tab 的 browser-use 操作投递给其 origin renderer。 */
export interface BrowserViewOperationPayload {
  workspaceKey: string;
  remoteSessionId?: string;
  sessionId: string;
  tabId: string;
  browserId: string;
  browserGeneration: number;
  /** 当前模型命令会打开、激活或改变 Browser 布局，renderer 应重建 resize observation baseline。 */
  resetsResizeBaseline?: boolean;
}

export type BrowserTabResidencyState =
  | "live-visible"
  | "live-background"
  | "suspend-pending"
  | "suspended"
  | "restoring";

/** 仅用于创建尚未提交首个 navigation entry 的 residency restore guest。 */
export const BROWSER_VIEW_RESTORE_BOOTSTRAP_URL = "quin-browser-restore://pending";

/** Renderer 上报 tab shell 的展示事实；windowId 必须由 main 绑定可信 IPC sender。 */
export interface BrowserViewResidencyReportPayload {
  tabId: string;
  workspaceKey: string;
  remoteSessionId?: string;
  sessionId: string;
  selected: boolean;
  visible: boolean;
  currentTask: boolean;
  loading: boolean;
  restoreUrl?: string | null;
  title?: string | null;
  faviconUrl?: string | null;
}

export interface BrowserViewResidencyTransitionPayload {
  tabId: string;
  workspaceKey: string;
  remoteSessionId: string | undefined;
  sessionId: string;
  browserId: string;
  browserGeneration: number;
  generation: number;
  residency: Extract<
    BrowserTabResidencyState,
    "live-visible" | "live-background" | "suspended" | "restoring"
  >;
}

export interface BrowserViewCloseTabRequest {
  tabId: string;
  workspaceKey: string;
  remoteSessionId?: string;
  sessionId: string;
}

export const LOCAL_MEDIA_PREVIEW_SCHEME = "quin-media";
/**
 * 内置浏览器里本地 HTML 预览的私有协议。
 *
 * 不为本地 HTML 开 file:// 通道：那会让预览页借 file 读任意本机文件。main 侧把
 * `<文件所在目录>` 签名后编码进 URL，资源请求逐次校验签名与真实路径。
 */
export const BROWSER_LOCAL_PREVIEW_SCHEME = "quin-html";

/** 仅还原展示地址，不验签；外部打开、设计写回等特权动作改用 main 验签的 resolveBrowserPreviewSource。 */
export function browserPreviewSourceUrl(input: string): string {
  try {
    const url = new URL(input);
    if (url.protocol !== `${BROWSER_LOCAL_PREVIEW_SCHEME}:`) return input;
    const [, directory, ...segments] = url.pathname.split("/");
    const root = new URL(decodeURIComponent(directory ?? ""));
    if (root.protocol !== "file:" || root.host || !root.pathname.endsWith("/")) return input;
    const source = new URL(segments.join("/"), root);
    if (!source.href.startsWith(root.href)) return input;
    source.search = url.search;
    source.hash = url.hash;
    return source.href;
  } catch {
    return input;
  }
}

export function buildLocalMediaPreviewUrl(path: string): string {
  const url = new URL(`${LOCAL_MEDIA_PREVIEW_SCHEME}://local/preview`);
  url.searchParams.set("path", path);
  return url.toString();
}

/**
 * main→renderer 的关闭通知。
 *
 * 旧 payload 只有 tabId，renderer 只能在“当前活跃 workspace”的 side pane 状态里查找；
 * 用户已切到别的 workspace 时通知会被静默丢弃，原 workspace 的持久化状态里留下关不掉的幽灵 tab。
 * 带上 owner scope 后，renderer 可以直接定位到对应 workspace 的 side pane 内存删除该 tab。
 * scope 字段可缺省：recovery-orphan 等内部路径只有 tabId，renderer 此时退回“仅当前 workspace”语义。
 */
export interface BrowserViewCloseTabNotification {
  tabId: string;
  workspaceKey?: string;
  remoteSessionId?: string;
  sessionId?: string;
  reason?: "recovery-orphan";
}

/** 跨重启先恢复 logical shell；renderer 初始不得一次 mount 全部 guest。 */
export interface BrowserViewRestoredTabShell {
  tabId: string;
  workspaceKey: string;
  remoteSessionId?: string;
  sessionId: string;
  browserId: string;
  browserGeneration: number;
  origin: "agent" | "user";
  restoreUrl: string | null;
  title: string | null;
  faviconUrl: string | null;
  openedAt: number;
  lastSelectedAt: number | null;
}

export interface BrowserViewRestoreTabsRequest {
  workspaceKey: string;
  remoteSessionId?: string;
  sessionId?: string;
}

/** Main 将 Agent viewport 变更定向投递给目标 tab 的 origin renderer。 */
export interface BrowserViewViewportChangedPayload extends BrowserViewOperationPayload {
  viewport: BrowserViewportSize | null;
}

// 旧默认预算 1500ms 在慢机器或后台窗口中不足以等待连续稳定帧；main 与 renderer
// 共用这个默认值，并由 prepare payload 传递实际覆盖值，避免两端 deadline 再次漂移。
export const BROWSER_SCREENSHOT_SURFACE_PREPARE_TIMEOUT_MS = 3_000;

/** 截图/录制握手对 renderer 预览比例的瞬时要求；缺失时沿用用户当前预览。 */
export type BrowserViewSurfaceScaleMode = "current" | "unscaled";

/** Main 请求 owner renderer 在截图前准备后台 guest 合成表面。 */
export interface BrowserViewScreenshotSurfacePreparePayload extends BrowserViewOperationPayload {
  requestId: string;
  webContentsId: number;
  viewport: BrowserViewportSize;
  /** 自然 viewport 不使用 metrics 的 guest 布局补偿；缺失时保持原仿真行为（含录制）。 */
  viewportMode?: "natural" | "emulated";
  /** `unscaled` 只在 lease 生命周期内强制真实 100% surface，不写回用户的 Fit/固定比例。 */
  surfaceScaleMode?: BrowserViewSurfaceScaleMode;
  /** Main 当前实际使用的 prepare 超时；旧 payload 缺失时 renderer 回退到共享默认值。 */
  timeoutMs?: number;
}

/** Owner renderer 确认目标 guest 的逻辑 viewport 与原生预览 surface 比例均已稳定。 */
export interface BrowserViewScreenshotSurfaceReadyPayload extends BrowserViewScreenshotSurfacePreparePayload {
  surfaceScale: number;
}

/** Main 通知 owner renderer 释放临时后台截图合成表面。 */
export type BrowserViewScreenshotSurfaceReleasePayload = Omit<
  BrowserViewScreenshotSurfacePreparePayload,
  "viewport" | "viewportMode" | "surfaceScaleMode" | "timeoutMs"
>;

export type BrowserGuestAttachRejectReason =
  | "not-found"
  | "destroyed"
  | "not-webview"
  | "closed"
  | "window-mismatch"
  | "workspace-mismatch"
  | "session-mismatch"
  | "remote-session-mismatch"
  | "residency-suspended"
  | "residency-generation-mismatch";

/** Renderer 上报 guest 后 main 返回的绑定结果；拒绝不能再被伪装成无返回的 ready timeout。 */
export type BrowserGuestAttachResult =
  | { ok: true; guestGeneration: number }
  | { ok: false; reason: BrowserGuestAttachRejectReason; recoveryRequested: boolean };

/** 已安装的编辑器/终端信息 */
export interface EditorInfo {
  /** 编辑器标识 (e.g. "vscode", "zed", "terminal") */
  id: string;
  /** 显示名 */
  name: string;
  /** 图标 base64 data URL */
  iconDataUrl: string;
}

export interface ApplicationIconInfo {
  iconDataUrl: string;
}

export type ApplicationIconLocator =
  | { kind: "darwin-bundle-id"; value: string }
  | { kind: "windows-executable-path"; value: string }
  | { kind: "windows-aumid"; value: string };

export interface ApplicationIconRequest {
  locators: ApplicationIconLocator[];
}

export type OpenInEditorRemoteTarget =
  | Pick<SSHConnectOptions, "kind" | "host" | "port" | "username" | "sshConfigAlias">
  | Pick<WSLConnectOptions, "kind" | "distro" | "user">
  | Pick<DockerConnectOptions, "kind" | "container">;

/** 系统对当前文件类型注册的应用；id 仅由宿主解析，不能当作命令执行。 */
export interface FileApplicationInfo {
  id: string;
  name: string;
  iconDataUrl?: string;
  isDefault: boolean;
}

export interface FileApplicationTarget {
  path: string;
  pathKind: "file" | "directory";
  workspaceIdentity?: string;
  remoteTarget?: OpenInEditorRemoteTarget;
}

export interface OpenInEditorOptions {
  remoteTarget?: OpenInEditorRemoteTarget;
  workspaceIdentity?: string;
  pathKind?: "file" | "directory";
}

export interface CreateTempTextAttachmentRequest {
  text: string;
  filename?: string;
}

export interface CreateTempTextAttachmentResult {
  filename: string;
  localPath: string;
  mimeType: "text/plain";
  sizeBytes: number;
}

/**
 * dwf 产物「作为文件打开」：把某一版产物的字节落成宿主本机上的一份副本
 * （docs/dynamic-workflow/authoring.md「How the user sees them」）。
 *
 * ⚠ 术语：artifact = 脚本经 `artifact.*` 发布给用户看的产出，不是引擎的 `RunSettlement.artifact`。
 */
export interface MaterializeWorkflowArtifactFileRequest {
  runId: string;
  artifactId: string;
  /** 这份字节属于哪一版；副本按版本分目录，一版一份。 */
  version: number;
  /** 期望的文件名（含扩展名，扩展名决定系统用哪个 App 打开）；宿主会再清洗一次。 */
  fileName: string;
  bytes: Uint8Array;
}

export interface MaterializeWorkflowArtifactFileResult {
  /** 副本在宿主本机上的绝对路径。 */
  localPath: string;
}

export type SaveFileRequest =
  | {
      data: ArrayBuffer;
      sourceUrl?: never;
      suggestedName: string;
    }
  | {
      data?: never;
      sourceUrl: string;
      suggestedName: string;
    };

export interface SaveFileResult {
  canceled?: boolean;
  error?: string;
  path?: string;
  success: boolean;
}

export interface PrintPageToPdfResult {
  success: boolean;
  /** PDF 字节；success 时存在 */
  data?: ArrayBuffer;
  /** "print_in_progress" | "print_failed" */
  error?: string;
}

/** guest 视口内的裁剪区域，全部是 guest CSS px；视口宽高用于换算实际帧的像素比例。 */
export interface CaptureBrowserGuestPageClip {
  x: number;
  y: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
}

export interface CaptureBrowserGuestPageRequest {
  /** 内置浏览器 <webview> 的 guest webContents id（renderer 由 getWebContentsId() 取得） */
  webContentsId: number;
  /** 只要视口内某一块（选元素截图）；不传时返回整个可见视口 */
  clip?: CaptureBrowserGuestPageClip;
}

export interface CaptureBrowserGuestPageResult {
  success: boolean;
  /** PNG 字节；success 时存在 */
  data?: ArrayBuffer;
  /** "guest_not_found" | "guest_not_owned" | "capture_in_progress" | "capture_timeout" | "capture_failed" | "clip_out_of_view" */
  error?: string;
}

export function createOpenInEditorRemoteTarget(
  target: RemoteTarget,
): OpenInEditorRemoteTarget | undefined {
  switch (target.kind) {
    case "ssh":
      // openInEditor 只需要构造 VS Code Remote-SSH URI 的连接标识，
      // 不应该把 password/privateKeyPassphrase 等凭据字段继续穿过 renderer/preload/main IPC。
      return {
        kind: "ssh",
        host: target.host,
        port: target.port,
        username: target.username,
        ...(target.sshConfigAlias?.trim() ? { sshConfigAlias: target.sshConfigAlias.trim() } : {}),
      };
    case "wsl": {
      const user = target.user?.trim();
      return {
        kind: "wsl",
        distro: target.distro,
        ...(user ? { user } : {}),
      };
    }
    case "docker":
      return {
        kind: "docker",
        container: target.container,
      };
    case "server":
      return undefined;
  }
}

export interface WSLDistro {
  name: string;
  isDefault: boolean;
  state: string;
  version: 1 | 2 | null;
}

export interface DockerContainerInfo {
  id: string;
  image: string;
  name: string;
  state: string;
  status: string;
}

export interface SSHConfigAliasOption {
  alias: string;
  host?: string;
  port?: number;
  username?: string;
  privateKeyPath?: string;
  source?: string;
}

export interface QuinStdioTapDevState {
  enabled: boolean;
  visible: boolean;
  logDir: string;
  statePath: string;
}

export type DesktopTitleBarTheme = "light" | "dark" | "system";

/** 标题栏原生菜单标识（文件 / 编辑 / 视图 / 帮助）。 */
export type DesktopAppMenuId = "file" | "edit" | "view" | "help";

/** 原生菜单弹出位置（屏幕 DIP 坐标；Electron Menu.popup 的 x/y 语义）。 */
export interface DesktopAppMenuPosition {
  x: number;
  y: number;
}

/**
 * 原生菜单触发的 renderer 侧动作。
 *
 * main 进程无法直接改动 renderer 的界面状态（侧栏/终端/面板），
 * 因此菜单点击后通过该命令回传，由 shell 统一分发。
 */
export type DesktopMenuCommand =
  | "newTask"
  | "toggleSidebar"
  | "toggleTerminal"
  | "toggleSidePane";

export interface WindowScreenshotResult {
  dataBase64: string;
  filename: string;
  contentType: string;
  size: number;
}

export type ChromeBrowserDataImportError =
  | "chrome_profile_not_found"
  | "chrome_profile_ambiguous"
  | "chrome_executable_not_found"
  | "chrome_cookie_access_denied"
  | "chrome_cookie_elevation_required"
  | "chrome_cookie_elevation_cancelled"
  | "chrome_cookie_helper_verification_failed"
  | "chrome_cookie_app_bound_decryption_failed"
  | "chrome_cookie_protection_unsupported"
  | "chrome_profile_locked"
  | "chrome_local_storage_import_failed"
  | "chrome_import_not_supported"
  | "chrome_browser_data_import_unavailable"
  | "chrome_data_import_failed"
  | "chrome_default_profile_not_found";

export interface ChromeBrowserDataImportOptions {
  /** Windows App-Bound Cookie 只能在本次显式确认后触发 UAC；不得持久化为全局授权。 */
  allowElevatedChromeDecryption?: boolean;
}

/** Chrome 扩展连接器状态：只含设置页展示所需的非敏感信息。 */
export interface ChromeExtensionBridgeStatus {
  /** 本机桥接端口是否在监听；候选端口全部被占用时为 false。 */
  listening: boolean;
  /** 用户在浏览器扩展页加载未打包扩展时选择的目录（Quin 数据目录下的稳定副本）。 */
  extensionDirectory: string;
  /** 已完成握手的 Chrome 实例（一个 Chrome 用户资料对应一个）。 */
  browsers: Array<{ name: string; browserVersion?: string; extensionVersion: string }>;
}

export interface ChromeExtensionDirectoryOpenResult {
  success: boolean;
  directory?: string;
  error?: string;
}

/** opened：已在该浏览器中打开扩展页；copied：地址已写入剪贴板，需用户粘贴到浏览器地址栏。 */
export interface BrowserExtensionsPageOpenResult {
  result: "opened" | "copied";
  url: string;
}

/** Chrome 浏览器数据导入只返回数量和状态；Cookie/LocalStorage 值和解密材料不得跨进程。 */
export interface ChromeBrowserDataImportResult {
  success: boolean;
  cookies: {
    imported: number;
    skipped: number;
    failed: number;
  };
  localStorage: {
    originsImported: number;
    entriesImported: number;
    originsSkipped: number;
    originsFailed: number;
    error?: ChromeBrowserDataImportError;
  };
  /** 部分成功时保留可操作问题；不得包含 Profile 绝对路径或站点数据。 */
  issues?: ChromeBrowserDataImportError[];
  error?: ChromeBrowserDataImportError;
}

export interface EmbeddedBrowserDataClearResult {
  success: boolean;
  error?: string;
}

export interface WindowControlsOverlayMetrics {
  leftPaddingPx?: number;
  rightPaddingPx?: number;
  titleBarHeightPx?: number;
}

export interface WindowControlsOverlayReadyPayload {
  zoomLevel: number;
  metrics: WindowControlsOverlayMetrics;
}

export interface DesktopZoomState {
  zoomLevel: number;
}

/**
 * 桌面端"关闭驻留托盘"能力（spec：docs/desktop/linux-close-to-tray.md）。
 * Linux 上取决于 session DBus 是否有 StatusNotifierWatcher（KDE/XFCE 原生有，
 * GNOME 需 AppIndicator 扩展）；Windows 固定 supported=true；macOS/Web 不查询。
 */
export interface DesktopCloseToTrayCapability {
  /** 关闭驻留托盘是否可用 */
  supported: boolean;
  /** 是否为 GNOME 系桌面且无托盘；设置页据此追加"安装 AppIndicator 扩展"提示 */
  gnomeLikeWithoutTray: boolean;
}

export interface DesktopWindowChromeState {
  isMaximized: boolean;
  /**
   * Linux 窗口正在被拖动或缩放（最后一次 resize / move 之后 400ms 内）。外壳只在这期间加 clip-path 兜底圆角，
   * 静止时不加，免得外壳成为层叠上下文、盖住 Composer。其他平台恒为 false。
   */
  isTransforming?: boolean;
  /** 本机 macOS 主版本；非 macOS 或无法解析时为 null。 */
  macOSMajorVersion?: number | null;
  supportsNativeRoundedCorners: boolean;
}

export interface RemoteServiceSession {
  sessionId: string;
}

export interface RemoteConnectionRuntimeLog {
  label: string;
  requestId?: string;
  sessionId?: string;
  level: "info" | "warn" | "error";
  source: string;
  message: string;
  timestamp: string;
}

export interface RemoteSessionClosedEvent {
  sessionId: string;
  reason: "host-exit";
  exitCode: number | null;
  signal: string | null;
}

/**
 * 手机扫码配对（FR-8 移动端远控入口）。
 *
 * Desktop main 拉起 bundled CLI 的 `--web` 局域网服务并生成带令牌的连接地址；
 * renderer 拿到地址后自行渲染二维码。状态机是**单向覆盖**的：main 是唯一事实，
 * renderer 只展示最新一条，不做本地推导。
 */
export type MobilePairingStatus =
  | { state: "idle" }
  | { state: "starting" }
  | {
      state: "ready";
      /** 首选局域网地址（第一个非内部 IPv4），已带 token。 */
      url: string;
      /** 其余网卡的局域网地址（已带 token），供多网卡机器切换。 */
      altUrls: string[];
      /** 是否为本机回环地址（没有可用局域网网卡时的降级，跨设备不可达）。 */
      loopbackOnly: boolean;
      /** 是否已有手机端通过 WS 连上（true → 桌面显示「手机已连接」态）。 */
      remoteConnected: boolean;
      /** 桌面主机设备标识（如 "Windows x86_64"），连接徽章展示。 */
      remoteDevice: string;
    }
  | { state: "error"; message: string };

export interface MobilePairingPlatformCapability {
  start(request: { workspacePath: string }): Promise<MobilePairingStatus>;
  stop(): Promise<MobilePairingStatus>;
  /** 重新生成令牌并重启配对服务（对应用户点「刷新二维码」） */
  refresh(request: { workspacePath: string }): Promise<MobilePairingStatus>;
  /** 查询当前配对状态（对话框打开时先查：已在运行就直接复用，不重启换令牌） */
  getStatus(): Promise<MobilePairingStatus>;
  /** 订阅配对状态变化（服务意外退出时 UI 据此回退到 idle），返回 disposer */
  onStatus(handler: (status: MobilePairingStatus) => void): () => void;
}

/**
 * 外部编码工具的**会话记录**导入（数据导入「从应用导入」）。
 *
 * 这个入口只做会话一件事：检测与解析都在 Desktop main（要读其它应用的家目录数据），
 * `sessionItems` 只带回**内容**，落库仍由 renderer 经 quinTaskService 走正常写入路径——
 * main 不绕过服务面直接写业务存储。
 */
export type ExternalImportSourceId =
  | "claude-code"
  | "codex"
  | "kimi-code"
  | "zcode"
  | "workbuddy"
  | "qoder"
  | "minimax-code"
  | "trae"
  | "deepseek-harness"
  | "pi"
  | "reasonix"
  | "cursor";

/**
 * 会话不可导入的机器可读原因。
 *
 * UI 必须按它给出**具体**说明（"只留下会话记忆"），而不是继续渲染一个长得像
 * 复选框的灰方块——后者会被用户读成"点了没反应"。
 */
export type ExternalImportSessionBlockReason =
  /** 只有每会话一条的记忆摘要，还原不出对话流水。 */
  | "memorySummaryOnly";

/**
 * 会话记录的检测状态。
 *
 * 做成联合类型是为了让"不支持却没有原因"在编译期就不成立：置灰的入口必须能说出
 * 为什么，否则用户分不清它是设计如此还是坏了。
 */
export type ExternalImportSessionStatus =
  | { supported: true; found: boolean; count: number }
  | { supported: false; found: boolean; count: number; reason: ExternalImportSessionBlockReason };

export type ExternalImportCategoryId =
  | "sessions"
  | "projects"
  | "automations"
  | "memory"
  | "capabilities";

export interface ExternalImportCategoryStatus {
  supported: boolean;
  /** 不支持/禁用/失败原因（如 notSupported / workspacePathUnavailable / memorySummaryOnly / scanFailed）。 */
  reason?: string;
  /** 未记账的新增数量。 */
  total: number;
  /** 台账里已提交的数量。 */
  imported?: number;
  /** 无法映射而被跳过的数量。 */
  skipped?: number;
  /** 类目细分（如定时任务 runs、能力的 skills/mcp/plugins）。 */
  breakdown?: Record<string, number>;
}

export interface ExternalImportSourceStatus {
  id: ExternalImportSourceId;
  detected: boolean;
  sourceDir: string;
  /** 旧字段保留（= categories.sessions 的旧形状投影），供既有调用方过渡。 */
  sessions: ExternalImportSessionStatus;
  categories: Record<ExternalImportCategoryId, ExternalImportCategoryStatus>;
}

export type ExternalImportAutomationTrigger =
  | { kind: "once"; atMs: number }
  | { kind: "interval"; intervalMinutes: number }
  | { kind: "daily"; hour: number; minute: number }
  | { kind: "weekly"; weekdays: number[]; hour: number; minute: number };

export interface ExternalImportProjectItem {
  kind: "project";
  key: string;
  path: string;
  name: string;
  exists: boolean;
}

export interface ExternalImportAutomationItem {
  kind: "automation";
  key: string;
  title: string;
  prompt: string;
  trigger: ExternalImportAutomationTrigger;
  workspacePath?: string;
}

export type ExternalImportMemoryType = "user" | "feedback" | "project" | "reference" | "constraint";

export interface ExternalImportMemoryItem {
  kind: "memory";
  key: string;
  title: string;
  description?: string;
  memoryType?: ExternalImportMemoryType;
  scope: "global" | "project";
  workspacePath?: string;
  /** 项目记忆的 Quin workspaceId（由 main 计算，renderer 直接用于写入）。 */
  workspaceId?: string;
  fileName: string;
  content: string;
}

export type ExternalImportCapabilityKind = "skill" | "command" | "plugin" | "mcp";

export interface ExternalImportCapabilityItem {
  kind: "capability";
  key: string;
  capabilityKind: ExternalImportCapabilityKind;
  name: string;
  sourcePath: string;
  sourceScope: "global" | "project";
  syncAgent: SettingsSyncAgent;
  targetScope: "global" | "project";
  version?: string;
}

export type ExternalImportCategoryItem =
  | ExternalImportProjectItem
  | ExternalImportAutomationItem
  | ExternalImportMemoryItem
  | ExternalImportCapabilityItem;

export interface ExternalImportCategoryScanRequest {
  sourceId: ExternalImportSourceId;
  category: ExternalImportCategoryId;
  /** 当前 workspace；用于附带扫描工作区级能力。 */
  workspacePath?: string;
}

export interface ExternalImportCategoryScanResult {
  sourceId: ExternalImportSourceId;
  category: ExternalImportCategoryId;
  supported: boolean;
  reason?: string;
  items: ExternalImportCategoryItem[];
  skipped: number;
  breakdown?: Record<string, number>;
}

export interface ExternalImportCategoryCommitRequest {
  sourceId: ExternalImportSourceId;
  category: Exclude<ExternalImportCategoryId, "sessions">;
  keys: string[];
}

export interface ExternalImportCategoryCommitResult {
  committed: number;
}

export interface ExternalImportInspectRequest {
  /** 当前 workspace；用于附带统计工作区级能力（project-scope Skill / Command / Plugin / MCP）。 */
  workspacePath?: string;
}

export interface ExternalImportInspectResult {
  sources: ExternalImportSourceStatus[];
}

/**
 * 来源会话里的一条可见消息（统一中间格式）。
 *
 * 只保留用户在来源产品里真正看到的一问一答：工具调用、系统注入、协议噪音都不进这里，
 * 否则导入后的聊天记录会失真。
 */
export interface ExternalImportedSessionMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

/** 扫描阶段的会话候选：只带归属与元信息，不带正文。 */
export interface ExternalImportedSessionCandidate {
  sourceId: ExternalImportSourceId;
  sessionId: string;
  /** 来源端记录的工作目录；缺失表示只能由调用方指定目标工作区。 */
  workspacePath?: string;
  /** 来源端项目显示名（如 Reasonix 的 Global）；缺省由工作目录名派生。 */
  workspaceName?: string;
  sourcePath: string;
  title?: string;
  createdAt: number;
  updatedAt: number;
  /** 可见消息条数；扫描阶段已解析，用于让 UI 如实显示"这条到底导不导得动"。 */
  messageCount: number;
}

/**
 * 解析后的完整会话；正文交给 renderer 经 quinTaskService 落库。
 *
 * `workspacePath` 在这里是**必填**：调用方必须先按来源原路径匹配 Quin 已有工作区，
 * 匹配不到时用用户指定的目标工作区补上——落库层不接受"归属未定"的会话。
 */
export interface ExternalImportedSession {
  sourceId: ExternalImportSourceId;
  sessionId: string;
  workspacePath: string;
  sourcePath: string;
  title?: string;
  createdAt: number;
  updatedAt: number;
  messages: ExternalImportedSessionMessage[];
}

export interface ExternalImportScanSessionsRequest {
  sourceId: ExternalImportSourceId;
}

export interface ExternalImportScanSessionsResult {
  candidates: ExternalImportedSessionCandidate[];
}

export interface ExternalImportRunRequest {
  sourceId: ExternalImportSourceId;
  workspacePath: string;
  workspaceIdentity?: string;
  /**
   * 要导入的会话及其目标工作区。
   *
   * 目标工作区由 renderer 解析（先按来源原路径匹配 Quin 已有工作区，匹配不到时用用户在
   * 导入向导里指定的那个）——main 不知道 Quin 有哪些工作区，让它猜就等于把归属交给运气。
   * 未出现在这个列表里的会话不会被解析。
   */
  sessionTargets?: Array<{ sessionId: string; workspacePath: string }>;
}

export interface ExternalImportRunResult {
  /** 解析出的会话；renderer 经 quinTaskService 落库后计入 importedSessions。 */
  sessionItems: ExternalImportedSession[];
  skipped: string[];
  errors: string[];
}

export interface ExternalImportPlatformCapability {
  /** 检测各来源；带 workspacePath 时统计含工作区级能力（project-scope）。 */
  inspect(request?: ExternalImportInspectRequest): Promise<ExternalImportInspectResult>;
  /** 只扫会话归属与条数，供 UI 在导入前展示"哪些能挂回原项目、哪些要指定目标工作区"。 */
  scanSessions(
    request: ExternalImportScanSessionsRequest,
  ): Promise<ExternalImportScanSessionsResult>;
  run(request: ExternalImportRunRequest): Promise<ExternalImportRunResult>;
  /** 扫描一个非会话类目的新增条目（已按台账过滤）。 */
  scanCategory(
    request: ExternalImportCategoryScanRequest,
  ): Promise<ExternalImportCategoryScanResult>;
  /** renderer 落库成功后提交台账键，使下一次检测不再重复显示。 */
  commitCategory(
    request: ExternalImportCategoryCommitRequest,
  ): Promise<ExternalImportCategoryCommitResult>;
}

/**
 * 会话落库报告：逐条如实记录挂到了哪个工作区、以及被跳过/失败的原因。
 *
 * 与 `QuinImportSessionsResult` 分开是因为导入来源不是 agent runtime provider——
 * 复用那个类型会让 `provider: "claude"` 这种字段变成谎言。
 */
export interface ExternalImportSessionReport {
  imported: Array<{
    sourceId: ExternalImportSourceId;
    sessionId: string;
    taskId: string;
    workspacePath: string;
  }>;
  skipped: Array<{
    sourceId: ExternalImportSourceId;
    sessionId: string;
    reason: string;
    workspacePath?: string;
  }>;
  failed: Array<{
    sourceId: ExternalImportSourceId;
    sessionId: string;
    reason: string;
    workspacePath?: string;
  }>;
}

export interface EmbeddedBrowserOpenUrlRequest {
  url: string;
  disposition: "default" | "foreground-tab" | "background-tab" | "new-window" | "other";
  /** 触发 popup 的 browser-use tab 归属；旧版事件缺失时由 renderer 按当前 scope 兼容处理。 */
  workspaceKey?: string;
  remoteSessionId?: string;
  sessionId?: string;
  browserId?: string;
  browserGeneration?: number;
  sourceTabId?: string;
}

export interface EmbeddedBrowserPermissionDeviceOption {
  deviceId: string;
  name?: string;
  vendorId?: number;
  productId?: number;
  serialNumber?: string;
}

export interface EmbeddedBrowserPermissionScreenOption {
  sourceId: string;
  name: string;
  /** 源类型：整个屏幕 / 窗口，由 main 按 desktopCapturer source id 前缀判定。 */
  kind: "screen" | "window";
  thumbnailDataUrl?: string;
}

/** Main → Renderer 的内置浏览器权限弹窗请求；kind 决定 renderer 渲染哪类弹窗。 */
export type EmbeddedBrowserPermissionPromptEvent =
  | {
      requestId: string;
      kind: "permission";
      origin: string;
      permission: string;
      mediaTypes?: string[];
      /** 发起请求的 guest webContents id；renderer 据此只在归属 tab 渲染，
       *  避免后台 tab 的请求显示在当前 tab 造成误批准。 */
      guestWebContentsId?: number;
    }
  | {
      requestId: string;
      kind: "screen-share";
      origin: string;
      screens: EmbeddedBrowserPermissionScreenOption[];
      /** 屏幕共享无 tab 锚定语义，恒缺省（兜底渲染）。 */
      guestWebContentsId?: number;
    }
  | {
      requestId: string;
      kind: "device";
      origin: string;
      /** select-hid-device / select-usb-device / select-serial-port / select-bluetooth-device */
      permission: string;
      devices: EmbeddedBrowserPermissionDeviceOption[];
      /** 发起请求的 guest webContents id（serial/蓝牙可取到；hid/usb 受 frame 限制
       *  缺省，renderer 兜底渲染）。 */
      guestWebContentsId?: number;
    };

export type EmbeddedBrowserPermissionResolution =
  | { action: "allow-always" }
  | { action: "allow-session" }
  | { action: "block-always" }
  | { action: "dismiss" }
  | { action: "share-screen"; sourceId: string }
  | { action: "select-device"; deviceId: string }
  | { action: "cancel" };

export interface EmbeddedBrowserPermissionResolveRequest {
  requestId: string;
  resolution: EmbeddedBrowserPermissionResolution;
}

export type EmbeddedBrowserSitePermissionsSnapshot = Record<
  string,
  Record<string, "allow" | "deny">
>;

export interface EmbeddedBrowserSitePermissionUpdateRequest {
  origin: string;
  permission: string;
  /** "ask" 表示删除该条记录，回到每次询问。 */
  state: "allow" | "deny" | "ask";
}

export interface EmbeddedBrowserSitePermissionResetRequest {
  origin: string;
}

export interface BotRemoteWorkspaceReconnectedEvent {
  sessionId: string;
  workspacePath: string;
  workspaceIdentity: string;
  target: RemoteTarget;
}

export interface ConnectRemoteRequest {
  target: RemoteTarget;
  requestId?: string;
  workspacePath?: string;
  workspaceIdentity?: string;
  connectTrigger?: RemoteWorkspaceConnectTrigger;
}

export interface CancelPendingRemoteConnectionRequest {
  requestId?: string;
}

export interface BindRemoteWorkspaceSessionContextRequest {
  remoteSessionId: string;
  workspacePath: string;
  workspaceIdentity?: string;
}

export const DesktopCommandIds = {
  NewTask: "newTask",
  OpenWorkspace: "openWorkspace",
  CloseActiveContext: "closeActiveContext",
  CloseWindow: "closeWindow",
  MinimizeWindow: "minimizeWindow",
  ToggleMaximizeWindow: "toggleMaximizeWindow",
  ToggleFullScreen: "toggleFullScreen",
  ResetWindowSize: "resetWindowSize",
  ResetZoom: "resetZoom",
  ZoomIn: "zoomIn",
  ZoomOut: "zoomOut",
  ShowAbout: "showAbout",
  OpenChangelog: "openChangelog",
  CheckForUpdates: "checkForUpdates",
  RelaunchApp: "relaunchApp",
  /** 崩溃后的紧急重启：不等待退出屏障，直接 relaunch + exit（docs/desktop/crash-restart.md）。 */
  RestartAfterCrash: "restartAfterCrash",
  OpenFeedback: "openFeedback",
  OpenCommunity: "openCommunity",
  ExportLogs: "exportLogs",
  ToggleDevTools: "toggleDevTools",
  OpenResourceManager: "openResourceManager",
  ToggleQuinStdioTapDevProxy: "toggleQuinStdioTapDevProxy",
  SetQuinEndpointProduction: "setQuinEndpointProduction",
  SetQuinEndpointTest: "setQuinEndpointTest",
  SetQuinEndpointCustom: "setQuinEndpointCustom",
  ResetQuinEndpoint: "resetQuinEndpoint",
  ClearAllData: "clearAllData",
  ClearCodingPlanWebviewStorage: "clearCodingPlanWebviewStorage",
  PullMobileLogs: "pullMobileLogs",
  GetCuaOsSupport: "getCuaOsSupport",
} as const;

export type DesktopCommandId = (typeof DesktopCommandIds)[keyof typeof DesktopCommandIds];

/**
 * CUA Helper 的操作系统支持态（macOS 版本门槛判定结果，主进程经
 * GetCuaOsSupport 下发给 renderer）。
 * - supported：满足门槛（含非版本因素，如解析失败时按宽松处理）。
 * - macos-below-minimum：macOS 低于承诺地板（Helper LSMinimumSystemVersion 12.0），
 *   低版本上 Helper 会被 LaunchServices -10825 拒启，表象是授权反复无响应。
 * - not-applicable：非 darwin 平台，无 macOS 版本门槛概念。
 */
export type CuaOsSupport =
  | { kind: "supported" }
  | { kind: "macos-below-minimum"; minimumMacOs: string; currentMacOs: string }
  | { kind: "not-applicable" };

/**
 * 平台操作接口 —— 替代直接访问 window.quin
 *
 * 定义需要宿主环境（Electron main / Web server）参与的操作。
 * Desktop 和 Web 各自提供不同的实现，UI 层通过此接口统一消费。
 *
 * 设计原则：只放"必须穿越进程边界且不适合做成 RPC service"的操作，
 * 比如 native dialog、窗口生命周期控制等。
 * 业务服务（文件、终端、凭据等）走 IServiceAccessor 的 RPC 通道。
 */
/**
 * Host 侧 `bindRemoteWorkspaceSessionContext` 登记后的权威 workspace 作用域。
 * 缺字段表示旧 Host 没有回执作用域，调用方应保留自己传入的值。
 */
export interface RemoteWorkspaceBindScope {
  readonly workspacePath?: string;
  readonly workspaceIdentity?: string;
}

export interface IPlatformService {
  /** 是否支持当前客户端本机文件的默认应用与目录操作；Web 不具备此能力。 */
  /** 预装工具管理（仅桌面端实现；Web 为 undefined，UI 据此隐藏入口）。 */
  getPreinstalledToolsState?(): Promise<PreinstalledToolsState>;
  executePreinstalledToolsCommand?(command: PreinstalledToolsCommand): Promise<void>;
  onPreinstalledToolsState?(callback: (state: PreinstalledToolsState) => void): () => void;
  canOpenLocalFiles?: boolean;

  /** 当前平台的文件选择框是否能返回 agent 可访问的本地绝对路径 */
  canSelectFilePath?: boolean;

  /**
   * 插件 UI 沙箱平台端口。只有桌面端实现；
   * web / 手机远控为 undefined，plugin-ui 据此回退到普通 MCP 工具卡片。
   */
  pluginSandbox?: PluginSandboxPlatformPort;

  /**
   * 桌面宠物（仅桌面端实现；Web/手机端缺省）。
   *
   * 主窗口经 sendTaskSnapshot 上报任务事实，主进程跨窗口合并后驱动宠物动画；
   * 气泡交互动作由主进程通过 onTaskAction 回传，处理结果用 sendTaskActionResult 回报。
   */
  desktopPet?: {
    getState(): Promise<DesktopPetAvailability>;
    sendTaskSnapshot(tasks: PetTask[]): void;
    sendTaskActionResult(result: DesktopPetActionResult): void;
    onTaskAction(callback: (action: unknown) => void): () => void;
    /** 主进程启用态/会话可用性变化（含异常停用、Wayland 等能力不足）时通知 UI 重新探测。 */
    onStateChanged?(callback: () => void): () => void;
    /** 主窗口把当前应用主题（含 Zai 皮肤名）同步给主进程，气泡/菜单据此切换配色。 */
    syncTheme?(theme: DesktopPetTheme): void;
  };

  /** 打开系统目录选择框，返回选中路径或 null */
  selectDirectory(): Promise<string | null>;

  /** Desktop Main 负责准入，交由发起窗口的 Host 迁移数据目录。 */
  updateDataBaseDir?(dataBaseDir: string | undefined): Promise<void>;

  /** 打开系统文件选择框，返回选中文件路径或 null */
  selectFile(): Promise<string | null>;

  /** 打开系统多文件选择框，返回选中的文件路径；取消时返回空数组 */
  selectFiles?(): Promise<string[]>;

  /** 使用宿主原生另存为对话框写入文件；普通 Web 端不实现 */
  saveFile?(payload: SaveFileRequest): Promise<SaveFileResult>;

  /**
   * 用 Chromium 打印引擎把当前 webContents 的 print 媒体版面输出为 PDF（矢量文本）。
   * 页面尺寸由 renderer 注入的 @page CSS 决定（preferCSSPageSize）；仅 Desktop 实现。
   */
  printPageToPdf?(): Promise<PrintPageToPdfResult>;

  /**
   * 在 main 进程截取内置浏览器 guest 当前可见视口为 PNG。renderer 侧 webview.capturePage()
   * 会让 renderer 原生崩溃，与 Agent 截图一样只能由 main 取帧；仅 Desktop 实现。
   */
  captureBrowserGuestPage?(
    payload: CaptureBrowserGuestPageRequest,
  ): Promise<CaptureBrowserGuestPageResult>;

  /**
   * 从浏览器 File 对象解析宿主本地路径；只有 Desktop preload 能安全实现。
   * Web/手机端返回 null，避免 UI 层依赖 Electron 的非标准 File.path。
   */
  getPathForFile?(file: unknown): string | null;

  /** 把 Agent 已授权的 Desktop 本地视频路径转换为可供媒体元素读取的宿主 URL。 */
  createLocalMediaPreviewUrl?(path: string): string;

  /**
   * 在宿主 ~/.quin 临时目录创建文本附件文件。
   * 手机远控必须通过 shared-host/platform proxy 写到桌面宿主，避免大文本进入 prompt payload。
   */
  createTempTextAttachment?(
    payload: CreateTempTextAttachmentRequest,
  ): Promise<CreateTempTextAttachmentResult>;

  /**
   * 把 dwf 产物某一版的字节写成宿主本机上的一份副本（只在路径为空时写），返回其路径。
   * 仅 Desktop 实现：手机远控与普通 Web 端没有「用本机 App 打开文件」的能力，缺席即不出入口。
   */
  materializeWorkflowArtifactFile?(
    payload: MaterializeWorkflowArtifactFileRequest,
  ): Promise<MaterializeWorkflowArtifactFileResult>;

  /** 订阅当前窗口内远程连接过程日志，返回 disposer */
  onRemoteConnectionLog(handler: (entry: RemoteConnectionRuntimeLog) => void): () => void;

  /** 订阅远程 workspace session 关闭事件，返回 disposer */
  onRemoteSessionClosed(handler: (event: RemoteSessionClosedEvent) => void): () => void;

  /** 订阅 Bot 触发的远程 workspace 重连成功事件，返回 disposer */
  onBotRemoteWorkspaceReconnected(
    handler: (event: BotRemoteWorkspaceReconnectedEvent) => void,
  ): () => void;

  /**
   * 手机扫码配对（FR-8）。只有 Desktop 实现：桌面 main 负责拉起 bundled CLI 的
   * 局域网 web 服务并生成带令牌地址；Web/手机端缺席本能力，UI 据此整块隐藏扫码栏。
   */
  mobilePairing?: MobilePairingPlatformCapability | undefined;

  /**
   * 外部编码工具数据导入（数据导入「从应用导入」）。只有 Desktop 实现：
   * 检测与解析要读其它应用的家目录数据，Web/手机端没有这个宿主。
   */
  externalImport?: ExternalImportPlatformCapability | undefined;

  /** 写入系统剪贴板；只有 Desktop 实现（Electron main 的 clipboard 无许可限制）。 */
  writeClipboardText?(text: string): Promise<boolean>;

  /**
   * 为某台设备挂载 source-settings 服务集合（数据同步向目标设备推送配置用），
   * 返回 attachmentId 供后续回收。只有 Desktop 实现。
   */
  requestSourceSettingsAttachment?(sourceServerId: string): Promise<{ attachmentId: string }>;

  /**
   * 订阅本窗口失焦。Desktop 由 main 的 `browser-window-blur` 转发，用于让模态弹窗
   * 在用户点到别的应用/窗口时立刻关闭（renderer 自己的 `window.blur` 在后台窗口
   * 可能被推迟到重新可见才处理）。返回退订函数。
   */
  onWindowBlur?(handler: () => void): () => void;

  /**
   * 为皮肤壁纸路径登记本机媒体白名单并返回规范化路径（quin-media:// 只服务已登记文件）。
   * 只有 Desktop 实现；壁纸每次应用前都要调用（登记有 30 分钟 TTL）。
   */
  authorizeSkinMedia?(path: string): Promise<string>;

  /** 检查目录是否已在其他窗口打开；如果是则激活该窗口并切到对应 tab */
  activateOrSetWorkspace(path: string): Promise<{ activated: boolean }>;

  /** 建立远程连接（Desktop: 在当前窗口创建远程 session；Web: HTTP API） */
  /** Web 远控：把本机登录态变化同步给 pairing 服务。 */
  notifyWebRemoteControlAuthStateChanged?(change: import("./web-remote-control.js").WebRemoteControlAuthStateChange): void;

  connectRemote(
    options: RemoteTarget,
    requestId?: string,
    context?: {
      workspacePath: string;
      workspaceIdentity?: string;
      connectTrigger?: RemoteWorkspaceConnectTrigger;
    },
  ): Promise<{ success: boolean; error?: string; sessionId?: string }>;

  /** 取消当前窗口尚未建立完成的远程连接（可选：Web 平台可忽略） */
  cancelPendingRemoteConnection?(requestId?: string): Promise<void>;

  /**
   * 将 canonical workspace 身份绑定到已创建的远程 logical session。
   *
   * 返回 Host 侧登记后的权威作用域：Source 直连会把 identity 归一成 `remote:server:*`，
   * 调用方（尤其重连）必须用这份值落 tab，不能再用本地推导的 legacy identity。
   */
  bindRemoteWorkspaceSessionContext?(
    context: BindRemoteWorkspaceSessionContextRequest,
  ): Promise<RemoteWorkspaceBindScope | undefined>;

  /** 为当前 workspace 开启 Web 远程控制能力 */
  startWebRemoteControl(
    context: WebRemoteControlContext,
  ): Promise<WebRemoteControlStartOperationResult>;

  /** 清除旧配对材料并重新生成 Web 远程控制二维码 */
  refreshWebRemoteControlPairing(
    context: WebRemoteControlContext,
  ): Promise<WebRemoteControlStartOperationResult>;

  /** 关闭当前窗口已开启的 Web 远程控制能力 */
  stopWebRemoteControl(): Promise<void>;

  /** 查询当前窗口 Web 远程控制状态 */
  getWebRemoteControlStatus(): Promise<WebRemoteControlStatus>;

  /** 订阅当前窗口 Web 远程控制状态变化；旧平台可不实现，UI 会保留轮询兜底 */
  onWebRemoteControlStatusChanged?(handler: (status: WebRemoteControlStatus) => void): () => void;

  /** 释放当前窗口里已创建的远程 session */
  disposeRemoteSession(sessionId: string): Promise<void>;

  /** 检查本机 Docker daemon 是否可用 */
  isDockerAvailable(): Promise<boolean>;

  /**
   * Web Push（PRD-Quin-Work.md FR-8）。**只有 Web/PWA 端实现**：桌面端有自己的系统通知通道，
   * 浏览器推送在桌面壳里没有意义。缺席时设置页不渲染那一行，而不是渲染一个点了没反应的开关。
   */
  webPush?: import("./web-push.js").WebPushPlatformCapability | undefined;

  /** 列出本机可用的 WSL 发行版 */
  listWSLDistros(): Promise<WSLDistro[]>;

  /** 列出当前可连接的 Docker 容器 */
  listDockerContainers(): Promise<DockerContainerInfo[]>;

  /** 列出当前机器 SSH config 中可用于快速填表的 alias */
  listSSHConfigAliases(): Promise<SSHConfigAliasOption[]>;

  /** 读取宿主环境中的原生 MCP 用户目录配置；手机远控通过已连接桌面 host 转发。 */
  loadMcpFromUserDirectory?(
    payload?: LoadCliMcpFromUserDirectoryRequest,
  ): Promise<LoadCliMcpFromUserDirectoryResult>;

  /** 写入宿主环境中的原生 MCP 用户目录配置；普通 Web 没有宿主时返回 unsupported。 */
  saveMcpToUserDirectory?(
    payload: SaveCliMcpToUserDirectoryRequest,
  ): Promise<{ success: boolean; error?: string }>;

  /** 迁移旧版 Common MCP 配置；仅宿主环境可执行，手机远控通过 desktop attachment 转发。 */
  migrateLegacyCommonMcp?(
    payload?: MigrateLegacyCommonMcpRequest,
  ): Promise<MigrateLegacyCommonMcpResult>;

  /** 打开外部 URL（用于 OAuth 跳转浏览器） */
  openExternal(url: string): void;

  /**
   * 协同房间端点（PRD-Quin-Work.md FR-5）。
   *
   * 返回 null 表示"这个宿主现在没有协作端点"（例如本地桌面还没起来服务端），
   * UI 据此显示"协作未启用"而不是转圈等一个永远不会连上的地址。
   */
  resolveCollabEndpoint?(): string | null;

  /**
   * 没有 URL 的宿主（例如桌面端：主进程就是本机房间服务）用这个直接给出 socket 语义。
   *
   * 为什么不是"也给一个 URL"：桌面端刻意不开本地端口——端口一开，本机任何进程都能连进来；
   * 走既有 IPC 通道则天然继承 Electron 的进程边界与窗口身份。
   */
  createCollabSocket?(handlers: {
    onClose(event?: { code?: number; reason?: string }): void;
    onError(error: unknown): void;
    onMessage(payload: string): void;
    onOpen(): void;
  }): { close(): void; send(payload: string): void };

  /** 按系统应用标识读取真实 App 图标；非 Desktop 平台可不实现。 */
  getApplicationIcon?(
    request: string | ApplicationIconRequest,
  ): Promise<ApplicationIconInfo | null>;

  /** 打开反馈入口，由平台自行解析最终地址 */
  openFeedback(): Promise<void>;

  /** 订阅 main 进程打开内置反馈对话框事件（Desktop） */
  onOpenFeedbackDialog?(handler: () => void): () => void;

  /** 订阅 main 进程打开我的工单面板事件（Desktop） */
  onOpenTicketsPanel?(handler: () => void): () => void;

  /** 订阅 main 进程打开设置页并定位分区事件（Desktop） */
  onOpenSettingsSection?(handler: (section: string) => void): () => void;

  /** 打开用户社群入口，由平台自行解析当前语言对应渠道 */
  openCommunity(): Promise<void>;

  /** 查询当前语言下是否存在可用的用户社群入口 */
  canOpenCommunity(locale: Locale): Promise<boolean>;

  /** 在系统文件管理器中打开指定路径 */
  openInFileManager(path: string): Promise<{ success: boolean; error?: string }>;

  /** 使用系统默认应用打开本地文件；普通 Web 平台返回 unsupported。 */
  openExternalFile?(path: string): Promise<{ success: boolean; error?: string }>;

  /** 打开 Quin Computer Use 的完整权限引导。Desktop only。 */
  openCuaPermissionOnboarding?(
    options?: OpenCuaPermissionOnboardingOptions,
  ): Promise<CuaAccessibilitySettingsResult>;
  /** 取消本 renderer 以 operationId 发起的 onboarding participant。Desktop only。 */
  cancelCuaPermissionOnboarding?(operationId: string): void;
  /**
   * 预热并缓存已验证的 Helper 路径 + 指纹，使随后的 dragstart 能同步 startDrag。
   * 必须在拖拽浮窗挂载时调用：Electron 原生拖拽要求在 dragstart 事件链路里同步调用
   * startDrag，等不了 install/verify 这类异步 I/O（否则错过 OS 拖拽手势窗口）。Desktop only。
   */
  prepareCuaHelperPermissionDrag?(): Promise<PrepareCuaHelperPermissionDragResult>;
  /** 从权限浮窗把 Helper.app 拖进 macOS 权限列表。Desktop only。 */
  startCuaHelperPermissionDrag?(): void;

  /** 上报 OAuth state 给 main process，用于 deep link 路由 */
  registerOAuthState(payload: OAuthStateRegistration): void;

  /**
   * 注册 OAuth deep link 回调监听
   * @returns disposer 函数，调用后只移除当前回调
   */
  onOAuthCallback(callback: (url: string) => void): () => void;

  /**
   * 注册支付 deep link 回调监听
   * @returns disposer 函数，调用后只移除当前回调
   */
  onPaymentCallback(callback: (url: string) => void): () => void;

  /** 注册 `quin://share/import?code=...` 导入意图。 */
  onShareImport?(callback: (payload: { shareCode: string }) => void): () => void;

  /** 通知 main process renderer 已就绪，触发缓存的冷启动 deep link 转发 */
  notifyRendererReady(): void;

  /** 触发任务状态对应的系统通知，由宿主环境决定是否真正展示 */
  showTaskNotification(payload: TaskNotificationPayload): void;

  /**
   * 扩展的系统通知（docs/plugins/extension-host.md §18.1 H8）：Main 判断窗口焦点与平台支持后弹出，
   * 返回是否弹出与原因。Web 与手机远控不实现。
   */
  showExtensionNotification?(
    payload: ExtensionNotificationPayload,
  ): Promise<NotificationsShowResult>;

  /** 用户点了扩展通知：Main 恢复并聚焦窗口后回调，带要打开的视图。返回 disposer。 */
  onExtensionNotificationClick?(handler: (click: ExtensionNotificationClick) => void): () => void;

  /** 读取 Desktop Renderer 用户操作 Trace 的当前灰度配置；Web/手机不实现。 */
  getRendererActionTraceConfig?(): Promise<RendererActionTraceConfigV1>;
  /** 订阅 Main 推送的 Renderer 用户操作 Trace 配置；Web/手机不实现。 */
  onRendererActionTraceConfigChanged?(
    callback: (config: RendererActionTraceConfigV1) => void,
  ): () => void;
  /** Renderer → Main：发送已结束的 ui_action batch；严格旁路、fire-and-forget。 */
  reportRendererActionTraceBatch?(batch: RendererActionTraceBatchV1): void;


  /** 同步当前窗口所有 tab 的 workspace 路径到 main 进程（用于跨窗口去重） */
  syncWindowTabs(paths: string[]): void;

  /** 同步当前窗口里 Web 远程控制允许切换的 workspace；Web fallback 可忽略 */
  syncWebRemoteControlWorkspaces?(workspaces: WebRemoteControlWorkspaceTarget[]): void;

  /** 同步当前窗口里 Web 远程控制可展示的 task 快照；Web fallback 可忽略 */
  syncWebRemoteControlTasks?(tasks: WebRemoteControlTaskTarget[]): void;

  /** 注册 Web 远程控制手机端请求重连 workspace 的回调，返回 disposer */
  onWebRemoteControlReconnectWorkspace?(
    handler: (
      request: WebRemoteControlReconnectWorkspaceRequest,
    ) => Promise<WebRemoteControlReconnectWorkspaceResult>,
  ): () => void;

  /** 同步当前窗口的未读 task 数给宿主环境，用于 Dock / 任务栏徽标聚合 */
  syncWindowUnreadCount(count: number): void;
  /** 当前窗口 active task 变化；Main 只在该窗口前台时发布全局 PiP focus。 */
  syncActiveTaskSession(sessionId: string | null): void;

  /** 同步需要 main 进程即时感知的应用设置；Web fallback 可忽略 */
  syncAppSettings?(patch: Partial<AppSettings>): void;

  /**
   * 查询"关闭驻留托盘"能力；桌面端 main 进程探测后返回，Web/手机远控无桥不实现。
   * 设置页据此决定 Linux 上的开关是否置灰。
   */
  getCloseToTrayCapability?(): Promise<DesktopCloseToTrayCapability>;

  /** 快捷键设置页录制态开关；桌面端 main 据此暂时摘除可配置菜单 accelerator，Web 可忽略 */
  setShortcutRecordingActive?(active: boolean): void;

  /**
   * 语音输入全局热键（PRD-Quin-Work.md FR-14.14 ③）。
   *
   * 这是**唯一需要 OS 级按键接管**的能力：注册成功后，即使应用未聚焦，按下这组键也会
   * 触发 `onVoiceHotkeyTriggered`。因此：
   * - 只有 Desktop 实现；Web / 手机远控缺席（浏览器里没有这种东西），
   *   缺席时设置页不渲染这一行，而不是渲染一个按了没反应的控件；
   * - 传空串或缺省 = **注销**当前注册；返回值必须如实区分 registered / unavailable /
   *   invalid，界面据此显示"被系统或其它应用占了"，不允许静默失败；
   * - main 不读设置、不做"该不该注册"的判断（那是设置层的意图），只执行这一条请求。
   */
  setVoiceGlobalHotkey?(accelerator?: string): Promise<VoiceGlobalHotkeyRegistration>;

  /** Renderer → Main：查询 main 侧当前实际注册状态（不改变注册，用于窗口恢复后对账）。 */
  getVoiceGlobalHotkey?(): Promise<VoiceGlobalHotkeyRegistration>;

  /**
   * Main → Renderer：全局热键被按下（应用未聚焦时同样到达）。
   * 事件只描述"哪个键被按了"，开始还是停止录音由 renderer 决定。
   * @returns disposer 函数，调用后只移除当前回调
   */
  onVoiceHotkeyTriggered?(
    handler: (payload: VoiceGlobalHotkeyTriggeredPayload) => void,
  ): () => void;

  /**
   * Main → Renderer：主窗聚焦时把启动器全局热键的按下转发给工作区
   * （工作区按自身语义处理，例如切换输入框语音听写）。返回 disposer。
   */
  onLauncherHotkeyForwarded?(
    handler: (payload: LauncherHotkeyForwardPayload) => void,
  ): () => void;

  /** 注册 main 进程要求聚焦某个 workspace tab 的回调，返回 disposer */
  onFocusTab(handler: (path: string) => void): () => void;

  /** 注册 main 进程触发新建 tab 的回调，返回 disposer */
  onNewTab(handler: () => void): () => void;

  /** 注册 main 进程请求关闭当前上下文的回调，返回 disposer */
  onCloseActiveContextRequest?(handler: () => void): () => void;

  /** 注册内置浏览器 webview 请求打开新页面的回调，返回 disposer */
  onOpenBrowserUrl?(handler: (request: EmbeddedBrowserOpenUrlRequest) => void): () => void;
  /** 注册内置浏览器网页权限弹窗请求（main → renderer），返回 disposer */
  onEmbeddedBrowserPermissionPrompt?(
    handler: (event: EmbeddedBrowserPermissionPromptEvent) => void,
  ): () => void;
  /** 回传用户对内置浏览器权限弹窗的决策（renderer → main） */
  resolveEmbeddedBrowserPermissionPrompt?(request: EmbeddedBrowserPermissionResolveRequest): void;
  /** 读取内置浏览器站点权限记录（设置页「网站权限」） */
  getEmbeddedBrowserSitePermissions?(): Promise<EmbeddedBrowserSitePermissionsSnapshot>;
  /** 修改/删除单条站点权限；返回更新后的快照 */
  setEmbeddedBrowserSitePermission?(
    request: EmbeddedBrowserSitePermissionUpdateRequest,
  ): Promise<EmbeddedBrowserSitePermissionsSnapshot>;
  /** 清空全部站点权限记录 */
  clearEmbeddedBrowserSitePermissions?(): Promise<EmbeddedBrowserSitePermissionsSnapshot>;
  /** 重置单个站点的全部权限记录（删除该 origin 下所有持久决定）；返回更新后的快照 */
  resetEmbeddedBrowserSitePermission?(
    request: EmbeddedBrowserSitePermissionResetRequest,
  ): Promise<EmbeddedBrowserSitePermissionsSnapshot>;
  /** guest 内的导航其实是下载响应（不会提交页面）；用于区分网络失败与下载。 */
  onBrowserViewDownloadStarted?(
    handler: (payload: { webContentsId: number; urls: string[] }) => void,
  ): () => void;
  /** 注册 agent 首次 browser 命令建好受控 view 的回调（自动开 browser-use tab），返回 disposer */
  onBrowserViewReady?(
    handler: (payload: {
      workspaceKey: string;
      remoteSessionId?: string;
      sessionId: string;
      tabId: string;
      browserId: string;
      browserGeneration: number;
    }) => void,
  ): () => void;

  /** browser-use 命中真实 tab 时刷新标签页操作状态，返回 disposer。 */
  onBrowserViewOperation?(handler: (payload: BrowserViewOperationPayload) => void): () => void;

  /** browser visibility capability：显式显示/隐藏当前 IAB browser-use pane。 */
  onBrowserViewVisibility?(
    handler: (payload: {
      visible: boolean;
      workspaceKey: string;
      remoteSessionId: string | undefined;
      sessionId: string;
      tabId?: string;
      browserId: string;
      browserGeneration: number;
    }) => void,
  ): () => void;

  /** Agent setViewportSize 与 renderer 自由尺寸的单 tab 同步事件。 */
  onBrowserViewViewportChanged?(
    handler: (payload: BrowserViewViewportChangedPayload) => void,
  ): () => void;

  /** 注册 main 截图前准备后台 guest 合成表面的回调，返回 disposer。 */
  onBrowserViewScreenshotSurfacePrepare?(
    handler: (payload: BrowserViewScreenshotSurfacePreparePayload) => void,
  ): () => void;

  /** 注册 main 截图完成后释放后台 guest 合成表面的回调，返回 disposer。 */
  onBrowserViewScreenshotSurfaceRelease?(
    handler: (payload: BrowserViewScreenshotSurfaceReleasePayload) => void,
  ): () => void;

  /** 上报目标 guest 已在连续动画帧中稳定的截图合成表面。 */
  browserViewScreenshotSurfaceReady?(payload: BrowserViewScreenshotSurfaceReadyPayload): void;

  onBrowserViewCloseTab?(handler: (payload: BrowserViewCloseTabNotification) => void): () => void;

  /** main 请求 renderer 卸载 guest、保留 logical shell。 */
  onBrowserViewSuspend?(
    handler: (payload: BrowserViewResidencyTransitionPayload) => void,
  ): () => void;

  /** main 请求 renderer 为 suspended shell 重新挂载 guest。 */
  onBrowserViewRestore?(
    handler: (payload: BrowserViewResidencyTransitionPayload) => void,
  ): () => void;

  /** 注册 main 进程触发新建任务的回调，返回 disposer */
  onNewTask(handler: () => void): () => void;

  /** 注册 main 进程触发打开工作区的回调，返回 disposer */
  onOpenWorkspace(handler: () => void): () => void;

  /** 注册 main 进程通过 deep link 直接打开本地工作区目录的回调，返回 disposer */
  onOpenWorkspacePath?(handler: (path: string) => void): () => void;

  /**
   * 注册系统「用 Quin 打开」文件的回调（仅桌面端），返回 disposer。
   * 没有订阅者时 preload 先缓存，第一个订阅者注册时回放，冷启动不丢文件。
   */
  onOpenAttachmentPaths?(handler: (paths: string[]) => void): () => void;

  /** 读取启动器热键的真实注册状态；Web / 旧宿主缺席时界面不渲染状态引导。 */
  getLauncherHotkeyStatus?(): Promise<LauncherHotkeyStatus>;

  /** 强制重新注册启动器热键（授权后「重新检测」），返回注册后的最新状态。 */
  retryLauncherHotkey?(): Promise<LauncherHotkeyStatus>;

  /** 订阅启动器热键状态变化（授权后自动恢复、冲突等），返回 disposer。 */
  onLauncherHotkeyStatusChanged?(
    handler: (status: LauncherHotkeyStatus) => void,
  ): () => void;

  /** 打开 macOS「辅助功能」系统设置页（仅桌面 macOS 可用）。 */
  openLauncherAccessibilitySettings?(): void;

  /** 注册窗口全屏状态变化回调，返回 disposer */
  onWindowFullscreenChanged(handler: (isFullscreen: boolean) => void): () => void;

  /** 读取当前桌面窗口最大化状态与系统原生圆角能力 */
  getDesktopWindowChromeState?(): Promise<DesktopWindowChromeState>;

  /** 注册桌面窗口最大化状态与系统原生圆角能力变化回调 */
  onDesktopWindowChromeStateChanged?(
    handler: (state: DesktopWindowChromeState) => void,
  ): () => void;

  /** 同步读取当前原生窗口控制区安全边距，用于首屏启动态初始化 */
  getWindowControlsOverlayMetrics?(): WindowControlsOverlayMetrics | null;

  /** 注册原生窗口控制区安全边距变化回调，返回 disposer */
  onWindowControlsOverlayChanged?(
    handler: (metrics: WindowControlsOverlayMetrics) => void,
  ): () => void;

  /** 同步读取当前桌面窗口页面缩放档位；Web fallback 可返回默认 0 */
  getDesktopZoomLevel?(): Promise<DesktopZoomState>;

  /** 注册当前桌面窗口页面缩放档位变化回调，返回 disposer */
  onDesktopZoomLevelChanged?(handler: (state: DesktopZoomState) => void): () => void;

  /** 注册用户点击系统通知后跳转到对应任务的回调，返回 disposer */
  onTaskNotificationClick(handler: (taskId: string) => void): () => void;

  /**
   * 显式 App 导航能力：只在桌面导航 owner 挂载时注册，返回真实导航提交结果。
   * 可选：Web 与手机壳没有这条 Electron 通道，缺席即表示本平台不接收桌面导航。
   */
  onAppControlNavigation?(handler: AppNavigationHandler): () => void;

  /** 导出日志：打包 ~/.quin/v2 及外部 agent 日志为 zip 并在系统文件浏览器中显示 */
  exportLogs(): Promise<{ success: boolean; path?: string; error?: string }>;

  /** 截取当前窗口，用于错误反馈携带现场画面；Web fallback 可返回 null */
  captureWindowScreenshot?(): Promise<WindowScreenshotResult | null>;

  /** `<webview>` guest 上报；active=true 表示 agent 无 tabId 命令优先读取当前可见页。 */
  /** 可信宿主导航自己承载的 guest；main 负责本地 HTML 的目录授权。 */
  browserViewLoadUrl?(payload: { webContentsId: number; url: string }): Promise<void>;

  /**
   * 特权动作（外部打开、设计写回）用页面地址换 main 验签还原的源 HTML 地址；
   * 签名不符、越界、多链接或非 HTML 时返回 null。
   */
  resolveBrowserPreviewSource?(url: string): Promise<string | null>;

  /** 本地语音引擎状态（引擎与模型均在运行时按需下载）。 */
  voiceEngineStatus?(model?: VoiceEngineModel): Promise<VoiceEngineStatusPayload>;
  /** 下载引擎运行库与指定模型；进度通过 onVoiceEngineProgress 订阅。 */
  voiceEngineDownload?(model: VoiceEngineModel): Promise<VoiceEngineStatusPayload>;
  /** 只补下载声纹模型（CAM++）：ASR 已就绪但缺声纹模型的老用户使用；已就绪直接跳过。 */
  voiceEngineEnsureSpeakerModel?(): Promise<VoiceEngineStatusPayload>;
  /** 删除已下载的引擎与模型。 */
  voiceEngineRemove?(): Promise<void>;
  /** 本地识别：16 kHz 单声道 float32 PCM（-1..1），返回识别文本。 */
  voiceEngineTranscribe?(request: {
    sampleRate: number;
    samples: Float32Array;
    /** 识别档位；缺省 SenseVoice。 */
    model?: VoiceEngineModel;
  }): Promise<{ text: string }>;
  /** 订阅下载进度；返回取消订阅。 */
  onVoiceEngineProgress?(
    handler: (progress: VoiceEngineProgressPayload) => void,
  ): () => void;
  /** 远程 ASR「测试连接」：main 侧发一段 0.6 秒探测音频并返回耗时。 */
  voiceRemoteAsrTest?(request: VoiceRemoteAsrTestRequest): Promise<VoiceRemoteAsrTestResult>;

  /**
   * 会议助手（桌面专属）。所有方法缺失 = 旧 preload，UI 用能力检测决定是否显示入口。
   * 音频只从 renderer 流向 main 的 VAD/识别，从不落盘。
   */
  meetingList?(query?: MeetingListQuery): Promise<MeetingListEntry[]>;
  meetingDetail?(meetingId: string): Promise<MeetingDetail | null>;
  meetingStart?(request: {
    title?: string;
    sourceApp?: string;
    language?: string;
  }): Promise<MeetingRecord>;
  meetingSetStatus?(request: {
    meetingId: string;
    action: "pause" | "resume" | "end";
  }): Promise<void>;
  meetingRename?(request: { meetingId: string; title: string }): Promise<void>;
  /** 会议分组列表（左侧「分组」区）。 */
  meetingListGroups?(): Promise<MeetingGroup[]>;
  meetingCreateGroup?(request: { name: string }): Promise<MeetingGroup>;
  /** 改名 / 移动到分组 / 归档 / 本场匿名统一入口（未提供的字段保持不变）。 */
  meetingUpdate?(request: {
    meetingId: string;
    title?: string;
    groupId?: string | null;
    archived?: boolean;
    speakerAnonymous?: boolean;
  }): Promise<MeetingRecord>;
  meetingDelete?(meetingId: string): Promise<void>;
  meetingFeedAudio?(request: {
    meetingId: string;
    source: MeetingAudioSource;
    samples: Float32Array;
  }): Promise<void>;
  onMeetingEvent?(handler: (event: MeetingCaptureEvent) => void): () => void;
  /** 检测到会议应用正在占用麦克风（只提示，绝不自动录音）；窗口标题命中时附 windowTitle。 */
  onMeetingDetected?(
    handler: (payload: { appName: string; windowTitle?: string }) => void,
  ): () => void;
  meetingSettings?(): Promise<MeetingSettings>;
  meetingUpdateSettings?(patch: Partial<MeetingSettings>): Promise<MeetingSettings>;
  /** 保存纪要正文（P3；生成在 renderer，校验与落库在 main）。 */
  meetingSaveSummary?(request: {
    meetingId: string;
    template: MeetingSummaryTemplate;
    content: string;
    modelLabel?: string;
  }): Promise<void>;
  /** 保存待办列表（整表替换）。 */
  meetingSaveTodos?(request: { meetingId: string; todos: MeetingTodo[] }): Promise<void>;
  /** 导出会议：Markdown / Word（.doc）/ PDF / SRT / VTT；保存位置由用户在系统对话框中决定。 */
  meetingExport?(request: {
    meetingId: string;
    format: "markdown" | "docx" | "pdf" | "srt" | "vtt";
  }): Promise<{ saved: boolean; path?: string }>;
  /** 说话人改名（空串清名）。 */
  meetingSpeakerRename?(request: {
    meetingId: string;
    speakerId: string;
    name: string;
  }): Promise<MeetingSpeaker | null>;
  /** 手动合并说话人（默认记撤销）。 */
  meetingSpeakerMerge?(request: {
    meetingId: string;
    fromSpeakerId: string;
    intoSpeakerId: string;
  }): Promise<void>;
  /** 改派片段说话人（null 清空）。 */
  meetingSpeakerAssignSegment?(request: {
    meetingId: string;
    segmentId: string;
    speakerId: string | null;
  }): Promise<void>;
  /** 撤销最近一条说话人/逐字稿用户操作。 */
  meetingSpeakerUndo?(request: { meetingId: string }): Promise<boolean>;
  /** 保存说话人猜名。 */
  meetingSpeakerSaveGuess?(request: {
    meetingId: string;
    speakerId: string;
    name: string;
    evidence: string;
    segmentId?: string;
  }): Promise<void>;
  /** 否决说话人猜名。 */
  meetingSpeakerRejectGuess?(request: { meetingId: string; speakerId: string }): Promise<void>;
  /** 把该说话人的声纹登记进跨会议声纹库。 */
  meetingSpeakerRegisterVoice?(request: {
    meetingId: string;
    speakerId: string;
    name: string;
  }): Promise<MeetingVoiceProfile | null>;
  /** 采用声纹库建议匹配。 */
  meetingSpeakerUseSuggestion?(request: {
    meetingId: string;
    speakerId: string;
  }): Promise<void>;
  meetingVoiceLibraryList?(): Promise<MeetingVoiceProfile[]>;
  meetingVoiceLibraryRename?(request: { id: string; name: string }): Promise<MeetingVoiceProfile | null>;
  meetingVoiceLibraryRemove?(request: { id: string }): Promise<boolean>;
  /** 编辑逐字稿片段文本。 */
  meetingSegmentEdit?(request: {
    meetingId: string;
    segmentId: string;
    text?: string;
  }): Promise<MeetingSegment | null>;
  /** 删除逐字稿片段。 */
  meetingSegmentRemove?(request: { meetingId: string; segmentId: string }): Promise<boolean>;
  /** 取消即将触发的自动结束。 */
  meetingAutoEndCancel?(request: { meetingId: string }): Promise<void>;

  browserViewAttachGuest?(payload: {
    key: string;
    webContentsId: number;
    active?: boolean;
    workspaceKey?: string;
    remoteSessionId?: string;
    /** human browser tab 的对话归属；缺失时 main 必须保持不可认领，避免跨对话泄漏。 */
    sessionId?: string;
    residencyGeneration?: number;
  }): Promise<BrowserGuestAttachResult>;

  /** 重建 `<webview>` 前让 main 精确断开旧 guest 的 CDP；false 时不得销毁旧节点。 */
  browserViewDetachGuest?(payload: { key: string; webContentsId: number }): Promise<boolean>;

  /** 用户显式关闭 Browser tab；与 budget suspend 使用不同 IPC authority。 */
  browserViewCloseTab?(payload: BrowserViewCloseTabRequest): Promise<void>;

  /** 上报 selected/visible/loading 与恢复元数据。 */
  browserViewReportResidency?(payload: BrowserViewResidencyReportPayload): Promise<void>;

  /** renderer 已按指定 generation 卸载 guest。 */
  browserViewSuspendReady?(payload: { tabId: string; generation: number }): Promise<void>;

  /** 用户选中 suspended tab 时请求 main single-flight 恢复。 */
  browserViewEnsureResident?(payload: BrowserViewCloseTabRequest): Promise<void>;

  /** workspace/task 启动时读取持久化 logical shells。 */
  browserViewRestoreTabs?(
    payload: BrowserViewRestoreTabsRequest,
  ): Promise<BrowserViewRestoredTabShell[]>;

  /** Renderer 自由尺寸回写 main；null 表示恢复宿主自然 viewport。 */
  browserViewUpdateViewport?(payload: {
    tabId: string;
    viewport: BrowserViewportSize | null;
  }): Promise<void>;

  /** 从自动发现的本机 Chrome Profile 一次性导入 Cookie 与 LocalStorage。 */
  importChromeBrowserData?(
    options?: ChromeBrowserDataImportOptions,
  ): Promise<ChromeBrowserDataImportResult>;

  /** 清理内置浏览器持久化分区；cache 模式保留认证数据，all 模式清理全部站点数据。 */
  clearEmbeddedBrowserData?(mode: "cache" | "all"): Promise<EmbeddedBrowserDataClearResult>;

  /** Chrome 扩展连接器状态；仅桌面端提供。 */
  getChromeExtensionBridgeStatus?(): Promise<ChromeExtensionBridgeStatus>;

  /** Chrome 扩展连接/断开时推送最新状态，返回 disposer。 */
  onChromeExtensionBridgeStatusChanged?(
    callback: (status: ChromeExtensionBridgeStatus) => void,
  ): () => void;

  /** 把随包扩展同步到稳定目录并在系统文件管理器中打开，供用户在 Chrome 中加载。 */
  openChromeExtensionDirectory?(): Promise<ChromeExtensionDirectoryOpenResult>;

  /** 打开所选浏览器的扩展页（chrome://extensions 等）；仅桌面端提供。 */
  openBrowserExtensionsPage?(
    browser: BrowserUseExtensionBrowser,
  ): Promise<BrowserExtensionsPageOpenResult>;

  /** 注册新版本已下载完毕的回调，参数为新版本号，返回 disposer */
  onUpdateReady(callback: (version: string) => void): () => void;

  /** 注册"手动检查更新"结果的回调（用于 toast 反馈），返回 disposer */
  onUpdateCheckResult(callback: (payload: UpdateCheckResultPayload) => void): () => void;

  /** 注册自动更新持续状态变化的回调，返回 disposer */
  onUpdateStateChanged?(callback: (payload: UpdateStatePayload) => void): () => void;

  /** 主动读取当前自动更新状态，用于菜单打开时补偿异步事件丢失 */
  getUpdateState?(): Promise<UpdateStatePayload>;

  /** 用户在更新弹窗中确认开始下载当前已发现版本 */
  downloadUpdate(): Promise<void>;

  /** 用户在更新弹窗中取消当前下载中的更新 */
  cancelUpdateDownload(): Promise<void>;

  /** 打开桌面端独立更新窗口；非桌面端可不实现并回退到内嵌弹窗 */
  openUpdateStatusWindow?(): Promise<void>;

  /** 读取桌面端自动更新偏好；非桌面端可返回默认值 */
  getAutoUpdatePreferences?(): Promise<{
    autoDownloadAndInstallUpdates: boolean;
  }>;

  /** 写入“以后自动下载并安装更新”偏好；非桌面端可 no-op */
  setAutoDownloadAndInstallUpdates?(enabled: boolean): Promise<void>;

  /** 用户跳过当前已发现版本；main 进程负责按当前通道持久化 */
  skipUpdateVersion(version: string): Promise<void>;

  /** 查询桌面端当前正在运行的会话数量；非桌面端可返回 0 */
  getDesktopSessionActivity?(): Promise<{
    runningAgentSessionCount: number;
  }>;

  /** 开发环境 stdio tap proxy 开关状态；非桌面平台可不实现 */
  getQuinStdioTapDevState?(): Promise<QuinStdioTapDevState>;

  /** 是否为本地开发运行形态；桌面端用 !app.isPackaged 注入，Web 端可省略。 */
  isLocalDevelopmentRuntime?: boolean;

  /** 设置文件由桌面菜单命令更新后的通知，renderer 用于刷新 settings snapshot。 */
  onSettingsChanged?(callback: () => void): () => void;

  /** 桌面主进程解析后的应用语言变化；独立轻量窗口没有 settingService 时使用。 */
  onApplicationLocaleChanged?(callback: (locale: Locale) => void): () => void;

  /** 宿主系统语言；桌面端由 main 进程读取，Web 端可回退到 navigator.language。 */
  getSystemLocale?(): Promise<Locale>;

  /** 注册更新完成后的版本说明，返回 disposer */
  onPostUpdateReleaseNotes(callback: (payload: PostUpdateReleaseNotesPayload) => void): () => void;

  /** 标记当前版本说明已读，允许 main 进程清理持久化状态 */
  acknowledgePostUpdateReleaseNotes(version: string): Promise<void>;

  /** 用户确认重启安装更新 */
  quitAndInstallUpdate(): Promise<void>;

  /** 获取系统中已安装的编辑器/终端列表（含图标）；传入文件路径时追加匹配扩展名的阅读器 */
  getInstalledEditors(filePath?: string): Promise<EditorInfo[]>;
  /** 重新确认系统关联后，列出可以打开该文件的应用（含默认标记与图标）。 */
  getFileApplications?(target: FileApplicationTarget): Promise<FileApplicationInfo[]>;
  /** 重新确认系统关联后，使用该应用打开本机文件。 */
  openFileWithApplication?(
    applicationId: string,
    target: FileApplicationTarget,
  ): Promise<{ success: boolean; error?: string }>;

  /** 用指定编辑器打开路径 */
  openInEditor(
    editorId: string,
    path: string,
    options?: OpenInEditorOptions,
  ): Promise<{ success: boolean; error?: string }>;

  /** 执行桌面窗口级命令（标题栏菜单、缩放、窗口控制等）。
   *  返回值直通 main 进程 handler 的 return（大多数命令无返回值；
   *  GetCuaOsSupport 返回 CuaOsSupport），因此放宽为 unknown。 */
  executeDesktopCommand(command: DesktopCommandId): Promise<unknown>;

  /** 同步应用菜单语言，驱动 main 进程重建原生菜单 */
  setApplicationLocale(locale: Locale): Promise<void>;

  /**
   * 保存 Agent 回复语言（空串清除）；Main 写盘后广播 settings-changed，各窗口的本地 Host 应答 CLI。
   * Web 远控没有这个方法，设置页据此显示「请在本机设置」。
   */
  setReplyLanguage?(language: string): Promise<void>;

  /** 同步桌面标题栏亮/暗色，驱动原生窗口控制按钮配色 */
  setTitleBarTheme(theme: DesktopTitleBarTheme): Promise<void>;

  /** 在指定坐标弹出标题栏原生菜单（仅 Windows/Linux 桌面实现） */
  popupAppMenu?(menuId: DesktopAppMenuId, position: DesktopAppMenuPosition): Promise<void>;

  /** 订阅原生菜单触发的界面动作，返回 disposer */
  onDesktopMenuCommand?(callback: (command: DesktopMenuCommand) => void): () => void;

  /** 获取当前设备的稳定标识符
   *
   * - 桌面端：基于 userData 路径的 SHA-256，始终稳定且唯一
   * - 手机端（Web 远程控制）：物理属性指纹（browserPlatform | screen.width | screen.height | colorDepth），
   *   抗浏览器/网络/语言/时区变化，换手机才会变
   */
  getDeviceId(): string;
}
