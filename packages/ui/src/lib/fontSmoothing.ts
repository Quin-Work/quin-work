import { readSafeLocalStorage, writeSafeLocalStorage } from "@/lib/browserEnvironment.js";

/**
 * 本机 macOS 的灰度字体平滑偏好（设置页「外观」）。
 *
 * 这是渲染层的纯展示偏好：存储在本机 localStorage，不写设置文件、不参与远端同步。
 */
export const FONT_SMOOTHING_STORAGE_KEY = "quin-macos-font-smoothing";

/**
 * 缺省关闭：灰度平滑会整体改变 macOS 上已有的字形粗细，
 * 这类全局观感变化必须是用户主动开启的结果，升级后不应默认生效。
 */
export function loadFontSmoothingEnabled(): boolean {
  return readSafeLocalStorage(FONT_SMOOTHING_STORAGE_KEY) === "true";
}

export function persistFontSmoothingEnabled(enabled: boolean): void {
  writeSafeLocalStorage(FONT_SMOOTHING_STORAGE_KEY, String(enabled));
}

/**
 * 只写根节点的展示标记：对应 CSS 规则挂在 `:root.platform-mac-desktop` 下，
 * 所以 Web 与远控（没有该根类）即使读到开启状态也不会改变字体渲染。
 */
export function applyFontSmoothing(enabled: boolean): void {
  if (typeof document === "undefined") return;
  document.documentElement?.classList?.toggle("font-smoothing-enabled", enabled);
}
