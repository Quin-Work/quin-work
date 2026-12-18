import { useCallback } from "react";
import type { Locale } from "@quin/shared";
import { TID_LOCALE_TOGGLE } from "@quin/shared";
import { useQuinIntl } from "./IntlProvider.js";

const LOCALE_CYCLE: Locale[] = [
  "zh-CN",
  "en-US",
  "ja-JP",
  "ru-RU",
  "ko-KR",
  "es-ES",
  "pt-BR",
  "id-ID",
  "hi-IN",
  "tr-TR",
];

const LOCALE_LABELS: Record<Locale, string> = {
  "zh-CN": "中",
  "ja-JP": "日",
  "ru-RU": "Р",
  "ko-KR": "한",
  "en-US": "En",
  "es-ES": "Es",
  "pt-BR": "Pt",
  "id-ID": "Id",
  "hi-IN": "हि",
  "tr-TR": "Tr",
};

/**
 * 语言切换按钮 —— 点击循环切换语言
 */
export function LocaleSwitcher() {
  const { intl, locale, setLocale } = useQuinIntl();

  const cycleLocale = useCallback(() => {
    const idx = LOCALE_CYCLE.indexOf(locale);
    const next = LOCALE_CYCLE[(idx + 1) % LOCALE_CYCLE.length] ?? LOCALE_CYCLE[0]!;
    setLocale(next);
  }, [locale, setLocale]);

  return (
    <button
      onClick={cycleLocale}
      data-testid={TID_LOCALE_TOGGLE}
      className="cursor-pointer rounded-lg bg-btn-alt-bg px-3 py-1 text-ui-base text-btn-alt-text transition hover:bg-surface-raised"
      title={intl.formatMessage({ id: "locale.switchLanguage" })}
    >
      {LOCALE_LABELS[locale]}
    </button>
  );
}
