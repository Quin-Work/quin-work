import {
  DesktopCommandIds,
  buildLocalMediaPreviewUrl,
  resolveLocaleFromLanguageTag,
  type IPlatformService,
} from "@luan/shared";

import { desktopBrowserPlatformBridge } from "./desktopBrowserPlatformBridge.js";
import { createDesktopPluginSandboxPlatform } from "./plugin-sandbox/desktopPluginSandboxPlatform.js";

export function createDesktopPlatform(options: {
  isLocalDevelopmentRuntime: boolean;
}): IPlatformService {
  return {
    canSelectFilePath: true,
    pluginSandbox: createDesktopPluginSandboxPlatform(),
    createLocalMediaPreviewUrl: buildLocalMediaPreviewUrl,
    isLocalDevelopmentRuntime: options.isLocalDevelopmentRuntime,
    selectDirectory: () => window.luan.selectDirectory(),
    selectFile: () => window.luan.selectFile(),
    selectFiles: () => window.luan.selectFiles?.() ?? Promise.resolve([]),
    createTempTextAttachment: (payload) => window.luan.createTempTextAttachment(payload),
    materializeWorkflowArtifactFile: (payload) =>
      window.luan.materializeWorkflowArtifactFile(payload),
    onRemoteConnectionLog: (handler) => window.luan.onRemoteConnectionLog(handler),
    onRemoteSessionClosed: (handler) => window.luan.onRemoteSessionClosed(handler),
    onBotRemoteWorkspaceReconnected: (handler) =>
      window.luan.onBotRemoteWorkspaceReconnected(handler),
    mobilePairing: window.luan.mobilePairing
      ? {
          start: (request) => window.luan.mobilePairing.start(request),
          stop: () => window.luan.mobilePairing.stop(),
          refresh: (request) => window.luan.mobilePairing.refresh(request),
          getStatus: () => window.luan.mobilePairing.getStatus(),
          onStatus: (handler) => window.luan.mobilePairing.onStatus(handler),
        }
      : undefined,
    writeClipboardText: window.luan.writeClipboardText
      ? async (text) => {
          const result = await window.luan.writeClipboardText(text);
          return Boolean(result?.ok);
        }
      : undefined,
    authorizeSkinMedia: window.luan.authorizeSkinMedia
      ? async (path) => {
          const result = await window.luan.authorizeSkinMedia(path);
          return result?.path ?? path;
        }
      : undefined,
    externalImport: window.luan.externalImport
      ? {
          inspect: () => window.luan.externalImport.inspect(),
          run: (request) => window.luan.externalImport.run(request),
        }
      : undefined,
    activateOrSetWorkspace: (path) =>
      window.luan.activateOrSetWorkspace?.(path) ?? Promise.resolve({ activated: false }),
    connectRemote: (remoteOptions, requestId, context) =>
      window.luan.connectRemote(remoteOptions, requestId, context),
    cancelPendingRemoteConnection: (requestId) =>
      window.luan.cancelPendingRemoteConnection?.(requestId) ?? Promise.resolve(),
    bindRemoteWorkspaceSessionContext: (context) =>
      window.luan.bindRemoteWorkspaceSessionContext?.(context) ?? Promise.resolve(),
    startWebRemoteControl: (context) => window.luan.startWebRemoteControl(context),
    refreshWebRemoteControlPairing: (context) =>
      window.luan.refreshWebRemoteControlPairing(context),
    stopWebRemoteControl: () => window.luan.stopWebRemoteControl(),
    getWebRemoteControlStatus: () => window.luan.getWebRemoteControlStatus(),
    onWebRemoteControlStatusChanged: (handler) =>
      window.luan.onWebRemoteControlStatusChanged?.(handler) ?? (() => {}),
    disposeRemoteSession: (sessionId) => window.luan.disposeRemoteSession(sessionId),
    isDockerAvailable: () => window.luan.isDockerAvailable(),
    listWSLDistros: () => window.luan.listWSLDistros(),
    listDockerContainers: () => window.luan.listDockerContainers(),
    listSSHConfigAliases: () => window.luan.listSSHConfigAliases(),
    loadMcpFromUserDirectory: (payload) => window.luan.loadMcpFromUserDirectory(payload),
    saveMcpToUserDirectory: (payload) => window.luan.saveMcpToUserDirectory(payload),
    migrateLegacyCommonMcp: (payload) => window.luan.migrateLegacyCommonMcp(payload),
    openExternal: (url) => window.luan.openExternal(url),
    openFeedback: () => window.luan.executeDesktopCommand(DesktopCommandIds.OpenFeedback),
    openCommunity: () => window.luan.executeDesktopCommand(DesktopCommandIds.OpenCommunity),
    canOpenCommunity: (locale) => window.luan.canOpenCommunity(locale),
    openInFileManager: (path) => window.luan.openInFileManager(path),
    openExternalFile: (path) => window.luan.openExternalFile(path),
    openCuaPermissionOnboarding: window.luan.openCuaPermissionOnboarding
      ? (permissionOptions) =>
          window.luan.openCuaPermissionOnboarding?.(permissionOptions) ??
          Promise.resolve({ success: false, error: "not_supported" })
      : undefined,
    prepareCuaHelperPermissionDrag: window.luan.prepareCuaHelperPermissionDrag
      ? () =>
          window.luan.prepareCuaHelperPermissionDrag?.() ??
          Promise.resolve({ success: false, error: "not_supported" })
      : undefined,
    startCuaHelperPermissionDrag: window.luan.startCuaHelperPermissionDrag
      ? () => window.luan.startCuaHelperPermissionDrag?.()
      : undefined,
    registerOAuthState: (payload) => window.luan.registerOAuthState(payload),
    onOAuthCallback: (callback) => window.luan.onOAuthCallback(callback),
    onPaymentCallback: (callback) => window.luan.onPaymentCallback(callback),
    onShareImport: (callback) => window.luan.onShareImport?.(callback) ?? (() => {}),
    // 桌面端协作：主进程就是本机房间服务（不开本地端口），帧走既有 IPC 通道。
    createCollabSocket: (handlers) => {
      const dispose =
        window.luan.onCollabFrame?.((payload) => handlers.onMessage(payload)) ?? (() => {});
      // 进程内通道注册即可用：立即宣告 open，让客户端开始握手。
      queueMicrotask(() => handlers.onOpen());
      return {
        close: () => dispose(),
        send: (payload) => {
          void (window.luan.sendCollabFrame?.(payload) ?? Promise.resolve({ ok: true })).then(
            (result) => {
              if (!result.ok) handlers.onError(new Error(result.error ?? "协同帧被拒绝"));
            },
          );
        },
      };
    },
    notifyRendererReady: () => window.luan.notifyRendererReady(),
    // 遥测移除后桌面端不再上报业务事件/ARMS 自定义事件；packages/shared 的
    // IPlatformService 仍要求这两个方法（packages/web 侧在用），这里提供空实现保持契约。
    reportTelemetryEvent: async () => {},
    reportArmsCustomEvent: async () => {},
    showTaskNotification: (payload) => window.luan.showTaskNotification(payload),
    syncWindowTabs: (paths) => window.luan.syncWindowTabs(paths),
    syncWebRemoteControlWorkspaces: (workspaces) =>
      window.luan.syncWebRemoteControlWorkspaces?.(workspaces),
    syncWebRemoteControlTasks: (tasks) => window.luan.syncWebRemoteControlTasks?.(tasks),
    onWebRemoteControlReconnectWorkspace: (handler) =>
      window.luan.onWebRemoteControlReconnectWorkspace?.(handler) ?? (() => {}),
    syncWindowUnreadCount: (count) => window.luan.syncWindowUnreadCount(count),
    syncActiveTaskSession: (sessionId) => window.luan.syncActiveTaskSession(sessionId),
    syncAppSettings: (patch) => window.luan.syncAppSettings?.(patch),
    // 桥缺失（旧 preload 升级窗口）时按 supported 兜底，与 Windows 现状一致，设置开关可用。
    getCloseToTrayCapability: () =>
      window.luan.getCloseToTrayCapability?.() ??
      Promise.resolve({ supported: true, gnomeLikeWithoutTray: false }),
    setShortcutRecordingActive: (active) => window.luan.setShortcutRecordingActive?.(active),
    // 全局热键（FR-14.14 ③）：旧 preload 没有这三个成员，缺席时整行能力对 UI 视为不存在
    //（设置页因此不渲染那一行），而不是渲染一个点了没反应的开关。
    setVoiceGlobalHotkey: window.luan.setVoiceGlobalHotkey
      ? (accelerator) => window.luan.setVoiceGlobalHotkey!(accelerator)
      : undefined,
    getVoiceGlobalHotkey: window.luan.getVoiceGlobalHotkey
      ? () => window.luan.getVoiceGlobalHotkey!()
      : undefined,
    onVoiceHotkeyTriggered: window.luan.onVoiceHotkeyTriggered
      ? (handler) => window.luan.onVoiceHotkeyTriggered!(handler)
      : undefined,
    onFocusTab: (handler) => window.luan.onFocusTab(handler),
    onNewTab: (handler) => window.luan.onNewTab(handler),
    onCloseActiveContextRequest: (handler) =>
      window.luan.onCloseActiveContextRequest?.(handler) ?? (() => {}),
    onOpenBrowserUrl: (handler) => window.luan.onOpenBrowserUrl?.(handler) ?? (() => {}),
    onEmbeddedBrowserPermissionPrompt: (handler) =>
      window.luan.onEmbeddedBrowserPermissionPrompt?.(handler) ?? (() => {}),
    resolveEmbeddedBrowserPermissionPrompt: (request) =>
      window.luan.resolveEmbeddedBrowserPermissionPrompt?.(request),
    getEmbeddedBrowserSitePermissions: () =>
      window.luan.getEmbeddedBrowserSitePermissions?.() ?? Promise.resolve({}),
    setEmbeddedBrowserSitePermission: (request) =>
      window.luan.setEmbeddedBrowserSitePermission?.(request) ?? Promise.resolve({}),
    clearEmbeddedBrowserSitePermissions: () =>
      window.luan.clearEmbeddedBrowserSitePermissions?.() ?? Promise.resolve({}),
    resetEmbeddedBrowserSitePermission: (request) =>
      window.luan.resetEmbeddedBrowserSitePermission?.(request) ?? Promise.resolve({}),
    onBrowserViewScreenshotSurfacePrepare: (handler) =>
      window.luan.onBrowserViewScreenshotSurfacePrepare?.(handler) ?? (() => {}),
    onBrowserViewScreenshotSurfaceRelease: (handler) =>
      window.luan.onBrowserViewScreenshotSurfaceRelease?.(handler) ?? (() => {}),
    browserViewScreenshotSurfaceReady: (payload) =>
      window.luan.browserViewScreenshotSurfaceReady?.(payload),
    ...desktopBrowserPlatformBridge,
    onNewTask: (handler) => window.luan.onNewTask(handler),
    onOpenWorkspace: (handler) => {
      // 开发态或升级后的旧窗口可能仍运行未暴露 onOpenWorkspace 的 preload，
      // renderer 直接调用会在启动时崩溃。这里和 activateOrSetWorkspace 一样做兼容兜底，
      // 缺少该 bridge 时只禁用原生菜单回调，不影响应用继续打开。
      return window.luan.onOpenWorkspace?.(handler) ?? (() => {});
    },
    onOpenWorkspacePath: (handler) => window.luan.onOpenWorkspacePath?.(handler) ?? (() => {}),
    onOpenFeedbackDialog: (handler) => window.luan.onOpenFeedbackDialog?.(handler) ?? (() => {}),
    onOpenTicketsPanel: (handler) => window.luan.onOpenTicketsPanel?.(handler) ?? (() => {}),
    onWindowFullscreenChanged: (handler) => window.luan.onWindowFullscreenChanged(handler),
    getDesktopWindowChromeState: window.luan.getDesktopWindowChromeState
      ? () => window.luan.getDesktopWindowChromeState!()
      : undefined,
    onDesktopWindowChromeStateChanged: window.luan.onDesktopWindowChromeStateChanged
      ? (handler) => window.luan.onDesktopWindowChromeStateChanged!(handler)
      : undefined,
    getWindowControlsOverlayMetrics: () => window.luan.getWindowControlsOverlayMetrics?.() ?? null,
    onWindowControlsOverlayChanged: (handler) =>
      window.luan.onWindowControlsOverlayChanged?.(handler) ?? (() => {}),
    getDesktopZoomLevel: () =>
      window.luan.getDesktopZoomLevel?.() ?? Promise.resolve({ zoomLevel: 0 }),
    onDesktopZoomLevelChanged: (handler) =>
      window.luan.onDesktopZoomLevelChanged?.(handler) ?? (() => {}),
    onTaskNotificationClick: (handler) => window.luan.onTaskNotificationClick(handler),
    exportLogs: () => window.luan.exportLogs(),
    captureWindowScreenshot: () => window.luan.captureWindowScreenshot?.() ?? Promise.resolve(null),
    onUpdateReady: (callback) => window.luan.onUpdateReady(callback),
    onUpdateCheckResult: (callback) => window.luan.onUpdateCheckResult(callback),
    onUpdateStateChanged: (callback) => window.luan.onUpdateStateChanged?.(callback) ?? (() => {}),
    getUpdateState: () =>
      window.luan.getUpdateState?.() ?? Promise.resolve({ kind: "idle", enabled: true }),
    downloadUpdate: () => window.luan.downloadUpdate?.() ?? Promise.resolve(),
    cancelUpdateDownload: () => window.luan.cancelUpdateDownload?.() ?? Promise.resolve(),
    openUpdateStatusWindow: () => window.luan.openUpdateStatusWindow?.() ?? Promise.resolve(),
    getAutoUpdatePreferences: () =>
      window.luan.getAutoUpdatePreferences?.() ??
      Promise.resolve({ autoDownloadAndInstallUpdates: false }),
    setAutoDownloadAndInstallUpdates: (enabled) =>
      window.luan.setAutoDownloadAndInstallUpdates?.(enabled) ?? Promise.resolve(),
    getDesktopSessionActivity: () =>
      window.luan.getDesktopSessionActivity?.() ?? Promise.resolve({ runningAgentSessionCount: 0 }),
    getLuanStdioTapDevState: () =>
      window.luan.getLuanStdioTapDevState?.() ??
      Promise.resolve({ enabled: false, visible: false, logDir: "", statePath: "" }),
    onSettingsChanged: (callback) => window.luan.onSettingsChanged?.(callback) ?? (() => {}),
    onApplicationLocaleChanged: (callback) =>
      window.luan.onApplicationLocaleChanged?.(callback) ?? (() => {}),
    onPostUpdateReleaseNotes: (callback) => window.luan.onPostUpdateReleaseNotes(callback),
    acknowledgePostUpdateReleaseNotes: (version) =>
      window.luan.acknowledgePostUpdateReleaseNotes(version),
    skipUpdateVersion: (version) => window.luan.skipUpdateVersion?.(version) ?? Promise.resolve(),
    quitAndInstallUpdate: () => window.luan.quitAndInstallUpdate(),
    getInstalledEditors: () => window.luan.getInstalledEditors(),
    getApplicationIcon: (bundleId) =>
      window.luan.getApplicationIcon?.(bundleId) ?? Promise.resolve(null),
    openInEditor: (editorId, path, editorOptions) =>
      window.luan.openInEditor(editorId, path, editorOptions),
    executeDesktopCommand: (command) => window.luan.executeDesktopCommand(command),
    setApplicationLocale: (locale) => window.luan.setApplicationLocale(locale),
    getSystemLocale: () =>
      window.luan.getSystemLocale?.() ??
      Promise.resolve(resolveLocaleFromLanguageTag(navigator.language)),
    setTitleBarTheme: (theme) => window.luan.setTitleBarTheme(theme),
    getDeviceId: () =>
      (window as Window & { __LUAN_DEVICE_ID__?: string }).__LUAN_DEVICE_ID__ ?? "",
  };
}
