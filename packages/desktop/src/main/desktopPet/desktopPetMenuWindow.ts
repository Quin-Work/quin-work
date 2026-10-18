import { BrowserWindow } from "electron";
import { join } from "node:path";
import { PET_MENU_HEIGHT, PET_MENU_WIDTH } from "@quin/shared";

export interface DesktopPetMenuWindowOptions {
  preloadPath: string;
  /** 所属宠物窗口；保留给后续任务做多显示器定位与生命周期联动。 */
  parent: BrowserWindow;
  /** 菜单窗口左上角屏幕坐标（由运行时按宠物可见区域计算）。 */
  position: { x: number; y: number };
  onClosed: () => void;
  /** 可选日志；异常关闭时记录原因，避免静默失败。 */
  logger?: { warn: (...args: unknown[]) => void };
}

/**
 * 创建桌宠右键菜单窗口：透明、无框、置顶，加载独立 pet-menu 页面。
 * 菜单只承载四项操作，尺寸固定，不进入任务栏。
 */
export function createDesktopPetMenuWindow(
  options: DesktopPetMenuWindowOptions,
): BrowserWindow {
  const win = new BrowserWindow({
    width: PET_MENU_WIDTH,
    height: PET_MENU_HEIGHT,
    x: options.position.x,
    y: options.position.y,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    show: false,
    webPreferences: {
      preload: options.preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: false,
    },
  });

  win.setMenuBarVisibility(false);
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());

  // 点击菜单项时窗口会先失焦；延迟关闭给点击事件留出派发时间。
  win.on("blur", () => {
    setTimeout(() => {
      if (!win.isDestroyed()) win.close();
    }, 150);
  });
  win.on("closed", options.onClosed);
  // 渲染进程崩溃 / 主文档加载失败：销毁窗口并触发 closed，
  // 运行时会把菜单引用置 null 并重算气泡显隐，不会留下不可见孤儿窗口。
  win.webContents.on("render-process-gone", (_event, details) => {
    options.logger?.warn("[desktop-pet] menu renderer gone", details);
    if (!win.isDestroyed()) win.destroy();
  });
  win.webContents.on("did-fail-load", (_event, code, description, _url, isMainFrame) => {
    // -3 是导航被主动取消，不是真实失败。
    if (code === -3 || !isMainFrame) return;
    options.logger?.warn("[desktop-pet] menu load failed", { code, description });
    if (!win.isDestroyed()) win.destroy();
  });

  const devUrl = process.env["ELECTRON_RENDERER_URL"];
  const load = devUrl
    ? win.loadURL(`${devUrl}/pet-menu.html`)
    : win.loadFile(join(import.meta.dirname, "../renderer/pet-menu.html"));
  // 等页面加载完再显示，避免透明窗口先闪一块白底；show() 同时让菜单取得焦点，
  // 退出焦点、Esc 关闭以及 blur 关闭都依赖它。
  void load
    .then(() => {
      if (!win.isDestroyed()) win.show();
    })
    .catch(() => {
      // 加载失败时直接销毁：closed 会触发 onClosed，不会留下不可见的孤儿菜单。
      if (!win.isDestroyed()) win.destroy();
    });

  return win;
}
