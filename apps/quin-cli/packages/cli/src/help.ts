import { getQuinCopy, type SupportedLocale, type UiLocale } from "@quin/i18n";

export function formatCliHelp(
  version: string,
  locale?: UiLocale,
  detectedLocale?: SupportedLocale,
): string {
  return getQuinCopy(locale, detectedLocale).cli.help(version);
}
