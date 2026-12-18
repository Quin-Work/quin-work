import type { Locale } from "@quin/shared";
import { DEFAULT_LOCALE, isSupportedLocale, resolveLocaleFromLanguageTag } from "@quin/shared";
import { createStandaloneTranslator, type StandaloneTranslate } from "@quin/ui";

/** 读取本独立窗口的语言：URL query 的 locale 优先，其次系统语言，最后默认语言。 */
export function readPageLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  const fromQuery = new URLSearchParams(window.location.search).get("locale");
  if (fromQuery && isSupportedLocale(fromQuery)) return fromQuery;
  return resolveLocaleFromLanguageTag(typeof navigator !== "undefined" ? navigator.language : "");
}

export function createPageTranslator(): StandaloneTranslate {
  return createStandaloneTranslator(readPageLocale());
}

/** 独立窗口没有主应用的主题服务：按系统深浅色偏好切换根节点 class，并跟随系统变化。 */
export function applyPageTheme(): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => undefined;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    document.documentElement.classList.toggle("dark", media.matches);
  };
  apply();
  media.addEventListener("change", apply);
  return () => media.removeEventListener("change", apply);
}

export function pageId(prefix: string): string {
  const random =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}
