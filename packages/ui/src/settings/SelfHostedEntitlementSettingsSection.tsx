import { useState } from "react";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { useSelfHostedAccountLogin } from "@/hooks/useSelfHostedAccountLogin.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";

/**
 * 自托管实例的接入设置（服务地址 + 访问令牌 + 浏览器登录）。
 *
 * 这个分节**不再显示权益与额度**：套餐、额度与金额属于已移除的计费面。
 * 保留它的唯一原因是「团队」分节与它共用同一份实例凭据——团队管理的地址与令牌
 * 就在这里填写，删掉这里团队就没法配置了。
 *
 * 两个输入框仍然保留手工粘贴的通路：没有接 IdP 的部署、或想直接用服务端签发的
 * 令牌时，它们是唯一通路。
 */
export function SelfHostedEntitlementSettingsSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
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
        用浏览器走一次自托管实例的 OIDC 登录：回来后把 baseUrl + 令牌一起写进设置，
        不需要用户去别处复制一个长期令牌手工粘贴。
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
        description={
          configuredBaseUrl.trim() === "" || configuredToken.trim() === ""
            ? intl.formatMessage({ id: "settings.selfHostedEntitlement.unconfigured" })
            : intl.formatMessage({ id: "settings.selfHostedEntitlement.configured" })
        }
        control={
          <Button
            data-self-hosted-entitlement-save="true"
            onClick={() => void save()}
            size="sm"
            type="button"
            variant="secondary"
          >
            {intl.formatMessage({ id: "settings.selfHostedEntitlement.save" })}
          </Button>
        }
      />
    </SettingsGroupCard>
  );
}
