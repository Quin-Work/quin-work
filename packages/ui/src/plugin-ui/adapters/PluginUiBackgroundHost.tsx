import { useEffect, useRef } from "react";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { attachPluginUiToolResults } from "@/plugin-ui/adapters/pluginUiBackground.js";

/**
 * 常驻窗口级接收器：插件 UI 工具结果不需要可用的工具卡片 / 会话面板挂载即可创建页面。
 * Web / 手机端没有 pluginSandbox，接收器自行降级为空转。
 */
export function PluginUiBackgroundHost() {
  const platform = useOptionalPlatform();
  const services = useOptionalServices();
  const { locale } = useQuinIntl();
  const latestLocale = useRef(locale);
  latestLocale.current = locale;
  useEffect(() => {
    if (!platform || !services) return;
    return attachPluginUiToolResults(services, platform, () => ({
      locale: latestLocale.current,
      theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
    }));
  }, [platform, services]);
  return null;
}
