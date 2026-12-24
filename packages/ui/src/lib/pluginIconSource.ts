import androidEmulatorIconUrl from "@/assets/plugin-icons/android-emulator.png";
import browserUseIconUrl from "@/assets/plugin-icons/browser-use.png";
import computerUseIconUrl from "@/assets/plugin-icons/computer-use.png";
import documentsIconUrl from "@/assets/plugin-icons/documents.png";
import githubIconUrl from "@/assets/plugin-icons/github.png";
import gitlabIconUrl from "@/assets/plugin-icons/gitlab.png";
import hexinIconUrl from "@/assets/plugin-icons/hexin.png";
import imageSearchIconUrl from "@/assets/plugin-icons/image-search.png";
import iosSimulatorIconUrl from "@/assets/plugin-icons/ios-simulator.png";
import quinGuideIconUrl from "@/assets/plugin-icons/quin-guide.png";
import pdfIconUrl from "@/assets/plugin-icons/pdf.png";
import pluginCreatorIconUrl from "@/assets/plugin-icons/plugin-creator.png";
import presentationsIconUrl from "@/assets/plugin-icons/presentations.png";
import restoreLegacySessionsIconUrl from "@/assets/plugin-icons/restore-legacy-sessions.png";
import skillCreatorIconUrl from "@/assets/plugin-icons/skill-creator.png";
import spreadsheetsIconUrl from "@/assets/plugin-icons/spreadsheets.png";
import tianyanchaIconUrl from "@/assets/plugin-icons/tianyancha.png";
import windIconUrl from "@/assets/plugin-icons/wind.png";
import { BarChart3, Terminal } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { isTrustedImageUrl } from "@/lib/trustedImageUrl.js";

/**
 * 没有独立图标资源的官方插件：用语义一致的 Lucide 图标兜底，
 * 避免 + 菜单里落回通用 Blocks 图标（交互视图 / Node Repl Host 曾表现为「没有图标」）。
 */
export const OFFICIAL_PLUGIN_FALLBACK_ICON_BY_ID: Readonly<Record<string, LucideIcon>> = {
  "visualize@zcode-plugins-official": BarChart3,
  "node-repl-host@zcode-plugins-official": Terminal,
};

/** 按完整身份解析插件缺失图标时的语义兜底图标。 */
export function resolvePluginFallbackIcon(pluginId: string | undefined): LucideIcon | undefined {
  return pluginId ? OFFICIAL_PLUGIN_FALLBACK_ICON_BY_ID[pluginId] : undefined;
}

// 内置官方插件的客户端自有图标：与 listing 的 CDN icon 双保险（CDN 不可达时仍有图标），
// 插件身份与 listing icon 的对应关系见 bootstrap/official-plugin-definitions.ts。
const OFFICIAL_PLUGIN_ICON_BY_ID: Readonly<Record<string, string>> = {
  "android-emulator@zcode-plugins-official": androidEmulatorIconUrl,
  "browser-use@zcode-plugins-official": browserUseIconUrl,
  "computer-use@zcode-plugins-official": computerUseIconUrl,
  "documents@zcode-plugins-official": documentsIconUrl,
  "github@zcode-plugins-official": githubIconUrl,
  "gitlab@zcode-plugins-official": gitlabIconUrl,
  "hexin@zcode-plugins-official": hexinIconUrl,
  "tianyancha@zcode-plugins-official": tianyanchaIconUrl,
  "wind@zcode-plugins-official": windIconUrl,
  "image-search@zcode-plugins-official": imageSearchIconUrl,
  "ios-simulator@zcode-plugins-official": iosSimulatorIconUrl,
  "quin-guide@zcode-plugins-official": quinGuideIconUrl,
  "pdf@zcode-plugins-official": pdfIconUrl,
  "plugin-creator@zcode-plugins-official": pluginCreatorIconUrl,
  "presentations@zcode-plugins-official": presentationsIconUrl,
  "restore-legacy-sessions@zcode-plugins-official": restoreLegacySessionsIconUrl,
  "skill-creator@zcode-plugins-official": skillCreatorIconUrl,
  "spreadsheets@zcode-plugins-official": spreadsheetsIconUrl,
};

const TRUSTED_BUNDLED_PLUGIN_ICONS = new Set(Object.values(OFFICIAL_PLUGIN_ICON_BY_ID));

/** 按完整身份解析客户端自有图标，避免商店、候选和消息各自维护不同例外。 */
export function resolvePluginIconSource(
  pluginId: string | undefined,
  icon?: string,
): string | undefined {
  if (pluginId) {
    const bundledIcon = OFFICIAL_PLUGIN_ICON_BY_ID[pluginId];
    if (bundledIcon) return bundledIcon;
  }
  return isTrustedImageUrl(icon) ? icon : undefined;
}

/** Session 投影已完成身份匹配；仅放行固定打包资源，不放宽任意本地 URL。 */
export function isTrustedPluginIconSource(icon: string | undefined): icon is string {
  return Boolean(icon && TRUSTED_BUNDLED_PLUGIN_ICONS.has(icon)) || isTrustedImageUrl(icon);
}
