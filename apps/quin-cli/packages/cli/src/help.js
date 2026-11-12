import { getQuinCopy } from "@quin/i18n";
export function formatCliHelp(version, locale, detectedLocale) {
    return getQuinCopy(locale, detectedLocale).cli.help(version);
}
