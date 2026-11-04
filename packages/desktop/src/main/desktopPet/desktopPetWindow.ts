import { BrowserWindow, screen } from "electron";
import { join } from "node:path";
import type { DesktopPetBounds } from "@quin/shared";
import {
  clampWindowPosition,
  resolveDefaultWindowPosition,
  resolveWindowShape,
  type Envelope,
  type PetLayout,
  type WindowRect,
} from "./desktopPetGeometry.js";
import { installDesktopPetTopmostGuard } from "./desktopPetTopmost.js";

export interface DesktopPetWindowOptions {
  preloadPath: string;
  iconPath: string;
  /** 可见主体在 240×240 素材坐标中的包络，用于默认定位。 */
  envelope: Envelope;
  /** 宠物布局（缩放、图片尺寸、透明边距、窗口尺寸），由运行时按显示器解析。 */
  layout: PetLayout;
  /** 已持久化的窗口边界（含显示器 id）；缺省时按当前主显示器落到右下角。 */
  initialBounds?: DesktopPetBounds;
  logger: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
  /** 拖拽期间返回 true：置顶守护只跳过 moveTop，不打断拖拽中的窗口位置。 */
  shouldSkipMoveTop?: () => boolean;
  /** 窗口销毁、渲染进程崩溃或加载失败时回调，供运行时清理引用。 */
  onClosed: () => void;
}

/**
 * 直接应用一组窗口裁剪矩形。
 *
 * Windows/Linux 用原生窗口 region 裁掉透明区域；macOS 不使用 setShape。
 * 平台不支持或调用失败时保留完整透明窗口作为降级，不抛错。
 */
export function applyDesktopPetWindowRegions(
  win: BrowserWindow,
  regions: readonly WindowRect[],
  logger: { warn: (...args: unknown[]) => void },
): void {
  if (process.platform === "darwin") return;
  if (typeof win.setShape !== "function") return;
  if (regions.length === 0) return;
  try {
    win.setShape(regions.map((region) => ({ ...region })));
  } catch (error) {
    logger.warn("[desktop-pet] setShape failed", error);
  }
}

/**
 * 把窗口裁剪到宠物可见包络。
 *
 * 透明窗口的大块 padding 在 DWM 合成下可能残留上一帧像素，表现为小暗块。
 * Windows/Linux 用原生窗口 region 直接去掉包络外区域；macOS 不调用 setShape。
 * 失败时仅记录日志，保留完整透明窗口作为降级。
 */
export function applyDesktopPetWindowShape(
  win: BrowserWindow,
  layout: PetLayout,
  envelope: Envelope,
  logger: { warn: (...args: unknown[]) => void },
): void {
  applyDesktopPetWindowRegions(win, resolveWindowShape(layout, envelope), logger);
}

/** 开发态走 Vite dev server，生产态加载构建后的静态页。 */
function loadPetPage(win: BrowserWindow): Promise<void> {
  const devUrl = process.env["ELECTRON_RENDERER_URL"];
  if (devUrl) return win.loadURL(`${devUrl}/desktop-pet.html`);
  // 主进程产物位于 out/main，renderer 产物位于 out/renderer，因此只需向上一级。
  return win.loadFile(join(import.meta.dirname, `../renderer/desktop-pet.html`));
}

/**
 * 创建透明、无框、置顶的桌宠窗口。
 * 初始保持隐藏，等 did-finish-load 后再 showInactive，避免白底闪烁抢焦点。
 */
export function createDesktopPetWindow(options: DesktopPetWindowOptions): BrowserWindow {
  // 持久化边界记录了上次所在显示器：优先在该显示器的工作区内定位，
  // 显示器已移除时回退主显示器，避免多屏用户每次启动都跳回主屏。
  const display =
    options.initialBounds?.displayId !== undefined
      ? screen.getAllDisplays().find((item) => item.id === options.initialBounds?.displayId) ??
        screen.getPrimaryDisplay()
      : screen.getPrimaryDisplay();
  const { layout } = options;
  const size = { width: layout.windowSize, height: layout.windowSize };
  const initial = options.initialBounds;
  const initialRect = initial
    ? { x: initial.x, y: initial.y, width: initial.width, height: initial.height }
    : null;
  // 持久化边界只沿用位置，尺寸始终以当前布局为准，避免旧版本尺寸残留；
  // 显示器分辨率 / 缩放变化后旧坐标可能落在屏幕外，创建前先按该显示器工作区钳制。
  const position = initialRect
    ? clampWindowPosition(
        { ...initialRect, ...size },
        display.workArea,
        layout,
        options.envelope,
      )
    : resolveDefaultWindowPosition(display.workArea, layout, options.envelope);
  const bounds = { ...position, ...size };

  const win = new BrowserWindow({
    ...bounds,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    closable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    show: false,
    focusable: true,
    icon: options.iconPath,
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
      devTools: false,
    },
  });

  win.setMenuBarVisibility(false);
  applyDesktopPetWindowShape(win, layout, options.envelope, options.logger);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.on("resize", () => win.webContents.invalidate());
  win.webContents.on("did-finish-load", () => {
    if (win.isDestroyed()) return;
    win.showInactive();
  });
  win.webContents.on("render-process-gone", (_event, details) => {
    options.logger.warn("[desktop-pet] renderer gone", details);
    // 渲染进程已崩溃，窗口无法恢复；destroy 会同步触发 closed，由该回调统一通知运行时。
    if (!win.isDestroyed()) win.destroy();
  });
  win.webContents.on("did-fail-load", (_event, code, description, _url, isMainFrame) => {
    // -3 是导航被主动取消（如 will-navigate 拦截、开发态刷新），不是真实失败。
    if (code === -3 || !isMainFrame) return;
    options.logger.warn("[desktop-pet] load failed", { code, description });
    // 加载失败时窗口只能显示空白；destroy 会同步触发 closed，由该回调统一通知运行时。
    if (!win.isDestroyed()) win.destroy();
  });
  // 桌宠只能由运行时主动销毁，禁止用户关闭（closable: false 的平台兜底）。
  win.on("close", (event) => event.preventDefault());
  win.on("closed", () => options.onClosed());

  // 统一置顶守护：声明最高层级 + show/focus/blur 时 moveTop + 3 秒低频重申，
  // 防止被最大化 IDE 等普通窗口或其它 topmost 窗口压住。
  // macOS 额外要求全部 Space（含全屏应用）可见，由守护内部按平台分叉。
  installDesktopPetTopmostGuard(win, {
    logger: options.logger,
    shouldSkipMoveTop: options.shouldSkipMoveTop,
    // 宠物被别的窗口抢走焦点时也要重新冒到最前；moveTop 不抢回焦点。
    reassertOnBlur: true,
  });

  loadPetPage(win).catch((error) => {
    options.logger.warn("[desktop-pet] load failed", error);
  });
  return win;
}
