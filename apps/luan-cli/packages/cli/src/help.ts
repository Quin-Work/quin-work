import { getLuanCopy, type SupportedLocale, type UiLocale } from "@luan/i18n";

export function formatCliHelp(
  version: string,
  locale?: UiLocale,
  detectedLocale?: SupportedLocale,
): string {
  return getLuanCopy(locale, detectedLocale).cli.help(version);
}
