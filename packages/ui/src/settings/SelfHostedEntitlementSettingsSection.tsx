import { useState } from "react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { useSelfHostedAccountLogin } from "@/hooks/useSelfHostedAccountLogin.js";
import { useSelfHostedEntitlement } from "@/hooks/useSelfHostedEntitlement.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";

/**
 * 自托管权益与额度的接入设置（PRD FR-4.15 的"接口位"，同时也是商业 UI 的新数据源入口）。
 *
 * 为什么界面必须把"未配置"与"读不到"分开说：
 * - 未配置 → 引导用户填地址（**空态**，PRD 明确要求）；
 * - 读不到 → 显示服务端给的原因（超时/401/格式不认识），而不是一个 0——
 *   0 会被读成"额度用完"，那是最糟的一种撒谎。
 *
 * 金额来自服务端时是**微单位整数**（与成本账本同口径），这里只做展示换算。
 */
const MICRO_UNITS_PER_USD = 1_000_000;

function formatUsd(microUnits: number): string {
  return `$${(microUnits / MICRO_UNITS_PER_USD).toFixed(2)}`;
}

export function SelfHostedEntitlementSettingsSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const { available, loading, refresh, snapshot } = useSelfHostedEntitlement();
  const {
    beginLogin,
    canBegin,
    error: connectError,
    status: connectStatus,
  } = useSelfHostedAccountLogin();
  const [baseUrlDraft, setBaseUrlDraft] = useState<string | null>(null);
  const [tokenDraft, setTokenDraft] = useState<string | null>(null);

  const configuredBaseUrl = settings?.selfHostedEntitlement?.baseUrl ?? "";
  const configuredToken = settings?.selfHostedEntitlement?.token ?? "";
  const baseUrlValue = baseUrlDraft ?? configuredBaseUrl;
  const tokenValue = tokenDraft ?? configuredToken;

  const save = async (): Promise<void> => {
    await update({
      selfHostedEntitlement: {
        ...(baseUrlValue.trim() === "" ? {} : { baseUrl: baseUrlValue.trim() }),
        ...(tokenValue.trim() === "" ? {} : { token: tokenValue.trim() }),
      },
    });
    setBaseUrlDraft(null);
    setTokenDraft(null);
  };

  const statusText = (() => {
    if (!available) return intl.formatMessage({ id: "settings.selfHostedEntitlement.unavailable" });
    if (snapshot === null)
      return intl.formatMessage({ id: "settings.selfHostedEntitlement.loading" });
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
              limit: formatUsd(snapshot.quota.limitMicroUnits),
              used: formatUsd(snapshot.quota.usedMicroUnits),
            },
          );
    return `${plan} · ${quota}`;
  })();

  const connectText = (() => {
    if (connectStatus === "waiting") {
      return intl.formatMessage({ id: "settings.selfHostedEntitlement.connect.waiting" });
    }
    if (connectStatus === "success") {
      return intl.formatMessage({ id: "settings.selfHostedEntitlement.connect.success" });
    }
    if (connectStatus === "error" && connectError) return connectError;
    return intl.formatMessage({ id: "settings.selfHostedEntitlement.connect.description" });
  })();

  return (
    <SettingsGroupCard>
      <SettingsRow
        label={intl.formatMessage({ id: "settings.selfHostedEntitlement.baseUrl.label" })}
        description={intl.formatMessage({
          id: "settings.selfHostedEntitlement.baseUrl.description",
        })}
        control={
          <Input
            aria-label={intl.formatMessage({ id: "settings.selfHostedEntitlement.baseUrl.label" })}
            data-self-hosted-entitlement-base-url="true"
            onChange={(event) => setBaseUrlDraft(event.target.value)}
            placeholder="https://team.example.com"
            value={baseUrlValue}
          />
        }
      />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.selfHostedEntitlement.token.label" })}
        description={intl.formatMessage({ id: "settings.selfHostedEntitlement.token.description" })}
        control={
          <Input
            aria-label={intl.formatMessage({ id: "settings.selfHostedEntitlement.token.label" })}
            data-self-hosted-entitlement-token="true"
            onChange={(event) => setTokenDraft(event.target.value)}
            type="password"
            value={tokenValue}
          />
        }
      />
      {/*
        用浏览器走一次自托管实例的 OIDC 登录（FR-4.15）：回来后把 baseUrl + 令牌一起写进设置，
        不需要用户去别处复制一个长期令牌手工粘贴。手工粘贴那两个输入框仍然保留——没有接 IdP
        的部署、或想直接用服务端签发的令牌时，它们是唯一通路。
      */}
      <SettingsRow
        label={intl.formatMessage({ id: "settings.selfHostedEntitlement.connect.label" })}
        description={connectText}
        control={
          <Button
            data-self-hosted-entitlement-connect="true"
            disabled={!canBegin || connectStatus === "waiting"}
            onClick={() => void beginLogin()}
            size="sm"
            type="button"
            variant="secondary"
          >
            {intl.formatMessage({ id: "settings.selfHostedEntitlement.connect.action" })}
          </Button>
        }
      />
      <SettingsRow
        label={intl.formatMessage({ id: "settings.selfHostedEntitlement.status.label" })}
        description={statusText}
        control={
          <div className="flex items-center gap-2">
            <Button
              data-self-hosted-entitlement-save="true"
              onClick={() => void save()}
              size="sm"
              type="button"
              variant="secondary"
            >
              {intl.formatMessage({ id: "settings.selfHostedEntitlement.save" })}
            </Button>
            <Button
              data-self-hosted-entitlement-refresh="true"
              disabled={loading || !available}
              onClick={() => void refresh()}
              size="sm"
              type="button"
              variant="ghost"
            >
              {intl.formatMessage({ id: "settings.selfHostedEntitlement.refresh" })}
            </Button>
          </div>
        }
      />
    </SettingsGroupCard>
  );
}
