import { ServerIcon } from "lucide-react";
import { useSelfHostedEntitlement } from "@/hooks/useSelfHostedEntitlement.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";

/**
 * 用量页顶部的"权益与额度"卡片（PRD FR-4.15 的数据源替换）。
 *
 * 为什么放在**用量页**而不是只在设置分节里：商业 UI 的入口要保留原位置、只换数据源——
 * 用户看额度的地方一直是这里。卡片读的是自托管权益面（`useSelfHostedEntitlement`），
 * 官方订阅面板在切换完成前保持原样（删它们要等这条链路验过）。
 *
 * 三态与设置分节同一套口径：面缺失 / 未配置 / 读不到，**绝不显示 0**。
 */
export function SelfHostedEntitlementCard() {
  const { intl } = useQuinIntl();
  const { available, loading, snapshot } = useSelfHostedEntitlement();

  if (!available) return null;

  const planText = (() => {
    if (loading && snapshot === null) {
      return intl.formatMessage({ id: "settings.selfHostedEntitlement.loading" });
    }
    if (snapshot === null)
      return intl.formatMessage({ id: "settings.selfHostedEntitlement.unconfigured" });
    if (!snapshot.configured) {
      return intl.formatMessage({ id: "settings.selfHostedEntitlement.unconfigured" });
    }
    if (snapshot.error !== undefined) {
      return intl.formatMessage(
        { id: "settings.selfHostedEntitlement.error" },
        { reason: snapshot.error },
      );
    }
    const plan =
      snapshot.plan?.name ?? intl.formatMessage({ id: "settings.selfHostedEntitlement.noPlan" });
    const quota =
      snapshot.quota === null
        ? intl.formatMessage({ id: "settings.selfHostedEntitlement.noQuota" })
        : intl.formatMessage(
            { id: "settings.selfHostedEntitlement.quota" },
            {
              limit: `$${(snapshot.quota.limitMicroUnits / 1_000_000).toFixed(2)}`,
              used: `$${(snapshot.quota.usedMicroUnits / 1_000_000).toFixed(2)}`,
            },
          );
    return `${plan} · ${quota}`;
  })();

  return (
    <SettingsGroupCard>
      <SettingsRow
        label={
          <span className="inline-flex items-center gap-2">
            <ServerIcon aria-hidden="true" className="size-4" />
            {intl.formatMessage({ id: "settings.selfHostedEntitlement.cardTitle" })}
          </span>
        }
        description={planText}
        control={<span aria-hidden="true" />}
      />
    </SettingsGroupCard>
  );
}
