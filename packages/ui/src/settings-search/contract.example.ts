import type { SettingsSearchResult } from "@/settings-search/contract.js";

/**
 * 搜索结果交给 SettingsPage 的原导航；设置行挂载后按 id 自行定位。
 * 这里只演示结果的形状：不含路由回调，也不携带任何配置值。
 */
export const fontSizeSearchResult = {
  section: "appearance",
  setting: "settings.uiFontSize",
} satisfies SettingsSearchResult;
