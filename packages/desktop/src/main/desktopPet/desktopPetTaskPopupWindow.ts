import { BrowserWindow } from "electron";
import { join } from "node:path";
import {
  PET_POPUP_MAX_HEIGHT,
  PET_POPUP_MAX_WIDTH,
  PET_POPUP_MIN_HEIGHT,
  PET_POPUP_MIN_WIDTH,
} from "@quin/shared";
import { installDesktopPetTopmostGuard } from "./desktopPetTopmost.js";

export interface DesktopPetTaskPopupWindowOptions {
  preloadPath: string;
  /** 窗口初始边界；宽高会随气泡内容由渲染层通过 ResizeObserver 上报。 */
  position: { x: number; y: number; width: number; height: number };
  onClosed: () => void;
  /** 可选日志；异常关闭时记录原因，避免静默失败。 */
  logger?: { warn: (...args: unknown[]) => void };
}

/**
 * 创建任务气泡窗口：透明、无框、置顶，加载独立 task-popup 页面。
 *
 * 显隐由运行时控制：初始 show: false，只在气泡需要出现时调用 showInactive()，
 * 因此首次浮现不会抢走当前前台窗口焦点。
 * focusable 保持 true：气泡内含权限反馈与自定义答案输入框，
 * 用户主动点击后必须能取得键盘焦点（浮现阶段仍由 showInactive 保证不抢焦点）。
 */
export function createDesktopPetTaskPopupWindow(
  options: DesktopPetTaskPopupWindowOptions,
): BrowserWindow {
  const win = new BrowserWindow({
    ...options.position,
    minWidth: PET_POPUP_MIN_WIDTH,
    minHeight: PET_POPUP_MIN_HEIGHT,
    maxWidth: PET_POPUP_MAX_WIDTH,
    maxHeight: PET_POPUP_MAX_HEIGHT,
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
    },
  });

  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());

  // 气泡在长期隐藏期间由守护跳过重申，showInactive 出现时再立即提到最前；
  // 焦点留在用户正在操作的主窗口上（moveTop 不抢焦点）。
  installDesktopPetTopmostGuard(win, { logger: options.logger });
  win.on("closed", options.onClosed);
  // 渲染进程崩溃 / 主文档加载失败：直接销毁，closed 会把运行时引用置 null，
  // 下一次 refreshPopupVisibility 会按需重建；绝不能让异常冒泡到主进程事件循环。
  win.webContents.on("render-process-gone", (_event, details) => {
    options.logger?.warn("[desktop-pet] popup renderer gone", details);
    if (!win.isDestroyed()) win.destroy();
  });
  win.webContents.on("did-fail-load", (_event, code, description, _url, isMainFrame) => {
    // -3 是导航被主动取消，不是真实失败。
    if (code === -3 || !isMainFrame) return;
    options.logger?.warn("[desktop-pet] popup load failed", { code, description });
    if (!win.isDestroyed()) win.destroy();
  });

  const devUrl = process.env["ELECTRON_RENDERER_URL"];
  // 主进程打包产物位于 out/main，renderer 位于 out/renderer，因此只需向上一级。
  const load = devUrl
    ? win.loadURL(`${devUrl}/task-popup.html`)
    : win.loadFile(join(import.meta.dirname, "../renderer/task-popup.html"));
  // 加载失败时直接销毁：closed 会触发 onClosed，运行时不会留下不可见的孤儿窗口。
  void load.catch(() => {
    if (!win.isDestroyed()) win.destroy();
  });

  return win;
}
