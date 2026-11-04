import { BrowserWindow, screen } from "electron";
import { join } from "node:path";
import { PET_MENU_HEIGHT, PET_MENU_WIDTH } from "@quin/shared";
import { installDesktopPetTopmostGuard } from "./desktopPetTopmost.js";

export interface DesktopPetMenuWindowOptions {
  preloadPath: string;
  /** 创建时的临时左上角；首帧绘制完成后会立即移到工作区左侧屏幕外。 */
  position: { x: number; y: number };
  logger: { warn: (...args: unknown[]) => void };
  /** 菜单是否处于打开态；关闭态跳过置顶守护的 moveTop，避免透明窗口长期抬高 Z 序。 */
  isOpen: () => boolean;
  /** 首帧绘制完成（ready-to-show）；运行时可在此续开挂起的右键请求。 */
  onReady: () => void;
  /** 窗口失焦：运行时延迟 150ms 并核对指针位置后再决定是否关闭。 */
  onBlur: () => void;
  onClosed: () => void;
}

/** 首帧兜底：个别平台 ready-to-show 可能不触发，超时后按已绘制处理。 */
const READY_FALLBACK_MS = 800;
/** 屏幕外停靠时额外留出的水平余量，确保完全不进入任何显示器可见区。 */
const OFFSCREEN_GAP_PX = 100;

/**
 * 创建桌宠右键菜单窗口：透明、无框、置顶，加载独立 pet-menu 页面。
 *
 * 关键：窗口创建后**永不 hide**。首帧绘制完成即移到工作区左侧屏幕外，
 * 设 opacity=0 并开启鼠标穿透后 showInactive()。此后窗口一直 visible，
 * Chromium 持续合成；打开菜单只是「setBounds + opacity 1」，关闭只是
 * 「opacity 0 + 忽略鼠标」，不会再出现 show 后等待首帧的空窗期（即闪烁根因）。
 */
export function createDesktopPetMenuWindow(
  options: DesktopPetMenuWindowOptions,
): BrowserWindow {
  const win = new BrowserWindow({
    ...options.position,
    width: PET_MENU_WIDTH,
    height: PET_MENU_HEIGHT,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    show: false,
    focusable: true,
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
      spellcheck: false,
      // 窗口虽常驻 visible，但可能被系统判定为遮挡；关闭节流保证合成持续进行。
      backgroundThrottling: false,
    },
  });

  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());

  /** setOpacity 在部分平台（如 Linux）不可用，失败只记日志，不影响菜单逻辑。 */
  const safeSetOpacity = (opacity: number) => {
    try {
      win.setOpacity(opacity);
    } catch (error) {
      options.logger.warn("[desktop-pet] menu setOpacity failed", error);
    }
  };

  /** 首帧完成：移到屏幕外、透明化、忽略鼠标后 showInactive，此后不再 hide。 */
  let finalized = false;
  const finalize = () => {
    if (finalized || win.isDestroyed()) return;
    finalized = true;
    if (readyFallback !== null) {
      clearTimeout(readyFallback);
      readyFallback = null;
    }
    const workArea = screen.getPrimaryDisplay().workArea;
    try {
      win.setBounds({
        x: workArea.x - PET_MENU_WIDTH - OFFSCREEN_GAP_PX,
        y: workArea.y,
        width: PET_MENU_WIDTH,
        height: PET_MENU_HEIGHT,
      });
    } catch (error) {
      options.logger.warn("[desktop-pet] menu offscreen bounds failed", error);
    }
    safeSetOpacity(0);
    win.setIgnoreMouseEvents(true);
    win.showInactive();
    options.onReady();
  };

  win.once("ready-to-show", finalize);
  // ready-to-show 未触发时的兜底：页面加载完成后延时放行。
  let readyFallback: ReturnType<typeof setTimeout> | null = null;
  const scheduleReadyFallback = () => {
    if (finalized) return;
    if (readyFallback !== null) clearTimeout(readyFallback);
    readyFallback = setTimeout(() => {
      readyFallback = null;
      if (!finalized) {
        options.logger.warn("[desktop-pet] menu ready-to-show timeout, force ready");
        finalize();
      }
    }, READY_FALLBACK_MS);
  };

  // 失焦只通知运行时；150ms 延时与指针位置核对由运行时统一处理。
  win.on("blur", () => options.onBlur());
  win.on("closed", () => {
    if (readyFallback !== null) {
      clearTimeout(readyFallback);
      readyFallback = null;
    }
    options.onClosed();
  });
  win.webContents.on("render-process-gone", (_event, details) => {
    options.logger.warn("[desktop-pet] menu renderer gone", details);
    if (!win.isDestroyed()) win.destroy();
  });
  win.webContents.on("did-fail-load", (_event, code, description, _url, isMainFrame) => {
    // -3 是导航被主动取消，不是真实失败。
    if (code === -3 || !isMainFrame) return;
    options.logger.warn("[desktop-pet] menu load failed", { code, description });
    if (!win.isDestroyed()) win.destroy();
  });

  const devUrl = process.env["ELECTRON_RENDERER_URL"];
  // 主进程打包产物位于 out/main，renderer 位于 out/renderer，因此只需向上一级。
  const load = devUrl
    ? win.loadURL(`${devUrl}/pet-menu.html`)
    : win.loadFile(join(import.meta.dirname, "../renderer/pet-menu.html"));
  // 加载完成即启动 ready-to-show 兜底；加载失败直接销毁，closed 会通知运行时清理引用。
  void load
    .then(() => {
      if (!win.isDestroyed()) scheduleReadyFallback();
    })
    .catch(() => {
      if (!win.isDestroyed()) win.destroy();
    });

  // 置顶守护：关闭态不做 moveTop，避免透明窗口长期占最高 Z 序。
  installDesktopPetTopmostGuard(win, {
    logger: options.logger,
    shouldSkipMoveTop: () => !options.isOpen(),
  });

  return win;
}
