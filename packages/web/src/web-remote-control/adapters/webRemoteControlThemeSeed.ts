// 上游 a4b44451 packages/web/src/web-remote-control/adapters/webRemoteControlThemeSeed.ts
import { isWebRemoteControlThemeSeed, type WebRemoteControlThemeSeed } from "@quin/shared";

export const WEB_REMOTE_CONTROL_DEFAULT_THEME: WebRemoteControlThemeSeed = "zai-dark";

/**
 * Quin 适配：主题偏好键沿用 `quin-theme`（上游用的是自家产品前缀的键名）。
 * 与既有扁平实现 `packages/web/src/webRemoteControlThemeSeed.ts` 及 `@quin/ui` 的
 * `useTheme.ts`（STORAGE_KEY）保持一致，否则手机远控会写进一个没人读的键。
 */
const WEB_REMOTE_CONTROL_THEME_STORAGE_KEY = "quin-theme";

function normalizeWebRemoteControlThemeSeed(
  theme: WebRemoteControlThemeSeed,
): WebRemoteControlThemeSeed {
  if (theme === "dark") return "zai-dark";
  if (theme === "light") return "zai-light";
  return theme;
}

export function resolveWebRemoteControlInitialTheme({
  storedTheme,
  qrTheme,
  defaultTheme = WEB_REMOTE_CONTROL_DEFAULT_THEME,
}: {
  storedTheme?: string | null;
  qrTheme?: string | null;
  defaultTheme?: WebRemoteControlThemeSeed;
}): WebRemoteControlThemeSeed {
  if (isWebRemoteControlThemeSeed(storedTheme)) {
    return normalizeWebRemoteControlThemeSeed(storedTheme);
  }

  if (isWebRemoteControlThemeSeed(qrTheme)) {
    return normalizeWebRemoteControlThemeSeed(qrTheme);
  }

  return normalizeWebRemoteControlThemeSeed(defaultTheme);
}

export function seedWebRemoteControlThemePreference(qrTheme?: string | null): void {
  if (typeof localStorage === "undefined") {
    return;
  }

  const storedTheme = localStorage.getItem(WEB_REMOTE_CONTROL_THEME_STORAGE_KEY);
  const resolvedTheme = resolveWebRemoteControlInitialTheme({ storedTheme, qrTheme });
  if (!storedTheme && isWebRemoteControlThemeSeed(qrTheme)) {
    // Bugfix: 手机远控首次打开原来只用 Web 默认主题，无法继承扫码时桌面端主题。
    // 这里只在手机本地还没有主题偏好时写入一次，后续手机改主题不会反向影响桌面端。
    localStorage.setItem(WEB_REMOTE_CONTROL_THEME_STORAGE_KEY, resolvedTheme);
  }
}
