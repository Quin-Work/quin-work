import type { BrowserWindow } from "electron";

/**
 * 辅助窗口登记表：启动器、截图选区/贴图/贴图管理、录屏悬浮条等透明/工具窗口不属于
 * 主应用窗口，不得被 primaryWindowCoordinator 当作主窗口复用，也不得参与「最后一个主窗」
 * 判断或作为对话框父窗口。
 */
const auxiliaryWindows = new WeakSet<BrowserWindow>();

export function registerAuxiliaryWindow(win: BrowserWindow): void {
  auxiliaryWindows.add(win);
}

export function isAuxiliaryWindow(win: BrowserWindow): boolean {
  return auxiliaryWindows.has(win);
}
