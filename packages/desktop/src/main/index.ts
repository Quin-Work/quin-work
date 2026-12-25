import { installRequestSecurityDiagnostics } from "./request-security-edition/index.js";
/* eslint-disable max-lines */
import "./desktopEarlyDataBaseDirBootstrap.js";
import "./desktopEarlyChromiumHardwareAccelerationBootstrap.js";
import { powerSaveBlocker } from "electron";
import { ensurePrivateQuinDataDirectories } from "@quin/services/node";
import {
  onLocalDatabaseStartupReady,
  configureDatabaseStartupQuit,
} from "./databaseStartupRelay.js";
import { readBootstrapApplicationLocale } from "./desktopApplicationLocaleBootstrap.js";
import { ensureDesktopDeviceMidSync } from "./desktopDeviceMid.js";
import {
  createDesktopContextPromptRollout,
  createElectronDesktopContextPromptConfigFetcher,
} from "./desktopContextPromptRollout.js";
import { buildBrowserViewCloseTabNotification } from "./browserView/browserCloseTabNotification.js";
import { BrowserGuestManager } from "./browserView/browserGuestManager.js";
import {
  createChromeExtensionBrowserBridge,
  registerChromeExtensionIpcHandlers,
  syncChromeExtensionDirectory,
} from "./browserView/chromeExtension/index.js";
import { createElectronBrowserWebmRecorder } from "./browserView/electronBrowserWebmRecorder.js";
import { installBrowserRestoreBootstrapProtocol } from "./browserView/browserRestoreBootstrapProtocol.js";
import {
  createLocalMediaPreviewPathRegistry,
  installLocalMediaPreviewProtocol,
  registerLocalMediaPreviewScheme,
} from "./localMediaPreviewProtocol.js";
import { createDesktopBrowserScreenshotSurfaceCoordinator } from "./browserView/browserScreenshotSurfaceCoordinatorWiring.js";
import { EMBEDDED_BROWSER_PARTITION } from "./browserDataManager.js";
import {
  BROWSER_LOCAL_PREVIEW_PRIVILEGES,
  installBrowserLocalPreview,
} from "./browser-local-preview/index.js";
import { EmbeddedBrowserJavaScriptDialogController } from "./embeddedBrowserJavaScriptDialog.js";
import {
  browserOperationResetsResizeBaseline,
  resolveBrowserOperationTabId,
} from "./browserView/browserOperationIndicator.js";
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  MessageChannelMain,
  nativeImage,
  protocol,
  session,
  webContents,
} from "electron";
import type { UtilityProcess as ElectronUtilityProcess } from "electron";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { join } from "node:path";
import { homedir, hostname } from "node:os";
import { enablePrivateFileKeyFallback } from "@quin/shared/credential-security";
import {
  createCredentialService,
  createSettingService,
  buildRuntimeProcessEnvPatch,
  captureLoginShellEnvSnapshot,
  getConversationWorkspaceDir,
  getQuinDataRootDir,
  normalizeRuntimeProcessEnv,
  setDataBaseDir,
} from "@quin/services/node";
import {
  desktopMenuMessageIds,
  dataBaseDirRecoveryRequestSchema,
  type HostDataBaseDirUpdateResult,
  type Locale,
  type AppSettings,
  type AppSettingsPatch,
  PlatformChannels,
  QUIN_ENV,
  QUIN_PRODUCT_FLAVOR,
  QUIN_AUTO_UPDATE_ENABLED,
  DEFAULT_QUIN_ENDPOINT_ORIGIN,
  DEFAULT_LOCALE,
  TEST_QUIN_ENDPOINT_ORIGIN,
  QUIN_VERSION,
  buildQuinEndpointUrls,
  resolveWebRemoteControlRelayWsUrl,
  resolveQuinEndpointOrigin,
  type UpdateStatePayload,
  type HostQuitBlocker,
  HostMessageTypes,
  InternalChannels,
  DesktopPetChannels,
  DESKTOP_PET_SCALE_DEFAULT,
} from "@quin/shared";
import { registerDesktopCaptureBrowserGuestPageIpcHandler } from "./desktopCaptureBrowserGuestPage.js";
import { logger, webRemoteControlRelayLogger } from "./logger.js";
import { createCuaPipFocusRouter, resolveCuaPipWindowKey } from "./cuaPipFocusRouter.js";
import {
  acknowledgePostUpdateReleaseNotes,
  getAutoUpdaterState,
  hydratePendingPostUpdateReleaseNotes,
  initAutoUpdater,
  onAutoUpdaterStateChanged,
  refreshAutoUpdaterReleaseChannel,
  resolveUpdateFeedSourceFromStartupConfig,
  syncAutoUpdaterStateToWindow,
  syncPostUpdateReleaseNotesToWindow,
  syncReadyUpdateToWindow,
} from "./autoUpdater.js";
import { BroadcastHub } from "./broadcastHub.js";
import { TaskRealtimeBus } from "./taskRealtimeBus.js";
import {
  resolveAppShutdownPolicy,
  selectAppShutdownPolicy,
  type AppShutdownKind,
} from "./appShutdownPolicy.js";
import { createPrimaryWindowCoordinator } from "./primaryWindowCoordinator.js";
import { isAuxiliaryWindow } from "./auxiliaryWindows.js";
import {
  getDesktopPetMenuWindow,
  getDesktopPetRuntime,
  getDesktopPetTaskPopupWindow,
  getDesktopPetWindow,
  registerDesktopPet,
} from "./desktopPet/index.js";
import { createTempTextAttachment } from "./tempTextAttachment.js";
import { flushMainE2ECoverage } from "./e2eCoverage.js";
import { resolveStartupWindowBootstrap, type StartupWindowBootstrap } from "./startupWorkspace.js";
import {
  createStartupDeepLinkConsumptionGate,
  type ExplicitStartupWorkspaceRequest,
  resolveExplicitStartupWorkspaceBootstrap,
} from "./startupWorkspaceDeepLinkGate.js";
import { createWebRemoteControlManager } from "./webRemoteControlManager.js";
import { createNodeWebRemoteControlRelayAuthProvider } from "./webRemoteControlRelayAuthProvider.js";
import { createWebRemoteControlRelayAuthStorageProvider } from "./webRemoteControlRelayAuthStorageProvider.js";
import { createWebRemoteControlFeatureGate } from "./webRemoteControlFeatureGate.js";
import { reconnectWebRemoteControlWorkspaceInRenderer } from "./webRemoteControlRendererReconnect.js";
import { sendWebRemoteControlStatusChangedToWindow } from "./webRemoteControlStatusEvents.js";
import { executeDesktopCommand, showRendererCrashDialog } from "./desktopCommandHandlers.js";
import { clampDesktopZoomLevel, resolveDesktopZoomLevelFromFactor } from "./desktopZoom.js";
import {
  getDesktopMenuLabel as getDesktopMenuLabelByLocale,
  rebuildApplicationMenu,
  resolveSystemApplicationLocale,
  updateQuinStdioTapDevMenuState,
} from "./desktopApplicationMenu.js";
import { applyAppIcon, guardWindowNavigation } from "./desktopWindowChrome.js";
import { ensureWindowsDevTaskbarShortcut } from "./desktopDevTaskbarShortcut.js";
import { resolveWindowsAppUserModelIdForFlavor } from "../../scripts/desktop-product-identity.mjs";
import type { DesktopWindowSize } from "./desktopWindowSize.js";
import { maybeWarnArchitectureMismatch } from "./desktopArchitectureGuard.js";
import { maybeBlockStartupForForceUpdate } from "./forceUpdateGuard.js";
import { createDesktopTray, updateWindowsDesktopTrayMenu } from "./desktopTray.js";
import {
  createCloseToTrayCapabilityMonitor,
  resolveCloseToTrayBootstrapValue,
  resolveCloseToTrayRuntimeValue,
  resolveCloseToTraySupported,
} from "./desktopTraySupport.js";
import { createWindowsCuaOperationIndicator } from "./windowsCuaOperationIndicator.js";
import {
  configureDockMenu,
  createWindow,
  focusWorkspaceInExistingWindow,
  showCurrentWindowFromDock,
  syncApplicationUnreadBadge,
  handleDesktopWindowCloseRequest,
} from "./desktopWindowLifecycle.js";
import { resolveQuinBuiltinProviderConfigFilePath } from "./desktopProviderConfig.js";
import {
  getCredentialsDir,
  isDockerDaemonAvailable,
  listSSHConfigAliases,
  listAvailableDockerContainers,
  listAvailableWSLDistros,
  loadHostProcessEnvFromLocalFiles,
  resolveBundledGlmBinaryPath,
  resolveRemoteAssetDirs,
  resolveQuinEndpointEnvBaseOrigin,
  resolvePreinstalledEntryShimPath,
  desktopRuntimeEnv,
  runtimeApplicationName,
  runtimeHomePath,
  runtimeSessionDataPath,
  runtimeUserDataPath,
  shouldUseElectronDefaultUserDataPath,
} from "./desktopRuntimeEnv.js";
import {
  disposeHostProcess,
  disposeHostProcessAndWait,
  listDisposingHostProcesses,
  loadWindow,
  spawnHostProcess,
} from "./desktopHostProcess.js";
import { spawnCronScheduler, type CronSchedulerHandle } from "./desktopCronScheduler.js";
import {
  loadPreinstalledToolsCatalog,
  spawnPreinstalledToolsProcess,
  type PreinstalledToolsProcessHandle,
} from "#src/preinstalled-tools/index.js";
import { resolvePreinstalledToolsRelease } from "@quin/shared/preinstalled-tools";
import {
  clearOAuthRoutesForWindow,
  handleDeepLink,
  handleOpenAttachmentPaths,
  handleOpenWorkspacePath,
  registerDeepLinkProtocol,
  resolveExternalWorkspaceOpenDialogCopy,
} from "./desktopOAuthDeepLink.js";
import { handleSecondInstanceWorkspaceRequest } from "./desktopSecondInstanceDeepLink.js";
import { installFinderOpenFolderWorkflow } from "./desktopFinderOpenFolderWorkflow.js";
import { installWindowsOpenFolderContextMenu } from "./desktopWindowsOpenFolderContextMenu.js";
import {
  createDeepLinkSingleInstanceData,
  extractWorkspaceOpenPath,
  extractDeepLinkUrlFromArgs,
  extractOpenAttachmentPathsFromArgs,
  extractOpenAttachmentPathsFromSingleInstanceData,
  extractOpenWorkspacePathFromArgs,
  isWorkspaceOpenUrl,
} from "./desktopDeepLinkUrl.js";
import { createRemoteWorkspaceSessionManager } from "./desktopRemoteSessions.js";
import { resolveCanonicalWslTarget } from "./desktopWslTargetResolver.js";
import {
  listRegisteredHostAgentProcessIds,
  setBrowserUseGuestWebContentsIdsProvider,
} from "./resourceManagerWindow.js";
import { createWebRemoteControlSharedHostAttachments } from "./webRemoteControlSharedHostAttachments.js";
import { createDesktopHelpConfigReader } from "./desktopHelpConfig.js";
import { registerPlatformIpcHandlers } from "./desktopMainIpcPlatform.js";
import {
  registerAppControlNavigationIpc,
  requestAppNavigation,
} from "#src/app-control-navigation/main.js";
import {
  createDesktopLauncherService,
  type DesktopLauncherService,
} from "./desktopLauncherService.js";
import { createDesktopHotkeyBackend } from "./desktopHotkeyBackend.js";
import {
  RESIDUAL_QUIN_COMMAND_MARKERS,
  terminateResidualQuinProcesses,
} from "./desktopResidualProcessCleanup.js";
import {
  createForegroundSelection,
  createNativeScreenCapture,
} from "./desktopNativeCapture.js";
import {
  createDesktopScreenshotService,
  type DesktopScreenshotService,
} from "./desktopScreenshotService.js";
import { GlobalHotkeyArbitrator } from "./launcherHotkeyArbitrator.js";
import { createLauncherHostBridge } from "./desktopLauncherHostBridge.js";
import { createLocalOcrRunner } from "./desktopLocalOcr.js";
import { registerVoiceEngineIpc } from "./voiceEngineIpc.js";
import { registerMeetingIpc } from "./meetingIpc.js";
import {
  loadCliMcpFromUserDirectory,
  migrateLegacyCommonMcp,
  saveCliMcpToUserDirectory,
} from "./mcpUserDirectory/index.js";
import { registerRemoteIpcHandlers } from "./desktopMainIpcRemote.js";
import { applyDesktopChromiumNetworkPolicies } from "./desktopNetworkPolicy.js";
import { applyDesktopContentSecurityPolicy } from "./desktopCsp.js";
import { applyEmbeddedBrowserPermissionPolicy } from "./embeddedBrowserPermissionPolicy.js";
import { createEmbeddedBrowserSitePermissionStore } from "./embeddedBrowserSitePermissionStore.js";
import {
  createEmbeddedBrowserPermissionUiBridge,
  setActiveEmbeddedBrowserPermissionUiBridge,
} from "./embeddedBrowserPermissionUiBridge.js";
import {
  findWindowsProcessesReferencingResourceMarkers,
  probeWindowsPackagedResourceWritable,
  resolveWindowsPackagedResourceLockMarkers,
  runWindowsUpdateProcessCleanup,
  snapshotWindowsPackagedResources,
  WINDOWS_UPDATE_LOCK_RELEASE_GRACE_MS,
} from "./windowsInstallResourceLocks.js";
import {
  PLUGIN_SANDBOX_PRIVILEGED_SCHEME,
  getPluginSandboxHost,
  installPluginSandboxHost,
} from "./pluginSandbox/index.js";
import { createExtensionHostSupervisor } from "./extensionHostSupervisor.js";

registerLocalMediaPreviewScheme(protocol, [
  PLUGIN_SANDBOX_PRIVILEGED_SCHEME,
  BROWSER_LOCAL_PREVIEW_PRIVILEGES,
]);
const localMediaPreviewPathRegistry = createLocalMediaPreviewPathRegistry();

// e2e 由 Chromedriver 管理远程调试端口；如果这里继续固定到 9229，
// 会和开发态已打开的 Quin Dev 抢端口，导致 WebDriver session 创建前白屏超时。
// 仅本地开发运行默认开启远程调试端口，并允许 e2e 通过环境变量交给 Chromedriver 接管。
if (!app.isPackaged && process.env.QUIN_DISABLE_FIXED_REMOTE_DEBUGGING_PORT !== "1") {
  app.commandLine.appendSwitch("remote-debugging-port", "9229");
}

app.setName(runtimeApplicationName);
if (runtimeHomePath) {
  app.setPath("home", runtimeHomePath);
}
if (!shouldUseElectronDefaultUserDataPath) {
  if (!runtimeUserDataPath || !runtimeSessionDataPath) {
    throw new Error(
      "Desktop runtime data paths are required when Electron default userData is disabled",
    );
  }
  app.setPath("userData", runtimeUserDataPath);
  app.setPath("sessionData", runtimeSessionDataPath);
}
process.title = runtimeApplicationName;

// Windows 任务栏身份必须在创建任何窗口之前声明；放在 app.whenReady 里虽然通常
// 也能生效，但开发态若窗口先被预热/恢复，Shell 会先按 electron.exe 缓存 Electron 图标。
if (process.platform === "win32") {
  app.setAppUserModelId(
    resolveWindowsAppUserModelIdForFlavor(QUIN_PRODUCT_FLAVOR, {
      isPackaged: app.isPackaged,
    }),
  );
}

process.on("unhandledRejection", (reason) => {
  logger.error("unhandledRejection:", reason);
});

const iconPath =
  process.platform === "win32"
    ? app.isPackaged
      ? join(process.resourcesPath, "icon_windows.png")
      : // 开发态用 .ico：Windows 的窗口图标在任务栏上对 ICO 的支持最完整
        //（PNG 会被转成 HICON，但任务栏分组图标不总是跟随），同时它也是打包 exe 用的同一份资源。
        join(import.meta.dirname, "../../build/icon.ico")
    : app.isPackaged
      ? join(process.resourcesPath, "icon.png")
      : join(import.meta.dirname, "../../build/icon.png");
const linuxDesktopIntegrationIconPath =
  process.platform === "linux"
    ? app.isPackaged
      ? join(process.resourcesPath, "icon_512x512.png")
      : join(import.meta.dirname, "../../build/icons/512x512.png")
    : iconPath;
// 冷启动竞态修复：初值取 setting.json 里持久化的界面语言（同步读取），而不是 DEFAULT_LOCALE。
// 以前要等 whenReady 异步读完设置才赋值，这之前 main 侧已可读取的文案（菜单、外链确认弹窗等）
// 会退回 zh-CN。首次启动没有设置文件时仍是 DEFAULT_LOCALE，随后由 whenReady 按系统语言确定。
const bootstrapApplicationLocale = readBootstrapApplicationLocale();
let currentApplicationLocale: Locale = bootstrapApplicationLocale ?? DEFAULT_LOCALE;
/**
 * Agent 回复语言的实时值（docs/i18n/agent-reply-language.md）。每个窗口有自己的 Local Host，
 * 所以由 Main 持有、写盘后推送给所有 Host；Host 只认 InitLocal 初值与 reply-language-changed。
 * 启动时在 spawn 任何 Host 之前从 setting.json 读初值。
 */
let currentReplyLanguage: string | null = null;
// 快捷键用户覆盖的同步快照：标题栏弹出菜单（IPC handler 同步调用）需要立即拿到，
// 不能为了一次 popup 去 await setting 服务。rebuildMenu 每次读设置时顺手刷新。
let currentShortcutBindings: Record<string, string[]> | undefined;
let closeToTrayOnWindows = true;
// 开机自启动（Windows/macOS 系统登录项）。默认关闭；系统登录项由设置文件单向覆盖，
// 变更时与每次启动都对齐一次，见 applyAutoLaunchLoginItem。
let autoLaunchOnStartup = false;
// 开机启动（Windows 登录项）携带的启动参数：静默驻留托盘、不弹主窗口。
const AUTO_LAUNCH_HIDDEN_ARG = "--hidden";
// CR-01：托盘实例创建结果（模块级，关窗分支读取）。DBus 能力探测通过不等于 Electron
// Tray 创建成功；隐藏窗口前必须确认最终用户入口真实存在，否则隐藏即失联。
let desktopTrayReady = false;
// 关闭驻留托盘能力 monitor（spec：docs/desktop/linux-close-to-tray.md）。
// Linux 关窗分支是同步回调，只能读缓存；启动后首次探测完成前按"不可用"安全默认。
const closeToTrayCapabilityMonitor = createCloseToTrayCapabilityMonitor({
  platform: process.platform,
});
// keep-awake：全局开关 keepAwakeWhileRunning。打开后主进程持有
// powerSaveBlocker("prevent-app-suspension")，阻止系统闲置休眠（防不了合盖/手动睡眠）。
// 不再绑定闲时任务活跃计数——设置页「常规」与 Automations 入口镜像同一配置。
let keepAwakeWhileRunning = false;
let powerSaveBlockerId: number | null = null;
function reconcileKeepAwakeBlocker(): void {
  const shouldBlock = keepAwakeWhileRunning;
  if (shouldBlock && powerSaveBlockerId === null) {
    powerSaveBlockerId = powerSaveBlocker.start("prevent-app-suspension");
    logger.info(`[keep-awake] powerSaveBlocker started id=${powerSaveBlockerId}`);
  } else if (!shouldBlock && powerSaveBlockerId !== null) {
    try {
      powerSaveBlocker.stop(powerSaveBlockerId);
    } catch {
      // 忽略：id 可能已失效。
    }
    logger.info(`[keep-awake] powerSaveBlocker stopped id=${powerSaveBlockerId}`);
    powerSaveBlockerId = null;
  }
}

const embeddedBrowserDialogController = new EmbeddedBrowserJavaScriptDialogController({
  iconPath,
  getLocale: () => currentApplicationLocale,
  logger,
});
// 内置浏览器导出 PNG/PDF 与选元素截图：只能在 main 取帧，renderer 侧 webview.capturePage() 会原生崩溃。
registerDesktopCaptureBrowserGuestPageIpcHandler({
  warn: (...args: unknown[]) => logger.warn(...(args as [unknown])),
});

ipcMain.on(PlatformChannels.EmbeddedBrowserJavaScriptDialog, (event, payload: unknown) => {
  event.returnValue = embeddedBrowserDialogController.handleDialogRequest(
    event.sender.id,
    event.senderFrame?.url ?? "",
    payload,
  );
});
// browser-use CDP-on-guest pivot：main 进程按 key 管理 `<webview>` guest 的
// webContents + CDP，为 executor 提供 ControlledView。所有 execute/attach 出口都走这里。
// BrowserGuestManager 虽是 main singleton，但 tab owner 带 window/workspace/session/generation；
// create/close 只投递到 owner window，禁止旧的全窗口广播造成跨窗口 attach。
const browserScreenshotSurfaceCoordinator = createDesktopBrowserScreenshotSurfaceCoordinator({
  fromId: (windowId) => BrowserWindow.fromId(windowId),
  fromWebContentsId: (webContentsId) => webContents.fromId(webContentsId) ?? null,
  log: (message) => logger.debug(message),
  warn: (message) => logger.warn(message),
});
/** 主进程统一的高质量降采样：内置浏览器截图与 Chrome 扩展截图归一到 CSS 像素共用。 */
function resizeBrowserScreenshotToCssPixels(
  base64Png: string,
  target: { height: number; width: number },
): string | undefined {
  const source = nativeImage.createFromBuffer(Buffer.from(base64Png, "base64"));
  if (source.isEmpty()) return undefined;
  const resized = source.resize({
    width: target.width,
    height: target.height,
    quality: "best",
  });
  if (resized.isEmpty()) return undefined;
  return resized.toPNG().toString("base64");
}
const browserGuestManager = new BrowserGuestManager(
  (msg) => logger.debug(msg),
  undefined,
  (tabId, owner) => {
    const win = owner ? BrowserWindow.fromId(owner.windowId) : null;
    if (win && !win.isDestroyed()) {
      win.webContents.send(
        PlatformChannels.BrowserViewCloseTab,
        buildBrowserViewCloseTabNotification(tabId, owner),
      );
    }
  },
  (tabId, owner) => {
    const win = BrowserWindow.fromId(owner.windowId);
    if (win && !win.isDestroyed()) {
      win.webContents.send(PlatformChannels.BrowserViewReady, {
        workspaceKey: owner.workspaceKey,
        ...(owner.remoteSessionId ? { remoteSessionId: owner.remoteSessionId } : {}),
        sessionId: owner.sessionId,
        tabId,
        browserId: owner.browserId,
        browserGeneration: owner.browserGeneration,
      });
    }
  },
  (visible, owner, tabId) => {
    const win = BrowserWindow.fromId(owner.windowId);
    if (win && !win.isDestroyed()) {
      win.webContents.send(PlatformChannels.BrowserViewVisibility, {
        visible,
        workspaceKey: owner.workspaceKey,
        remoteSessionId: owner.remoteSessionId,
        sessionId: owner.sessionId,
        ...(tabId ? { tabId } : {}),
        browserId: owner.browserId,
        browserGeneration: owner.browserGeneration,
      });
    }
  },
  (viewport, owner, tabId) => {
    const win = BrowserWindow.fromId(owner.windowId);
    if (win && !win.isDestroyed()) {
      win.webContents.send(PlatformChannels.BrowserViewViewportChanged, {
        workspaceKey: owner.workspaceKey,
        ...(owner.remoteSessionId ? { remoteSessionId: owner.remoteSessionId } : {}),
        sessionId: owner.sessionId,
        tabId,
        browserId: owner.browserId,
        browserGeneration: owner.browserGeneration,
        viewport,
      });
    }
  },
  resizeBrowserScreenshotToCssPixels,
  browserScreenshotSurfaceCoordinator,
  {
    // Browser shell/pageState 不跨进程恢复，以保持“完整退出即清空”的语义，
    // 并避免恢复的 shell 与新 webview 重复 attach。因此不注入 recoveryStore；
    // 进程内 residency 事件仍保留给现有 IPC 兼容层。
    onSuspendTabRequested: (payload) => {
      const tabOwner = browserGuestManager.getTabOwner(payload.tabId);
      const win = tabOwner ? BrowserWindow.fromId(tabOwner.windowId) : null;
      if (win && !win.isDestroyed()) {
        win.webContents.send(PlatformChannels.BrowserViewSuspend, payload);
      }
    },
    onRestoreTabRequested: (payload) => {
      const tabOwner = browserGuestManager.getTabOwner(payload.tabId);
      const win = tabOwner ? BrowserWindow.fromId(tabOwner.windowId) : null;
      if (win && !win.isDestroyed()) {
        win.webContents.send(PlatformChannels.BrowserViewRestore, payload);
      }
    },
    onResidencyChanged: (payload) => {
      const tabOwner = browserGuestManager.getTabOwner(payload.tabId);
      const win = tabOwner ? BrowserWindow.fromId(tabOwner.windowId) : null;
      if (win && !win.isDestroyed()) {
        win.webContents.send(PlatformChannels.BrowserViewRestore, payload);
      }
    },
    onRecoveryOrphanCloseRequested: ({ tabId, reason }) => {
      const tabOwner = browserGuestManager.getTabOwner(tabId);
      const win = tabOwner ? BrowserWindow.fromId(tabOwner.windowId) : null;
      if (win && !win.isDestroyed()) {
        win.webContents.send(PlatformChannels.BrowserViewCloseTab, {
          tabId,
          reason,
        });
      }
    },
    warn: (message) => logger.warn(message),
    recording: {
      createRecorder: (input) =>
        createElectronBrowserWebmRecorder(input, (message) => logger.debug(message)),
    },
  },
  // 隐藏窗口截图的透明 presentation：capture 期间 showInactive + opacity 0 主动要帧。
  (windowId) => BrowserWindow.fromId(windowId),
);
setBrowserUseGuestWebContentsIdsProvider(() => browserGuestManager.listGuestWebContentsIds());

// browser-use：带诊断日志地执行 browser 命令（两处 spawnHostProcess wiring 共用）。
// 打入口/出口便于定位卡点（如 navigate loadURL 挂起、CDP 报错等）。
// CDP-on-guest pivot：execute 走 browserGuestManager（不再传 win —— guest 已由 attachGuest 关联）。
async function runBrowserCommandOnView(params: {
  win: BrowserWindow;
  requestId: string;
  browserId?: string;
  browserGeneration?: number;
  sessionId: string;
  turnId?: string;
  workspaceKey?: string;
  workspacePath?: string;
  workspaceIdentity?: string;
  remoteSessionId?: string;
  clientMode?: "desktop-continuous" | "web-remote-replayable";
  sessionContext?: "live" | "cached";
  command: unknown;
}): Promise<{ ok: boolean; [k: string]: unknown }> {
  if (chromeExtensionBrowserBridge.ownsBrowserId(params.browserId)) {
    // Chrome 扩展 tab 不属于任何 Quin 窗口：不点亮内置浏览器操作图标，也不接管内置浏览器弹窗。
    // command 已由 hostBrowserExecuteRequestResponseSchema 在 IPC 边界校验。
    return await chromeExtensionBrowserBridge.execute(
      {
        requestId: params.requestId,
        browserId: params.browserId ?? "",
        browserGeneration: params.browserGeneration ?? 0,
        sessionId: params.sessionId,
        ...(params.turnId ? { turnId: params.turnId } : {}),
        workspaceKey:
          params.workspaceIdentity?.trim() ||
          params.workspaceKey ||
          params.workspacePath ||
          params.sessionId,
        ...(params.remoteSessionId ? { remoteSessionId: params.remoteSessionId } : {}),
      },
      params.command as import("@quin/shared").BrowserCommand,
    );
  }
  const endDialogAutomation = embeddedBrowserDialogController.beginAutomation(params.win.id);
  const command = params.command as { method?: string; tabId?: unknown } | null;
  const method = command?.method ?? "?";
  const workspaceKey =
    params.workspaceIdentity?.trim() ||
    params.workspaceKey ||
    params.workspacePath ||
    params.sessionId;
  const requestedTabId = resolveBrowserOperationTabId(command);
  const resetsResizeBaseline = browserOperationResetsResizeBaseline(command);
  const sendOperation = (tabId: string) => {
    if (params.win.isDestroyed()) return;
    params.win.webContents.send(PlatformChannels.BrowserViewOperation, {
      workspaceKey,
      ...(params.remoteSessionId ? { remoteSessionId: params.remoteSessionId } : {}),
      sessionId: params.sessionId,
      tabId,
      browserId: params.browserId ?? "legacy-iab",
      browserGeneration: params.browserGeneration ?? 0,
      resetsResizeBaseline,
    });
  };
  // 交互说明：绝大多数 Tab API 都显式携带 tabId，可在命令真正执行前亮起操作图标；
  // newTab / default-tab 兼容调用要等 manager 返回真实 meta.tabId 后再补发，避免猜 tab identity。
  if (requestedTabId) sendOperation(requestedTabId);
  logger.debug(
    `[browser-use] execute start browserId=${params.browserId ?? "legacy-iab"} sessionId=${params.sessionId} method=${method}`,
  );
  try {
    const result = await browserGuestManager.execute(
      {
        requestId: params.requestId,
        browserId: params.browserId ?? "legacy-iab",
        browserGeneration: params.browserGeneration ?? 0,
        windowId: params.win.id,
        workspaceKey,
        sessionId: params.sessionId,
        ...(params.turnId ? { turnId: params.turnId } : {}),
        ...(params.remoteSessionId ? { remoteSessionId: params.remoteSessionId } : {}),
        clientMode: params.clientMode ?? "desktop-continuous",
      },
      params.command as Parameters<typeof browserGuestManager.execute>[1],
    );
    logger.debug(
      `[browser-use] execute done sessionId=${params.sessionId} method=${method} ok=${result.ok} elapsedMs=${(result as { elapsedMs?: number }).elapsedMs ?? "?"}`,
    );
    if (!requestedTabId) {
      const resolvedTabId = resolveBrowserOperationTabId(command, result);
      if (resolvedTabId) sendOperation(resolvedTabId);
    }
    return result;
  } catch (error) {
    logger.error(
      `[browser-use] execute threw sessionId=${params.sessionId} method=${method}:`,
      error,
    );
    throw error;
  } finally {
    endDialogAutomation();
  }
}
let currentDesktopZoomLevel = 0;
let currentDesktopWindowSize: DesktopWindowSize | undefined;
const preloadPath = join(import.meta.dirname, "../preload/index.cjs");
const settingsFile = join(homedir(), ".quin", "v2", "setting.json");
let activeAppShutdownPolicy = resolveAppShutdownPolicy("normal", process.platform);
let activeAppShutdownKind: AppShutdownKind | null = null;
const WINDOWS_AGENT_FORCE_KILL_TIMEOUT_MS = 2_000;

const broadcastHub = new BroadcastHub();
const taskRealtimeBus = new TaskRealtimeBus({ logger });
const hostProcessLocalEnv = loadHostProcessEnvFromLocalFiles();
interface RuntimeProcessEnvPreparation {
  patchPromise: Promise<Record<string, string>>;
  fallbackPatch: Record<string, string>;
}

let runtimeProcessEnvPrewarmSequence = 0;
function createRuntimeProcessEnvPreparation(): RuntimeProcessEnvPreparation {
  const prewarmId = ++runtimeProcessEnvPrewarmSequence;
  const startedAt = Date.now();
  // Windows process.env 保留 Path 的原始大小写，展开到普通对象后不再大小写不敏感。
  // dotenv 先合并、真实进程环境后合并，再统一成唯一 PATH，保持旧 Host 继承的优先级语义。
  const baseEnv = normalizeRuntimeProcessEnv(
    {
      ...hostProcessLocalEnv,
      ...process.env,
    },
    process.platform,
  );
  const fallbackPatch = buildRuntimeProcessEnvPatch(baseEnv, null, {
    platform: process.platform,
  });
  const patchPromise = captureLoginShellEnvSnapshot({
    baseEnv,
    platform: process.platform,
  }).then(
    (snapshot) => {
      const patch = buildRuntimeProcessEnvPatch(baseEnv, snapshot, {
        platform: process.platform,
      });
      if (process.platform !== "win32" && !snapshot) {
        logger.warn(
          `[startup] login shell env unavailable id=${prewarmId}; using shell-free fallback after ${Date.now() - startedAt}ms`,
        );
        return patch;
      }
      logger.info(
        `[startup] runtime process env prepared asynchronously id=${prewarmId} in ${Date.now() - startedAt}ms`,
      );
      return patch;
    },
    (error) => {
      logger.warn(
        `[startup] runtime process env prewarm failed id=${prewarmId}; using shell-free fallback`,
        error,
      );
      return fallbackPatch;
    },
  );
  return { patchPromise, fallbackPatch };
}

// 首窗在 Main import 时就开始采集；后续窗口各自刷新，避免永久复用进程启动时的 shell snapshot。
let initialRuntimeProcessEnvPreparation: RuntimeProcessEnvPreparation | null =
  createRuntimeProcessEnvPreparation();
function takeRuntimeProcessEnvPreparation(): RuntimeProcessEnvPreparation {
  const initialPreparation = initialRuntimeProcessEnvPreparation;
  if (initialPreparation) {
    initialRuntimeProcessEnvPreparation = null;
    return initialPreparation;
  }
  return createRuntimeProcessEnvPreparation();
}
const forceQuitRef = { current: false };
const explicitQuitRef = { current: false };
let appQuitPreparationInFlight: Promise<void> | null = null;
let hasPreparedAppQuit = false;
const windowWorkspaceMap = new Map<number, Set<string>>();
const windowTaskRealtimeHostIdMap = new Map<number, string>();
const windowUnreadCountMap = new Map<number, number>();
const windowHostProcessMap = new Map<number, ElectronUtilityProcess>();
// 桌面启动器 / 截图 / 录屏 主进程服务；在 whenReady 内装配，退出时清理。
const desktopHotkeyArbitrator = new GlobalHotkeyArbitrator(
  createDesktopHotkeyBackend({ logger }),
);
let desktopLauncherService: DesktopLauncherService | null = null;
let desktopScreenshotService: DesktopScreenshotService | null = null;

// Chrome 扩展 backend：用户 Chrome / Edge 里的「Quin 浏览器连接器」经 127.0.0.1 WebSocket 连进来，
// 与内置浏览器并列出现在 browser discovery 中。会话与 tab 归属只在 bridge 内维护（唯一事实源）。
const chromeExtensionBrowserBridge = createChromeExtensionBrowserBridge({
  appName: app.getName(),
  logger: {
    info: (message) => logger.info(message),
    warn: (message) => logger.warn(message),
    debug: (message) => logger.debug(message),
  },
  resizeScreenshotToCssPixels: resizeBrowserScreenshotToCssPixels,
});
chromeExtensionBrowserBridge.onDescriptorsChanged(() => {
  const browsers = chromeExtensionBrowserBridge.descriptors();
  for (const child of windowHostProcessMap.values()) {
    child.postMessage({ type: HostMessageTypes.BrowserExtensionBackendsChanged, browsers });
  }
});
/**
 * 正在执行的数据目录迁移：迁移跨越文件复制与指针替换，必须绑定发起窗口的 Host，
 * 只接受同一 Host 的对应结果或真实退出，不因 renderer 重载/隐藏/超时释放。
 */
let activeDataBaseDirMigration: {
  host: ElectronUtilityProcess;
  requestId: string;
  settle: (error?: Error) => void;
} | null = null;

function updateDataBaseDirForWindow(win: BrowserWindow, dataBaseDir: string | undefined) {
  if (forceQuitRef.current || activeDataBaseDirMigration) {
    throw new Error("Data directory migration or shutdown is already in progress");
  }
  const host = windowHostProcessMap.get(win.webContents.id);
  if (!host?.pid || win.isDestroyed() || listDisposingHostProcesses().includes(host)) {
    throw new Error("Data directory migration requires a live window Host");
  }

  return new Promise<void>((resolve, reject) => {
    const requestId = randomUUID();
    const windowId = win.webContents.id;
    const { port1, port2 } = new MessageChannelMain();
    const promptAbort = new AbortController();
    const closeConfirmation = () => {
      promptAbort.abort();
      port1.close();
    };
    const canConfirm = () =>
      activeDataBaseDirMigration?.requestId === requestId &&
      activeDataBaseDirMigration.host === host &&
      windowHostProcessMap.get(windowId) === host &&
      !win.isDestroyed() &&
      !promptAbort.signal.aborted &&
      !forceQuitRef.current;
    const onExit = () => settle(new Error("Window Host exited during data directory migration"));
    const settle = (error?: Error) => {
      if (activeDataBaseDirMigration?.requestId !== requestId) return;
      activeDataBaseDirMigration = null;
      host.off("exit", onExit);
      win.off("closed", closeConfirmation);
      closeConfirmation();
      logger.info(`[data-directory-migration] ${error ? "failed" : "completed"} (${requestId})`);
      if (error) reject(error);
      else resolve();
    };
    // 先在 Main 同步登记，再向唯一 Host 发令；Renderer 的保存状态不随窗口生命周期延续。
    activeDataBaseDirMigration = { host, requestId, settle };
    host.once("exit", onExit);
    win.once("closed", closeConfirmation);
    port1.once("message", ({ data }) => {
      const request = dataBaseDirRecoveryRequestSchema.safeParse(data);
      if (
        !canConfirm() ||
        !request.success ||
        request.data.requestId !== requestId ||
        request.data.dataBaseDir !== dataBaseDir
      ) {
        closeConfirmation();
        return;
      }
      const isZh = currentApplicationLocale === "zh-CN";
      void dialog
        .showMessageBox(win, {
          type: "warning",
          title: isZh ? "恢复数据存储路径" : "Recover data directory",
          message: isZh
            ? "目标任务库已损坏。要移开它并继续吗？"
            : "The target task database is corrupt. Move it aside and continue?",
          detail: isZh
            ? "原有任务库及其配套文件将保留在同一磁盘的恢复目录。迁移不会合并坏库中的数据。"
            : "The original database and its companion files will stay in a recovery folder on the same drive. Migration does not merge data from the corrupt database.",
          buttons: isZh
            ? ["移开坏库并继续", "取消"]
            : ["Move corrupt database and continue", "Cancel"],
          defaultId: 1,
          cancelId: 1,
          noLink: true,
          signal: promptAbort.signal,
        })
        .then(({ response }) => {
          // 弹窗等待不改变迁移归属。旧窗口/Host 退出后，即便原生弹窗晚返回也不能授权。
          if (canConfirm())
            port1.postMessage({ requestId, dataBaseDir, confirmed: response === 0 });
          else closeConfirmation();
        })
        .catch((error: unknown) => {
          logger.warn(`[data-directory-migration] confirmation unavailable (${requestId})`, error);
          closeConfirmation();
        });
    });
    port1.start();
    logger.info(`[data-directory-migration] admitted (${requestId}), webContents=${windowId}`);
    try {
      host.postMessage({ type: HostMessageTypes.UpdateDataBaseDir, requestId, dataBaseDir }, [
        port2,
      ]);
    } catch {
      port2.close();
      settle(new Error("Could not request data directory migration from window Host"));
    }
  });
}

function onDataBaseDirUpdateResult(
  host: ElectronUtilityProcess,
  result: HostDataBaseDirUpdateResult,
) {
  const migration = activeDataBaseDirMigration;
  if (!migration || migration.host !== host || migration.requestId !== result.requestId) return;
  migration.settle(
    result.ok ? undefined : new Error(result.errorCode ?? "Data directory migration failed"),
  );
}

const cuaPipFocusRouter = createCuaPipFocusRouter({
  send: (windowId, event) => {
    windowHostProcessMap.get(windowId)?.postMessage({
      type: HostMessageTypes.CuaPipFocusChanged,
      event,
    });
  },
});
const hostRunningTaskCountMap = new Map<ElectronUtilityProcess, number>();
// 关闭会中断且不可恢复的 Host 事项（正在创建的 worktree 等）；由 Host 上报、main 汇总。
const hostQuitBlockersMap = new Map<ElectronUtilityProcess, HostQuitBlocker[]>();
const windowsCuaOperationIndicator = createWindowsCuaOperationIndicator({
  platform: process.platform,
  getLocale: () => currentApplicationLocale,
  logger,
});

// 常驻 cron scheduler 进程句柄；app ready 后拉起，退出前销毁。
let cronScheduler: CronSchedulerHandle | null = null;
let preinstalledToolsProcess: PreinstalledToolsProcessHandle | undefined;
// 全 App 唯一的扩展进程监管器（docs/plugins/extension-host.md §12.1）。
// 先于任何窗口创建，以便登记每个 Window Host；扩展进程在首个 Window Host 就绪时才拉起。
// 每次拉起扩展进程前读一次设置页的网络出口（§18.1 H3），读取发生在拉起时。
let extensionHostSupervisor: ReturnType<typeof createExtensionHostSupervisor> | null =
  createExtensionHostSupervisor({
    logger,
    readNetworkSettings: async () => {
      const settings = await mainSettingService.get();
      return {
        httpProxy: settings.httpProxy,
        noProxy: settings.httpProxyNoProxy,
        caCertPath: settings.httpProxyCaCertPath,
      };
    },
  });
// host → main 的定时任务派发结果，转交给 scheduler 结算。经模块变量转发以避免 spawn 顺序耦合。
function forwardCronRunResult(
  result: Parameters<CronSchedulerHandle["handleCronRunResult"]>[0],
): void {
  cronScheduler?.handleCronRunResult(result);
}
function forwardOffPeakRunResult(
  result: Parameters<CronSchedulerHandle["handleOffPeakRunResult"]>[0],
): void {
  cronScheduler?.handleOffPeakRunResult(result);
}
function wakeCronScheduler(automationId: string): void {
  cronScheduler?.wake(automationId);
}
function wakeOffPeakScheduler(offPeakTaskId?: string): void {
  // 复用同一条 scheduler-wake 通道（tick 同时覆盖 cron 与 off-peak 分支），仅日志标签区分。
  cronScheduler?.wake(`offpeak:${offPeakTaskId ?? "sync"}`);
}
// 选一个本地 host 执行派发：本期本地 workspace 由任一本地窗口 host 的 createTask 按 path 拉起/复用 agent。
function resolveCronDispatchHost(): ElectronUtilityProcess | null {
  const first = windowHostProcessMap.values().next();
  return first.done ? null : first.value;
}
const disposingHostProcessTimers = new WeakMap<
  ElectronUtilityProcess,
  ReturnType<typeof setTimeout>
>();
const webRemoteControlManagerRef = {
  current: null as ReturnType<typeof createWebRemoteControlManager> | null,
};
let updateStatusWindow: BrowserWindow | null = null;
const UPDATE_STATUS_WINDOW_WIDTH = 512;
const UPDATE_STATUS_WINDOW_COMPACT_HEIGHT = 205;
const UPDATE_STATUS_WINDOW_PROGRESS_HEIGHT = 224;
const UPDATE_STATUS_WINDOW_READY_HEIGHT = UPDATE_STATUS_WINDOW_PROGRESS_HEIGHT - 54;
const UPDATE_STATUS_WINDOW_TRAFFIC_LIGHT_POSITION = { x: 10, y: 10 } as const;
const mainSettingService = createSettingService();
const webRemoteControlCredentialService = createCredentialService();
async function resolveCurrentQuinEndpointOrigin() {
  return resolveQuinEndpointOrigin({
    env: QUIN_ENV,
    envBaseOrigin: resolveQuinEndpointEnvBaseOrigin(hostProcessLocalEnv),
    overrideOrigin: (await mainSettingService.get()).quinEndpointOrigin,
  });
}
let desktopContextPromptRollout: ReturnType<typeof createDesktopContextPromptRollout> | undefined;
function resolveDesktopContextPromptEnabledForHost(): boolean {
  const rollout = desktopContextPromptRollout;
  if (!rollout) {
    return false;
  }
  // Host 创建时顺便触发过期刷新，但只读取当前快照；网络请求不能阻塞 Local/Remote Host。
  void rollout.refresh();
  return rollout.getSnapshot().enabled;
}

// 首个 Host 创建前的有界灰度裁决门。Host/Agent 的 presentation surface 在进程启动时
// 冻结（services/node.ts 顶层 const + CLI --surface），而灰度请求是旁路、不阻塞 Host。若首个
// Host fork 早于请求 resolve，成功结果（enabled:true）对已冻结的 Host/Agent 无可达生效路径。
// 这里给"成功结果"一条有界的生效路径：首 Host fork 前 await 一次裁决（≤2s），失败/超时仍按当前
// 快照继续（desktopContextPrompt fail-open）。first-only 永久
// latch——后续 Host fork await 已 resolve 的 promise（近乎 0ms），且各 resolve*ForHost()
// 同步读取已被刷新的 live 快照。
const DESKTOP_FIRST_HOST_SPAWN_DECISION_TIMEOUT_MS = 2_000;
let firstHostSpawnDecisionPromise: Promise<void> | null = null;
function awaitFirstHostSpawnDecision(): Promise<void> {
  if (firstHostSpawnDecisionPromise) {
    return firstHostSpawnDecisionPromise;
  }
  firstHostSpawnDecisionPromise = (async () => {
    const rollout = desktopContextPromptRollout;
    if (!rollout) {
      return;
    }
    try {
      const decision = await rollout.awaitFirstDecision(
        DESKTOP_FIRST_HOST_SPAWN_DECISION_TIMEOUT_MS,
      );
      logger.info("[desktop-context-prompt] first host spawn decision resolved", {
        enabled: decision.enabled,
        configVersion: decision.configVersion,
      });
    } catch (error) {
      // awaitFirstDecision 永不 reject（refresh 内部已 catch + timeout 回退快照），此处仅兜底。
      logger.warn("[desktop-context-prompt] first host spawn decision failed, fail-open", {
        error,
      });
    }
  })();
  return firstHostSpawnDecisionPromise;
}
app.on("browser-window-focus", (_event, win) => {
  rebuildMenu();
  // 设置/更新等无 Host 的 Quin 窗口也算前台：router 会先把旧 workspace Host 清成 null，
  // 再把无 Host 的新窗口事实静默丢弃，避免旧会话 PiP 继续显示。
  cuaPipFocusRouter.focusWindow(resolveCuaPipWindowKey(win));
});
app.on("browser-window-blur", (_event, win) => {
  cuaPipFocusRouter.blurWindow(resolveCuaPipWindowKey(win));
  // 由 main 转发失焦，renderer 据此立刻关闭模态弹窗。
  // 不能用 renderer 自己的 window blur：后台窗口的该事件可能被推迟到重新可见时才处理。
  if (!win.isDestroyed()) {
    win.webContents.send(PlatformChannels.WindowBlur);
  }
});
app.on("browser-window-created", (_event, win) => {
  const windowKey = resolveCuaPipWindowKey(win);
  win.once("closed", () => cuaPipFocusRouter.removeWindow(windowKey));
});

const remoteSessionManager = createRemoteWorkspaceSessionManager({
  logger,
  windowHostProcessMap,
  resolveRemoteAssetDirs: () =>
    resolveRemoteAssetDirs({ locale: currentApplicationLocale }, hostProcessLocalEnv),
  resolveWslTarget: resolveCanonicalWslTarget,
  webRemoteControlManagerRef,
});

const webRemoteControlAuthProvider = createNodeWebRemoteControlRelayAuthProvider();
const webRemoteControlSharedHostAttachments = createWebRemoteControlSharedHostAttachments({
  windowHostProcessMap,
  attachRemoteWorkspaceSessionHost: remoteSessionManager.attachRemoteWorkspaceSessionHost,
  logger,
});
const deviceMid = ensureDesktopDeviceMidSync();
// 帮助配置是公开读取，不能复用下面附带账号鉴权的灰度响应缓存。
const readHelpConfig = createDesktopHelpConfigReader({
  appVersion: QUIN_VERSION || app.getVersion(),
  deviceMid,
  resolveEndpointOrigin: resolveCurrentQuinEndpointOrigin,
});
// 同一个 /api/v1/client/configs fetcher 供两个灰度 rollout 共用（请求参数与鉴权完全一致，
// 各自独立缓存/去重，服务端按 data.configs.<key> 区分功能）。
const electronClientConfigsFetcher = createElectronDesktopContextPromptConfigFetcher({
  appVersion: QUIN_VERSION || app.getVersion(),
  deviceMid,
  resolveEndpointOrigin: resolveCurrentQuinEndpointOrigin,
});
desktopContextPromptRollout = createDesktopContextPromptRollout({
  fetchConfig: electronClientConfigsFetcher,
  logger,
});
const webRemoteControlAppVersion = QUIN_VERSION || app.getVersion();
const defaultQuinEndpointUrls = buildQuinEndpointUrls(DEFAULT_QUIN_ENDPOINT_ORIGIN, {
  appVersion: webRemoteControlAppVersion,
});
const webRemoteControlRelayWsEnvOverride =
  process.env["QUIN_WEB_REMOTE_CONTROL_RELAY_WS_URL"]?.trim();
const webRemoteControlUrlEnvOverride = process.env["QUIN_WEB_REMOTE_CONTROL_URL"]?.trim();

function extractOpenWorkspacePathFromDeepLinkUrl(url: string): string | null {
  try {
    const parsedUrl = new URL(url);
    return isWorkspaceOpenUrl(parsedUrl) ? extractWorkspaceOpenPath(parsedUrl) : null;
  } catch {
    return null;
  }
}

const startupOpenWorkspaceArgPath = extractOpenWorkspacePathFromArgs(process.argv);
const startupProtocolUrl = extractDeepLinkUrlFromArgs(process.argv);
// 开机自启动携带 --hidden 时静默启动。读取即消费：只作用于开机启动创建的首个主窗口，
// 之后经托盘/Dock/activate 新建的窗口照常显示。
let pendingStartHiddenWindow = process.argv.includes(AUTO_LAUNCH_HIDDEN_ARG);
const startupDeepLinkWorkspacePath = startupOpenWorkspaceArgPath
  ? null
  : extractOpenWorkspacePathFromDeepLinkUrl(startupProtocolUrl ?? "");
const startupDeepLinkConsumptionGate = createStartupDeepLinkConsumptionGate(startupProtocolUrl);
let startupOpenWorkspaceRequest: ExplicitStartupWorkspaceRequest | null =
  startupOpenWorkspaceArgPath
    ? { path: startupOpenWorkspaceArgPath, source: "open-workspace-arg" }
    : startupDeepLinkWorkspacePath
      ? { path: startupDeepLinkWorkspacePath, source: "deep-link" }
      : null;

const webRemoteControlManager = createWebRemoteControlManager({
  getEndpointUrls: async () => {
    const derived = buildQuinEndpointUrls(await resolveCurrentQuinEndpointOrigin(), {
      appVersion: webRemoteControlAppVersion,
    });
    return {
      ...derived,
      relayWsUrl: resolveWebRemoteControlRelayWsUrl({
        endpointOrigin: derived.origin,
        overrideUrl: webRemoteControlRelayWsEnvOverride,
      }),
      remoteUrl: webRemoteControlUrlEnvOverride || derived.remoteUrl,
    };
  },
  relayWsUrl: resolveWebRemoteControlRelayWsUrl({
    endpointOrigin: DEFAULT_QUIN_ENDPOINT_ORIGIN,
    overrideUrl: webRemoteControlRelayWsEnvOverride,
  }),
  mobileRemoteControlUrl: webRemoteControlUrlEnvOverride || defaultQuinEndpointUrls.remoteUrl,
  deviceMid,
  deviceName: hostname(),
  appVersion: webRemoteControlAppVersion,
  authProvider: webRemoteControlAuthProvider,
  authStorageProvider: createWebRemoteControlRelayAuthStorageProvider({
    credentialService: webRemoteControlCredentialService,
    loadSettings: () => mainSettingService.get(),
    patchSettings: (patch) => mainSettingService.update(patch),
    logger,
  }),
  startupRestoreStorageProvider: {
    load: async () => (await mainSettingService.get()).webRemoteControlLastEnabledContext,
    save: async (context) => {
      await mainSettingService.update({
        webRemoteControlLastEnabledContext: {
          workspacePath: context.workspacePath,
          workspaceIdentity: context.workspaceIdentity,
          initialTaskId: context.initialTaskId,
        },
      });
    },
    clear: async () => {
      await mainSettingService.update({
        webRemoteControlLastEnabledContext: undefined,
      });
    },
  },
  featureGate: createWebRemoteControlFeatureGate(),
  logger,
  relayMessageLogger: webRemoteControlRelayLogger,
  platformHandlers: {
    isDockerAvailable: () => isDockerDaemonAvailable(),
    listWSLDistros: () => listAvailableWSLDistros(),
    listDockerContainers: () => listAvailableDockerContainers(),
    listSSHConfigAliases: () => listSSHConfigAliases(),
    createTempTextAttachment: (payload) => createTempTextAttachment(payload),
    loadMcpFromUserDirectory: (payload) => loadCliMcpFromUserDirectory(payload),
    saveMcpToUserDirectory: async (payload) => {
      try {
        await saveCliMcpToUserDirectory(payload);
        return { success: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        logger.warn("[web-remote-control] MCP save failed", message);
        return { success: false, error: message };
      }
    },
    migrateLegacyCommonMcp: (payload) => migrateLegacyCommonMcp(payload),
  },
  reconnectWorkspace: reconnectWebRemoteControlWorkspaceInRenderer,
  // 手机项目导航：目录分配与远端 scope 由目标窗口 Host 准备，Main 只按 requestId 关联/回收。
  prepareProjectWorkspace: async (windowId, project, requestId) => {
    const win = BrowserWindow.fromId(windowId);
    if (!win || win.isDestroyed()) throw new Error("项目导航窗口已关闭");
    return remoteSessionManager.prepareProjectWorkspace(win, project, requestId);
  },
  cancelProjectPreparation: (windowId, requestId) => {
    const win = BrowserWindow.fromId(windowId);
    if (win && !win.isDestroyed())
      remoteSessionManager.cancelPendingRemoteWorkspaceSessionsForWindow(
        win.webContents.id,
        "mobile-navigation-superseded",
        requestId,
      );
  },
  onStatusChanged: (windowId, status) => {
    sendWebRemoteControlStatusChangedToWindow(BrowserWindow.fromId(windowId), status);
  },
  attachWorkspaceHost: webRemoteControlSharedHostAttachments.attachWorkspaceHost,
  releaseWorkspaceHostAttachment: webRemoteControlSharedHostAttachments.releaseAttachment,
  disposeWorkspaceHostAttachmentsForWindow: (windowId) =>
    webRemoteControlSharedHostAttachments.disposeWindow(windowId),
  disposeWorkspaceHostAttachmentsForRemoteSession: (remoteSessionId) =>
    webRemoteControlSharedHostAttachments.disposeRemoteSession(remoteSessionId),
});
webRemoteControlManagerRef.current = webRemoteControlManager;

let forceUpdateMainWindowCreationBlocked = false;

function resolveExternalWorkspaceConfirmationCopy() {
  const effectiveLocale =
    currentApplicationLocale === DEFAULT_LOCALE && app.isReady()
      ? resolveSystemApplicationLocale()
      : currentApplicationLocale;
  return resolveExternalWorkspaceOpenDialogCopy(effectiveLocale);
}

function focusForceUpdateGateWindow() {
  const gateWindow = getApplicationWindowsExcludingCuaIndicator()[0];
  if (!gateWindow) {
    return;
  }

  if (gateWindow.isMinimized()) {
    gateWindow.restore();
  }
  if (!gateWindow.isVisible()) {
    gateWindow.show();
  }
  gateWindow.focus();
}

const primaryWindowCoordinator = createPrimaryWindowCoordinator({
  listWindows: getApplicationWindowsExcludingCuaIndicator,
  resolveStartupWindowBootstrap: () => {
    if (startupOpenWorkspaceRequest) {
      const request = startupOpenWorkspaceRequest;
      startupOpenWorkspaceRequest = null;
      startupDeepLinkConsumptionGate.markStartupRequestConsumed(request);
      const explicitBootstrap = resolveExplicitStartupWorkspaceBootstrap(request, {
        confirmationCopy: resolveExternalWorkspaceConfirmationCopy(),
        logger,
      });
      if (explicitBootstrap) {
        return Promise.resolve(explicitBootstrap);
      }
    }

    return resolveStartupWindowBootstrap({
      settingsFile,
      // dataBaseDir 可能在 bootstrap 设置阶段被覆盖，必须在真正解析启动工作区时再取值。
      conversationWorkspaceDir: getConversationWorkspaceDir(),
      logger,
    });
  },
  createWindow: (startupBootstrap) => {
    createWindowInstance(startupBootstrap);
  },
  canCreateWindow: (reason) => {
    if (!forceUpdateMainWindowCreationBlocked) {
      return true;
    }

    // 强制升级命中后，Dock/托盘/activate/deep link 不能绕过 app-ready gate 创建旧版主界面。
    logger.warn(`[force-update] 已阻止主窗口创建入口：${reason}`);
    focusForceUpdateGateWindow();
    return false;
  },
  logger,
});

function markForceQuit(reason: string) {
  if (forceQuitRef.current) {
    return;
  }

  forceQuitRef.current = true;
  logger.info(`[app-quit] forceQuit enabled (${reason})`);
}

function markExplicitQuit(reason: string) {
  explicitQuitRef.current = true;
  logger.info(`[app-quit] explicit quit requested (${reason})`);
}

function syncCloseToTrayOnWindows(value: unknown) {
  if (typeof value !== "boolean") {
    return;
  }

  closeToTrayOnWindows = value;
  logger.info(`[settings] closeToTrayOnWindows=${value}`);
}

/** 开机自启动是否受支持：Electron 的 setLoginItemSettings 只有 win32/darwin，Linux 无此能力。 */
function isAutoLaunchSupportedPlatform(): boolean {
  return process.platform === "win32" || process.platform === "darwin";
}

/**
 * 把 autoLaunchOnStartup 落到系统登录项。
 *
 * 系统登录项与设置文件是两份状态，只能由设置文件单向覆盖，所以这里不做条件判断、
 * 每次调用都重写一次：用户在系统设置（或 Windows 任务管理器启动项）里手动关掉、
 * 应用换过安装路径导致旧记录指向已失效的 exe，都只能靠"变更时 + 每次启动"各写一次来校正。
 * Windows 上额外带 --hidden，让开机启动静默驻留托盘、不弹主窗口（args 仅 win32 生效，
 * macOS 13+ 的登录项由系统接管，不支持启动参数）。
 */
function applyAutoLaunchLoginItem(): void {
  if (!isAutoLaunchSupportedPlatform()) {
    return;
  }

  try {
    app.setLoginItemSettings({
      openAtLogin: autoLaunchOnStartup,
      ...(process.platform === "win32" ? { args: [AUTO_LAUNCH_HIDDEN_ARG] } : {}),
    });
    logger.info(`[auto-launch] login item applied openAtLogin=${autoLaunchOnStartup}`);
  } catch (error) {
    // 写系统登录项失败不阻断启动，也不回退内存值：设置页展示的是用户意图，下次启动重试。
    logger.warn("[auto-launch] failed to apply login item settings", error);
  }
}

/**
 * 取用"首个主窗口是否静默启动"，只对开机启动创建的窗口生效一次。
 *
 * 隐藏后托盘是唯一入口，因此复用关窗驻留的能力裁决：托盘实例没创建成功时照常弹窗，
 * 否则用户开机后会看到"应用在跑但什么都没有"（失联）。
 */
function takeStartHiddenWindow(): boolean {
  const requested = pendingStartHiddenWindow;
  pendingStartHiddenWindow = false;
  if (!requested) {
    return false;
  }

  return resolveCloseToTraySupported({
    platform: process.platform,
    desktopTrayReady,
    capabilitySupported: closeToTrayCapabilityMonitor.getSync()?.supported,
  });
}

/** 按最新设置刷新启动器/录屏全局热键（统一走同一个热键仲裁器）。 */
async function refreshDesktopToolHotkeys(): Promise<void> {
  try {
    await desktopLauncherService?.refreshHotkey();
  } catch (error) {
    logger.warn("[launcher] 刷新全局热键失败", error);
  }
}

// 参数是 IPC 校验后的 wire 类型（appSettingsPatchSchema），不是任意 Partial<AppSettings>：
// patch schema 的 providerFamilyDomain 额外允许 "" 表示「清空」，AppSettings 里没有该取值。
function syncImmediateAppSettings(patch: AppSettingsPatch) {
  syncCloseToTrayOnWindows(patch.closeToTrayOnWindows);

  if (typeof patch.keepAwakeWhileRunning === "boolean") {
    keepAwakeWhileRunning = patch.keepAwakeWhileRunning;
    reconcileKeepAwakeBlocker();
  }

  if (typeof patch.autoLaunchOnStartup === "boolean") {
    autoLaunchOnStartup = patch.autoLaunchOnStartup;
    applyAutoLaunchLoginItem();
  }

  if (typeof patch.receivePreviewUpdates === "boolean") {
    // receivePreviewUpdates 由 renderer host 写入 setting.json。
    // main 进程的自动更新器不会订阅 host 设置变化，必须借 syncAppSettings 这条即时通道刷新 manifest channel。
    refreshAutoUpdaterReleaseChannel(
      patch.receivePreviewUpdates,
      "settings receivePreviewUpdates changed",
    );
  }

  if (typeof patch.desktopPetEnabled === "boolean") {
    // 设置页开关：即时显示/隐藏三窗口，不必等待窗口重建或重启应用。
    getDesktopPetRuntime()?.setEnabled(patch.desktopPetEnabled);
  }

  if (typeof patch.desktopPetScale === "number") {
    // 设置页「宠物大小」滑块：即时按新倍率重排窗口、形状与锚定浮层。
    getDesktopPetRuntime()?.setSizeFactor(patch.desktopPetScale);
  }

  if (typeof patch.desktopPetWalkEnabled === "boolean") {
    // 设置页「允许宠物四处走动」：关闭时立即停下当前走动，后续请求一律拒绝。
    getDesktopPetRuntime()?.setWalkEnabled(patch.desktopPetWalkEnabled);
  }

  if (patch.shortcutBindings !== undefined) {
    // 快捷键改绑：
    // 落盘已完成（useSettings.update 先 await settingService.update 再走本通道），
    // 这里重建应用菜单 accelerator，并通知所有窗口刷新设置快照 —— 其他窗口的
    // useAppKeyboard 生效表与设置页跟随更新。先例：setAutoDownloadAndInstallUpdates 的全窗口广播。
    rebuildMenu();
    for (const win of getApplicationWindowsExcludingCuaIndicator()) {
      if (!win.isDestroyed()) {
        win.webContents.send(PlatformChannels.SettingsChanged);
      }
    }
    // 启动器热键（openLauncher）同样存于 shortcutBindings：改绑后按生效绑定重注册 OS 级热键。
    void refreshDesktopToolHotkeys();
  }

  if (patch.launcherEnabled !== undefined || patch.launcherShortcut !== undefined) {
    void refreshDesktopToolHotkeys();
  }
}

/**
 * 保存 Agent 回复语言（空串清除）。先写盘：值不合法（设置 schema 校验，≤256）或写盘失败时抛给设置页，
 * 内存与各 Host 保持旧值；成功后再更新内存并推送。连续保存时写队列按序完成，内存最后等于后一次的值。
 */
async function applyReplyLanguage(raw: string) {
  const language = raw.trim() || null;
  // 进程内调用不经 RPC，undefined 不会被吞掉：合并后该字段为空，setting.json 里删除。
  await mainSettingService.update({ replyLanguage: language ?? undefined });
  currentReplyLanguage = language;
  for (const child of windowHostProcessMap.values()) {
    child.postMessage({ type: HostMessageTypes.ReplyLanguageChanged, replyLanguage: language });
  }
  for (const win of getApplicationWindowsExcludingCuaIndicator()) {
    if (!win.isDestroyed()) {
      win.webContents.send(PlatformChannels.SettingsChanged);
    }
  }
}

async function getAutoUpdatePreferences() {
  const settings = await mainSettingService.get();
  return {
    autoDownloadAndInstallUpdates: settings.autoDownloadAndInstallUpdates ?? false,
  };
}

async function setAutoDownloadAndInstallUpdates(enabled: boolean) {
  await mainSettingService.update({
    autoDownloadAndInstallUpdates: enabled,
  });
  syncImmediateAppSettings({
    autoDownloadAndInstallUpdates: enabled,
  });
  for (const win of getApplicationWindowsExcludingCuaIndicator()) {
    if (!win.isDestroyed()) {
      win.webContents.send(PlatformChannels.SettingsChanged);
    }
  }
}

/**
 * 应用退出时需要等待完成的清理（长期服务 / 独立子进程 / 落盘）。
 *
 * 统一在 prepareAppQuit 的退出屏障内按注册顺序 await；will-quit 只做兜底（屏障未覆盖的退出路径）。
 * 例：协同 hub 落盘、语音全局热键释放、手机配对 server 子进程停止、会议助手关闭、扩展桥关闭、
 * 启动器/截图服务释放（同步杀掉键盘钩子 helper）。
 * 背景：打包态手机配对 server 以 ELECTRON_RUN_AS_NODE 复用 Quin Work 可执行文件，主进程退出
 * 不会带走它；不等待退出会在更新安装后残留旧版本进程（活动监视器里同名）。
 */
const appShutdownCleanups: Array<{ label: string; run: () => Promise<void> | void }> = [];
let appShutdownCleanupsStarted = false;

async function runAppShutdownCleanups(reason: string): Promise<void> {
  if (appShutdownCleanupsStarted) return;
  appShutdownCleanupsStarted = true;
  for (const entry of appShutdownCleanups) {
    try {
      await entry.run();
    } catch (error) {
      logger.warn(`[app-quit] ${entry.label} cleanup failed (${reason}):`, error);
    }
  }
}

function registerAppShutdownCleanup(label: string, run: () => Promise<void> | void): void {
  appShutdownCleanups.push({ label, run });
  // 兜底：prepareAppQuit 未覆盖的退出路径（尚未进入退出屏障就触发 will-quit）仍要清理一次。
  app.once("will-quit", () => {
    if (appShutdownCleanupsStarted) return;
    void runAppShutdownCleanups("will-quit");
  });
}

async function prepareAppQuit(reason: string, kind: AppShutdownKind = "normal"): Promise<void> {
  const selection = selectAppShutdownPolicy(activeAppShutdownKind, kind, process.platform);
  activeAppShutdownKind = selection.kind;
  activeAppShutdownPolicy = selection.policy;
  if (selection.upgraded && (hasPreparedAppQuit || appQuitPreparationInFlight)) {
    // 更新请求可能晚于普通退出屏障。已创建的 4s timer 无法靠修改全局策略延长；
    // 明确保留既有预算，并允许更新继续进入 fail-open 资源扫描和安装器。
    logger.warn(
      `[app-quit] update install joined an existing normal shutdown barrier (${reason}); existing timers keep their original budget`,
    );
  }
  if (hasPreparedAppQuit) {
    return;
  }
  if (appQuitPreparationInFlight) {
    await appQuitPreparationInFlight;
    return;
  }

  markForceQuit(reason);
  windowsCuaOperationIndicator.dispose();
  browserScreenshotSurfaceCoordinator.dispose();

  const cronSchedulerToDispose = cronScheduler;
  cronScheduler = null;
  const extensionHostToDispose = extensionHostSupervisor;
  extensionHostSupervisor = null;
  const preinstalledToolsToDispose = preinstalledToolsProcess;
  preinstalledToolsProcess = undefined;

  const hostProcesses = [
    ...new Set([...windowHostProcessMap.values(), ...listDisposingHostProcesses()]),
  ];
  logger.info(
    `[app-quit] waiting for host process cleanup (${reason}), kind=${activeAppShutdownKind}, hosts=${hostProcesses.length}, forceKillDelayMs=${activeAppShutdownPolicy.forceKillDelayMs}, waitTimeoutMs=${activeAppShutdownPolicy.waitTimeoutMs}`,
  );

  appQuitPreparationInFlight = Promise.all([
    // 旧流程先等待 Cron 的 1.5s deadline，再启动 Host timer，导致声明的
    // 4.5s/9s 退出总预算被串行放大。两类 owner 无关闭依赖，统一并行进入同一屏障。
    (async () => {
      try {
        await cronSchedulerToDispose?.dispose();
      } catch (error) {
        logger.warn(`[app-quit] cron scheduler dispose failed (${reason}):`, error);
      }
    })(),
    (async () => {
      try {
        await preinstalledToolsToDispose?.dispose();
      } catch (error) {
        logger.warn(`[app-quit] preinstalled tools dispose failed (${reason}):`, error);
      }
    })(),
    // 扩展进程与 Host、Cron 无关闭依赖，并行进入同一屏障；自身 1.5 秒内强杀，不放大退出预算。
    (async () => {
      try {
        await extensionHostToDispose?.dispose();
      } catch (error) {
        logger.warn(`[app-quit] extension host dispose failed (${reason}):`, error);
      }
    })(),
    // remote session、attachment 和 transport 都由窗口 Host 持有；这里先清理
    // Main 的请求关联，再由下方每窗口唯一 Host 的 shutdown barrier 释放真实连接与 Agent。
    remoteSessionManager.disposeAllAndWaitForAppShutdown(reason),
    // 长期服务/独立子进程（协同 hub、语音热键、手机配对 server、会议助手、扩展桥、启动器/截图服务）
    // 统一在退出屏障内等待完成：它们不随主进程退出被带走，必须显式停止并等真正退出。
    (async () => {
      await runAppShutdownCleanups(reason);
    })(),
    ...hostProcesses.map((child, index) =>
      disposeHostProcessAndWait(
        child,
        `${reason}-${index + 1}`,
        disposingHostProcessTimers,
        logger,
        {
          forceKillDelayMs: activeAppShutdownPolicy.forceKillDelayMs,
          waitTimeoutMs: activeAppShutdownPolicy.waitTimeoutMs,
        },
      ),
    ),
  ])
    .then(() => {
      logger.info(`[app-quit] host process cleanup completed (${reason})`);
    })
    .catch((error) => {
      logger.error(`[app-quit] host process cleanup failed (${reason}):`, error);
    })
    .finally(() => {
      // before-quit 是同步事件。只发 Dispose 就继续退出 main 的话，
      // host 还没等到 agent 进程树的 SIGTERM/SIGKILL 兜底完成就被带走，quin-cli 会被 init 接管成残留进程。
      // 这里先拦截第一次退出，等待 host 清理完成后再放行第二次 app.quit。
      hasPreparedAppQuit = true;
      appQuitPreparationInFlight = null;
    });

  await appQuitPreparationInFlight;
}

function exitPreparedApp(reason: string): never | void {
  logger.info(`[app-quit] exiting prepared app (${reason})`);
  if (process.env.QUIN_E2E_RUN_ID?.trim()) {
    flushMainE2ECoverage((error) => {
      logger.warn("[e2e-coverage] main coverage flush failed", error);
    });
    // ChromeDriver 正在执行 deleteSession 时，Electron app.exit(0)
    // 和进程内的 process.kill 都可能被 Electron 生命周期吞掉。这里只在 E2E
    // run 身份明确、且 prepareAppQuit 已完成 host/agent 回收之后，启动独立系统
    // 命令终止当前 PID；不按名称扫描，也不会影响产品退出或下一轮 session。
    const killer =
      process.platform === "win32"
        ? spawn("taskkill", ["/PID", String(process.pid), "/F"], {
            detached: true,
            stdio: "ignore",
            windowsHide: true,
          })
        : spawn("kill", ["-9", String(process.pid)], {
            detached: true,
            stdio: "ignore",
          });
    killer.unref();
    return;
  }
  app.exit(0);
}

function getRunningAgentSessionCount() {
  return [...hostRunningTaskCountMap.values()].reduce((total, count) => total + count, 0);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, Math.max(ms, 0));
    timer.unref?.();
  });
}

async function execWithTimeout(
  file: string,
  args: string[],
  timeoutMs: number,
  spawnOptions: { windowsHide?: boolean; encoding?: BufferEncoding } = {},
): Promise<{
  timedOut: boolean;
  code?: number | null;
  signal?: NodeJS.Signals | null;
  error?: string;
}> {
  const { execFile } = await import("node:child_process");
  return new Promise((resolve) => {
    let settled = false;
    let timedOut = false;
    const child = execFile(file, args, {
      windowsHide: spawnOptions.windowsHide,
      encoding: spawnOptions.encoding,
    });
    const timer = setTimeout(() => {
      timedOut = true;
      try {
        process.kill(child.pid!, "SIGKILL");
      } catch {
        // 进程可能已自行退出，忽略
      }
    }, timeoutMs);
    child.on("close", (code, signal) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve({ timedOut, code, signal });
    });
    child.on("error", (error) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve({ timedOut, error: error.message });
    });
  });
}

async function forceTerminateWindowsAgentProcesses(pids: number[]): Promise<
  Array<{
    pid: number;
    timedOut: boolean;
    code?: number | null;
    signal?: NodeJS.Signals | null;
    error?: string;
  }>
> {
  const uniquePids = [...new Set(pids.filter((pid) => Number.isInteger(pid) && pid > 0))];
  return Promise.all(
    uniquePids.map((pid) =>
      execWithTimeout(
        "taskkill",
        ["/PID", String(pid), "/T", "/F"],
        WINDOWS_AGENT_FORCE_KILL_TIMEOUT_MS,
        {
          windowsHide: true,
        },
      ).then((result) => ({ pid, ...result })),
    ),
  );
}

function logWindowsPackagedResourceSnapshot(stage: string) {
  logger.info(
    `[auto-update] Windows packaged resources snapshot (${stage}): ${JSON.stringify(
      snapshotWindowsPackagedResources(process.resourcesPath),
    )}`,
  );
}

function logWindowsPackagedResourceWritableProbe(stage: string) {
  const probes = probeWindowsPackagedResourceWritable(process.resourcesPath);
  const failed = probes.filter((probe) => probe.exists && !probe.writable);
  logger.info(
    `[auto-update] Windows packaged resources writable probe (${stage}): ${JSON.stringify(probes)}`,
  );
  if (failed.length > 0) {
    logger.warn(
      `[auto-update] Windows packaged resource dirs are not writable (${stage}): ${JSON.stringify(
        failed,
      )}`,
    );
  }
}

function logWindowsBundledRuntimeIntegrityDiagnostic() {
  if (process.platform !== "win32" || !app.isPackaged) {
    return;
  }

  const binaryPaths = {
    glm: resolveBundledGlmBinaryPath(),
  };
  const missingProviders = Object.entries(binaryPaths)
    .filter(([, binaryPath]) => !binaryPath)
    .map(([provider]) => provider);
  if (missingProviders.length === 0) {
    return;
  }

  // bundled runtime 缺失不一定影响用户当前 provider，启动阶段只静默落日志。
  // 这样既能在下次用户日志里确认安装资源是否已损坏，也不会因为未使用的 provider 缺失打断启动。
  logger.warn(
    `[startup] Windows bundled runtime missing providers: ${missingProviders.join(", ")} resources=${JSON.stringify(
      snapshotWindowsPackagedResources(process.resourcesPath),
    )}`,
  );
}

async function prepareWindowsProcessesForUpdateInstall() {
  const trackedAgentCount = listRegisteredHostAgentProcessIds().length;

  logger.info(`[auto-update] preparing Windows update install: trackedAgent=${trackedAgentCount}`);
  logWindowsPackagedResourceSnapshot("before-dispose");

  const resourceLockMarkers = [
    ...resolveWindowsPackagedResourceLockMarkers(process.resourcesPath),
    // 配对 server（entry-http.js，复用 Quin Work.exe 运行）与随包 helper 不在 resources/glm、
    // resources/tools 标记内；补上独立子进程标记，避免 Windows 上现有扫描漏掉它们。
    ...RESIDUAL_QUIN_COMMAND_MARKERS,
  ];
  // prepareAppQuit 已经用同一屏障回收每窗口唯一 Host，并在 7.5 秒强杀、
  // 9 秒收口；Windows 专项阶段不能再追加一轮等待，也不能用退出前记录的 Host/Agent PID
  // 强杀，因为 PID 可能已经复用。这里只清理实时扫描仍引用随包资源的 runtime 进程，
  // 当前 main/renderer 的最终退出交给 updater 与 NSIS。
  const cleanup = await runWindowsUpdateProcessCleanup({
    resourceLockMarkers,
    lockReleaseGraceMs: WINDOWS_UPDATE_LOCK_RELEASE_GRACE_MS,
    scan: findWindowsProcessesReferencingResourceMarkers,
    terminate: forceTerminateWindowsAgentProcesses,
    delay,
  });

  logger.info(
    `[auto-update] Windows resource lock scan: matches=${cleanup.initialLockProcesses.length} trackedAgent=${trackedAgentCount} details=${JSON.stringify(
      cleanup.initialLockProcesses,
    )}`,
  );
  for (const error of cleanup.errors) {
    logger.warn(`[auto-update] Windows process cleanup degraded: ${error}`);
  }

  if (cleanup.terminationPids.length === 0) {
    logWindowsPackagedResourceWritableProbe("no-lock-processes");
    return;
  }

  // 少量 Windows 用户更新后安装目录里的 bundled agent 文件会缺失。
  // 根因通常是 NSIS 覆盖 resources/glm 等目录时，旧 agent/helper 进程或杀软触发的残留进程仍持有句柄；
  // 只杀 host 上报过的 agent pid 会漏掉未登记或已经脱离登记的后代。这里在更新前按命令行再扫描一次安装资源路径，
  // 对仍引用随包资源的进程树做强制清理，降低半更新导致环境损坏的概率。
  logger.info(
    `[auto-update] Windows taskkill results: ${JSON.stringify(cleanup.terminationResults)}`,
  );
  logger.info(
    `[auto-update] Windows resource lock release grace elapsed: ${WINDOWS_UPDATE_LOCK_RELEASE_GRACE_MS}ms`,
  );

  if (cleanup.remainingLockProcesses.length > 0) {
    logger.warn(
      `[auto-update] Windows resource lock processes still alive after taskkill: ${JSON.stringify(
        cleanup.remainingLockProcesses,
      )}`,
    );
  }
  logWindowsPackagedResourceWritableProbe("after-taskkill");
}

type WorktreeQuitBlockerCounts = Record<HostQuitBlocker["kind"], number>;

/** 正在新 worktree 中启动的任务数与正在删除的 worktree 数；hosts 缺省为全部 Host。 */
function getWorktreeQuitBlockerCounts(
  hosts: Iterable<ElectronUtilityProcess> = hostQuitBlockersMap.keys(),
): WorktreeQuitBlockerCounts {
  const counts: WorktreeQuitBlockerCounts = { "worktree-creating": 0, "worktree-removing": 0 };
  for (const host of hosts)
    for (const blocker of hostQuitBlockersMap.get(host) ?? []) counts[blocker.kind] += blocker.count;
  return counts;
}

function hasWorktreeQuitBlockers(counts: WorktreeQuitBlockerCounts): boolean {
  return counts["worktree-creating"] > 0 || counts["worktree-removing"] > 0;
}

function shouldConfirmAppQuit() {
  // 开发环境里的普通会话经常需要重启 Electron，只在 production 下拦截，避免打断调试；
  // 进行中的数据目录迁移、正在创建或删除的 worktree 都没有可恢复的中途状态，任何环境都要确认。
  return (
    activeDataBaseDirMigration !== null ||
    (QUIN_ENV === "production" && getRunningAgentSessionCount() > 0) ||
    hasWorktreeQuitBlockers(getWorktreeQuitBlockerCounts())
  );
}

function confirmAppQuit(originWindow?: BrowserWindow | null) {
  if (!shouldConfirmAppQuit()) {
    logger.info(`[app-quit] quit confirmation skipped in ${QUIN_ENV}`);
    return true;
  }

  const isZh = currentApplicationLocale === "zh-CN";
  const runningAgentSessionCount = getRunningAgentSessionCount();
  const worktreeBlockerCounts = getWorktreeQuitBlockerCounts();
  const worktreeCreatingCount = worktreeBlockerCounts["worktree-creating"];
  const worktreeRemovingCount = worktreeBlockerCounts["worktree-removing"];
  const detailLines = [
    activeDataBaseDirMigration !== null
      ? isZh
        ? "正在迁移数据目录。继续退出会中断迁移。"
        : "Data directory migration is in progress. Quitting will interrupt it."
      : null,
    runningAgentSessionCount > 0
      ? isZh
        ? `正在进行的会话：${runningAgentSessionCount} 个，退出后会被中断。`
        : `In-progress sessions: ${runningAgentSessionCount}. They will be interrupted after quitting.`
      : null,
    worktreeCreatingCount > 0
      ? isZh
        ? `正在创建的 worktree：${worktreeCreatingCount} 个，退出后会中断且无法恢复。`
        : `Worktrees being created: ${worktreeCreatingCount}. They will be interrupted and cannot be resumed after quitting.`
      : null,
    worktreeRemovingCount > 0
      ? isZh
        ? `正在删除的 worktree：${worktreeRemovingCount} 个，退出后删除会中断。`
        : `Worktrees being deleted: ${worktreeRemovingCount}. Deletion will be interrupted after quitting.`
      : null,
  ].filter((line): line is string => line !== null);
  const targetWindow =
    originWindow && !originWindow.isDestroyed()
      ? originWindow
      : (BrowserWindow.getFocusedWindow() ??
        getApplicationWindowsExcludingCuaIndicator()[0] ??
        null);
  const dialogOptions = {
    type: "question" as const,
    buttons: isZh ? ["退出", "取消"] : ["Quit", "Cancel"],
    defaultId: 1,
    cancelId: 1,
    title: isZh ? "退出确认" : "Confirm Quit",
    message: isZh ? "确认退出 Z Code?" : "Quit Z Code?",
    detail: detailLines.join("\n"),
    icon: nativeImage.createFromPath(iconPath),
  };

  const result = targetWindow
    ? dialog.showMessageBoxSync(targetWindow, dialogOptions)
    : dialog.showMessageBoxSync(dialogOptions);
  return result === 0;
}

async function executeDesktopCommandForApp(
  command: Parameters<typeof executeDesktopCommand>[0]["command"],
  senderWindow?: BrowserWindow | null,
) {
  return executeDesktopCommand({
    fetchHelpConfig: readHelpConfig,
    command,
    senderWindow,
    logger,
    updateQuinStdioTapDevMenuState,
    onDesktopZoomChanged: (zoomLevel) => {
      currentDesktopZoomLevel = clampDesktopZoomLevel(zoomLevel);
      rebuildMenu();
    },
    settingService: mainSettingService,
    onQuinEndpointChanged: handleQuinEndpointChanged,
    quinEndpointEnvBaseOrigin: resolveQuinEndpointEnvBaseOrigin(hostProcessLocalEnv),
    onRelaunchApp: async () => {
      await prepareAppQuit("desktop-command-relaunch");
      app.relaunch();
      app.quit();
    },
    credentialsDir: getCredentialsDir(),
    currentApplicationLocale,
  });
}

async function resolveQuinEndpointSelection(): Promise<"production" | "test" | "custom"> {
  if (QUIN_ENV === "production") {
    return "production";
  }
  const origin = await resolveCurrentQuinEndpointOrigin();
  if (origin === DEFAULT_QUIN_ENDPOINT_ORIGIN) {
    return "production";
  }
  if (origin === TEST_QUIN_ENDPOINT_ORIGIN) {
    return "test";
  }
  return "custom";
}

async function handleQuinEndpointChanged() {
  rebuildMenu();
  for (const win of getApplicationWindowsExcludingCuaIndicator()) {
    await webRemoteControlManagerRef.current?.suspend(win.id, "endpoint-changed");
  }
}

/** 快捷键设置页录制态（renderer 经 SetShortcutRecordingActive 同步）；true 时菜单摘除可配置 accelerator。 */
let shortcutRecordingActive = false;
/** 发起录制的 webContents id；窗口关闭/崩溃时 renderer 不会发复位 IPC，main 侧据此收口。 */
let shortcutRecordingOwnerWebContentsId: number | null = null;

function setShortcutRecordingActive(active: boolean, ownerWebContentsId: number | null = null) {
  if (active) {
    shortcutRecordingOwnerWebContentsId = ownerWebContentsId;
  }
  if (shortcutRecordingActive === active) {
    return;
  }
  shortcutRecordingActive = active;
  if (!active) {
    shortcutRecordingOwnerWebContentsId = null;
  }
  rebuildMenu();
}

/**
 * 录制态是跨进程的临时全局状态，收口不能依赖 renderer 合作——录制中关窗
 * 或渲染进程崩溃时 React cleanup 与复位 IPC 都不会执行，标志会永久为 true，之后所有
 * rebuildMenu（切语言/zoom/设置同步）都建出无 accelerator 的菜单且波及全部窗口。
 * 在既有窗口销毁清理里按发起 webContents 复位。
 */
function resetShortcutRecordingForWebContents(webContentsId: number) {
  if (!shortcutRecordingActive || shortcutRecordingOwnerWebContentsId !== webContentsId) {
    return;
  }
  shortcutRecordingOwnerWebContentsId = null;
  shortcutRecordingActive = false;
  rebuildMenu();
}

function rebuildMenu() {
  void Promise.all([resolveQuinEndpointSelection(), mainSettingService.get()]).then(
    ([quinEndpointSelection, settings]) => {
      currentShortcutBindings = settings.shortcutBindings;
      rebuildApplicationMenu({
        currentApplicationLocale,
        quinEndpointSelection,
        executeDesktopCommand: executeDesktopCommandForApp,
        currentZoomLevel: resolveFocusedDesktopZoomLevel(),
        // 菜单 accelerator 跟随用户快捷键设置（shortcutBindings 用户覆盖）
        shortcutBindings: settings.shortcutBindings,
        // 快捷键录制态：摘掉可配置 accelerator，防止录制 menu 通道命令时按键直接触发原命令
        // （macOS 系统菜单先于 renderer 吃掉按键，renderer 侧 preventDefault 拦不住）。
        disableShortcutAccelerators: shortcutRecordingActive,
      });
    },
  );
  updateWindowsDesktopTrayMenu();
}

function resolveFocusedDesktopZoomLevel(): number {
  const focusedWindow = BrowserWindow.getFocusedWindow();
  if (!focusedWindow || focusedWindow.isDestroyed()) {
    return 0;
  }
  return resolveDesktopZoomLevelFromFactor(focusedWindow.webContents.getZoomFactor());
}

function getApplicationWindowsExcludingCuaIndicator(): BrowserWindow[] {
  // 桌宠与任务气泡是透明辅助窗口，不参与「最后窗口」判断、
  // 对话框父窗口选择，也不能被任务桥当作主应用窗口。
  const petWindow = getDesktopPetWindow();
  const petTaskPopupWindow = getDesktopPetTaskPopupWindow();
  // 右键菜单是常驻可见的透明辅助窗口，同样不得参与主窗口筛选。
  const petMenuWindow = getDesktopPetMenuWindow();
  return BrowserWindow.getAllWindows().filter(
    (win) =>
      !win.isDestroyed() &&
      !windowsCuaOperationIndicator.ownsWindow(win) &&
      !isAuxiliaryWindow(win) &&
      win !== petWindow &&
      win !== petTaskPopupWindow &&
      win !== petMenuWindow,
  );
}

function getMainApplicationWindows(): BrowserWindow[] {
  return getApplicationWindowsExcludingCuaIndicator().filter((win) => win !== updateStatusWindow);
}

function isUpdateStatusWindowCloseLocked(state: UpdateStatePayload) {
  return state.kind === "download-progress" || state.kind === "update-downloaded";
}

function syncUpdateStatusWindowClosePolicy(win: BrowserWindow) {
  if (win.isDestroyed()) {
    return;
  }
  const closeLocked = isUpdateStatusWindowCloseLocked(getAutoUpdaterState());
  win.setClosable(!closeLocked || forceQuitRef.current);
  win.setMinimizable(true);
}

function syncUpdateStatusWindowChrome(win: BrowserWindow) {
  if (win.isDestroyed() || process.platform !== "darwin") {
    return;
  }
  // 独立更新窗口的红绿灯位置不能只依赖 BrowserWindow 构造参数。
  // macOS 在窗口 show / resize 后可能继续沿用 hidden titlebar 的默认坐标，
  // 因此每次同步布局时都显式写入更靠上的按钮位置。
  win.setWindowButtonPosition(UPDATE_STATUS_WINDOW_TRAFFIC_LIGHT_POSITION);
}

function resolveUpdateStatusWindowHeight(state: UpdateStatePayload) {
  if (state.kind === "download-progress") {
    return UPDATE_STATUS_WINDOW_PROGRESS_HEIGHT;
  }
  if (state.kind === "update-downloaded") {
    // 验签结论/进度要占用一行正文高度，与下载进度窗口同高。
    return state.installVerification
      ? UPDATE_STATUS_WINDOW_PROGRESS_HEIGHT
      : UPDATE_STATUS_WINDOW_READY_HEIGHT;
  }
  return UPDATE_STATUS_WINDOW_COMPACT_HEIGHT;
}

function shouldUseUpdateStatusWindowContentSize(): boolean {
  return process.platform === "linux";
}

function syncUpdateStatusWindowLayout(win: BrowserWindow) {
  if (win.isDestroyed()) {
    return;
  }
  const state = getAutoUpdaterState();
  const height = resolveUpdateStatusWindowHeight(state);
  const bounds = shouldUseUpdateStatusWindowContentSize()
    ? win.getContentBounds()
    : win.getBounds();
  if (!shouldUseUpdateStatusWindowContentSize()) {
    win.setMinimumSize(UPDATE_STATUS_WINDOW_WIDTH, height);
    win.setMaximumSize(UPDATE_STATUS_WINDOW_WIDTH, height);
  }
  if (bounds.width !== UPDATE_STATUS_WINDOW_WIDTH || bounds.height !== height) {
    // 独立更新窗口复用页内 Dialog 的 240px 高度后，普通状态只有两行内容，
    // footer 会吃掉剩余网格行形成大块空白；按状态收紧窗口高度，让内容贴合实际密度。
    // 取消下载会从 download-progress 回到 update-available；这里同步 min/max 再 setSize，
    // 避免 macOS 在非 resizable BrowserWindow 上沿用下载态高度，导致弹窗没有收回。
    if (shouldUseUpdateStatusWindowContentSize()) {
      // Linux 的系统标题栏会占用 BrowserWindow 外框高度。
      // 如果继续用 setSize 锁外框，WebContents 实际高度会少一截，底部按钮被裁掉。
      win.setContentSize(UPDATE_STATUS_WINDOW_WIDTH, height);
    } else {
      win.setSize(UPDATE_STATUS_WINDOW_WIDTH, height);
    }
  }
  syncUpdateStatusWindowChrome(win);
}

function openUpdateStatusWindow() {
  if (updateStatusWindow && !updateStatusWindow.isDestroyed()) {
    if (updateStatusWindow.isMinimized()) {
      updateStatusWindow.restore();
    }
    updateStatusWindow.show();
    updateStatusWindow.focus();
    syncAutoUpdaterStateToWindow(updateStatusWindow);
    syncReadyUpdateToWindow(updateStatusWindow);
    syncPostUpdateReleaseNotesToWindow(updateStatusWindow);
    syncUpdateStatusWindowClosePolicy(updateStatusWindow);
    syncUpdateStatusWindowLayout(updateStatusWindow);
    return;
  }

  const parentWindow =
    getMainApplicationWindows().find((candidate) => candidate.isFocused()) ??
    getMainApplicationWindows()[0] ??
    undefined;
  const win = new BrowserWindow({
    width: UPDATE_STATUS_WINDOW_WIDTH,
    height: resolveUpdateStatusWindowHeight(getAutoUpdaterState()),
    useContentSize: shouldUseUpdateStatusWindowContentSize(),
    ...(shouldUseUpdateStatusWindowContentSize()
      ? {}
      : {
          minWidth: UPDATE_STATUS_WINDOW_WIDTH,
          minHeight: UPDATE_STATUS_WINDOW_READY_HEIGHT,
          maxWidth: UPDATE_STATUS_WINDOW_WIDTH,
          maxHeight: UPDATE_STATUS_WINDOW_PROGRESS_HEIGHT,
        }),
    resizable: false,
    minimizable: true,
    maximizable: false,
    fullscreenable: false,
    show: false,
    // 更新状态已经从页内 Dialog 改成独立 BrowserWindow。
    // 独立窗口应保留系统窗口控件，不能沿用页内弹窗时期的无边框透明窗口配置。
    frame: true,
    ...(process.platform === "darwin"
      ? {
          titleBarStyle: "hidden" as const,
          trafficLightPosition: UPDATE_STATUS_WINDOW_TRAFFIC_LIGHT_POSITION,
        }
      : process.platform === "win32"
        ? {
            titleBarStyle: "hidden" as const,
            titleBarOverlay: true,
          }
        : {}),
    transparent: false,
    backgroundColor: "#ffffff",
    title: "",
    icon: iconPath,
    parent: parentWindow,
    modal: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: false,
      additionalArguments: [`--device-id=${deviceMid}`],
    },
  });
  // 更新状态窗口同样挂载了 window.quin preload，导航守卫与主窗口共用同一判定。
  guardWindowNavigation(win.webContents, logger);
  // 更新窗口要保留系统窗口控件，但不能允许缩放或全屏。
  // 构造参数之外再显式锁定一次，避免不同平台对标题栏控件能力的默认处理不一致。
  win.setResizable(false);
  win.setMinimizable(true);
  win.setMaximizable(false);
  win.setFullScreenable(false);
  if (process.platform === "darwin") {
    syncUpdateStatusWindowChrome(win);
  }
  syncUpdateStatusWindowClosePolicy(win);
  syncUpdateStatusWindowLayout(win);

  updateStatusWindow = win;
  const disposeAutoUpdaterStateListener = onAutoUpdaterStateChanged(() => {
    syncUpdateStatusWindowClosePolicy(win);
    syncUpdateStatusWindowLayout(win);
  });
  const showUpdateStatusWindow = () => {
    if (win.isDestroyed()) {
      return;
    }
    if (!win.isVisible()) {
      win.center();
      syncUpdateStatusWindowChrome(win);
      win.show();
      syncUpdateStatusWindowChrome(win);
    }
    win.moveTop();
    win.focus();
    win.setAlwaysOnTop(true, "floating");
    setTimeout(() => {
      if (!win.isDestroyed()) {
        win.setAlwaysOnTop(false);
      }
    }, 250);
    logger.info(
      `[auto-update] update status window shown visible=${win.isVisible()} focused=${win.isFocused()} bounds=${JSON.stringify(win.getBounds())}`,
    );
  };
  win.webContents.on("dom-ready", () => {
    logger.info("[auto-update] update status window dom-ready");
    syncAutoUpdaterStateToWindow(win);
    syncReadyUpdateToWindow(win);
    syncPostUpdateReleaseNotesToWindow(win);
    // 更新窗口在开发态或部分 macOS 渲染路径下不一定稳定触发 ready-to-show。
    // 加载完成后也尝试显示，避免窗口已加载却保持隐藏，让更新入口看起来无响应。
    setTimeout(showUpdateStatusWindow, 0);
  });
  win.once("ready-to-show", () => {
    showUpdateStatusWindow();
  });
  win.on("close", (event) => {
    if (forceQuitRef.current || !isUpdateStatusWindowCloseLocked(getAutoUpdaterState())) {
      return;
    }
    // 下载开始后更新窗口承担安装状态反馈，用户仍可最小化，但不能误关闭窗口。
    // close 事件兜底拦截 native close / 快捷键路径，setClosable(false) 只负责系统控件状态。
    event.preventDefault();
    if (win.isMinimized()) {
      win.restore();
    }
    win.show();
    win.focus();
  });
  win.on("closed", () => {
    disposeAutoUpdaterStateListener();
    if (updateStatusWindow === win) {
      updateStatusWindow = null;
    }
  });

  loadWindow(win, "index", {
    restoreSession: false,
    supportsSettings: false,
    windowKind: "update-status",
    locale: currentApplicationLocale,
  });
}

function createWindowInstance(startupBootstrap: StartupWindowBootstrap = {}) {
  const runtimeProcessEnvPreparation = takeRuntimeProcessEnvPreparation();
  const win = createWindow({
    iconPath,
    preloadPath,
    logger,
    forceQuitRef,
    // 开机自启动带 --hidden 时静默驻留托盘（托盘不可用则忽略，见 takeStartHiddenWindow）。
    startHidden: takeStartHiddenWindow(),
    handleBeforeClose: (win, label) =>
      handleDesktopWindowCloseRequest({
        platform: process.platform,
        forceQuit: forceQuitRef.current,
        explicitQuitRequested: explicitQuitRef.current,
        closeToTray: closeToTrayOnWindows,
        // 空缓存按不可用处理：隐藏前兜底确认托盘真的可渲染，防 GNOME 静默失败失联。
        // CR-01：DBus 探测 ∧ Tray 实例创建成功才可隐藏；任一不满足按不可用走确认退出。
        closeToTraySupported: resolveCloseToTraySupported({
          platform: process.platform,
          desktopTrayReady,
          capabilitySupported: closeToTrayCapabilityMonitor.getSync()?.supported,
        }),
        isLastWindow: getMainApplicationWindows().length === 1,
        label,
        logger,
        shouldConfirmQuit: shouldConfirmAppQuit(),
        confirmQuit: () => confirmAppQuit(win),
        requestQuit: () => {
          markForceQuit(`last-window-close:${label}`);
          app.quit();
        },
        hideWindow: () => win.hide(),
      }),
    windowHostProcessMap,
    onHostProcessReady: (windowKey) => {
      cuaPipFocusRouter.refreshWindow(windowKey);
      // 登记新 Window Host；它的服务就绪（window-ready）后监管器再牵线扩展进程。
      const host = windowHostProcessMap.get(windowKey);
      if (host) extensionHostSupervisor?.trackWindowHost(host);
    },
    awaitFirstHostSpawnDecision,
    spawnHostProcess: (win, label, initMessage) =>
      spawnHostProcess(
        win,
        label,
        {
          ...initMessage,
          quinBuiltinProviderConfigFilePath: resolveQuinBuiltinProviderConfigFilePath(),
          browserExtensionBackends: chromeExtensionBrowserBridge.descriptors(),
        },
        {
          hostProcessLocalEnv,
          desktopContextPromptEnabled: resolveDesktopContextPromptEnabledForHost,
          logger,
          broadcastHub,
          taskRealtimeBus,
          windowHostProcessMap,
          hostRunningTaskCountMap,
          hostQuitBlockersMap,
          onDataBaseDirUpdateResult,
          onCuaOperationStateChanged: (source, event) =>
            windowsCuaOperationIndicator.handleState(source, event),
          onCuaOperationStateSourceExited: (source) =>
            windowsCuaOperationIndicator.clearSource(source),
          // 数据同步页「模型提供商」分类：最近结果与重试都以 Main 协调器的 lane 为唯一数据源。
          providerProvisioningLanes: {
            getStatus: (sourceServerId, laneOptions) =>
              remoteSessionManager.getProviderProvisioningLaneStatus(sourceServerId, laneOptions),
            retry: (sourceServerId) =>
              remoteSessionManager.retryProviderProvisioning(sourceServerId),
          },
          onCronRunResult: forwardCronRunResult,
          onOffPeakRunResult: forwardOffPeakRunResult,
          onCronSchedulerWakeRequested: wakeCronScheduler,
          onOffPeakSchedulerWakeRequested: wakeOffPeakScheduler,
          authorizeLocalMediaPreviewPath: localMediaPreviewPathRegistry.authorize,
          registerPluginSandbox: (input) => {
            const host = getPluginSandboxHost();
            if (!host) throw new Error("Plugin UI sandbox host is not installed.");
            const { requestId: _requestId, ...registerInput } = input;
            return host.registerFromHost(registerInput);
          },
          // Bugfix: bot service 运行在本地窗口 host 内，/reconnect 必须能从本地 host 请求 main 创建远端 session。
          handleBotRemoteWorkspaceReconnectRequest: async ({
            win,
            requestId,
            workspacePath,
            workspaceIdentity,
            target,
          }) => {
            try {
              const sessionId = await remoteSessionManager.reconnectBotRemoteWorkspaceSession(win, {
                target,
                workspacePath,
                workspaceIdentity,
                requestId,
              });
              if (!win.isDestroyed() && !win.webContents.isDestroyed()) {
                win.webContents.send(PlatformChannels.BotRemoteWorkspaceReconnected, {
                  sessionId,
                  workspacePath,
                  workspaceIdentity,
                  target,
                });
              }
              return { ok: true, sessionId };
            } catch (error) {
              return {
                ok: false,
                error: error instanceof Error ? error.message : String(error),
              };
            }
          },
          handleBotRemoteWorkspaceConnectionStatusRequest: async ({
            win,
            target,
            workspacePath,
            workspaceIdentity,
          }) => ({
            ok: true,
            // Bugfix: Bot 远端连接状态必须按 workspaceIdentity/workspacePath 精确隔离。
            // 只按 SSH target 判断会把同一台机器上的其他目录误判为当前 workspace 已连接。
            connected: remoteSessionManager.hasRemoteWorkspaceSessionForTarget(win, target, {
              workspacePath,
              workspaceIdentity,
            }),
          }),
          handleBotRemoteWorkspaceRuntimePortRequest: async ({
            win,
            requestId,
            workspacePath,
            workspaceIdentity,
            target,
          }) => {
            try {
              const port = await remoteSessionManager.createBotRemoteWorkspaceRuntimePort(
                win,
                {
                  target,
                  workspacePath,
                  workspaceIdentity,
                },
                requestId,
              );
              return { ok: true, port };
            } catch (error) {
              return {
                ok: false,
                error: error instanceof Error ? error.message : String(error),
              };
            }
          },
          // browser-use：main 用 WebContentsView+CDP 执行命令。
          handleBrowserExecuteRequest: ({ win: browserWin, ...request }) =>
            runBrowserCommandOnView({ win: browserWin, ...request }),
        },
        {
          taskRealtime: {
            workspaceKeys: windowWorkspaceMap.get(win.id) ?? [],
            onHostId: (hostId) => {
              windowTaskRealtimeHostIdMap.set(win.id, hostId);
            },
          },
        },
      ),
    disposeHostProcess: (child, label, forceKillDelayMs) =>
      disposeHostProcess(
        child,
        label,
        disposingHostProcessTimers,
        logger,
        label.includes("window-closed")
          ? activeAppShutdownPolicy.forceKillDelayMs
          : forceKillDelayMs,
      ),
    syncAutoUpdaterStateToWindow,
    syncReadyUpdateToWindow,
    syncPostUpdateReleaseNotesToWindow,
    webRemoteControlManager,
    disposeRemoteWorkspaceSessionsForWindow:
      remoteSessionManager.disposeRemoteWorkspaceSessionsForWindow,
    reattachRemoteWorkspaceSessionsForWindow:
      remoteSessionManager.reattachRemoteWorkspaceSessionsForWindow,
    bootstrap: {
      restoreSession: startupBootstrap.restoreSession,
      initialWorkspacePath: startupBootstrap.initialWorkspacePath,
      initialWorkspacePurpose: startupBootstrap.initialWorkspacePurpose,
      unavailableWorkspacePath: startupBootstrap.unavailableWorkspacePath,
    },
    agentWarmupTargets: startupBootstrap.agentWarmupTargets,
    // startupBootstrap 只标记 active workspace 是否不可用，但 local Host 会为所有
    // 已恢复 workspace 建立后台索引。始终注入 canonical fallback，才能覆盖非 active 历史目录已删除的情况。
    agentSpawnFallbackCwd: getConversationWorkspaceDir(),
    deviceMid,
    // init-local 需要远端资源目录才能解析 Source Server 安装包。
    resolveRemoteAssetDirs: () =>
      resolveRemoteAssetDirs({ locale: currentApplicationLocale }, hostProcessLocalEnv),
    runtimeProcessEnvPatchPromise: runtimeProcessEnvPreparation.patchPromise,
    runtimeProcessEnvFallbackPatch: runtimeProcessEnvPreparation.fallbackPatch,
    initialDesktopZoomLevel: currentDesktopZoomLevel,
    initialWindowSize: currentDesktopWindowSize,
    currentApplicationLocale: () => currentApplicationLocale,
    currentReplyLanguage: () => currentReplyLanguage,
    resolveBrowserViewOwner: (webContentsId) =>
      // 契约用 undefined 表示「无归属」，而 guest manager 用 null，这里统一。
      browserGuestManager.getTabOwnerByWebContentsId(webContentsId) ?? undefined,
    persistWindowSize: async (state) => {
      currentDesktopWindowSize = state;
      await mainSettingService.update({ desktopWindowSize: state });
    },
  });
  // 只为主业务窗口提供应用级恢复；网页 guest 和辅助窗口仍由各自 owner 处理。
  win.webContents.on("render-process-gone", (_event, details) => {
    // Electron 的 forcefullyCrashRenderer 在部分平台报告 killed + 非零退出码；
    // 不能把所有 killed 当作正常退出，否则真实 renderer 崩溃仍没有重启入口。
    if (details.reason === "clean-exit" || (details.reason === "killed" && details.exitCode === 0))
      return;
    void showRendererCrashDialog({
      window: win,
      locale: currentApplicationLocale,
      isQuitting: () =>
        forceQuitRef.current || hasPreparedAppQuit || appQuitPreparationInFlight !== null,
      logger,
    });
  });
  return win;
}

registerDeepLinkProtocol(logger, { iconPath: linuxDesktopIntegrationIconPath });

// 系统「用 Quin 打开」文件（docs/desktop/open-file-with-quin.md）：文件放进当前会话输入框作为附件。
// 从微信等外部应用打开时 Quin 不在前台，getFocusedWindow() 为空；记下最近一次聚焦的主窗口，
// 多窗口时附件进用户最后在用的那个窗口，而不是窗口列表里的第一个。
let lastFocusedMainWindow: BrowserWindow | null = null;
app.on("browser-window-focus", (_event, win) => {
  if (getApplicationWindowsExcludingCuaIndicator().includes(win)) lastFocusedMainWindow = win;
});
function resolveOpenAttachmentTargetWindow(): BrowserWindow | null {
  const windows = getApplicationWindowsExcludingCuaIndicator();
  const focused = BrowserWindow.getFocusedWindow();
  if (focused && windows.includes(focused)) return focused;
  if (lastFocusedMainWindow && windows.includes(lastFocusedMainWindow)) {
    return lastFocusedMainWindow;
  }
  return windows[0] ?? null;
}
function routeOpenAttachmentPaths(paths: readonly string[], source: string): void {
  if (paths.length === 0) return;
  if (forceUpdateMainWindowCreationBlocked) {
    logger.warn("[force-update] 已忽略强制升级期间的打开文件请求", { source });
    focusForceUpdateGateWindow();
    return;
  }
  if (app.isReady() && getApplicationWindowsExcludingCuaIndicator().length === 0) {
    // macOS 关掉所有窗口后应用仍在运行，要先建窗口，附件等它的 renderer ready 后投递。
    void primaryWindowCoordinator.ensurePrimaryWindow("open-file");
  }
  void handleOpenAttachmentPaths(paths, logger, {
    resolveApplicationWindow: resolveOpenAttachmentTargetWindow,
    authorizePreviewPath: localMediaPreviewPathRegistry.authorize.bind(
      localMediaPreviewPathRegistry,
    ),
  });
}
// macOS 冷启动时 open-file 早于 ready，必须在这里（模块顶层）就注册，否则文件会丢。
app.on("open-file", (event, path) => {
  event.preventDefault();
  routeOpenAttachmentPaths(extractOpenAttachmentPathsFromArgs(["", path]), "open-file");
});
// Windows / Linux 冷启动：文件关联把路径作为启动参数传进来。
routeOpenAttachmentPaths(extractOpenAttachmentPathsFromArgs(process.argv), "startup-argv");

app.on("open-url", (event, url) => {
  event.preventDefault();
  const workspacePath = extractOpenWorkspacePathFromDeepLinkUrl(url);
  if (workspacePath && forceUpdateMainWindowCreationBlocked) {
    logger.warn("[force-update] 已忽略强制升级期间的 open-url workspace 请求");
    focusForceUpdateGateWindow();
    return;
  }
  if (workspacePath && getApplicationWindowsExcludingCuaIndicator().length === 0) {
    // macOS 冷启动 Finder Service 会先触发 open-url，再创建首窗。
    // 把目标目录按 deep link 来源记录，首窗 bootstrap 前仍要走确认 gate。
    startupOpenWorkspaceRequest = { path: workspacePath, source: "deep-link" };
    if (app.isReady()) {
      void primaryWindowCoordinator.ensurePrimaryWindow("open-url-workspace");
    }
    return;
  }
  handleDeepLink(url, logger, {
    confirmationCopy: resolveExternalWorkspaceConfirmationCopy(),
    resolveApplicationWindow: () => getApplicationWindowsExcludingCuaIndicator()[0] ?? null,
  });
});
const gotTheLock = app.requestSingleInstanceLock(createDeepLinkSingleInstanceData(process.argv));
if (!gotTheLock) {
  app.quit();
}
app.on("second-instance", (_event, argv, _workingDirectory, additionalData) => {
  const openAttachmentPaths =
    extractOpenAttachmentPathsFromSingleInstanceData(additionalData) ??
    extractOpenAttachmentPathsFromArgs(argv);
  // 附件和 deep link / 打开目录可能在同一次启动里一起来（第二实例数据两样都带），
  // 早退会把 deep link 丢掉（OAuth、支付回调不处理），所以两样都处理：先路由 deep link / 目录，再投递附件。
  const handledWorkspaceRequest = handleSecondInstanceWorkspaceRequest({
      additionalData,
      argv,
      focusForceUpdateGateWindow,
      forceUpdateBlocked: forceUpdateMainWindowCreationBlocked,
      handleDeepLink: (url, options) => handleDeepLink(url, logger, options),
      handleOpenWorkspacePath: (path, options) =>
        handleOpenWorkspacePath(path, logger, {
          allowWithoutReadyWindow: true,
          ...options,
          resolveApplicationWindow:
            options?.resolveApplicationWindow ??
            (() => getApplicationWindowsExcludingCuaIndicator()[0] ?? null),
        }),
      resolveApplicationWindow: () => getApplicationWindowsExcludingCuaIndicator()[0] ?? null,
      logger,
      workspaceConfirmationCopy: resolveExternalWorkspaceConfirmationCopy(),
    });
  if (openAttachmentPaths.length > 0) {
    // 附件路由自己负责把目标窗口切到前台。
    routeOpenAttachmentPaths(openAttachmentPaths, "second-instance");
    return;
  }
  if (handledWorkspaceRequest) {
    return;
  }

  const win = getApplicationWindowsExcludingCuaIndicator()[0];
  if (win) {
    if (win.isMinimized()) {
      win.restore();
    }
    if (!win.isVisible()) {
      win.show();
    }
    win.focus();
  } else {
    // macOS 关窗=隐藏、进程驻留（窗口若已被销毁则没有可显示的主窗）；旧实例收到 second-instance
    // 必须兜底重建/显示主窗口，不能静默吞掉用户的新双击（表现为「好像没打开」）。
    void primaryWindowCoordinator.ensurePrimaryWindow("second-instance");
  }
});

registerChromeExtensionIpcHandlers({ bridge: chromeExtensionBrowserBridge, logger });
// E2E 运行不监听扩展端口：开发者本机浏览器若装了扩展，会连进测试实例并改变 browser discovery 结果。
if (!process.env.QUIN_E2E_RUN_ID?.trim()) {
  void app.whenReady().then(async () => {
    await chromeExtensionBrowserBridge.start();
    // 用户已加载过扩展时，把稳定目录同步到当前 App 版本；Chrome 下次重启扩展即生效。
    await syncChromeExtensionDirectory({ onlyIfInstalled: true }).catch((error: unknown) =>
      logger.warn("[chrome-extension] sync extension directory failed", error),
    );
  });
}
registerAppShutdownCleanup("chrome-extension-bridge", () => chromeExtensionBrowserBridge.close());

app.whenReady().then(async () => {
  // 启动自愈：清理上次更新/崩溃可能残留的旧版本独立子进程（配对 server / 键盘钩子等 helper；
  // 打包态配对 server 复用 Quin Work 可执行文件，活动监视器里同名）。fail-open：失败只告警。
  void terminateResidualQuinProcesses({
    platform: process.platform,
    selfPid: process.pid,
    executablePath: process.execPath,
    reason: "startup",
    logger,
  });
  // Bug 原因：系统凭据库可能不可用——Linux 没有 Secret Service 或 keyring 未解锁、Windows
  // Credential Manager 已满、macOS 授权框被拒绝或登录钥匙串被锁。Main 取不到系统密钥时失败缓存到
  // 进程退出，登录永远保存失败；已绑定系统库的目录丢失密钥后，用户手动删除凭据前一直无法登录。
  // 修复：Main 在首次访问凭据前开启（全平台）：未绑定来源的目录回退到私有文件密钥；已绑定来源且
  // 密钥确定拿不到时，后台备份并清空凭据库、解除绑定，用户重新登录即可。界面不提示，只记日志。
  // Host/内置 CLI 经凭据桥跟随 Main；独立 CLI、Server 不开启。
  const fallbackEnabled = enablePrivateFileKeyFallback({
    onFallback: (diagnostic) =>
      logger.warn("[credential] 系统凭据库不可用，已改用私有文件密钥", {
        ...diagnostic,
        platform: process.platform,
      }),
    onReset: ({ status, ...event }) => {
      const detail = { ...event, platform: process.platform };
      if (status === "reset")
        logger.info("[credential] 凭据密钥不可用，已备份并重置凭据存储", detail);
      else if (status === "failed") logger.warn("[credential] 凭据存储自动重置失败", detail);
      else logger.info("[credential] 凭据存储自动重置已放弃（锁内复核不再满足）", detail);
    },
  });
  if (!fallbackEnabled) {
    logger.warn("[credential] 凭据已在回退开启前被访问，本次进程保持系统凭据库规则");
  }
  installRequestSecurityDiagnostics(session.defaultSession.webRequest, logger);
  installLocalMediaPreviewProtocol(session.defaultSession.protocol, {
    isPathAuthorized: localMediaPreviewPathRegistry.isAuthorized,
  });
  // 插件 UI 沙箱：注册表 + renderer 可调 IPC；scheme 的 privileged 注册已随 quin-media 在 ready 前完成。
  installPluginSandboxHost({
    preloadPath: join(import.meta.dirname, "../preload/pluginSandbox.cjs"),
    rendererDir: join(import.meta.dirname, "../renderer"),
    aliasDir: join(import.meta.dirname, "../plugin-sandbox"),
    // 开发模式 out/renderer 没有 shell 产物，从 renderer dev server 代理（同 cua-permission-panel 的做法）。
    ...(!app.isPackaged && process.env["ELECTRON_RENDERER_URL"]
      ? { devServerUrl: process.env["ELECTRON_RENDERER_URL"] }
      : {}),
    logger: console,
    // e2e L05（配额）：只在 e2e run 里允许缩小注册表容量。
    ...(process.env.QUIN_E2E_RUN_ID?.trim() &&
    Number.isInteger(Number(process.env.QUIN_E2E_PLUGIN_SANDBOX_MAX_ENTRIES)) &&
    Number(process.env.QUIN_E2E_PLUGIN_SANDBOX_MAX_ENTRIES) > 0
      ? { registryMaxEntries: Number(process.env.QUIN_E2E_PLUGIN_SANDBOX_MAX_ENTRIES) }
      : {}),
  });
  // Electron 的 net.request 只能在 app ready 后使用；灰度请求仍是旁路预热，不阻塞首个 Host。
  void desktopContextPromptRollout?.refresh();
  installBrowserRestoreBootstrapProtocol(
    session.fromPartition(EMBEDDED_BROWSER_PARTITION).protocol,
  );
  // Bootstrap: 从设置文件读取自定义数据目录，在所有 host 进程启动前生效
  let loadedBootstrapLocale = false;
  let bootstrapSettings: AppSettings | undefined;
  // 开机自启动的登录项要等 Windows AUMID 设定后再写，这里只记录"是否真的读到了设置"。
  let autoLaunchBootstrapLoaded = false;
  try {
    bootstrapSettings = await mainSettingService.get();
    if (bootstrapSettings.dataBaseDir) {
      setDataBaseDir(bootstrapSettings.dataBaseDir);
    }
    if (bootstrapSettings.locale) {
      loadedBootstrapLocale = true;
      currentApplicationLocale = bootstrapSettings.locale;
    }
    currentReplyLanguage = bootstrapSettings.replyLanguage ?? null;
    // Linux 默认值归位迁移（spec：docs/desktop/linux-close-to-tray.md）：shared 迁移无平台
    // 概念、曾把存量 Linux 用户归为 true，但 Linux 此前无设置入口，存量 true 非用户显式
    // 选择；首次启动强制归位为默认关并落标记，之后尊重用户选择。
    const closeToTrayBootstrap = resolveCloseToTrayBootstrapValue({
      platform: process.platform,
      stored: bootstrapSettings.closeToTrayOnWindows,
      linuxMigrationInitialized: bootstrapSettings.closeToTrayLinuxMigrationInitialized,
    });
    // CR-02：必须 await 持久化完成再继续启动，renderer 设置页才不会读到文件旧值。
    // 写失败时不阻断启动，但内存值回退为文件当前值（resolveCloseToTrayRuntimeValue）：
    // 持久层不可写时维持"文件是唯一可信来源"，避免 main 按 false、设置页显示 true 的
    // 双数据源；迁移在下次启动重试，失败期间保持迁移未完成的旧行为。
    let closeToTrayMigrationPersisted = true;
    if (closeToTrayBootstrap.needsLinuxMigration) {
      try {
        await mainSettingService.update({
          closeToTrayOnWindows: false,
          closeToTrayLinuxMigrationInitialized: true,
        });
      } catch (error) {
        closeToTrayMigrationPersisted = false;
        logger.warn("[settings] failed to persist linux close-to-tray default migration", error);
      }
    }
    closeToTrayOnWindows = resolveCloseToTrayRuntimeValue({
      platform: process.platform,
      stored: bootstrapSettings.closeToTrayOnWindows,
      linuxMigrationInitialized: bootstrapSettings.closeToTrayLinuxMigrationInitialized,
      migrationPersisted: closeToTrayMigrationPersisted,
    });
    keepAwakeWhileRunning = bootstrapSettings.keepAwakeWhileRunning ?? false;
    autoLaunchOnStartup = bootstrapSettings.autoLaunchOnStartup ?? false;
    autoLaunchBootstrapLoaded = true;
    currentDesktopZoomLevel = clampDesktopZoomLevel(bootstrapSettings.desktopZoomLevel ?? 0);
    currentDesktopWindowSize = bootstrapSettings.desktopWindowSize;
    // 全局 keep-awake：启动时若设置已开，立刻持有 powerSaveBlocker，不必等设置变更事件。
    reconcileKeepAwakeBlocker();
  } catch {
    // 读取失败不影响启动，使用默认 homedir
  }

  // 清单只属于预装进程；异步读取不能成为 Host 或聊天的启动屏障。
  const preinstalledToolsConfiguration = loadPreinstalledToolsCatalog(logger).then((tools) => ({
    dataRoot: getQuinDataRootDir(),
    release: resolvePreinstalledToolsRelease({
      runtimeEnv: desktopRuntimeEnv,
      productFlavor: QUIN_PRODUCT_FLAVOR,
    }),
    tools,
    // Windows 入口是独立 exe；缺它时该平台写不了入口，状态里会如实标记为未同步。
    windowsEntryShim: resolvePreinstalledEntryShimPath(),
  }));
  preinstalledToolsProcess = spawnPreinstalledToolsProcess({
    configuration: preinstalledToolsConfiguration,
    hostProcessLocalEnv,
    logger,
    windows: getMainApplicationWindows,
  });

  // scheduler 也会打开 tasks-index；等 Host 完成统一准备，避免在启动页出现前抢先迁移。
  configureDatabaseStartupQuit(() => {
    markExplicitQuit("database-startup-exit");
    app.quit();
  });
  onLocalDatabaseStartupReady(() => {
    try {
      cronScheduler = spawnCronScheduler({
        hostProcessLocalEnv,
        logger,
        resolveDispatchHost: resolveCronDispatchHost,
        // keep-awake 已改为纯设置驱动；计数上报保留给后续诊断/配额用途，不再联动 blocker。
        onOffPeakActiveCountChanged: () => {},
      });
    } catch (error) {
      logger.error("[cron-scheduler] failed to spawn scheduler process:", error);
    }
  });

  if (process.platform === "win32") {
    // 打包态必须与 NSIS 快捷方式使用同一 AUMID，否则 Shell 把它们当成不同应用。
    // 开发态用独立 AUMID（`com.quinwork.app.dev`），并配一个同 AUMID 的开始菜单
    // 快捷方式——Windows 11 的任务栏只按 AUMID/exe 归属渲染按钮，未注册快捷方式时
    // 会回退成 electron.exe 的默认图标（Electron 原子）与名字（"Electron"）。
    app.setAppUserModelId(
      resolveWindowsAppUserModelIdForFlavor(QUIN_PRODUCT_FLAVOR, { isPackaged: app.isPackaged }),
    );
    ensureWindowsDevTaskbarShortcut({
      appPath: app.getAppPath(),
      appUserModelId: resolveWindowsAppUserModelIdForFlavor(QUIN_PRODUCT_FLAVOR, {
        isPackaged: false,
      }),
      iconPath: iconPath,
      logger,
    });
  }

  if (autoLaunchBootstrapLoaded) {
    // 开机自启动：启动时按设置文件校正一次系统登录项（用户可能在系统设置里手动关掉、
    // 或应用换过安装路径导致旧记录指向已失效的 exe）。
    // 放在这里而不是读取设置处：登录项在注册表里的值名默认取 AUMID，必须先设好 AUMID 再写，
    // 否则会和后续设置变更写成两个不同名的条目（症状是"关掉开关后开机仍会启动"）。
    // 读取设置失败时不能调用——那等于按"关闭"写一次，替用户删掉开机启动。
    applyAutoLaunchLoginItem();
  }

  applyAppIcon(iconPath);
  if (!loadedBootstrapLocale) {
    currentApplicationLocale = resolveSystemApplicationLocale();
  }
  installFinderOpenFolderWorkflow({
    platform: process.platform,
    locale: currentApplicationLocale,
    homeDir: app.getPath("home"),
    logger,
  });
  await installWindowsOpenFolderContextMenu({
    platform: process.platform,
    executablePath: process.execPath,
    argv: process.argv,
    isDefaultApp: Boolean(process.defaultApp),
    locale: currentApplicationLocale,
    logger,
  });
  try {
    await applyDesktopChromiumNetworkPolicies(session, bootstrapSettings ?? {}, logger);
  } catch (error) {
    logger.warn("[desktop-network] Chromium network policy bootstrap failed:", error);
  }
  try {
    // 渲染层 CSP（FR-6.11）：默认 report-only，违规只报到控制台；要收紧用 QUIN_CSP_MODE=enforce。
    applyDesktopContentSecurityPolicy(session.defaultSession, { logger });
  } catch (error) {
    logger.warn("[desktop-csp] content security policy install failed:", error);
  }

  // 内置浏览器权限闸门（CNVD 未授权访问修复）：必须在任何 guest attach 前完成注册。
  // 弹窗桥把策略决策点接到主窗口 UI；store 落盘「访问此网站时允许/阻止」的站点同意记录。
  const embeddedBrowserPermissionUiBridge = createEmbeddedBrowserPermissionUiBridge({ logger });
  embeddedBrowserPermissionUiBridge.registerResolveListener();
  setActiveEmbeddedBrowserPermissionUiBridge(embeddedBrowserPermissionUiBridge);
  try {
    // 本地 HTML 预览：只作用于内置浏览器 partition，并先封死原始 file 协议。
    installBrowserLocalPreview(session.fromPartition(EMBEDDED_BROWSER_PARTITION), (message) =>
    logger.warn(message),
  );
    await applyEmbeddedBrowserPermissionPolicy(session.fromPartition(EMBEDDED_BROWSER_PARTITION), {
      logger,
      prompt: embeddedBrowserPermissionUiBridge.promptPermission,
      devicePicker: embeddedBrowserPermissionUiBridge.devicePicker,
      onDisplayMediaRequest: embeddedBrowserPermissionUiBridge.onDisplayMediaRequest,
      store: createEmbeddedBrowserSitePermissionStore(
        join(app.getPath("userData"), "embedded-browser-site-permissions.json"),
      ),
    });
  } catch (error) {
    logger.warn("[embedded-browser-permission] policy bootstrap failed:", error);
  }

  await hydratePendingPostUpdateReleaseNotes(mainSettingService);
  logWindowsBundledRuntimeIntegrityDiagnostic();

  // 启动自动更新检查（后台执行，不阻塞主界面）
  // Preview 身份无论连接哪个后端都不自动更新：stable feed 上只分发正式 Quin Work 安装包，
  // 不向 Preview 渠道提供更新。构建期未启用自动更新时同样不更新
  // （见 docs/desktop/build-time-optional-capabilities.md）。
  void initAutoUpdater({
    enabled: QUIN_PRODUCT_FLAVOR === "production" && QUIN_AUTO_UPDATE_ENABLED,
    onInstallVerificationFailed: () => openUpdateStatusWindow(),
    onBeforeQuitAndInstall: async () => {
      // 更新安装不弹第二个退出框。若数据目录迁移仍在进行，保留已下载更新，等用户稍后重试。
      if (activeDataBaseDirMigration) {
        logger.info("[auto-update] install deferred during data directory migration");
        return false;
      }
      await prepareAppQuit("auto-update quitAndInstall", "update-install");
      if (process.platform === "win32") {
        await prepareWindowsProcessesForUpdateInstall();
      } else {
        // macOS/Linux 没有 Windows 安装器的进程检查（Squirrel 只等主 app 退出）：退出屏障之后
        // 仍残留的独立子进程（旧版本配对 server / helper 等）在这里扫描终止，避免更新安装后
        // 留下同名 Quin Work 进程。fail-open，不阻断安装。
        await terminateResidualQuinProcesses({
          platform: process.platform,
          selfPid: process.pid,
          executablePath: process.execPath,
          reason: "update-install",
          logger,
        });
      }
    },
    settingService: mainSettingService,
    locale: currentApplicationLocale,
    deviceMid,
    resolveEndpointOrigin: resolveCurrentQuinEndpointOrigin,
    updateFeedSource: resolveUpdateFeedSourceFromStartupConfig({
      argv: process.argv,
      env: process.env,
    }),
  });

  if (process.platform === "darwin" || process.platform === "win32") {
    app.clearRecentDocuments();
  }

  rebuildMenu();
  configureDockMenu(
    () =>
      getDesktopMenuLabelByLocale(
        currentApplicationLocale,
        desktopMenuMessageIds.dockShowCurrentWindow,
      ),
    () => showCurrentWindowFromDock(primaryWindowCoordinator),
  );
  const desktopTrayOptions = {
    getLocale: () => currentApplicationLocale,
    showCurrentWindow: () =>
      primaryWindowCoordinator.ensurePrimaryWindow("tray-show-current-window"),
    executeDesktopCommand: executeDesktopCommandForApp,
    quitApp: () => {
      markExplicitQuit("tray-quit");
      app.quit();
    },
    logger,
  };
  // CR-01：托盘实例是否创建成功必须成为可隐藏能力的一部分。DBus watcher 只能证明桌面
  // 可能有 host，new Tray() 仍可能因图标缺失/会话未就绪抛错；此时隐藏窗口会让用户失去
  // 唯一入口（失联）。trayReady 由创建结果置位，关窗与设置页能力查询都读它。
  if (process.platform === "win32") {
    desktopTrayReady = createDesktopTray(desktopTrayOptions) !== null;
  }

  const ensureLinuxDesktopTray = async (): Promise<void> => {
    if (process.platform !== "linux" || desktopTrayReady) {
      return;
    }
    // Linux 托盘创建跟随能力而非设置开关（spec：docs/desktop/linux-close-to-tray.md）：
    // 无 StatusNotifierWatcher 的桌面（GNOME 默认）上 new Tray() 静默失败，注册无人渲染的
    // DBus name 没有意义；能力探测通过后再创建。用户装扩展后经设置页查询也会走到这里补建。
    const capability = await closeToTrayCapabilityMonitor.refresh();
    if (capability.supported) {
      desktopTrayReady = createDesktopTray({ ...desktopTrayOptions, platform: "linux" }) !== null;
    }
  };
  if (process.platform === "linux") {
    void ensureLinuxDesktopTray().catch((error: unknown) => {
      logger.warn("[desktop-tray] linux tray capability probe failed", error);
    });
  }

  registerAppControlNavigationIpc(ipcMain, (contents) => BrowserWindow.fromWebContents(contents));
  // 本地语音引擎（语音输入与会议助手共用）：运行库与模型按需下载，不随安装包。
  const voiceEngineIpc = registerVoiceEngineIpc({
    resolveDataBaseDir: () =>
      bootstrapSettings?.dataBaseDir?.trim() || join(homedir(), ".quin"),
    // 高级用户的引擎目录覆盖项：每次调用读一次设置，改完不需要重启。
    resolveEnginePath: async () =>
      (await mainSettingService.get()).voice?.localTranscription?.enginePath,
  });
  // 主进程 → 主窗 Host 的请求桥：会议助手的远程语音识别（ASR provider）与
  // 启动器 / 截图共用同一条通路（请求经主窗 Host 转发到 provider 设置）。
  const desktopLauncherBridge = createLauncherHostBridge({
    logger,
    resolveHost: async () => {
      const findHost = () => {
        const primary = getMainApplicationWindows()[0];
        if (!primary || primary.isDestroyed()) return null;
        return windowHostProcessMap.get(primary.webContents.id) ?? null;
      };
      const existing = findHost();
      if (existing) return existing;
      await primaryWindowCoordinator.ensurePrimaryWindow("launcher-request");
      const deadline = Date.now() + 15_000;
      while (Date.now() < deadline) {
        const host = findHost();
        if (host) return host;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return null;
    },
  });
  // 会议助手：VAD 与本地识别在 main，转写文本落 meetings.sqlite；音频不落盘。
  const meetingAssistant = registerMeetingIpc({
    resolveDataBaseDir: () =>
      bootstrapSettings?.dataBaseDir?.trim() || join(homedir(), ".quin"),
    resolveEnginePath: async () =>
      (await mainSettingService.get()).voice?.localTranscription?.enginePath,
    loadSettings: () => mainSettingService.get(),
    patchSettings: (patch) => mainSettingService.update(patch),
    // 本地转写关闭时，会议段落经 Host 转给声明了「语音识别（ASR）」能力的 provider。
    transcribeRemote: async (input) => {
      const result = await desktopLauncherBridge.transcribeVoice({
        requestId: "",
        audioBase64: input.audioBase64,
        byteLength: input.byteLength,
        extension: input.extension,
        ...(input.language ? { language: input.language } : {}),
      });
      return {
        ok: result.ok,
        ...(result.text === undefined ? {} : { text: result.text }),
        ...(result.error === undefined ? {} : { error: result.error }),
      };
    },
    checkRemoteTranscriptionReady: () => desktopLauncherBridge.transcriptionReady(),
  });
  registerAppShutdownCleanup("meeting-assistant", () => meetingAssistant.shutdown());
  registerPlatformIpcHandlers({
    authorizeSkinMediaPath: localMediaPreviewPathRegistry.authorize.bind(
      localMediaPreviewPathRegistry,
    ),
    fetchHelpConfig: readHelpConfig,
    logger,
    // 长期资源（协同房间 hub、语音热键、手机配对 server）交给 app 的退出屏障统一销毁/等待退出：
    // 先落盘再销毁房间，避免最后一段编辑丢失；配对 server 子进程不随主进程退出被带走。
    onShutdown: (cleanup) => {
      registerAppShutdownCleanup("platform-ipc", cleanup);
    },
    // CDP-on-guest pivot：renderer `<webview>` dom-ready 上报 guest webContentsId → attach。
    attachBrowserGuest: (key, webContentsId, options) => {
      const result = browserGuestManager.attachGuest(key, webContentsId, options);
      if (result.ok && options?.windowId !== undefined) {
        embeddedBrowserDialogController.bindGuest(key, webContentsId, options.windowId);
      }
      return result;
    },
    updateBrowserGuestViewport: (tabId, viewport, windowId, desktopZoomFactor) =>
      browserGuestManager.updateViewportFromRenderer(tabId, viewport, windowId, desktopZoomFactor),
    reportBrowserScreenshotSurfaceReady: (windowId, senderWebContentsId, payload) => {
      logger.debug("[browser-screenshot-surface] renderer ready", {
        windowId,
        senderWebContentsId,
        requestId: payload.requestId,
        tabId: payload.tabId,
        webContentsId: payload.webContentsId,
        viewport: payload.viewport,
        surfaceScale: payload.surfaceScale,
      });
      browserScreenshotSurfaceCoordinator.handleReady({
        windowId,
        senderWebContentsId,
        payload,
      });
    },
    browserViewResidencyHandlers: {
      detachBrowserGuest: (key, webContentsId, windowId) =>
        browserGuestManager.detachGuestBeforeReplacement(key, webContentsId, windowId),
      closeBrowserTab: (payload) => browserGuestManager.closeTabFromRenderer(payload),
      reportBrowserTabResidency: (payload) => browserGuestManager.reportResidency(payload),
      acknowledgeBrowserTabSuspend: (payload) => browserGuestManager.acknowledgeSuspend(payload),
      ensureBrowserTabResident: (payload) =>
        browserGuestManager.ensureResidentFromRenderer(payload),
      restoreBrowserTabs: (payload) => browserGuestManager.restoreTabs(payload),
    },
    updateDataBaseDir: updateDataBaseDirForWindow,
    applyApplicationLocale: async (locale) => {
      currentApplicationLocale = locale;
      windowsCuaOperationIndicator.refreshContent();
      rebuildMenu();
      for (const win of getApplicationWindowsExcludingCuaIndicator()) {
        if (!win.isDestroyed()) {
          win.webContents.send(PlatformChannels.ApplicationLocaleChanged, currentApplicationLocale);
        }
      }
      installFinderOpenFolderWorkflow({
        platform: process.platform,
        locale: currentApplicationLocale,
        homeDir: app.getPath("home"),
        logger,
      });
      // Windows Explorer 右键菜单是注册表持久项，renderer 切换语言不会自动刷新。
      // 这里跟 macOS Finder Service 一样在 locale 变化时重写菜单文案，避免继续显示旧语言。
      await installWindowsOpenFolderContextMenu({
        platform: process.platform,
        executablePath: process.execPath,
        argv: process.argv,
        isDefaultApp: Boolean(process.defaultApp),
        locale: currentApplicationLocale,
        logger,
      });
      configureDockMenu(
        () =>
          getDesktopMenuLabelByLocale(
            currentApplicationLocale,
            desktopMenuMessageIds.dockShowCurrentWindow,
          ),
        () => showCurrentWindowFromDock(primaryWindowCoordinator),
      );
    },
    focusWorkspaceInExistingWindow: (path, extra) =>
      focusWorkspaceInExistingWindow(path, windowWorkspaceMap, extra),
    windowWorkspaceMap,
    windowUnreadCountMap,
    resolveSystemLocale: resolveSystemApplicationLocale,
    currentApplicationLocale: () => currentApplicationLocale,
    applyReplyLanguage,
    getShortcutBindings: () => currentShortcutBindings,
    isShortcutRecordingActive: () => shortcutRecordingActive,
    executeDesktopCommand: executeDesktopCommandForApp,
    acknowledgePostUpdateReleaseNotes: (version) =>
      acknowledgePostUpdateReleaseNotes(version, mainSettingService),
    syncActiveTaskSession: (windowId, sessionId) =>
      cuaPipFocusRouter.updateActiveSession(windowId, sessionId),
    syncTaskRealtimeWorkspaceKeys: (windowId, workspaceKeys) => {
      const hostId = windowTaskRealtimeHostIdMap.get(windowId);
      if (hostId) {
        taskRealtimeBus.updateHostWorkspaceKeys(hostId, workspaceKeys);
      }
    },
    restorePreviouslyEnabledWebRemoteControl: (windowId, contexts) => {
      void webRemoteControlManager.restorePreviouslyEnabled(windowId, contexts);
    },
    getUpdateState: getAutoUpdaterState,
    openUpdateStatusWindow,
    getAutoUpdatePreferences,
    setAutoDownloadAndInstallUpdates,
    getDesktopSessionActivity: () => ({
      runningAgentSessionCount: getRunningAgentSessionCount(),
    }),
    syncWebRemoteControlWorkspaces: (windowId, workspaces) => {
      webRemoteControlManager.syncAvailableWorkspaces(windowId, workspaces);
      void webRemoteControlManager.restorePreviouslyEnabled(windowId, workspaces);
    },
    syncWebRemoteControlTasks: (windowId, tasks) =>
      webRemoteControlManager.syncAvailableTasks(windowId, tasks),
    syncAppSettings: syncImmediateAppSettings,
    // 设置页置灰查询：monitor 带 stale 缓存，装完 AppIndicator 扩展重开设置页即可刷新。
    // 设置页置灰查询：先确保托盘实例就绪（用户装扩展后首次查询会补建），再返回合并了
    // trayReady 的最终能力，避免设置页显示可开启但关窗实际走确认退出的不一致（CR-01）。
    refreshCloseToTrayCapability: async () => {
      await ensureLinuxDesktopTray();
      const capability = await closeToTrayCapabilityMonitor.refresh();
      return {
        supported: resolveCloseToTraySupported({
          platform: process.platform,
          desktopTrayReady,
          capabilitySupported: capability.supported,
        }),
        gnomeLikeWithoutTray: capability.gnomeLikeWithoutTray,
      };
    },
    setShortcutRecordingActive,
    hotkeyArbitrator: desktopHotkeyArbitrator,
    getLauncherHotkeyStatus: () =>
      desktopLauncherService?.getHotkeyStatus() ?? ({ state: "disabled" } as const),
    retryLauncherHotkey: async () => {
      if (!desktopLauncherService) return { state: "disabled" } as const;
      return desktopLauncherService.retryHotkey();
    },
  });

  registerRemoteIpcHandlers({
    logger,
    webRemoteControlManager,
    createRemoteWorkspaceSession: remoteSessionManager.createRemoteWorkspaceSession,
    disposeRemoteWorkspaceSession: remoteSessionManager.disposeRemoteWorkspaceSession,
    cancelPendingRemoteWorkspaceSessionsForWindow:
      remoteSessionManager.cancelPendingRemoteWorkspaceSessionsForWindow,
    bindRemoteWorkspaceSessionContext: remoteSessionManager.bindRemoteWorkspaceSessionContext,
    confirmRendererAttachmentReady: remoteSessionManager.confirmRendererAttachmentReady,
    attachSourceSettings: (sender, sourceServerId) => {
      const child = windowHostProcessMap.get(sender.id);
      if (!child) throw new Error("Desktop Window Host is unavailable");
      const { port1, port2 } = new MessageChannelMain();
      const attachmentId = `source-settings-${randomUUID()}`;
      // Host 侧按 source-settings scope 解析远端配置服务面；手机不提供该 scope（registry 会拒绝）。
      child.postMessage(
        {
          type: HostMessageTypes.AttachServicePort,
          requestId: randomUUID(),
          attachmentId,
          clientMode: "desktop-continuous",
          scope: { kind: "source-settings", sourceServerId },
        },
        [port2],
      );
      sender.postMessage(
        InternalChannels.SourceSettingsServicePort,
        { attachmentId, sourceServerId },
        [port1],
      );
      return { attachmentId };
    },
    isDockerDaemonAvailable,
    listAvailableWSLDistros,
    listAvailableDockerContainers,
    listSSHConfigAliases,
  });

  // ---- 桌面启动器 / 截图 / 录屏：主进程服务装配 ----
  const launcherPreloadPath = join(import.meta.dirname, "../preload/launcher.cjs");
  const capturePreloadPath = join(import.meta.dirname, "../preload/captureSurface.cjs");
  const pinPreloadPath = join(import.meta.dirname, "../preload/pin.cjs");
  const pinManagerPreloadPath = join(import.meta.dirname, "../preload/pinManager.cjs");
  desktopScreenshotService = createDesktopScreenshotService({
    logger,
    preloadPath: capturePreloadPath,
    pinPreloadPath,
    pinManagerPreloadPath,
    captureScreenNative: createNativeScreenCapture(logger) ?? undefined,
    foregroundSelection: createForegroundSelection(logger) ?? undefined,
    getSettings: () => mainSettingService.get(),
    requestOcrRemote: (request) => desktopLauncherBridge.requestOcrRemote(request),
    localOcr: createLocalOcrRunner(logger),
    openLauncherWithScreenshot: async (png) => {
      if (!desktopLauncherService) return { ok: false, error: "启动器尚未就绪" };
      await desktopLauncherService.presentWithAttachment({
        kind: "image",
        dataUrl: `data:image/png;base64,${Buffer.from(png).toString("base64")}`,
        name: `screenshot-${Date.now()}.png`,
        mimeType: "image/png",
      });
      return { ok: true };
    },
    markOnboardingSeen: async () => {
      await mainSettingService.update({ screenshotOnboardingSeen: true });
    },
    getOverlayWindows: () => {
      const list: BrowserWindow[] = [];
      const launcherWindow = desktopLauncherService?.getWindow();
      if (launcherWindow) list.push(launcherWindow);
      return list;
    },
    getMainWindow: () => getMainApplicationWindows()[0] ?? null,
    getLauncherWindows: () => {
      const launcherWindow = desktopLauncherService?.getWindow();
      return launcherWindow ? [launcherWindow] : [];
    },
  });
  desktopLauncherService = createDesktopLauncherService({
    logger,
    preloadPath: launcherPreloadPath,
    getSettings: () => mainSettingService.get(),
    getMainWindow: () => getMainApplicationWindows()[0] ?? null,
    getHotkeyArbitrator: () => desktopHotkeyArbitrator,
    // 启动器热键真实状态变化（如 macOS 授权后自动恢复、未授权降级）：广播给主窗设置页更新引导。
    onHotkeyStatusChanged: (status) => {
      for (const win of getApplicationWindowsExcludingCuaIndicator()) {
        if (!win.isDestroyed()) {
          win.webContents.send(PlatformChannels.LauncherHotkeyStatusChanged, status);
        }
      }
    },
    submitTask: (payload) => desktopLauncherBridge.submitTask(payload),
    onPrewarmCapture: () => desktopScreenshotService?.prewarmFreeze(),
    listSlashCommands: (payload) => desktopLauncherBridge.listSlashCommands(payload),
    transcribeVoice: async (payload) => {
      try {
        const settings = await mainSettingService.get();
        const local = settings.voice?.localTranscription;
        // 本地语音引擎在 main 进程运行：设置显式开启本地引擎且渲染层带了 16k PCM 采样时直接本地转写。
        if (local?.enabled === true && payload.samplesBase64) {
          try {
            const buffer = Buffer.from(payload.samplesBase64, "base64");
            const aligned = buffer.buffer.slice(
              buffer.byteOffset,
              buffer.byteOffset + buffer.byteLength,
            );
            const samples = new Float32Array(aligned as ArrayBuffer);
            const text = await voiceEngineIpc.transcribeSamples(
              samples,
              payload.sampleRate ?? 16_000,
              local.model ?? "sensevoice",
            );
            return {
              requestId: payload.requestId,
              ok: true,
              text,
              providerId: "local",
              modelId: local.model ?? "sensevoice",
            };
          } catch (error) {
            // 本地引擎失败回退到模型 provider 的语音识别（ASR）能力（与主 UI 语音输入一致，不静默）。
            logger.warn("[launcher] local voice engine failed, fallback to remote", error);
          }
        }
        const startedAt = Date.now();
        // 听写诊断：录音采样峰值（判断启动器是否录到静音）——只记录数值，不含音频与 Key。
        const samplesPeak = (() => {
          if (!payload.samplesBase64) return null;
          try {
            const buffer = Buffer.from(payload.samplesBase64, "base64");
            const aligned = buffer.buffer.slice(
              buffer.byteOffset,
              buffer.byteOffset + buffer.byteLength,
            );
            const samples = new Float32Array(aligned as ArrayBuffer);
            let peak = 0;
            for (let index = 0; index < samples.length; index += 1) {
              const value = Math.abs(samples[index] ?? 0);
              if (value > peak) peak = value;
            }
            return Number(peak.toFixed(4));
          } catch {
            return null;
          }
        })();
        const result = await desktopLauncherBridge.transcribeVoice(payload);
        // 听写诊断（不记录音频与 Key）：确认载荷格式、麦克风、音量峰值、耗时与识别文本长度。
        logger.info("[launcher] transcribeVoice result", {
          ok: result.ok,
          extension: payload.extension,
          byteLength: payload.byteLength,
          hasSamples: Boolean(payload.samplesBase64),
          samplesPeak,
          micDeviceId: payload.micDeviceId,
          micLabel: payload.micLabel,
          textLength: result.text?.length ?? 0,
          providerId: result.providerId,
          error: result.error?.slice(0, 200),
          durationMs: Date.now() - startedAt,
        });
        return result;
      } catch (error) {
        return {
          requestId: payload.requestId,
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    },
    requestOcrRemote: (request) => desktopLauncherBridge.requestOcrRemote(request),
    onHotkeyForwardToWork: (type) => {
      const main = getMainApplicationWindows()[0];
      if (main && !main.isDestroyed()) {
        main.webContents.send(PlatformChannels.LauncherHotkeyForwarded, { type });
      }
    },
    openTask: async (target) => {
      try {
        await primaryWindowCoordinator.ensurePrimaryWindow("launcher-open-task");
        const win = getMainApplicationWindows()[0];
        if (!win || win.isDestroyed()) return { ok: false, error: "主窗口不可用" };
        if (win.isMinimized()) win.restore();
        if (!win.isVisible()) win.show();
        win.focus();
        const result = await requestAppNavigation(win, {
          workspacePath: target.workspacePath,
          ...(target.workspaceIdentity ? { workspaceIdentity: target.workspaceIdentity } : {}),
          taskId: target.taskId,
        });
        return result.status === "opened"
          ? { ok: true }
          : { ok: false, error: result.reason ?? "导航失败" };
      } catch (error) {
        return { ok: false, error: error instanceof Error ? error.message : String(error) };
      }
    },
    markOnboardingSeen: async () => {
      await mainSettingService.update({ launcherOnboardingSeen: true });
    },
  });
  await desktopLauncherService.start().catch((error) => {
    logger.warn("[launcher] start failed", error);
  });
  await refreshDesktopToolHotkeys();
  registerAppShutdownCleanup("launcher-services", () => {
    desktopLauncherService?.dispose();
    desktopScreenshotService?.dispose();
    desktopLauncherService = null;
    desktopScreenshotService = null;
  });

  // FR-3.10：数据目录权限收紧到 0700（Windows 上 chmod 对目录不生效，那里只保证存在）。
  await ensurePrivateQuinDataDirectories();

  // 遥测移除后不再有 ARMS/数仓上报初始化；崩溃本地归档（appCrashCaptureBootstrap）
  // 在模块加载时已启动，导日志、崩溃 dump 与性能 UI 采集不受影响。

  // 本地未打包 dev 构建（app.isPackaged === false）必须跳过远端强制升级 gate。
  // 原因：force-update gate 只看 QUIN_ENV === "production"，但 dev 构建（如 dev:desktop:cua
  // 连真实后端测 computer use）虽指向 production 后端，版本号却滞后于线上 release（feature
  // 分支不 bump 版本），会被 release minimalVersion 误判为"需强制升级"而启动秒退。force-update
  // 是面向打包发布客户端的安全门，对未打包 dev 运行时无意义。打包版 app.isPackaged === true，
  // gate 照常生效，对真实用户零影响。
  const skipForceUpdateForLocalDevRuntime = !app.isPackaged;
  const forceUpdateGuardResult =
    QUIN_PRODUCT_FLAVOR === "production" && !skipForceUpdateForLocalDevRuntime
      ? await maybeBlockStartupForForceUpdate({
          locale: currentApplicationLocale,
          logger,
          endpointOrigin: await resolveCurrentQuinEndpointOrigin(),
          onBlocked: () => {
            forceUpdateMainWindowCreationBlocked = true;
          },
        })
      : { blocked: false };
  if (QUIN_PRODUCT_FLAVOR !== "production") {
    logger.info("[force-update] Preview 跳过远端强制升级检查");
  } else if (skipForceUpdateForLocalDevRuntime) {
    logger.info("[force-update] 本地 dev 构建（未打包）跳过远端强制升级检查");
  }
  if (forceUpdateGuardResult.blocked) {
    return;
  }

  // 桌宠窗口：Task 7 接入热区穿透、拖拽与右键菜单，完整生命周期由 Task 11 扩展。
  // 开关与大小倍率都来自同一份设置快照，只读一次避免两处取值不一致。
  const desktopPetSettings = await mainSettingService.get();
  registerDesktopPet({
    preloadPath: join(import.meta.dirname, "../preload/desktopPet.cjs"),
    iconPath,
    initialEnabled: desktopPetSettings.desktopPetEnabled ?? true,
    initialSizeFactor: desktopPetSettings.desktopPetScale ?? DESKTOP_PET_SCALE_DEFAULT,
    initialWalkEnabled: desktopPetSettings.desktopPetWalkEnabled ?? true,
    logger,
    // 任务桥 IPC 来源校验：只认主应用窗口，排除桌宠/气泡/更新状态窗口。
    getMainWindows: getMainApplicationWindows,
    openMainWindow: () => {
      void primaryWindowCoordinator.ensurePrimaryWindow("desktop-pet");
    },
    // 桌宠菜单「设置…」：确保主窗口存在后，通知 renderer 打开设置页的桌宠分区。
    // 主窗口可能正在加载，此时等 did-finish-load 再发，避免事件早于 renderer 订阅。
    openSettingsSection: (section) => {
      void primaryWindowCoordinator.ensurePrimaryWindow("desktop-pet-settings").then(() => {
        const target = getMainApplicationWindows()[0];
        if (!target || target.isDestroyed()) return;
        const send = () => {
          if (!target.isDestroyed()) {
            target.webContents.send(PlatformChannels.OpenSettingsSection, section);
          }
        };
        if (target.webContents.isLoading()) {
          target.webContents.once("did-finish-load", send);
        } else {
          send();
        }
      });
    },
    // 菜单里的「停用」立即落盘，磁盘失败只记日志；窗口销毁由运行时负责。
    setEnabledPreference: (desktopPetEnabled) => {
      void mainSettingService.update({ desktopPetEnabled }).catch((error) => {
        logger.warn("[desktop-pet] 保存宠物开关失败", error);
      });
      syncImmediateAppSettings({ desktopPetEnabled });
    },
    // 启用态/会话可用性变化：通知所有主窗口刷新设置快照（设置页开关随之置灰或恢复）。
    onStateChanged: () => {
      for (const win of getApplicationWindowsExcludingCuaIndicator()) {
        if (!win.isDestroyed()) {
          win.webContents.send(DesktopPetChannels.StateChanged);
        }
      }
    },
  });

  logger.info("[startup] 创建主窗口");
  await primaryWindowCoordinator.ensurePrimaryWindow("app-ready");

  // 启动后检测 CPU 架构是否匹配（如 Apple 芯片误装 x64 版本经 Rosetta 转译运行），
  // 命中后异步弹框提示安装原生架构版本，不阻塞主界面。
  void maybeWarnArchitectureMismatch({
    locale: currentApplicationLocale,
    logger,
    parentWindow: getApplicationWindowsExcludingCuaIndicator()[0] ?? null,
    icon: nativeImage.createFromPath(iconPath),
  }).catch((error) => {
    logger.warn("[architecture] 架构检测弹框失败:", error);
  });

  const protocolUrl = extractDeepLinkUrlFromArgs(process.argv);
  if (startupDeepLinkConsumptionGate.shouldHandleReadyProtocolUrl(protocolUrl)) {
    handleDeepLink(protocolUrl, logger, {
      confirmationCopy: resolveExternalWorkspaceConfirmationCopy(),
      resolveApplicationWindow: () => getApplicationWindowsExcludingCuaIndicator()[0] ?? null,
    });
  }
});

app.on("browser-window-created", (_, win) => {
  const windowWebContentsId = win.webContents.id;
  win.on("closed", () => {
    browserScreenshotSurfaceCoordinator.handleWindowDestroyed(win.id);
    browserGuestManager.closeWindow(win.id);
    windowWorkspaceMap.delete(win.id);
    windowTaskRealtimeHostIdMap.delete(win.id);
    if (windowUnreadCountMap.delete(win.id)) {
      syncApplicationUnreadBadge(windowUnreadCountMap);
    }
    // Electron 进入 closed 回调时，win.webContents 可能已经被销毁。
    // 之前这里现取 win.webContents.id，会在关窗收尾阶段抛出 "Object has been destroyed"。
    // 改为在窗口创建时缓存 webContents id，确保清理 OAuth 路由时不再访问已销毁对象。
    clearOAuthRoutesForWindow(windowWebContentsId);
    // 录制中关窗/崩溃时 renderer 不会发复位 IPC，这里按发起 webContents 复位录制态，
    // 防止菜单 accelerator 被永久摘除。
    resetShortcutRecordingForWebContents(windowWebContentsId);
  });
  // 渲染进程崩溃但窗口存活时 closed 不会触发，崩溃路径同样按 owner 复位
  // （owner 不匹配时天然幂等）。
  win.webContents.on("render-process-gone", () => {
    resetShortcutRecordingForWebContents(windowWebContentsId);
  });
});
app.on("window-all-closed", () => {
  if (process.platform === "darwin") {
    // macOS: keep app running when all windows are closed
    return;
  }

  app.quit();
});
app.on("before-quit", (event) => {
  // Windows 最后窗口关闭会在 close 阶段提前确认并标记 forceQuit；
  // macOS 的 Cmd+Q / 菜单退出不会走该窗口关闭确认，必须在 before-quit 保留应用级确认兜底。
  if (!forceQuitRef.current && shouldConfirmAppQuit() && !confirmAppQuit()) {
    event.preventDefault();
    // 托盘退出等显式退出如果被确认框取消，不能继续保留 explicitQuit。
    // 否则用户下一次点 Windows 关闭按钮会绕过“隐藏到托盘”设置，误触发完整退出路径。
    explicitQuitRef.current = false;
    return;
  }

  if (!hasPreparedAppQuit) {
    localMediaPreviewPathRegistry.clear();
    event.preventDefault();
    void prepareAppQuit("app-before-quit").finally(() => {
      const remainingWindows = getApplicationWindowsExcludingCuaIndicator();
      logger.info(
        `[app-quit] preparation finished, resuming quit with windows=${remainingWindows.length}`,
      );
      // ChromeDriver 关闭最后一个 renderer 后才触发 app.quit 时，
      // 第一次 before-quit 会被异步 host 清理拦截；清理完成时窗口可能仍处于
      // closing 状态，此时重入 app.quit 会被 Electron 忽略，ChromeDriver 会等待
      // 约 70 秒。这里把最后一次退出绑定到真实 closed 事件，不依赖超时猜测。
      if (remainingWindows.length === 0) {
        exitPreparedApp("no-windows-after-preparation");
        return;
      }

      let exitRequested = false;
      const exitAfterLastWindowClosed = () => {
        if (exitRequested || getApplicationWindowsExcludingCuaIndicator().length > 0) {
          return;
        }
        exitRequested = true;
        logger.info("[app-quit] all windows closed after preparation, exiting app");
        exitPreparedApp("all-windows-closed-after-preparation");
      };
      for (const win of remainingWindows) {
        win.once("closed", exitAfterLastWindowClosed);
      }
      app.quit();
    });
  }
});
app.on("activate", () => {
  void primaryWindowCoordinator.ensurePrimaryWindow("app-activate");
});
