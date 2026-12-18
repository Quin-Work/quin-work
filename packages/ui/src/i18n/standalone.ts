/**
 * 独立轻量窗口（启动器 / 独立截图 / 录屏悬浮条）使用的无 Provider 文案解析。
 * 与主应用共用同一份语言表：当前语言缺失的键回落 en-US，再缺失回落消息 id。
 */
import type { Locale } from "@quin/shared";
import zhCN from "./locales/zh-CN.js";
import enUS from "./locales/en-US.js";
import jaJP from "./locales/ja-JP.js";
import ruRU from "./locales/ru-RU.js";
import koKR from "./locales/ko-KR.js";
import esES from "./locales/es-ES.js";
import ptBR from "./locales/pt-BR.js";
import idID from "./locales/id-ID.js";
import hiIN from "./locales/hi-IN.js";
import trTR from "./locales/tr-TR.js";
import { resolveMessageText } from "./messages.js";

const MESSAGE_TABLES: Partial<Record<Locale, Record<string, string>>> = {
  "zh-CN": zhCN,
  "en-US": enUS,
  "ja-JP": jaJP,
  "ru-RU": ruRU,
  "ko-KR": koKR,
  "es-ES": esES,
  "pt-BR": ptBR,
  "id-ID": idID,
  "hi-IN": hiIN,
  "tr-TR": trTR,
};

export type StandaloneTranslate = (
  id: string,
  values?: Record<string, string | number>,
) => string;

export function createStandaloneTranslator(locale: Locale): StandaloneTranslate {
  const localized = MESSAGE_TABLES[locale];
  const messages = localized ? { ...enUS, ...localized } : enUS;
  return (id, values) => resolveMessageText(messages, id, values).text;
}
