import type { Locale } from "./protocol.js";

/**
 * 分享站按语言分路径：中文站带 /cn 前缀，英文站是裸 /share。
 * web 路由、发布回链改写、导入回链共用这一份定义，避免三处各写一遍前缀。
 *
 * 分享站只有中英两套：其它语言（含 2.9.0 新增的 5 种）都走英文裸路径，等站点上线再各自加前缀。
 */
export const CONVERSATION_SHARE_LOCALE_PATH_PREFIX: Readonly<Record<Locale, string>> = {
  "zh-CN": "/cn",
  "en-US": "",
  "ja-JP": "",
  "ru-RU": "",
  "ko-KR": "",
  "es-ES": "",
  "pt-BR": "",
  "id-ID": "",
  "hi-IN": "",
  "tr-TR": "",
};
