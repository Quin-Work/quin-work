import { useEffect } from "react";
import type { QuinPluginDiagnostic } from "@quin/shared";
import { toast } from "@/components/ui/toast.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  hasPluginStartupTimeoutDiagnostic,
  markPluginStartupTimeoutNotified,
} from "@/store/pluginStartupTimeoutNotice.js";

/**
 * 插件启动超时的一次性提示。
 *
 * 走现有 toast：桌面端插件诊断到达时，如果其中含 `plugin_startup_timeout`，
 * 用 i18n 文案提示一次「插件本次不可用，重启后重试」，其余情况完全无副作用。
 */
export function usePluginStartupTimeoutNotice(
  diagnostics: readonly QuinPluginDiagnostic[] | undefined,
): void {
  const { intl } = useQuinIntl();
  useEffect(() => {
    if (!hasPluginStartupTimeoutDiagnostic(diagnostics)) return;
    if (!markPluginStartupTimeoutNotified()) return;
    toast(intl.formatMessage({ id: "plugins.startupTimeout.notice" }), { variant: "warning" });
  }, [diagnostics, intl]);
}
