import {
  DesktopCommandIds,
  buildLocalMediaPreviewUrl,
  resolveLocaleFromLanguageTag,
  type IPlatformService,
} from "@quin/shared";

import { desktopBrowserPlatformBridge } from "./desktopBrowserPlatformBridge.js";
import { registerAppControlNavigationHandler } from "#src/app-control-navigation/renderer.js";
import { createDesktopPluginSandboxPlatform } from "./plugin-sandbox/desktopPluginSandboxPlatform.js";

export function createDesktopPlatform(options: {
  isLocalDevelopmentRuntime: boolean;
}): IPlatformService {
  return {
    onAppControlNavigation: (handler) =>
      registerAppControlNavigationHandler(
        {
          subscribe: (listener) => window.quin.onAppControlNavigationMessage(listener),
          register: (generation) =>
            window.quin.sendAppControlNavigation({ type: "register", generation }),
          unregister: (generation) =>
            window.quin.sendAppControlNavigation({ type: "unregister", generation }),
          reply: (message) => window.quin.sendAppControlNavigation({ type: "result", ...message }),
        },
        handler,
        crypto.randomUUID(),
      ),
    canSelectFilePath: true,
    pluginSandbox: createDesktopPluginSandboxPlatform(),
    createLocalMediaPreviewUrl: buildLocalMediaPreviewUrl,
    isLocalDevelopmentRuntime: options.isLocalDevelopmentRuntime,
    selectDirectory: () => window.quin.selectDirectory(),
    updateDataBaseDir: (dataBaseDir) => window.quin.updateDataBaseDir(dataBaseDir),
    selectFile: () => window.quin.selectFile(),
    selectFiles: () => window.quin.selectFiles?.() ?? Promise.resolve([]),
    createTempTextAttachment: (payload) => window.quin.createTempTextAttachment(payload),
    materializeWorkflowArtifactFile: (payload) =>
      window.quin.materializeWorkflowArtifactFile(payload),
    onRemoteConnectionLog: (handler) => window.quin.onRemoteConnectionLog(handler),
    onRemoteSessionClosed: (handler) => window.quin.onRemoteSessionClosed(handler),
    onBotRemoteWorkspaceReconnected: (handler) =>
      window.quin.onBotRemoteWorkspaceReconnected(handler),
    mobilePairing: window.quin.mobilePairing
      ? {
          start: (request) => window.quin.mobilePairing.start(request),
          stop: () => window.quin.mobilePairing.stop(),
          refresh: (request) => window.quin.mobilePairing.refresh(request),
          getStatus: () => window.quin.mobilePairing.getStatus(),
          onStatus: (handler) => window.quin.mobilePairing.onStatus(handler),
        }
      : undefined,
    requestSourceSettingsAttachment: window.quin.requestSourceSettingsAttachment
      ? (sourceServerId) => window.quin.requestSourceSettingsAttachment(sourceServerId)
      : undefined,
    browserViewLoadUrl: window.quin.browserViewLoadUrl
      ? (payload) => window.quin.browserViewLoadUrl(payload)
      : undefined,
    onWindowBlur: window.quin.onWindowBlur
      ? (handler) => window.quin.onWindowBlur(handler)
      : undefined,
    writeClipboardText: window.quin.writeClipboardText
      ? async (text) => {
          const result = await window.quin.writeClipboardText(text);
          return Boolean(result?.ok);
        }
      : undefined,
    authorizeSkinMedia: window.quin.authorizeSkinMedia
      ? async (path) => {
          const result = await window.quin.authorizeSkinMedia(path);
          return result?.path ?? path;
        }
      : undefined,
    externalImport: window.quin.externalImport
      ? {
          inspect: () => window.quin.externalImport.inspect(),
          scanSessions: (request) => window.quin.externalImport.scanSessions(request),
          run: (request) => window.quin.externalImport.run(request),
        }
      : undefined,
    activateOrSetWorkspace: (path) =>
      window.quin.activateOrSetWorkspace?.(path) ?? Promise.resolve({ activated: false }),
    connectRemote: (remoteOptions, requestId, context) =>
      window.quin.connectRemote(remoteOptions, requestId, context),
    cancelPendingRemoteConnection: (requestId) =>
      window.quin.cancelPendingRemoteConnection?.(requestId) ?? Promise.resolve(),
    bindRemoteWorkspaceSessionContext: (context) =>
      window.quin.bindRemoteWorkspaceSessionContext?.(context) ?? Promise.resolve(undefined),
    startWebRemoteControl: (context) => window.quin.startWebRemoteControl(context),
    refreshWebRemoteControlPairing: (context) =>
      window.quin.refreshWebRemoteControlPairing(context),
    stopWebRemoteControl: () => window.quin.stopWebRemoteControl(),
    getWebRemoteControlStatus: () => window.quin.getWebRemoteControlStatus(),
    onWebRemoteControlStatusChanged: (handler) =>
      window.quin.onWebRemoteControlStatusChanged?.(handler) ?? (() => {}),
    disposeRemoteSession: (sessionId) => window.quin.disposeRemoteSession(sessionId),
    isDockerAvailable: () => window.quin.isDockerAvailable(),
    listWSLDistros: () => window.quin.listWSLDistros(),
    listDockerContainers: () => window.quin.listDockerContainers(),
    listSSHConfigAliases: () => window.quin.listSSHConfigAliases(),
    loadMcpFromUserDirectory: (payload) => window.quin.loadMcpFromUserDirectory(payload),
    saveMcpToUserDirectory: (payload) => window.quin.saveMcpToUserDirectory(payload),
    migrateLegacyCommonMcp: (payload) => window.quin.migrateLegacyCommonMcp(payload),
    openExternal: (url) => window.quin.openExternal(url),
    openFeedback: () => window.quin.executeDesktopCommand(DesktopCommandIds.OpenFeedback),
    openCommunity: () => window.quin.executeDesktopCommand(DesktopCommandIds.OpenCommunity),
    canOpenCommunity: (locale) => window.quin.canOpenCommunity(locale),
    openInFileManager: (path) => window.quin.openInFileManager(path),
    openExternalFile: (path) => window.quin.openExternalFile(path),
    openCuaPermissionOnboarding: window.quin.openCuaPermissionOnboarding
      ? (permissionOptions) =>
          window.quin.openCuaPermissionOnboarding?.(permissionOptions) ??
          Promise.resolve({ success: false, error: "not_supported" })
      : undefined,
    prepareCuaHelperPermissionDrag: window.quin.prepareCuaHelperPermissionDrag
      ? () =>
          window.quin.prepareCuaHelperPermissionDrag?.() ??
          Promise.resolve({ success: false, error: "not_supported" })
      : undefined,
    startCuaHelperPermissionDrag: window.quin.startCuaHelperPermissionDrag
      ? () => window.quin.startCuaHelperPermissionDrag?.()
      : undefined,
    registerOAuthState: (payload) => window.quin.registerOAuthState(payload),
    onOAuthCallback: (callback) => window.quin.onOAuthCallback(callback),
    onPaymentCallback: (callback) => window.quin.onPaymentCallback(callback),
    onShareImport: (callback) => window.quin.onShareImport?.(callback) ?? (() => {}),
    // 桌面端协作：主进程就是本机房间服务（不开本地端口），帧走既有 IPC 通道。
    createCollabSocket: (handlers) => {
      const dispose =
        window.quin.onCollabFrame?.(
          (payload: Parameters<typeof handlers.onMessage>[0]) => handlers.onMessage(payload),
        ) ?? (() => {});
      // 进程内通道注册即可用：立即宣告 open，让客户端开始握手。
      queueMicrotask(() => handlers.onOpen());
      return {
        close: () => dispose(),
        send: (payload) => {
          void (window.quin.sendCollabFrame?.(payload) ?? Promise.resolve({ ok: true })).then(
            (result: { ok: boolean; error?: string }) => {
              if (!result.ok) handlers.onError(new Error(result.error ?? "协同帧被拒绝"));
            },
          );
        },
      };
    },
    notifyRendererReady: () => window.quin.notifyRendererReady(),
    showTaskNotification: (payload) => window.quin.showTaskNotification(payload),
    syncWindowTabs: (paths) => window.quin.syncWindowTabs(paths),
    syncWebRemoteControlWorkspaces: (workspaces) =>
      window.quin.syncWebRemoteControlWorkspaces?.(workspaces),
    syncWebRemoteControlTasks: (tasks) => window.quin.syncWebRemoteControlTasks?.(tasks),
    onWebRemoteControlReconnectWorkspace: (handler) =>
      window.quin.onWebRemoteControlReconnectWorkspace?.(handler) ?? (() => {}),
    syncWindowUnreadCount: (count) => window.quin.syncWindowUnreadCount(count),
    syncActiveTaskSession: (sessionId) => window.quin.syncActiveTaskSession(sessionId),
    syncAppSettings: (patch) => window.quin.syncAppSettings?.(patch),
    // 桥缺失（旧 preload 升级窗口）时按 supported 兜底，与 Windows 现状一致，设置开关可用。
    getCloseToTrayCapability: () =>
      window.quin.getCloseToTrayCapability?.() ??
      Promise.resolve({ supported: true, gnomeLikeWithoutTray: false }),
    setShortcutRecordingActive: (active) => window.quin.setShortcutRecordingActive?.(active),
    // 全局热键（FR-14.14 ③）：旧 preload 没有这三个成员，缺席时整行能力对 UI 视为不存在
    //（设置页因此不渲染那一行），而不是渲染一个点了没反应的开关。
    setVoiceGlobalHotkey: window.quin.setVoiceGlobalHotkey
      ? (accelerator) => window.quin.setVoiceGlobalHotkey!(accelerator)
      : undefined,
    getVoiceGlobalHotkey: window.quin.getVoiceGlobalHotkey
      ? () => window.quin.getVoiceGlobalHotkey!()
      : undefined,
    onVoiceHotkeyTriggered: window.quin.onVoiceHotkeyTriggered
      ? (handler) => window.quin.onVoiceHotkeyTriggered!(handler)
      : undefined,
    onLauncherHotkeyForwarded: window.quin.onLauncherHotkeyForwarded
      ? (handler) => window.quin.onLauncherHotkeyForwarded!(handler)
      : undefined,
    // 启动器热键真实状态与授权引导：旧 preload 缺席时设置页不渲染状态提示。
    getLauncherHotkeyStatus: window.quin.getLauncherHotkeyStatus
      ? () => window.quin.getLauncherHotkeyStatus!()
      : undefined,
    retryLauncherHotkey: window.quin.retryLauncherHotkey
      ? () => window.quin.retryLauncherHotkey!()
      : undefined,
    onLauncherHotkeyStatusChanged: window.quin.onLauncherHotkeyStatusChanged
      ? (handler) => window.quin.onLauncherHotkeyStatusChanged!(handler)
      : undefined,
    openLauncherAccessibilitySettings: window.quin.openLauncherAccessibilitySettings
      ? () => {
          void window.quin.openLauncherAccessibilitySettings?.();
        }
      : undefined,
    // 预装工具管理：旧 preload（升级窗口）没有这三个成员，缺席即视为 Web/旧版，入口隐藏。
    getPreinstalledToolsState: window.quin.getPreinstalledToolsState
      ? () => window.quin.getPreinstalledToolsState!()
      : undefined,
    executePreinstalledToolsCommand: window.quin.executePreinstalledToolsCommand
      ? (command) => window.quin.executePreinstalledToolsCommand!(command)
      : undefined,
    onPreinstalledToolsState: window.quin.onPreinstalledToolsState
      ? (handler) => window.quin.onPreinstalledToolsState!(handler)
      : undefined,
    onFocusTab: (handler) => window.quin.onFocusTab(handler),
    onNewTab: (handler) => window.quin.onNewTab(handler),
    onCloseActiveContextRequest: (handler) =>
      window.quin.onCloseActiveContextRequest?.(handler) ?? (() => {}),
    onOpenBrowserUrl: (handler) => window.quin.onOpenBrowserUrl?.(handler) ?? (() => {}),
    onEmbeddedBrowserPermissionPrompt: (handler) =>
      window.quin.onEmbeddedBrowserPermissionPrompt?.(handler) ?? (() => {}),
    resolveEmbeddedBrowserPermissionPrompt: (request) =>
      window.quin.resolveEmbeddedBrowserPermissionPrompt?.(request),
    getEmbeddedBrowserSitePermissions: () =>
      window.quin.getEmbeddedBrowserSitePermissions?.() ?? Promise.resolve({}),
    setEmbeddedBrowserSitePermission: (request) =>
      window.quin.setEmbeddedBrowserSitePermission?.(request) ?? Promise.resolve({}),
    clearEmbeddedBrowserSitePermissions: () =>
      window.quin.clearEmbeddedBrowserSitePermissions?.() ?? Promise.resolve({}),
    resetEmbeddedBrowserSitePermission: (request) =>
      window.quin.resetEmbeddedBrowserSitePermission?.(request) ?? Promise.resolve({}),
    onBrowserViewScreenshotSurfacePrepare: (handler) =>
      window.quin.onBrowserViewScreenshotSurfacePrepare?.(handler) ?? (() => {}),
    onBrowserViewScreenshotSurfaceRelease: (handler) =>
      window.quin.onBrowserViewScreenshotSurfaceRelease?.(handler) ?? (() => {}),
    browserViewScreenshotSurfaceReady: (payload) =>
      window.quin.browserViewScreenshotSurfaceReady?.(payload),
    ...desktopBrowserPlatformBridge,
    // 本地语音引擎：方法缺失时保持 undefined（旧 preload），UI 靠能力检测决定是否启用。
    voiceEngineStatus: window.quin.voiceEngineStatus
      ? (model) => window.quin.voiceEngineStatus!(model) as never
      : undefined,
    voiceEngineDownload: window.quin.voiceEngineDownload
      ? (model) => window.quin.voiceEngineDownload!(model) as never
      : undefined,
    voiceEngineRemove: window.quin.voiceEngineRemove
      ? () => window.quin.voiceEngineRemove!()
      : undefined,
    voiceEngineTranscribe: window.quin.voiceEngineTranscribe
      ? (request) => window.quin.voiceEngineTranscribe!(request)
      : undefined,
    onVoiceEngineProgress: window.quin.onVoiceEngineProgress
      ? (handler) => window.quin.onVoiceEngineProgress!(handler as never)
      : undefined,
    voiceRemoteAsrTest: window.quin.voiceRemoteAsrTest
      ? (request) => window.quin.voiceRemoteAsrTest!(request) as never
      : undefined,
    // 会议助手：旧 preload 没有这些方法，UI 用能力检测隐藏入口。
    meetingList: window.quin.meetingList
      ? (query) => window.quin.meetingList!(query) as never
      : undefined,
    meetingDetail: window.quin.meetingDetail
      ? (meetingId) => window.quin.meetingDetail!(meetingId) as never
      : undefined,
    meetingStart: window.quin.meetingStart
      ? (request) => window.quin.meetingStart!(request) as never
      : undefined,
    meetingSetStatus: window.quin.meetingSetStatus
      ? (request) => window.quin.meetingSetStatus!(request) as never
      : undefined,
    meetingRename: window.quin.meetingRename
      ? (request) => window.quin.meetingRename!(request) as never
      : undefined,
    meetingListGroups: window.quin.meetingListGroups
      ? () => window.quin.meetingListGroups!() as never
      : undefined,
    meetingCreateGroup: window.quin.meetingCreateGroup
      ? (request) => window.quin.meetingCreateGroup!(request) as never
      : undefined,
    meetingUpdate: window.quin.meetingUpdate
      ? (request) => window.quin.meetingUpdate!(request) as never
      : undefined,
    meetingDelete: window.quin.meetingDelete
      ? (meetingId) => window.quin.meetingDelete!(meetingId) as never
      : undefined,
    meetingFeedAudio: window.quin.meetingFeedAudio
      ? (request) => window.quin.meetingFeedAudio!(request) as never
      : undefined,
    onMeetingEvent: window.quin.onMeetingEvent
      ? (handler) => window.quin.onMeetingEvent!(handler as never)
      : undefined,
    onMeetingDetected: window.quin.onMeetingDetected
      ? (handler) => window.quin.onMeetingDetected!(handler as never)
      : undefined,
    meetingSettings: window.quin.meetingSettings
      ? () => window.quin.meetingSettings!() as never
      : undefined,
    meetingUpdateSettings: window.quin.meetingUpdateSettings
      ? (patch) => window.quin.meetingUpdateSettings!(patch) as never
      : undefined,
    meetingSaveSummary: window.quin.meetingSaveSummary
      ? (request) => window.quin.meetingSaveSummary!(request) as never
      : undefined,
    meetingSaveTodos: window.quin.meetingSaveTodos
      ? (request) => window.quin.meetingSaveTodos!(request) as never
      : undefined,
    meetingExport: window.quin.meetingExport
      ? (request) => window.quin.meetingExport!(request) as never
      : undefined,
    onNewTask: (handler) => window.quin.onNewTask(handler),
    onOpenWorkspace: (handler) => {
      // 开发态或升级后的旧窗口可能仍运行未暴露 onOpenWorkspace 的 preload，
      // renderer 直接调用会在启动时崩溃。这里和 activateOrSetWorkspace 一样做兼容兜底，
      // 缺少该 bridge 时只禁用原生菜单回调，不影响应用继续打开。
      return window.quin.onOpenWorkspace?.(handler) ?? (() => {});
    },
    onOpenWorkspacePath: (handler) => window.quin.onOpenWorkspacePath?.(handler) ?? (() => {}),
    onOpenAttachmentPaths: (handler) =>
      window.quin.onOpenAttachmentPaths?.(handler) ?? (() => {}),
    onOpenFeedbackDialog: (handler) => window.quin.onOpenFeedbackDialog?.(handler) ?? (() => {}),
    onOpenTicketsPanel: (handler) => window.quin.onOpenTicketsPanel?.(handler) ?? (() => {}),
    onOpenSettingsSection: (handler) =>
      window.quin.onOpenSettingsSection?.(handler) ?? (() => {}),
    onWindowFullscreenChanged: (handler) => window.quin.onWindowFullscreenChanged(handler),
    getDesktopWindowChromeState: window.quin.getDesktopWindowChromeState
      ? () => window.quin.getDesktopWindowChromeState!()
      : undefined,
    onDesktopWindowChromeStateChanged: window.quin.onDesktopWindowChromeStateChanged
      ? (handler) => window.quin.onDesktopWindowChromeStateChanged!(handler)
      : undefined,
    getWindowControlsOverlayMetrics: () => window.quin.getWindowControlsOverlayMetrics?.() ?? null,
    onWindowControlsOverlayChanged: (handler) =>
      window.quin.onWindowControlsOverlayChanged?.(handler) ?? (() => {}),
    getDesktopZoomLevel: () =>
      window.quin.getDesktopZoomLevel?.() ?? Promise.resolve({ zoomLevel: 0 }),
    onDesktopZoomLevelChanged: (handler) =>
      window.quin.onDesktopZoomLevelChanged?.(handler) ?? (() => {}),
    onTaskNotificationClick: (handler) => window.quin.onTaskNotificationClick(handler),
    exportLogs: () => window.quin.exportLogs(),
    captureWindowScreenshot: () => window.quin.captureWindowScreenshot?.() ?? Promise.resolve(null),
    onUpdateReady: (callback) => window.quin.onUpdateReady(callback),
    onUpdateCheckResult: (callback) => window.quin.onUpdateCheckResult(callback),
    onUpdateStateChanged: (callback) => window.quin.onUpdateStateChanged?.(callback) ?? (() => {}),
    getUpdateState: () =>
      window.quin.getUpdateState?.() ?? Promise.resolve({ kind: "idle", enabled: true }),
    downloadUpdate: () => window.quin.downloadUpdate?.() ?? Promise.resolve(),
    cancelUpdateDownload: () => window.quin.cancelUpdateDownload?.() ?? Promise.resolve(),
    openUpdateStatusWindow: () => window.quin.openUpdateStatusWindow?.() ?? Promise.resolve(),
    getAutoUpdatePreferences: () =>
      window.quin.getAutoUpdatePreferences?.() ??
      Promise.resolve({ autoDownloadAndInstallUpdates: false }),
    setAutoDownloadAndInstallUpdates: (enabled) =>
      window.quin.setAutoDownloadAndInstallUpdates?.(enabled) ?? Promise.resolve(),
    getDesktopSessionActivity: () =>
      window.quin.getDesktopSessionActivity?.() ?? Promise.resolve({ runningAgentSessionCount: 0 }),
    getQuinStdioTapDevState: () =>
      window.quin.getQuinStdioTapDevState?.() ??
      Promise.resolve({ enabled: false, visible: false, logDir: "", statePath: "" }),
    onSettingsChanged: (callback) => window.quin.onSettingsChanged?.(callback) ?? (() => {}),
    onApplicationLocaleChanged: (callback) =>
      window.quin.onApplicationLocaleChanged?.(callback) ?? (() => {}),
    onPostUpdateReleaseNotes: (callback) => window.quin.onPostUpdateReleaseNotes(callback),
    acknowledgePostUpdateReleaseNotes: (version) =>
      window.quin.acknowledgePostUpdateReleaseNotes(version),
    skipUpdateVersion: (version) => window.quin.skipUpdateVersion?.(version) ?? Promise.resolve(),
    quitAndInstallUpdate: () => window.quin.quitAndInstallUpdate(),
    getInstalledEditors: (filePath) => window.quin.getInstalledEditors(filePath),
    getFileApplications: (target) => window.quin.getFileApplications(target),
    openFileWithApplication: (applicationId, target) =>
      window.quin.openFileWithApplication(applicationId, target),
    getApplicationIcon: (bundleId) =>
      window.quin.getApplicationIcon?.(bundleId) ?? Promise.resolve(null),
    openInEditor: (editorId, path, editorOptions) =>
      window.quin.openInEditor(editorId, path, editorOptions),
    executeDesktopCommand: (command) => window.quin.executeDesktopCommand(command),
    popupAppMenu: window.quin.popupAppMenu
      ? (menuId, position) => window.quin.popupAppMenu!(menuId, position)
      : undefined,
    onDesktopMenuCommand: window.quin.onDesktopMenuCommand
      ? (handler) => window.quin.onDesktopMenuCommand!(handler)
      : undefined,
    setApplicationLocale: (locale) => window.quin.setApplicationLocale(locale),
    // Agent 回复语言（3.7）：Main 写入 setting.json 后广播，设置页据此刷新。
    setReplyLanguage: (language) => window.quin.setReplyLanguage(language),
    getSystemLocale: () =>
      window.quin.getSystemLocale?.() ??
      Promise.resolve(resolveLocaleFromLanguageTag(navigator.language)),
    setTitleBarTheme: (theme) => window.quin.setTitleBarTheme(theme),
    getDeviceId: () =>
      (window as Window & { __QUIN_DEVICE_ID__?: string }).__QUIN_DEVICE_ID__ ?? "",
    // 旧 preload 没有桌宠桥时按「不支持」兜底，UI 不展示相关入口。
    desktopPet: {
      getState: () =>
        window.quin.desktopPet?.getState() ??
        Promise.resolve({ supported: false, enabled: false, sessionDisabled: true }),
      sendTaskSnapshot: (tasks) => window.quin.desktopPet?.sendTaskSnapshot(tasks),
      sendTaskActionResult: (result) => window.quin.desktopPet?.sendTaskActionResult(result),
      onTaskAction: (callback) => window.quin.desktopPet?.onTaskAction(callback) ?? (() => {}),
      onStateChanged: (callback) =>
        window.quin.desktopPet?.onStateChanged?.(callback) ?? (() => {}),
      syncTheme: (theme) => window.quin.desktopPet?.syncTheme?.(theme),
    },
  };
}
