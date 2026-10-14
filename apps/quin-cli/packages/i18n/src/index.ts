import type { UiLocale, SupportedLocale } from "@quin/contracts";
import { enUS } from "./locales/en-US.js";
import { zhCN } from "./locales/zh-CN.js";
import {
  DEFAULT_LOCALE,
  detectLocale,
  isSupportedLocale,
  isUiLocale,
  resolveLocale,
  SUPPORTED_LOCALES,
} from "./locale.js";
import type { QuinCopy } from "./types.js";

export {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  detectLocale,
  isSupportedLocale,
  isUiLocale,
  resolveLocale,
};
export type { LocaleDetectionInput } from "./locale.js";
export type { CliCopy, TuiCopy, UiLocale, SupportedLocale, QuinCopy } from "./types.js";

const CATALOGS: Record<SupportedLocale, QuinCopy> = {
  "en-US": enUS,
  "zh-CN": zhCN,
};

export function getQuinCopy(locale?: UiLocale | string, detected?: string | null): QuinCopy {
  return CATALOGS[resolveLocale(locale, detected)];
}
