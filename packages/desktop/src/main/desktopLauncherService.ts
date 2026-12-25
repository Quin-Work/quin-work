/* eslint-disable max-lines -- 启动器主进程服务把窗口生命周期、热键状态机与 IPC 契约集中装配，拆开容易破坏权限边界。 */
import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  screen,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
} from "electron";
import { join } from "node:path";
import { getConversationWorkspaceDir } from "@quin/services/node";
import {
  PlatformChannels,
  resolveLauncherSettings,
  resolveLauncherShortcut,
  resolveLauncherShortcutBindings,
  resolveOcrSettings,
  resolveRecordingSettings,
  resolveScreenshotSettings,
  SCREENSHOT_FREEZE_HIDE_MS,
  type AppSettings,
  type LauncherDictationPayload,
  type LauncherHotkeyStatus,
  type LauncherListSlashCommandsPayload,
  type LauncherListSlashCommandsResult,
  type LauncherRelocatePayload,
  type LauncherRuntimeState,
  type LauncherSubmitAttachment,
  type LauncherSubmitTaskPayload,
  type LauncherSubmitTaskResult,
  type LauncherSummonPayload,
  type LauncherTranscribeVoicePayload,
  type LauncherTranscribeVoiceResult,
  type ScreenshotOcrRemoteRequest,
  type ScreenshotOcrResult,
  type ShortcutPlatform,
} from "@quin/shared";
import { createLauncherPressController } from "./launcherPressController.js";
import { toLauncherHotkeyAccelerator } from "./launcherHotkeyAccelerator.js";
import { registerAuxiliaryWindow } from "./auxiliaryWindows.js";
import {
  GlobalHotkeyArbitrator,
  createTriggerDebounce,
  type HotkeyBackend,
  type HotkeyHandlers,
} from "./launcherHotkeyArbitrator.js";

const LAUNCHER_WILL_HIDE_FALLBACK_MS = 400;
const DISPLAY_FOLLOW_INTERVAL_MS = 16;

/** process.platform → 快捷键三平台（其它 Node 平台按 linux 处理，与 detectShortcutPlatform 兜底一致）。 */
function currentShortcutPlatform(): ShortcutPlatform {
  return process.platform === "darwin" || process.platform === "win32"
    ? process.platform
    : "linux";
}

export interface DesktopLauncherLogger {
  info: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
}

/** 热键后端：Electron globalShortcut 兜底（仅单击触发，按压能力为 tap-only）。 */
export function createElectronGlobalHotkeyBackend(): HotkeyBackend {
  return {
    register: (accelerator, handlers: HotkeyHandlers) => {
      // 按住时的系统 key repeat 会反复回调；去抖只吃掉同一次按压的重复触发。
      const allowTrigger = createTriggerDebounce();
      return globalShortcut.register(accelerator, () => {
        if (!allowTrigger()) return;
        if (handlers.trigger) handlers.trigger();
        else {
          // 只提供 down/up 的调用方：用同步的 down → 异步 up 模拟单击。
          handlers.down?.();
          setTimeout(() => handlers.up?.(), 0);
        }
      });
    },
    unregister: (accelerator) => {
      if (globalShortcut.isRegistered(accelerator)) globalShortcut.unregister(accelerator);
    },
    registrationMode: () => "tap-only",
  };
}

export interface DesktopLauncherServiceOptions {
  logger: DesktopLauncherLogger;
  preloadPath: string;
  getSettings: () => Promise<AppSettings>;
  getMainWindow: () => BrowserWindow | null;
  /** 统一热键仲裁器；缺省时服务自建一个 globalShortcut 仲裁器（仅桌面进程）。 */
  getHotkeyArbitrator?: () => GlobalHotkeyArbitrator | null;
  /** 由主窗的 Host 请求桥实现：启动器提交任务。 */
  submitTask: (payload: LauncherSubmitTaskPayload) => Promise<LauncherSubmitTaskResult>;
  /** 由主窗的 Host 请求桥实现：查询当前工作区可用的斜杠命令（可选）。 */
  listSlashCommands?: (
    payload: LauncherListSlashCommandsPayload,
  ) => Promise<LauncherListSlashCommandsResult>;
  /** 由主窗的 Host 请求桥实现：听写转写（复用语音设置）。 */
  transcribeVoice: (
    payload: LauncherTranscribeVoicePayload,
  ) => Promise<LauncherTranscribeVoiceResult>;
  /** 由主窗的 Host 请求桥实现：远程 OCR（用户配置的视觉模型）。 */
  requestOcrRemote: (request: ScreenshotOcrRemoteRequest) => Promise<ScreenshotOcrResult>;
  /** 显示主窗并导航到任务。 */
  openTask: (target: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  /** 主窗聚焦时的热键转发（工作区快捷动作）。 */
  onHotkeyForwardToWork?: (type: "down" | "up") => void;
  /** 可注入的外部快捷键（测试用）。 */
  getShortcutOverride?: () => Promise<string | undefined>;
  /** 首次引导卡展示后写回设置（只展示一次）。 */
  markOnboardingSeen?: () => Promise<void>;
  /** 启动器唤起、窗口尚未显示前触发（用于预热冻结帧截图）。 */
  onPrewarmCapture?: () => void;
  /** 启动器热键真实状态变化（授权后自动恢复、冲突、未授权等），主进程可据此广播给各窗口。 */
  onHotkeyStatusChanged?: (status: LauncherHotkeyStatus) => void;
}

export interface DesktopLauncherService {
  start: () => Promise<void>;
  /** 刷新启动器热键；force=true 时忽略「同键位已注册」的幂等短路强制重注册（重新检测/授权后重试）。 */
  refreshHotkey: (options?: { force?: boolean }) => Promise<void>;
  /** 读取启动器热键的真实注册状态（含 macOS 辅助功能未授权）。 */
  getHotkeyStatus: () => LauncherHotkeyStatus;
  /** 强制重注册启动器热键并返回最新状态。 */
  retryHotkey: () => Promise<LauncherHotkeyStatus>;
  /** 当前启动器窗口（可能尚未创建或已销毁）；供截图等服务共享授权。 */
  getWindow: () => BrowserWindow | null;
  /** 唤起启动器并把一张外部附件（如独立截图「回到启动器」）回填进输入框。 */
  presentWithAttachment: (attachment: LauncherSubmitAttachment) => Promise<void>;
  dispose: () => void;
}

type LauncherPhase = "hidden" | "active" | "summoning";

export function createDesktopLauncherService(
  options: DesktopLauncherServiceOptions,
): DesktopLauncherService {
  const { logger } = options;
  let win: BrowserWindow | null = null;
  let rendererReady = false;
  let phase: LauncherPhase = "hidden";
  let summonGeneration = 0;
  let pendingSummon: LauncherSummonPayload | null = null;
  let mini = false;
  let pickerOpen = false;
  let followTimer: NodeJS.Timeout | null = null;
  let willHideTimer: NodeJS.Timeout | null = null;
  let disposed = false;
  let registeredShortcuts: string[] = [];
  let lastDisplayId: number | null = null;
  let registrar: GlobalHotkeyArbitrator | null = null;
  let dictationActive = false;
  /** 本次启动器展示期间是否隐藏了主窗口（Kimi 同款：唤起时把主窗藏起来，避免其输入框占焦点）。 */
  let hideMainWindowForLauncher = false;
  /** 截图窗口未就绪时暂存的待回填附件（渲染层上报就绪后再投递）。 */
  let pendingAttach: LauncherSubmitAttachment | null = null;
  // 每次窗口重建时带上当前主题/语言作为查询参数。
  let settingsTheme = "system";
  let settingsLocale = "zh-CN";
  /** 启动器热键真实状态：不能把「helper 已退出/未授权」吞成注册成功。 */
  let hotkeyStatus: LauncherHotkeyStatus = { state: "disabled" };

  const setHotkeyStatus = (next: LauncherHotkeyStatus): void => {
    if (JSON.stringify(hotkeyStatus) === JSON.stringify(next)) {
      hotkeyStatus = next;
      return;
    }
    hotkeyStatus = next;
    try {
      options.onHotkeyStatusChanged?.(next);
    } catch (error) {
      logger.warn("[launcher] hotkey status listener failed", error);
    }
  };

  const getArbitrator = (): GlobalHotkeyArbitrator => {
    if (registrar) return registrar;
    const shared = options.getHotkeyArbitrator?.() ?? null;
    registrar = shared ?? new GlobalHotkeyArbitrator(createElectronGlobalHotkeyBackend());
    return registrar;
  };

  const isRenderer = (event: IpcMainInvokeEvent | IpcMainEvent): boolean => {
    const sender = event.sender;
    if (!win || win.isDestroyed() || sender.isDestroyed()) return false;
    if (sender !== win.webContents) return false;
    return true;
  };

  const sendToRenderer = (channel: string, payload?: unknown): void => {
    if (!win || win.isDestroyed()) return;
    win.webContents.send(channel, payload);
  };

  const buildRuntimeState = async (): Promise<LauncherRuntimeState> => {
    const settings = await options.getSettings();
    const launcher = resolveLauncherSettings(settings);
    const screenshot = resolveScreenshotSettings(settings);
    const recording = resolveRecordingSettings(settings);
    const ocr = resolveOcrSettings(settings);
    // 从设置的已打开工作区快照推导可选项目（只取本地项目类，按出现顺序去重）。
    const projects: { path: string; name: string; workspaceIdentity?: string }[] = [];
    const seenPaths = new Set<string>();
    for (const entry of settings.lastWorkspaceSession ?? []) {
      if (entry.kind !== "local") continue;
      if ((entry.workspacePurpose ?? "project") !== "project") continue;
      if (seenPaths.has(entry.workspacePath)) continue;
      seenPaths.add(entry.workspacePath);
      projects.push({
        path: entry.workspacePath,
        name: entry.workspacePath.split(/[\\/]/).filter(Boolean).pop() ?? entry.workspacePath,
      });
    }
    const conversationWorkspacePath = getConversationWorkspaceDir();
    // 启动器默认项目规则：默认选中最近一次使用的本地工作区对应的项目；
    // 最近一次是「不在项目中工作」（或没有最近项目记录）时，默认选中「不在项目中工作」。
    const sessions = settings.lastWorkspaceSession ?? [];
    const rawActiveIndex = settings.lastActiveTabIndex ?? 0;
    const activeSession =
      sessions.length > 0
        ? sessions[Math.min(Math.max(rawActiveIndex, 0), sessions.length - 1)]
        : undefined;
    const activeIsProject =
      activeSession !== undefined &&
      activeSession.kind === "local" &&
      (activeSession.workspacePurpose ?? "project") === "project" &&
      activeSession.workspacePath !== conversationWorkspacePath;
    const defaultWorkspacePath = activeIsProject
      ? activeSession.workspacePath
      : conversationWorkspacePath;
    return {
      shortcut: resolveLauncherShortcutBindings(settings, currentShortcutPlatform())[0] ?? "",
      platform: process.platform,
      hotkeyStatus,
      launcherEnabled: launcher.enabled,
      screenshotEnabled: screenshot.enabled,
      screenshotShortcut: screenshot.shortcut,
      recordingEnabled: recording.enabled,
      recordingShortcut: recording.shortcut,
      ocrMode: ocr.mode,
      onboardingSeen: launcher.onboardingSeen,
      dragCaptureEnabled: launcher.dragCaptureEnabled,
      projects,
      conversationWorkspacePath,
      // 默认项目可能是 recently project，也可能是「不在项目中工作」的会话工作区。
      defaultWorkspacePath,
      soundEnabled: launcher.soundEnabled,
    };
  };

  const currentDisplay = () => {
    const cursor = screen.getCursorScreenPoint();
    return screen.getDisplayNearestPoint(cursor);
  };

  const computeSummonPayload = (display: Electron.Display, onboardingCard: boolean): LauncherSummonPayload => ({
    rect: {
      x: display.workArea.x - display.bounds.x,
      y: display.workArea.y - display.bounds.y,
      width: display.workArea.width,
      height: display.workArea.height,
    },
    windowSize: { width: display.bounds.width, height: display.bounds.height },
    summonGeneration,
    onboardingCard,
  });

  const ensureWindow = (): BrowserWindow => {
    if (win && !win.isDestroyed()) return win;
    const initialDisplay = currentDisplay();
    const created = new BrowserWindow({
      x: initialDisplay.bounds.x,
      y: initialDisplay.bounds.y,
      width: initialDisplay.bounds.width,
      height: initialDisplay.bounds.height,
      show: false,
      paintWhenInitiallyHidden: true,
      frame: false,
      resizable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      transparent: true,
      movable: false,
      focusable: true,
      hasShadow: false,
      backgroundColor: "#00000000",
      enableLargerThanScreen: true,
      // macOS：panel 类型才能盖在全屏应用之上并正常抢焦点（与 Kimi 一致）。
      ...(process.platform === "darwin" ? { type: "panel" as const } : {}),
      webPreferences: {
        preload: options.preloadPath,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        spellcheck: false,
        // 隐藏预热的启动器窗口不被节流，首次唤起无需再经历冷启动渲染。
        backgroundThrottling: false,
      },
    });
    registerAuxiliaryWindow(created);
    created.setMenuBarVisibility(false);
    created.setAlwaysOnTop(true, "floating");
    created.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    // 预热窗口必须保持隐藏：如果任何路径意外触发 show，隐藏态下立即重新隐藏，避免透明全屏窗口拦截桌面点击。
    created.on("show", () => {
      if (phase === "hidden") {
        logger.warn("[launcher] unexpected show while hidden; hiding again");
        created.hide();
      }
    });
    created.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    created.webContents.on("will-navigate", (event) => event.preventDefault());
    created.on("blur", () => {
      // 失焦收起：延后一拍再判断，避免文件选择器/刚显示时误关。
      setTimeout(() => {
        if (!win || win.isDestroyed()) return;
        if (phase === "active" && !mini && !pickerOpen && !win.isFocused()) {
          dismissFromHotkey();
        }
      }, 0);
    });
    created.on("closed", () => {
      stopFollow();
      win = null;
      rendererReady = false;
      phase = "hidden";
    });
    created.webContents.on("render-process-gone", () => {
      logger.warn("[launcher] renderer gone, destroy window");
      if (!created.isDestroyed()) created.destroy();
    });
    created.webContents.on("did-fail-load", (_e, code, description, _url, isMainFrame) => {
      if (code === -3 || !isMainFrame) return;
      logger.warn("[launcher] page failed to load", { code, description });
      if (!created.isDestroyed()) created.destroy();
    });
    const devUrl = process.env["ELECTRON_RENDERER_URL"];
    const load = devUrl
      ? created.loadURL(
          `${devUrl}/launcher.html?theme=${encodeURIComponent(settingsTheme)}&locale=${encodeURIComponent(settingsLocale)}&rendererGeneration=0`,
        )
      : created.loadFile(join(import.meta.dirname, "../renderer/launcher.html"), {
          query: { theme: settingsTheme, locale: settingsLocale, rendererGeneration: "0" },
        });
    void load
      .then(() => {
        if (!created.isDestroyed() && phase === "hidden" && created.isVisible()) {
          created.hide();
        }
      })
      .catch(() => {
        if (!created.isDestroyed()) created.destroy();
      });
    win = created;
    return created;
  };

  const stopFollow = () => {
    if (followTimer) {
      clearInterval(followTimer);
      followTimer = null;
    }
    lastDisplayId = null;
  };

  const startFollow = () => {
    stopFollow();
    const activeDisplay = currentDisplay();
    lastDisplayId = activeDisplay.id;
    followTimer = setInterval(() => {
      if (!win || win.isDestroyed() || phase === "hidden") {
        stopFollow();
        return;
      }
      const display = currentDisplay();
      if (display.id === lastDisplayId) return;
      lastDisplayId = display.id;
      const bounds = display.bounds;
      win.setBounds(bounds);
      const relocate: LauncherRelocatePayload = {
        rect: {
          x: display.workArea.x - bounds.x,
          y: display.workArea.y - bounds.y,
          width: display.workArea.width,
          height: display.workArea.height,
        },
        windowSize: { width: bounds.width, height: bounds.height },
      };
      sendToRenderer(PlatformChannels.LauncherRelocate, relocate);
    }, DISPLAY_FOLLOW_INTERVAL_MS);
    if (typeof followTimer === "object" && "unref" in followTimer) {
      followTimer.unref();
    }
  };

  const summon = () => {
    if (disposed) return;
    if (willHideTimer) {
      clearTimeout(willHideTimer);
      willHideTimer = null;
    }
    const display = currentDisplay();
    const w = ensureWindow();
    if (phase === "hidden" && !w.isVisible()) {
      try {
        options.onPrewarmCapture?.();
      } catch {
        // 预热失败不影响唤起。
      }
    }
    const bounds = display.bounds;
    // 与 Kimi 的 summon 一致：唤起前隐藏主窗口，避免主窗口里的输入框（含插件面板）
    // 在启动器显示后仍持有焦点；收起动画结束时再恢复显示（不抢焦点）。
    const mainWindow = options.getMainWindow();
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible()) {
      mainWindow.hide();
      hideMainWindowForLauncher = true;
    }
    if (process.platform === "darwin") {
      app.focus({ steal: true });
    }
    w.setBounds(bounds);
    phase = "summoning";
    summonGeneration += 1;
    const onboardingCard = !(lastRuntimeState?.onboardingSeen ?? true);
    const payload = computeSummonPayload(display, onboardingCard);
    pendingSummon = payload;
    startFollow();
    // 与 Kimi 的 present() 对齐：show() → moveTop() → focus()；渲染层收到 summon 后
    // 等 document.hasFocus() 再聚焦输入框。
    if (!w.isVisible()) {
      w.show();
    }
    w.moveTop();
    w.focus();
    sendToRenderer(PlatformChannels.LauncherSummon, payload);
    if (rendererReady) pendingSummon = null;
    phase = "active";
    pickerOpen = false;
    mini = false;
  };

  const hideWindow = (): void => {
    if (willHideTimer) {
      clearTimeout(willHideTimer);
      willHideTimer = null;
    }
    stopFollow();
    phase = "hidden";
    mini = false;
    pendingSummon = null;
    dictationActive = false;
    if (win && !win.isDestroyed()) {
      win.hide();
    }
    if (hideMainWindowForLauncher) {
      hideMainWindowForLauncher = false;
      const mainWindow = options.getMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.showInactive();
      }
    }
  };

  const dismissViaRenderer = (): void => {
    if (phase === "hidden" || disposed) return;
    summonGeneration += 1;
    const generation = summonGeneration;
    phase = "hidden";
    stopFollow();
    mini = false;
    sendToRenderer(PlatformChannels.LauncherWillHide, { generation });
    // 渲染层没在时限内调 LauncherHide 时由主进程兜底隐藏，防止残留透明置顶窗口。
    if (willHideTimer) clearTimeout(willHideTimer);
    willHideTimer = setTimeout(() => {
      willHideTimer = null;
      if (win && !win.isDestroyed() && rendererReady) {
        // 只有仍处于等待隐藏状态才兜底（再次 summon 已把 phase 改为 active）。
        if (phase === "hidden") win.hide();
      } else if (!win || win.isDestroyed()) {
        // 窗口尚未创建或已销毁，无需兜底。
      }
    }, LAUNCHER_WILL_HIDE_FALLBACK_MS);
    if (typeof willHideTimer === "object" && "unref" in willHideTimer) willHideTimer.unref();
  };

  const dismissFromHotkey = (): void => {
    if (pickerOpen) return;
    if (phase === "active") dismissViaRenderer();
  };

  const pressController = createLauncherPressController({
    isPresenting: () => phase === "active",
    isMainWindowFocusedAndUnobscured: () => {
      const main = options.getMainWindow();
      // 只有主窗「聚焦、可见、未最小化」时，右 Alt 才属于主窗的按住语音输入；
      // 主窗隐藏或最小化到托盘时一律走启动器唤起。
      return Boolean(
        main &&
          !main.isDestroyed() &&
          main.isVisible() &&
          !main.isMinimized() &&
          main.isFocused(),
      );
    },
    forwardHotkeyToWork: (type) => {
      options.onHotkeyForwardToWork?.(type);
    },
    summon,
    dismissFromHotkey,
    startDictation: () => {
      dictationActive = true;
      sendToRenderer(PlatformChannels.LauncherDictation, {
        active: true,
      } satisfies LauncherDictationPayload);
    },
    stopDictation: () => {
      dictationActive = false;
      sendToRenderer(PlatformChannels.LauncherDictation, {
        active: false,
      } satisfies LauncherDictationPayload);
    },
    restoreComposerIfMini: () => {
      if (!mini) return false;
      mini = false;
      sendToRenderer(PlatformChannels.LauncherResummon);
      return true;
    },
    isPickerOpen: () => pickerOpen,
    setTimer: (callback, ms) => setTimeout(callback, ms),
    clearTimer: (handle) => clearTimeout(handle as NodeJS.Timeout),
  });

  let lastRuntimeState: LauncherRuntimeState | null = null;

  const refreshHotkey = async (refreshOptions?: { force?: boolean }): Promise<void> => {
    const settings = await options.getSettings();
    settingsTheme = "system";
    settingsLocale = settings.locale || settingsLocale;
    const launcher = resolveLauncherSettings(settings);
    const shortcutOverride = options.getShortcutOverride
      ? await options.getShortcutOverride()
      : undefined;
    const desiredBindings: readonly string[] =
      shortcutOverride !== undefined
        ? shortcutOverride.trim().length === 0
          ? []
          : [shortcutOverride.trim()]
        : resolveLauncherShortcutBindings(settings, currentShortcutPlatform());
    const arbitrator = getArbitrator();
    const ownerId = "launcher";
    const releaseRegistered = (): void => {
      for (const accelerator of registeredShortcuts) {
        arbitrator.unregister(ownerId, accelerator);
      }
      registeredShortcuts = [];
    };
    if (refreshOptions?.force && registeredShortcuts.length > 0) {
      // 「重新检测 / 授权后重试」：先放开旧的再重注册，不能走下面的幂等短路。
      releaseRegistered();
      pressController.cancelPress();
    }
    if (!launcher.enabled || desiredBindings.length === 0) {
      if (registeredShortcuts.length > 0) {
        releaseRegistered();
        pressController.cancelPress();
      }
      setHotkeyStatus({ state: "disabled" });
      lastRuntimeState = await buildRuntimeState();
      return;
    }
    const accelerators: string[] = [];
    for (const binding of desiredBindings) {
      const accelerator = toLauncherHotkeyAccelerator(binding);
      if (accelerator !== null && !accelerators.includes(accelerator)) {
        accelerators.push(accelerator);
      }
    }
    if (accelerators.length === 0) {
      // 绑定串全部无法映射为可注册加速键：如实上报不可用。
      releaseRegistered();
      pressController.cancelPress();
      setHotkeyStatus({
        state: "unavailable",
        accelerator: desiredBindings[0] ?? "",
        reason: "invalid",
      });
      lastRuntimeState = await buildRuntimeState();
      return;
    }
    const sameSet =
      registeredShortcuts.length === accelerators.length &&
      registeredShortcuts.every((accelerator) => accelerators.includes(accelerator));
    if (!sameSet && registeredShortcuts.length > 0) {
      releaseRegistered();
      pressController.cancelPress();
    }
    if (sameSet) {
      lastRuntimeState = await buildRuntimeState();
      return;
    }
    let firstFailure: { accelerator: string; reason: "invalid" | "conflict" | "unavailable" } | null =
      null;
    /** 本次注册的按压能力（hold = helper 两相；tap-only = globalShortcut 仅单击）。 */
    let pressMode: "hold" | "tap-only" | undefined;
    for (const accelerator of accelerators) {
      const result = arbitrator.register(ownerId, accelerator, {
        down: () => pressController.press(),
        up: () => pressController.release(),
        trigger: () => {
          pressController.press();
          setTimeout(() => pressController.release(), 0);
        },
        // helper 的失败（如 macOS 辅助功能未授权）发生在 register 返回之后：如实更新状态。
        onStatusChange: (status) => {
          if (status.state === "registered") {
            if (pressMode === undefined && status.mode !== undefined) pressMode = status.mode;
            if (!registeredShortcuts.includes(accelerator)) return;
            setHotkeyStatus({
              state: "registered",
              accelerator: desiredBindings[0] ?? accelerator,
              ...(status.mode !== undefined ? { mode: status.mode } : {}),
            });
            return;
          }
          if (!registeredShortcuts.includes(accelerator)) return;
          setHotkeyStatus({
            state: "unavailable",
            accelerator: desiredBindings[0] ?? accelerator,
            reason: status.reason,
          });
        },
      });
      if (result.ok) {
        registeredShortcuts.push(accelerator);
        if (pressMode === undefined && result.mode !== undefined) pressMode = result.mode;
      } else if (firstFailure === null) {
        firstFailure = { accelerator: result.accelerator, reason: result.reason };
      }
    }
    if (firstFailure !== null) {
      logger.warn("[launcher] hotkey registration failed", firstFailure);
      setHotkeyStatus({
        state: "unavailable",
        accelerator: desiredBindings[0] ?? firstFailure.accelerator,
        reason: firstFailure.reason,
      });
    } else {
      setHotkeyStatus({
        state: "registered",
        accelerator: desiredBindings[0] ?? accelerators[0] ?? "",
        ...(pressMode !== undefined ? { mode: pressMode } : {}),
      });
    }
    lastRuntimeState = await buildRuntimeState();
  };

  const registerIpc = (): void => {
    ipcMain.handle(PlatformChannels.LauncherRendererReady, (event) => {
      if (!isRenderer(event)) return;
      rendererReady = true;
      if (pendingSummon && win && !win.isDestroyed()) {
        sendToRenderer(PlatformChannels.LauncherSummon, pendingSummon);
        pendingSummon = null;
      }
      if (pendingAttach && win && !win.isDestroyed()) {
        const attachment = pendingAttach;
        pendingAttach = null;
        sendToRenderer(PlatformChannels.LauncherAttach, { attachment });
      }
      // 长按可能发生在首帧加载完成前：渲染层就绪后补发仍在进行的听写状态。
      if (dictationActive) {
        sendToRenderer(PlatformChannels.LauncherDictation, {
          active: true,
        } satisfies LauncherDictationPayload);
      }
    });
    ipcMain.handle(PlatformChannels.LauncherHide, (event, _generation: unknown) => {
      if (!isRenderer(event)) return;
      // 渲染层的退出动画已播完（热键收起、Esc、mini 自动收起都走这里）；主进程负责真正隐藏窗口。
      if (phase !== "hidden") hideWindow();
      else if (win && !win.isDestroyed()) win.hide();
    });
    ipcMain.handle(PlatformChannels.LauncherRelocateReady, (event) => {
      if (!isRenderer(event)) return;
    });
    ipcMain.handle(PlatformChannels.LauncherGetState, async (event) => {
      if (!isRenderer(event)) {
        return buildRuntimeState();
      }
      const state = await buildRuntimeState();
      lastRuntimeState = state;
      return state;
    });
    ipcMain.handle(
      PlatformChannels.LauncherSubmitTask,
      async (event, payload: LauncherSubmitTaskPayload): Promise<LauncherSubmitTaskResult> => {
        if (!isRenderer(event)) {
          return { requestId: String(payload?.requestId ?? ""), ok: false, error: "unauthorized" };
        }
        const requestId = String(payload?.requestId ?? "");
        try {
          const result = await options.submitTask(payload);
          if (result.ok && result.taskId && result.workspacePath) {
            // 显示并聚焦主窗 + 导航到任务；导航失败不抹掉已创建的任务，回执保留 taskId。
            const nav = await options.openTask({
              workspacePath: result.workspacePath,
              workspaceIdentity: result.workspaceIdentity,
              taskId: result.taskId,
            });
            if (!nav.ok) {
              logger.warn("[launcher] task created but navigation failed", nav.error);
            }
          }
          return result;
        } catch (error) {
          return {
            requestId,
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      },
    );
    ipcMain.handle(
      PlatformChannels.LauncherTranscribeVoice,
      async (event, payload: LauncherTranscribeVoicePayload): Promise<LauncherTranscribeVoiceResult> => {
        if (!isRenderer(event)) {
          return { requestId: String(payload?.requestId ?? ""), ok: false, error: "unauthorized" };
        }
        try {
          return await options.transcribeVoice(payload);
        } catch (error) {
          return {
            requestId: String(payload?.requestId ?? ""),
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      },
    );
    ipcMain.handle(
      PlatformChannels.LauncherListSlashCommands,
      async (
        event,
        payload: LauncherListSlashCommandsPayload,
      ): Promise<LauncherListSlashCommandsResult> => {
        const requestId = String(payload?.requestId ?? "");
        if (!isRenderer(event)) return { requestId, ok: false, error: "unauthorized" };
        try {
          if (!options.listSlashCommands) return { requestId, ok: true, commands: [] };
          return await options.listSlashCommands(payload);
        } catch (error) {
          return {
            requestId,
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      },
    );
    ipcMain.handle(
      PlatformChannels.LauncherOpenTask,
      async (event, target: { workspacePath: string; workspaceIdentity?: string; taskId: string }) => {
        if (!isRenderer(event)) return { ok: false, error: "unauthorized" };
        try {
          return await options.openTask(target);
        } catch (error) {
          return { ok: false, error: error instanceof Error ? error.message : String(error) };
        }
      },
    );
    ipcMain.handle(PlatformChannels.LauncherOnboardingSeen, async (event) => {
      if (!isRenderer(event)) return;
      if (lastRuntimeState) lastRuntimeState = { ...lastRuntimeState, onboardingSeen: true };
      try {
        await options.markOnboardingSeen?.();
      } catch (error) {
        logger.warn("[launcher] mark onboarding seen failed", error);
      }
    });
  };

  return {
    async start() {
      registerIpc();
      await refreshHotkey();
      // 预热启动器窗口（隐藏加载），避免首次按右 Alt 时才创建窗口/加载渲染层导致明显延迟。
      try {
        ensureWindow();
      } catch (error) {
        logger.warn("[launcher] prewarm window failed", error);
      }
    },
    refreshHotkey,
    getHotkeyStatus: () => hotkeyStatus,
    async retryHotkey() {
      await refreshHotkey({ force: true });
      return hotkeyStatus;
    },
    getWindow: () => (win && !win.isDestroyed() ? win : null),
    presentWithAttachment(attachment) {
      pendingAttach = attachment;
      summon();
      if (rendererReady && win && !win.isDestroyed()) {
        const payload = pendingAttach;
        pendingAttach = null;
        if (payload) sendToRenderer(PlatformChannels.LauncherAttach, { attachment: payload });
      }
      return Promise.resolve();
    },
    dispose() {
      disposed = true;
      pressController.dispose();
      if (willHideTimer) clearTimeout(willHideTimer);
      willHideTimer = null;
      stopFollow();
      for (const accelerator of registeredShortcuts) {
        getArbitrator().unregister("launcher", accelerator);
      }
      registeredShortcuts = [];
      ipcMain.removeHandler(PlatformChannels.LauncherRendererReady);
      ipcMain.removeHandler(PlatformChannels.LauncherHide);
      ipcMain.removeHandler(PlatformChannels.LauncherRelocateReady);
      ipcMain.removeHandler(PlatformChannels.LauncherGetState);
      ipcMain.removeHandler(PlatformChannels.LauncherSubmitTask);
      ipcMain.removeHandler(PlatformChannels.LauncherListSlashCommands);
      ipcMain.removeHandler(PlatformChannels.LauncherTranscribeVoice);
      ipcMain.removeHandler(PlatformChannels.LauncherOpenTask);
      ipcMain.removeHandler(PlatformChannels.LauncherOnboardingSeen);
      if (win && !win.isDestroyed()) win.destroy();
      win = null;
    },
  };
}

/** 把新设置同步到已运行的启动器服务（设置页改键/开关后调用）。 */
export async function syncLauncherServiceSettings(
  service: Pick<DesktopLauncherService, "refreshHotkey"> | null,
): Promise<void> {
  if (!service) return;
  try {
    await service.refreshHotkey();
  } catch {
    // 设置刷新失败不阻塞设置页保存；下次启动/下次修改会重试。
  }
}

export { resolveLauncherShortcut, SCREENSHOT_FREEZE_HIDE_MS };
