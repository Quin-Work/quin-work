import type { SettingsSectionId } from "@/lib/settingsNavigation.js";
import type { SettingsSearchId } from "@/settings-search/settingsSearchIndex.js";

/**
 * 一次设置搜索的导航结果。只表达「去哪个分区、定位到哪一行」，
 * 调用方不得据此修改设置值：定位是纯导航动作，不写配置、不改 Host 或 workspace。
 */
export interface SettingsSearchResult {
  section: SettingsSectionId;
  setting?: SettingsSearchId;
}

export type { SettingsSearchId } from "@/settings-search/settingsSearchIndex.js";
export { useSettingsSearchTarget } from "@/settings-search/SettingsSearchTarget.js";
