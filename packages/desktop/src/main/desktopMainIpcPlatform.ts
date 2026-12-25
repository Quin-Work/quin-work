import { decorateRequestSecurityLogArgs } from "./request-security-edition/index.js";
/* eslint-disable max-lines -- 桌面平台 IPC 集中装配，拆散会让权限边界更难审计；行数随平台能力增长。 */
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { BrowserWindow, clipboard, dialog, ipcMain, nativeTheme, shell } from "electron";
import { readQuinStdioTapDevState } from "@quin/services/node";
import {
  DesktopCommandIds,
  DesktopPetChannels,
  appSettingsPatchSchema,
  formatZodError,
  localeSchema,
  nonEmptyStringSchema,
  PlatformChannels,
  rendererLogPayloadSchema,
  stringArraySchema,
  updateDataBaseDirPathSchema,
  type AppSettingsPatch,
  webRemoteControlTaskTargetsSchema,
  webRemoteControlWorkspaceTargetsSchema,
  type DesktopCommandId,
  type ApplicationIconRequest,
  type LauncherHotkeyStatus,
  type Locale,
  type LoadCliMcpFromUserDirectoryRequest,
  type MigrateLegacyCommonMcpRequest,
  type OpenInEditorOptions,
  type SaveCliMcpToUserDirectoryRequest,
  type CreateTempTextAttachmentRequest,
  type MaterializeWorkflowArtifactFileRequest,
  type UpdateStatePayload,
  type WebRemoteControlTaskTarget,
  type WebRemoteControlWorkspaceTarget,
  type WindowControlsOverlayReadyPayload,
  type FileApplicationTarget,
} from "@quin/shared";
import { getAppIconDataUrl, getInstalledEditors } from "./editors.js";
import {
  createExecutableFileOpenConfirmer,
  createFileApplicationService,
} from "./file-open-apps/index.js";
import { getApplicationIcon } from "./applicationIcons.js";
import { exportLogs } from "./exportLogs.js";
import { resolveCommunityUrl } from "./desktopCommandHandlers.js";
import { openInEditor } from "./openInEditor.js";
import {
  openResourceManager,
  getResourceUsageSnapshot,
  setResourceUsageSamplingActive,
} from "./resourceManagerWindow.js";
import { registerResourceManagerStorageIpc } from "./resourceManagerStorage.js";
import { registerResourceManagerNetworkIpc } from "./resourceManagerNetwork.js";
import { applyWindowsTitleBarTheme, getWindowOverlayTheme } from "./desktopWindowChrome.js";
import { syncWindowControlsOverlayForZoomLevel } from "./desktopWindowButtonPosition.js";
import { resolveDesktopZoomLevelFromFactor } from "./desktopZoom.js";
import { resolveDesktopWindowChromeState } from "./desktopWindowChromeState.js";
import { isWindowTransforming } from "./desktopWindowTransform.js";
import { handleWindowUnreadCountSync } from "./desktopWindowLifecycle.js";
import { captureWindowScreenshot, openPathInFileManager } from "./desktopMainIpcHelpers.js";
import { registerCuaPermissionIpcHandlers } from "./desktopCuaPermissionIpc.js";
import {
  registerDesktopBrowserIpcHandlers,
  type AttachBrowserGuest,
  type ReportBrowserScreenshotSurfaceReady,
  type UpdateBrowserGuestViewport,
  type BrowserViewResidencyIpcHandlers,
} from "./desktopBrowserViewIpc.js";
import {
  loadCliMcpFromUserDirectory,
  migrateLegacyCommonMcp,
  saveCliMcpToUserDirectory,
} from "./mcpUserDirectory/index.js";
import { createTempTextAttachment } from "./tempTextAttachment.js";
import { materializeWorkflowArtifactFile } from "./workflowArtifactFile.js";
import { registerDesktopSaveFileIpcHandler } from "./desktopSaveFile.js";
import { registerDesktopMobilePairingIpc } from "./desktopMobilePairing.js";
import { registerDesktopExternalImportIpc } from "./desktopExternalImport.js";
import { registerDesktopVoiceGlobalHotkeyIpc } from "./desktopVoiceGlobalHotkey.js";
import { MACOS_ACCESSIBILITY_SETTINGS_URL } from "./cuaAccessibilitySettings.js";
import { registerDesktopCollabHub } from "./desktopCollabHub.js";
import { registerDesktopPrintToPdfIpcHandler } from "./desktopPrintToPdf.js";
import { registerCuaPipActiveSessionIpc } from "./desktopCuaPipIpc.js";
import { popupDesktopAppMenu } from "./desktopAppMenu.js";
import { getDesktopPetRuntime } from "./desktopPet/index.js";

export function registerPlatformIpcHandlers(options: {
  fetchHelpConfig?: () => Promise<unknown>;
  logger: {
    info: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
  };
  applyApplicationLocale: (locale: Locale) => Promise<void>;
  /** 数据目录迁移：Main 准入后交给发起窗口的 Host 执行，自己只负责窗口/Host 生命周期守卫。 */
  updateDataBaseDir: (win: BrowserWindow, dataBaseDir: string | undefined) => Promise<void>;
  /** 保存 Agent 回复语言（空串清除）：写盘成功后更新 Main 内存并推送各窗口 Host。 */
  applyReplyLanguage: (language: string) => Promise<void>;
  resolveSystemLocale: () => Locale;
  focusWorkspaceInExistingWindow: (
    path: string,
    extra?: { skipWindowId?: number },
  ) => { activated: boolean; winId?: number };
  windowWorkspaceMap: Map<number, Set<string>>;
  /** 注册进程关停时要执行的清理（IPC 层创建的长期资源，例如协同房间 hub）。 */
  onShutdown?: (cleanup: () => Promise<void>) => void;
  windowUnreadCountMap: Map<number, number>;
  currentApplicationLocale: () => Locale;
  /** 当前快捷键用户覆盖（setting.json），用于标题栏弹出菜单的 accelerator。 */
  getShortcutBindings?: () => Record<string, string[]> | undefined;
  /** 快捷键设置页是否处于录制态：录制时菜单不带 accelerator。 */
  isShortcutRecordingActive?: () => boolean;
  executeDesktopCommand: (
    command: DesktopCommandId,
    senderWindow?: BrowserWindow | null,
  ) => Promise<unknown>;
  acknowledgePostUpdateReleaseNotes: (version: string) => Promise<void>;
  syncActiveTaskSession: (windowId: number, sessionId: string | null) => void;
  syncTaskRealtimeWorkspaceKeys: (windowId: number, workspaceKeys: Iterable<string>) => void;
  restorePreviouslyEnabledWebRemoteControl: (
    windowId: number,
    contexts: Array<{ workspacePath: string }>,
  ) => void;
  getUpdateState: () => UpdateStatePayload;
  openUpdateStatusWindow: () => void;
  syncWebRemoteControlWorkspaces: (
    windowId: number,
    workspaces: WebRemoteControlWorkspaceTarget[],
  ) => void;
  syncWebRemoteControlTasks: (windowId: number, tasks: WebRemoteControlTaskTarget[]) => void;
  getDesktopSessionActivity: () => {
    runningAgentSessionCount: number;
  };
  getAutoUpdatePreferences: () => Promise<{
    autoDownloadAndInstallUpdates: boolean;
  }>;
  setAutoDownloadAndInstallUpdates: (enabled: boolean) => Promise<void>;
  // 载荷在 SyncAppSettings 处理器里已经过 appSettingsPatchSchema 校验，
  // 契约写成校验后的类型而不是 unknown——否则实现侧（Partial<AppSettings>）无法满足它。
  syncAppSettings: (patch: AppSettingsPatch) => void;
  /** 关闭驻留托盘能力查询（spec：docs/desktop/linux-close-to-tray.md）；传入 monitor 的 refresh */
  refreshCloseToTrayCapability: () => Promise<import("@quin/shared").DesktopCloseToTrayCapability>;
  /** 快捷键设置页录制态开关：true 时 main 重建菜单摘除可配置 accelerator */
  setShortcutRecordingActive?: (active: boolean, ownerWebContentsId?: number | null) => void;
  /** CDP-on-guest pivot：renderer `<webview>` 上报 guest webContentsId → main attach。 */
  attachBrowserGuest?: AttachBrowserGuest;
  /** renderer 自由尺寸变化 → 当前窗口所属的受控 tab。 */
  updateBrowserGuestViewport?: UpdateBrowserGuestViewport;
  /** 可信 owner renderer 上报的后台截图表面 ready。 */
  reportBrowserScreenshotSurfaceReady?: ReportBrowserScreenshotSurfaceReady;
  /** Browser tab 关闭、挂起、恢复与跨重启 shell IPC。 */
  browserViewResidencyHandlers?: BrowserViewResidencyIpcHandlers;
  /** 皮肤壁纸路径 → 本机媒体白名单登记（quin-media:// 的安全边界）。 */
  authorizeSkinMediaPath?: (path: string) => Promise<string>;
  /** 全局热键统一仲裁器（启动器/截图/录屏/语音共用）。 */
  hotkeyArbitrator?: import("./launcherHotkeyArbitrator.js").GlobalHotkeyArbitrator;
  /** 启动器热键真实状态读取（设置页显示未授权/失败引导）。 */
  getLauncherHotkeyStatus?: () => LauncherHotkeyStatus;
  /** 强制重注册启动器热键（授权后「重新检测」），返回最新状态。 */
  retryLauncherHotkey?: () => Promise<LauncherHotkeyStatus>;
}) {
  ipcMain.handle(PlatformChannels.UpdateDataBaseDir, (event, payload: unknown) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win || win.webContents !== event.sender || event.senderFrame !== event.sender.mainFrame) {
      throw new Error("Data directory migration requires a desktop window");
    }
    const parsed = updateDataBaseDirPathSchema.safeParse(payload);
    if (!parsed.success || (parsed.data !== undefined && !isAbsolute(parsed.data))) {
      throw new Error("Invalid data directory");
    }
    return options.updateDataBaseDir(win, parsed.data);
  });

  ipcMain.handle(PlatformChannels.SelectDirectory, async () => {
    const result = await dialog.showOpenDialog({
      properties: ["openDirectory", "createDirectory"],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle(PlatformChannels.SelectFile, async () => {
    const result = await dialog.showOpenDialog({
      properties: ["openFile"],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    return result.filePaths[0];
  });

  ipcMain.handle(PlatformChannels.SelectFiles, async () => {
    const result = await dialog.showOpenDialog({
      properties: ["openFile", "multiSelections"],
    });
    if (result.canceled || result.filePaths.length === 0) {
      return [];
    }
    return result.filePaths;
  });

  registerDesktopSaveFileIpcHandler(options.logger);
  registerDesktopMobilePairingIpc({
    logger: options.logger,
    broadcast: (channel, payload) => {
      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) win.webContents.send(channel, payload);
      }
    },
    // 配对 server 是独立子进程（打包态以 ELECTRON_RUN_AS_NODE 复用 Quin Work 可执行文件），
    // 退出/更新安装时必须显式回收——漏接这笔清理会让旧版本 server 残留在活动监视器里。
    ...(options.onShutdown ? { onShutdown: options.onShutdown } : {}),
  });
  registerDesktopExternalImportIpc();

  // 皮肤壁纸媒体白名单登记：quin-media:// 只服务已登记文件（安全边界），
  // 用户在文件对话框里亲自挑选的壁纸路径由这里补登记（含 30 分钟 TTL，应用时刷新）。
  ipcMain.handle(
    PlatformChannels.AuthorizeSkinMedia,
    async (_event, payload: { path?: string }) => {
      const path = typeof payload?.path === "string" ? payload.path : "";
      if (!path || !options.authorizeSkinMediaPath) {
        throw new Error("skin media authorization unavailable");
      }
      const canonicalPath = await options.authorizeSkinMediaPath(path);
      return { path: canonicalPath };
    },
  );

  // 系统剪贴板：renderer 的 navigator.clipboard 受焦点/许可限制（失焦即拒），
  // Electron main 的 clipboard 模块没有这些约束，「复制链接」必须确定性成功。
  ipcMain.handle(
    PlatformChannels.WriteClipboardText,
    async (_event, payload: { text?: string }) => {
      const text = typeof payload?.text === "string" ? payload.text : "";
      // Electron 44 起 clipboard.writeText 返回 Promise：必须等真正写完再回 ok，
      // 否则写入失败会被吞掉，renderer 侧看到"复制成功"而剪贴板没变。
      await clipboard.writeText(text);
      return { ok: true };
    },
  );
  registerDesktopPrintToPdfIpcHandler(options.logger);
  // 语音输入全局热键（FR-14.14 ③）：renderer 请求 → main 注册 / 注销；只有持有注册的
  // 那个窗口会被投递触发。main 不读设置，也不因注册失败去改设置。
  const voiceGlobalHotkey = registerDesktopVoiceGlobalHotkeyIpc({
    logger: options.logger,
    ...(options.hotkeyArbitrator ? { arbitrator: options.hotkeyArbitrator } : {}),
  });
  options.onShutdown?.(async () => {
    voiceGlobalHotkey.dispose();
  });
  // 启动器热键真实状态：设置页据此显示「需要辅助功能授权」引导并提供打开系统设置/重新检测。
  ipcMain.handle(
    PlatformChannels.GetLauncherHotkeyStatus,
    () => options.getLauncherHotkeyStatus?.() ?? ({ state: "disabled" } as LauncherHotkeyStatus),
  );
  ipcMain.handle(PlatformChannels.RetryLauncherHotkey, async () => {
    if (!options.retryLauncherHotkey) {
      return options.getLauncherHotkeyStatus?.() ?? ({ state: "disabled" } as LauncherHotkeyStatus);
    }
    return options.retryLauncherHotkey();
  });
  ipcMain.handle(PlatformChannels.OpenLauncherAccessibilitySettings, async () => {
    if (process.platform !== "darwin") return;
    try {
      await shell.openExternal(MACOS_ACCESSIBILITY_SETTINGS_URL);
    } catch (error) {
      options.logger.warn("[launcher] 打开 macOS 辅助功能设置失败", error);
    }
  });
  // 协同房间 hub（FR-5）：桌面端由主进程当本机房间服务，渲染层通过 IPC 收发帧。
  const collabHub = registerDesktopCollabHub({
    logger: options.logger,
    storageDir: join(homedir(), ".quin", "collab"),
  });
  options.onShutdown?.(() => collabHub.dispose());

  ipcMain.handle(
    PlatformChannels.CreateTempTextAttachment,
    async (_event, payload: CreateTempTextAttachmentRequest) => {
      return createTempTextAttachment(payload);
    },
  );

  ipcMain.handle(
    PlatformChannels.MaterializeWorkflowArtifactFile,
    async (_event, payload: MaterializeWorkflowArtifactFileRequest) => {
      return materializeWorkflowArtifactFile(payload);
    },
  );

  registerDesktopBrowserIpcHandlers(
    options.attachBrowserGuest,
    options.updateBrowserGuestViewport,
    options.logger,
    options.reportBrowserScreenshotSurfaceReady,
    options.browserViewResidencyHandlers,
  );

  ipcMain.handle(PlatformChannels.ActivateOrSetWorkspace, (event, path: string) => {
    const validatedPath = nonEmptyStringSchema.parse(path);
    const senderWin = BrowserWindow.fromWebContents(event.sender);
    const activated = options.focusWorkspaceInExistingWindow(validatedPath, {
      skipWindowId: senderWin?.id,
    });
    if (activated.activated) {
      return { activated: true };
    }

    if (senderWin) {
      let pathSet = options.windowWorkspaceMap.get(senderWin.id);
      if (!pathSet) {
        pathSet = new Set();
        options.windowWorkspaceMap.set(senderWin.id, pathSet);
        senderWin.on("closed", () => options.windowWorkspaceMap.delete(senderWin.id));
      }
      pathSet.add(validatedPath);
      options.syncTaskRealtimeWorkspaceKeys(senderWin.id, pathSet);
    }
    return { activated: false };
  });

  ipcMain.handle(PlatformChannels.GetResourceUsageSnapshot, (event) =>
    getResourceUsageSnapshot(event.sender.id),
  );
  // 设置页 Linux 置灰判断入口；monitor 带 stale 缓存，用户装完扩展重开设置页即可解除置灰。
  ipcMain.handle(PlatformChannels.GetCloseToTrayCapability, () =>
    options.refreshCloseToTrayCapability(),
  );
  ipcMain.on(PlatformChannels.SetResourceUsageSamplingActive, (event, active: unknown) => {
    if (typeof active === "boolean") setResourceUsageSamplingActive(event.sender.id, active);
  });
  registerResourceManagerStorageIpc();
  registerResourceManagerNetworkIpc();
  ipcMain.handle(PlatformChannels.GetQuinStdioTapDevState, () => readQuinStdioTapDevState());
  ipcMain.on(PlatformChannels.OpenResourceManager, () => {
    openResourceManager();
  });

  ipcMain.handle(
    PlatformChannels.LoadMcpFromUserDirectory,
    async (_event, payload?: LoadCliMcpFromUserDirectoryRequest) => {
      return loadCliMcpFromUserDirectory(payload);
    },
  );

  ipcMain.handle(
    PlatformChannels.SaveMcpToUserDirectory,
    async (_event, payload: SaveCliMcpToUserDirectoryRequest) => {
      try {
        await saveCliMcpToUserDirectory(payload);
        return { success: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        options.logger.warn("[mcp-user-directory] save failed", message);
        return { success: false, error: message };
      }
    },
  );

  ipcMain.handle(
    PlatformChannels.MigrateLegacyCommonMcp,
    async (_event, payload?: MigrateLegacyCommonMcpRequest) => {
      return migrateLegacyCommonMcp(payload);
    },
  );

  ipcMain.handle(PlatformChannels.SetTitleBarTheme, (event, theme: string) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender);
    if (!senderWindow) {
      return;
    }

    if (theme !== "light" && theme !== "dark" && theme !== "system") {
      options.logger.warn("[title-bar-theme] invalid theme:", theme);
      return;
    }

    nativeTheme.themeSource = theme;
    applyWindowsTitleBarTheme(senderWindow, theme === "system" ? getWindowOverlayTheme() : theme);
  });

  ipcMain.handle(PlatformChannels.SetApplicationLocale, (_event, locale: unknown) => {
    const result = localeSchema.safeParse(locale);
    if (!result.success) {
      options.logger.warn("[application-locale] invalid locale:", formatZodError(result.error));
      return;
    }

    return options.applyApplicationLocale(result.data);
  });

  ipcMain.handle(PlatformChannels.GetSystemLocale, () => options.resolveSystemLocale());

  ipcMain.handle(PlatformChannels.SetReplyLanguage, (_event, language: unknown) => {
    if (typeof language !== "string") {
      options.logger.warn("[reply-language] invalid value:", typeof language);
      return;
    }
    return options.applyReplyLanguage(language);
  });

  ipcMain.on(PlatformChannels.SyncWindowTabs, (event, paths: string[]) => {
    const result = stringArraySchema.safeParse(paths);
    if (!result.success) {
      options.logger.warn("[sync-window-tabs] invalid payload:", formatZodError(result.error));
      return;
    }
    const win = BrowserWindow.fromWebContents(event.sender);
    if (win) {
      options.windowWorkspaceMap.set(win.id, new Set(result.data));
      options.syncTaskRealtimeWorkspaceKeys(win.id, result.data);
      options.restorePreviouslyEnabledWebRemoteControl(
        win.id,
        result.data.map((workspacePath) => ({ workspacePath })),
      );
    }
  });

  ipcMain.on(PlatformChannels.SyncWebRemoteControlWorkspaces, (event, payload: unknown) => {
    const result = webRemoteControlWorkspaceTargetsSchema.safeParse(payload);
    if (!result.success) {
      options.logger.warn(
        "[sync-web-remote-control-workspaces] invalid payload:",
        formatZodError(result.error),
      );
      return;
    }

    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) {
      return;
    }

    options.syncWebRemoteControlWorkspaces(win.id, result.data);
  });

  ipcMain.on(PlatformChannels.SyncWebRemoteControlTasks, (event, payload: unknown) => {
    const result = webRemoteControlTaskTargetsSchema.safeParse(payload);
    if (!result.success) {
      options.logger.warn(
        "[sync-web-remote-control-tasks] invalid payload:",
        formatZodError(result.error),
      );
      return;
    }

    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) {
      return;
    }

    options.syncWebRemoteControlTasks(win.id, result.data);
  });

  ipcMain.on(PlatformChannels.SyncWindowUnreadCount, (event, payload: unknown) => {
    handleWindowUnreadCountSync(
      BrowserWindow.fromWebContents(event.sender),
      payload,
      options.windowUnreadCountMap,
      options.logger,
    );
  });
  registerCuaPipActiveSessionIpc({
    syncActiveTaskSession: options.syncActiveTaskSession,
    warn: (message) => options.logger.warn(message),
  });
  ipcMain.on(
    PlatformChannels.WindowControlsOverlayReady,
    (event, payload: WindowControlsOverlayReadyPayload) => {
      const senderWindow = BrowserWindow.fromWebContents(event.sender);
      if (!senderWindow || !Number.isFinite(payload.zoomLevel)) {
        return;
      }

      // preload 早于 React 页面运行，用它同步到的 zoom 档位先调整 macOS 红绿灯，
      // 避免等 RootStartupLoading 切到 App 页面后才重置位置。
      syncWindowControlsOverlayForZoomLevel(senderWindow, payload.zoomLevel);
    },
  );

  ipcMain.on(PlatformChannels.SyncAppSettings, (_event, payload: unknown) => {
    const result = appSettingsPatchSchema.safeParse(payload);
    if (!result.success) {
      options.logger.warn(
        "[settings] invalid app settings sync payload:",
        formatZodError(result.error),
      );
      return;
    }

    options.syncAppSettings(result.data);
  });

  // 快捷键录制态：renderer 设置页进入/退出录制时通知。macOS 系统菜单会先于 renderer
  // 吃掉按键，录制 menu 通道命令必须先摘掉可配置 accelerator，否则按键直接触发原命令。
  // 附带发起方 webContents id：录制中窗口销毁时 main 侧据此复位（见 index.ts）。
  ipcMain.on(PlatformChannels.SetShortcutRecordingActive, (event, payload: unknown) => {
    if (typeof payload !== "boolean") {
      options.logger.warn("[shortcuts] invalid recording-active payload:", payload);
      return;
    }
    options.setShortcutRecordingActive?.(payload, event.sender.id);
  });

  ipcMain.on(PlatformChannels.Log, (event, payload: unknown) => {
    const result = rendererLogPayloadSchema.safeParse(payload);
    if (!result.success) {
      options.logger.warn("[renderer-log] invalid payload:", formatZodError(result.error));
      return;
    }
    (
      options.logger as unknown as { fromRenderer(level: string, args: unknown[]): void }
    ).fromRenderer?.(
      result.data.level,
      decorateRequestSecurityLogArgs(result.data.args, event.sender.id),
    );
  });

  ipcMain.handle(PlatformChannels.OpenInFileManager, async (_event, rawPath: string) =>
    openPathInFileManager(rawPath, options.logger),
  );

  registerCuaPermissionIpcHandlers({
    logger: options.logger,
    currentApplicationLocale: options.currentApplicationLocale,
  });

  ipcMain.handle(PlatformChannels.CanOpenCommunity, async (_event, locale: unknown) => {
    const result = localeSchema.safeParse(locale);
    if (!result.success) {
      options.logger.warn("[community] invalid locale:", formatZodError(result.error));
      return false;
    }

    const communityUrl = await resolveCommunityUrl({
      locale: result.data,
      fetchRemoteConfig: options.fetchHelpConfig,
      logger: options.logger,
    });

    return typeof communityUrl === "string" && communityUrl.length > 0;
  });

  ipcMain.handle(
    PlatformChannels.AcknowledgePostUpdateReleaseNotes,
    async (_event, version: string) => {
      const validatedVersion = nonEmptyStringSchema.parse(version);
      await options.acknowledgePostUpdateReleaseNotes(validatedVersion);
    },
  );

  ipcMain.handle(PlatformChannels.GetUpdateState, () => options.getUpdateState());
  ipcMain.handle(PlatformChannels.OpenUpdateStatusWindow, () => {
    options.openUpdateStatusWindow();
  });
  ipcMain.handle(PlatformChannels.GetAutoUpdatePreferences, () =>
    options.getAutoUpdatePreferences(),
  );
  ipcMain.handle(
    PlatformChannels.SetAutoDownloadAndInstallUpdates,
    async (_event, enabled: unknown) => {
      if (typeof enabled !== "boolean") {
        return;
      }
      await options.setAutoDownloadAndInstallUpdates(enabled);
    },
  );
  ipcMain.handle(PlatformChannels.GetDesktopSessionActivity, () =>
    options.getDesktopSessionActivity(),
  );
  ipcMain.handle(PlatformChannels.GetDesktopZoomLevel, (event) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender);
    if (!senderWindow || senderWindow.isDestroyed()) {
      return { zoomLevel: 0 };
    }

    return {
      zoomLevel: resolveDesktopZoomLevelFromFactor(senderWindow.webContents.getZoomFactor()),
    };
  });
  ipcMain.handle(PlatformChannels.GetDesktopWindowChromeState, (event) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender);
    return resolveDesktopWindowChromeState(
      senderWindow?.isMaximized() ?? false,
      process.platform,
      undefined,
      isWindowTransforming(senderWindow),
    );
  });
  ipcMain.handle(PlatformChannels.GetInstalledEditors, (_event, filePath?: string) =>
    getInstalledEditors(typeof filePath === "string" ? filePath : undefined),
  );
  const fileApplications = createFileApplicationService({
    confirmExecutableOpen: createExecutableFileOpenConfirmer(options.currentApplicationLocale),
    getIcon: (id, path) => getAppIconDataUrl(id, path),
    logger: options.logger,
  });
  ipcMain.handle(PlatformChannels.GetFileApplications, (_event, target: FileApplicationTarget) =>
    fileApplications.getFileApplications(target),
  );
  ipcMain.handle(
    PlatformChannels.OpenFileWithApplication,
    (_event, payload: { applicationId: string; target: FileApplicationTarget }) =>
      fileApplications.openFileWithApplication(payload?.applicationId, payload?.target),
  );
  ipcMain.handle(
    PlatformChannels.GetApplicationIcon,
    (_event, request: string | ApplicationIconRequest) => getApplicationIcon(request),
  );
  ipcMain.handle(PlatformChannels.ExportLogs, () => exportLogs());
  ipcMain.handle(PlatformChannels.CaptureWindowScreenshot, async (event) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender);
    return captureWindowScreenshot(senderWindow);
  });
  ipcMain.handle(
    PlatformChannels.OpenInEditor,
    (_event, payload: { editorId: string; path: string; options?: OpenInEditorOptions }) =>
      openInEditor(payload.editorId, payload.path, payload.options),
  );

  // 标题栏原生菜单：renderer 只提供 menuId 与坐标，菜单内容与动作由 main 构建。
  ipcMain.handle(PlatformChannels.PopupAppMenu, (event, payload: unknown) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender);
    if (!senderWindow || !payload || typeof payload !== "object") {
      return;
    }
    const { menuId, position } = payload as {
      menuId?: unknown;
      position?: { x?: unknown; y?: unknown };
    };
    if (
      menuId !== "file" &&
      menuId !== "edit" &&
      menuId !== "view" &&
      menuId !== "help"
    ) {
      options.logger.warn("[title-bar-menu] invalid menu id:", menuId);
      return;
    }
    const x = Number(position?.x);
    const y = Number(position?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      return;
    }
    popupDesktopAppMenu({
      window: senderWindow,
      menuId,
      position: { x, y },
      locale: options.currentApplicationLocale(),
      shortcutBindings: options.getShortcutBindings?.(),
      disableShortcutAccelerators: options.isShortcutRecordingActive?.() ?? false,
      executeDesktopCommand: (command) =>
        options.executeDesktopCommand(command as DesktopCommandId, senderWindow),
    });
  });

  ipcMain.handle(PlatformChannels.ExecuteDesktopCommand, async (event, command: string) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender);
    const isKnownCommand = (Object.values(DesktopCommandIds) as string[]).includes(command);
    if (!isKnownCommand) {
      options.logger.warn("[desktop-command] invalid command:", command);
      return;
    }

    // 返回值直通 renderer 的 executeDesktopCommand promise（GetCuaOsSupport 依赖此行为）。
    return await options.executeDesktopCommand(command as DesktopCommandId, senderWindow);
  });

  // ---- 桌面宠物任务桥 ----
  // 运行时尚未注册（启动早期/桌宠不可用）时返回保守的关闭态，主窗口据此隐藏入口。
  ipcMain.handle(DesktopPetChannels.GetState, () => {
    return (
      getDesktopPetRuntime()?.getAvailability() ?? {
        supported: true,
        enabled: false,
        sessionDisabled: true,
      }
    );
  });

  // 任务快照/动作结果的 IPC 由桌宠运行时注册，以便校验来源必须是主应用窗口。
}
