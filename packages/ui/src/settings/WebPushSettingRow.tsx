import { useEffect, useState } from "react";
import type { WebPushFailureReason } from "@luan/shared";
import { Switch } from "@/components/ui/switch.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { WEB_PUSH_FAILURE_MESSAGE_IDS, applyWebPushToggle } from "@/settings/webPushSettingState.js";

/**
 * 设置页的"浏览器推送"开关（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 四条口径：
 *
 * 1. **能力缺席就不渲染**：桌面端（有自己的系统通知）与不支持 ServiceWorker 的浏览器都不该看到这一行——
 *    渲染一个点了没反应的开关比不渲染更糟。
 * 2. **初始状态来自浏览器**（`isEnabled()`），不是来自某个本地布尔：真正决定"会不会收到"的是
 *    浏览器里那条订阅，本地只存一个勾选框会与实际脱节。
 * 3. **失败要说出为什么**：拒绝权限、服务端拿不到公钥、登记失败…… 用户需要的是"下一步做什么"，
 *    而不是一个弹回原位的开关。所以按 `reason` 分派文案。
 * 4. **失败后状态回到浏览器真实状态**：不去乐观地显示"已开启"。
 */

export function WebPushSettingRow(): React.JSX.Element | null {
  const { intl } = useLuanIntl();
  const platform = useOptionalPlatform();
  const capability = platform?.webPush;
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  /** 已确定的错误原因；`undefined` = 没有错误。 */
  const [failure, setFailure] = useState<WebPushFailureReason | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    if (!capability?.supported()) return undefined;
    void capability.isEnabled().then((value) => {
      if (!cancelled) setEnabled(value);
    });
    return () => {
      cancelled = true;
    };
  }, [capability]);

  if (!capability?.supported()) return null;

  const onToggle = async (next: boolean): Promise<void> => {
    setBusy(true);
    setFailure(undefined);
    try {
      const result = next ? await capability.enable() : await capability.disable();
      // 失败时重新查一次浏览器真实状态（决策规则见 webPushSettingState.ts）。
      const nextState = applyWebPushToggle({
        actualEnabled: result.ok ? next : await capability.isEnabled(),
        requested: next,
        result,
      });
      setEnabled(nextState.enabled);
      setFailure(nextState.failure);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsRow
      label={intl.formatMessage({ id: "settings.webPush" })}
      description={
        failure === undefined
          ? intl.formatMessage({ id: "settings.webPushDescription" })
          : intl.formatMessage({ id: WEB_PUSH_FAILURE_MESSAGE_IDS[failure] })
      }
      control={
        <Switch
          checked={enabled}
          disabled={busy}
          onCheckedChange={(checked) => {
            void onToggle(checked);
          }}
        />
      }
    />
  );
}
