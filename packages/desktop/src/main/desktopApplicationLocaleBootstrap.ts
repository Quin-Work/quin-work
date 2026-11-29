import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { isSupportedLocale, type Locale } from "@quin/shared";
import { resolveBootstrapSettingsFile } from "./desktopDataBaseDirBootstrap.js";

/**
 * 与 settingService 的 resolveUserHomeDir 保持同一优先级：独立 Dev 实例用 QUIN_DESKTOP_HOME_DIR，
 * 否则用 HOME / USERPROFILE。不能直接用 os.homedir()，否则隔离实例会读到真实用户的设置。
 */
function resolveBootstrapHomeDir(): string {
  const envHome =
    process.env.QUIN_DESKTOP_HOME_DIR?.trim() ||
    process.env.HOME?.trim() ||
    process.env.USERPROFILE?.trim();
  return envHome && envHome.length > 0 ? envHome : homedir();
}

export function resolveApplicationLocaleBootstrapSettingsFile(
  homePath: string = resolveBootstrapHomeDir(),
): string {
  // 路径定义只保留一处：与 dataBaseDir 的早期 bootstrap 读的是同一个 setting.json。
  return resolveBootstrapSettingsFile(homePath);
}

export function extractBootstrapApplicationLocale(rawValue: unknown): Locale | undefined {
  if (!rawValue || typeof rawValue !== "object" || Array.isArray(rawValue)) {
    return undefined;
  }
  // setting.json 的 locale 就是"实际界面语言"：localePreference=system 时 renderer 会把解析出的
  // 系统语言写回这里（见 IntlProvider 的 enqueueLocalePreferenceUpdate），所以 Main 早期不需要
  // 再解析 system。Quin 的 localeSchema 直接支持 5 种语言，没有旧版只认中英的降级字段。
  const locale = (rawValue as { locale?: unknown }).locale;
  return isSupportedLocale(locale) ? locale : undefined;
}

/**
 * 在 Main 模块加载时同步读取持久化的界面语言，作为 currentApplicationLocale 的初值。
 *
 * 原因：currentApplicationLocale 以前初值是 DEFAULT_LOCALE(zh-CN)，要等 whenReady 里异步
 * settingService.get() 完成才赋值；而菜单、外链确认弹窗等 main 侧文案在模块加载期就可能被读取，
 * 于是界面语言为 ja/ko/ru 的用户冷启动第一个请求/第一句文案会退回 zh-CN。
 * setting.json 只有几 KB，同步读取对启动耗时影响可忽略（同 dataBaseDir / 硬件加速的早期 bootstrap）。
 * 文件不存在（首次启动）或读失败时返回 undefined，由调用方在 app ready 后用系统语言确定。
 */
export function readBootstrapApplicationLocale(
  settingsFile: string = resolveApplicationLocaleBootstrapSettingsFile(),
): Locale | undefined {
  if (!existsSync(settingsFile)) {
    return undefined;
  }
  try {
    return extractBootstrapApplicationLocale(JSON.parse(readFileSync(settingsFile, "utf-8")));
  } catch {
    return undefined;
  }
}
