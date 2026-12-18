import { DEFAULT_LOCALE, type Locale } from "./protocol.js";

/**
 * 系统语言 → 受支持语言的**唯一解析入口**（PRD-Quin-Work.md FR-9.13，P0）。
 *
 * 之前这段判断在四处各写了一遍：`IntlProvider`、`ErrorBoundary`、桌面主进程的
 * `resolveSystemApplicationLocale`、渲染进程的 `desktopPlatform`——四处都是
 * `tag.startsWith("zh") ? "zh-CN" : "en-US"`。复制粘贴的判断不会立刻出问题，
 * 但「语言标签怎么归一化」一旦要改（比如将来支持 zh-Hant 或 ja-JP），
 * 漏改一处的表现是**同一个系统在窗口和菜单里显示不同语言**，而这类问题只在特定机器上复现。
 *
 * 规则（与既有行为一致，只是收敛到一处）：
 * - `zh*` → `zh-CN`：`zh`、`zh-CN`、`zh-Hans`、`zh-TW` 都落到唯一可用的中文目录。
 *   繁体机器拿到简体目录不是理想结果，但比回落到英文好；将来加了 `zh-Hant` 目录，
 *   要改的也只有这一处。
 * - **其它一切**（空值、`C`/`POSIX`、未支持的语言）→ `DEFAULT_LOCALE`，即 `en-US`
 *   ——这正是 FR-9.13 的「无法判断时 en-US」。
 */

/** 受支持的语言；新增语言时这里与各端 catalog 一起改。 */
export const SUPPORTED_LOCALES: readonly Locale[] = [
  "zh-CN",
  "en-US",
  "ja-JP",
  "ru-RU",
  "ko-KR",
  // 2.9.0：新增 5 种语言。默认语言（DEFAULT_LOCALE）保持 en-US，中文用户行为不变。
  "es-ES",
  "pt-BR",
  "id-ID",
  "hi-IN",
  "tr-TR",
];

export function isSupportedLocale(value: unknown): value is Locale {
  return typeof value === "string" && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/**
 * 各语言的本名，用于语言选择 UI；不进 i18n 文案表，任何界面语言下都显示本名。
 * 新增语言时与 `SUPPORTED_LOCALES` 一起补，否则 i18n 门禁与下拉会漏项。
 */
export const LOCALE_NATIVE_NAMES: Record<Locale, string> = {
  "zh-CN": "简体中文",
  "en-US": "English",
  "ja-JP": "日本語",
  "ko-KR": "한국어",
  "es-ES": "Español",
  "pt-BR": "Português (Brasil)",
  "ru-RU": "Русский",
  "id-ID": "Bahasa Indonesia",
  "hi-IN": "हिन्दी",
  "tr-TR": "Türkçe",
};

/**
 * 只支持中英两种的外部集成（第三方 webview、模板选择器等）用这个归一：
 * 中文保留 zh-CN，其余（含尚未翻译的 ja-JP/ru-RU/ko-KR）一律按 en-US。
 */
export function resolveBilingualLocale(locale: Locale): "zh-CN" | "en-US" {
  return locale === "zh-CN" ? "zh-CN" : "en-US";
}

export function resolveLocaleFromLanguageTag(tag: string | null | undefined): Locale {
  const normalized = tag?.trim().toLowerCase();
  if (!normalized) return DEFAULT_LOCALE;
  // 语言标签可能带地区与书写系统（zh-Hans-CN、zh_TW、en-US-POSIX），统一按主语言判断。
  const primary = normalized.split(/[-_;]/u)[0] ?? "";
  if (primary === "zh") return "zh-CN";
  if (primary === "ja") return "ja-JP";
  if (primary === "ru") return "ru-RU";
  if (primary === "ko") return "ko-KR";
  if (primary === "es") return "es-ES";
  // 葡萄牙语只提供巴西变体；pt-PT 也落到这里，比回落到英文更接近用户预期。
  if (primary === "pt") return "pt-BR";
  // 印尼语的旧 ISO 639 代码是 in，部分系统仍会给出 in-ID / in。
  if (primary === "id" || primary === "in") return "id-ID";
  if (primary === "hi") return "hi-IN";
  if (primary === "tr") return "tr-TR";
  return DEFAULT_LOCALE;
}

/**
 * 按优先级取**第一个非空**候选标签。
 *
 * 存在的理由：`document.documentElement.lang` 在没设置时是**空字符串**而不是 undefined，
 * 于是 `lang ?? navigator.language` 这类写法会停在一个空值上，把系统语言彻底丢掉
 * （Web 登录页曾因此在任何机器上都显示英文）。空字符串、纯空白、以及 `"C"/"POSIX"`
 * 这类非语言值都当「没有候选」跳过。
 */
export function resolveLocaleFromLanguageTags(
  candidates: readonly (string | null | undefined)[],
): Locale {
  for (const candidate of candidates) {
    const normalized = candidate?.trim();
    if (!normalized) continue;
    if (NON_LANGUAGE_TAGS.has(normalized.toLowerCase())) continue;
    return resolveLocaleFromLanguageTag(normalized);
  }
  return DEFAULT_LOCALE;
}

/** 不是语言标签的取值；CLI 侧的环境变量解析里有同一份判断（`locale.ts` 的 NON_LANGUAGE_LOCALES）。 */
const NON_LANGUAGE_TAGS = new Set(["c", "posix"]);

/**
 * 文字方向（PRD-Quin-Work.md FR-9.5）。
 *
 * RTL 是**布局问题不是翻译问题**：光有 `ar-SA` 的文案，界面仍然是从左往右排的。
 * 所以方向要有一个明确的类型与唯一的推导入口，而不是散在组件里判断语言前缀。
 *
 * 首批 RTL 语言是 `ar-SA` 与 `he-IL`（FR-9.4 新增 locale 的一部分）；
 * 目录还没落地之前这个函数已经可用——`dir` 的正确值不依赖 catalog 是否存在。
 */
export type TextDirection = "ltr" | "rtl";

const RTL_PRIMARY_LANGUAGES = new Set(["ar", "fa", "he", "ur"]);

export function textDirectionForLanguageTag(tag: string | null | undefined): TextDirection {
  const normalized = tag?.trim().toLowerCase();
  if (!normalized) return "ltr";
  const primary = normalized.split(/[-_;]/u)[0] ?? "";
  return RTL_PRIMARY_LANGUAGES.has(primary) ? "rtl" : "ltr";
}

export function textDirectionForLocale(locale: Locale): TextDirection {
  return textDirectionForLanguageTag(locale);
}
