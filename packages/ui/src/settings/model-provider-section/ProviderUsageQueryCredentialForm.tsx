import type { UsageCredentialField } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { TECHNICAL_INPUT_ATTRIBUTES } from "@/lib/technicalInputAttributes.js";

/** 凭据字段是技术名称，不随界面语言翻译。 */
const CREDENTIAL_FIELD_LABELS: Record<UsageCredentialField, string> = {
  apiKey: "API Key",
  accessKeyId: "Access Key ID",
  secretAccessKey: "Secret Access Key",
  cookie: "Cookie",
  userId: "User ID",
  serviceToken: "Service Token",
};

export interface ProviderUsageQueryCredentialFormProps {
  fields: readonly UsageCredentialField[];
  /** 只保存用户本次输入；已配置的值不会回显。 */
  draft: Partial<Record<UsageCredentialField, string>>;
  /** 该 provider 是否已配置全部凭据；决定是否显示「已配置」徽标。 */
  hasCredential: boolean;
  onFieldChange: (field: UsageCredentialField, next: string) => void;
  onSave: () => void;
}

/**
 * 「专用凭据」模式下按适配器声明的字段渲染密码框。
 *
 * 输入框是密码框且禁止浏览器自动填充：这里填的是额度查询专用凭据，不是登录密码。
 */
export function ProviderUsageQueryCredentialForm({
  fields,
  draft,
  hasCredential,
  onFieldChange,
  onSave,
}: ProviderUsageQueryCredentialFormProps) {
  const { intl } = useQuinIntl();

  return (
    <div className="space-y-2">
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "settings.modelProvider.usageQuery.dedicatedHint" })}
      </p>
      {fields.map((field) => (
        <div key={field} className="space-y-1">
          <label
            htmlFor={`usage-query-credential-${field}`}
            className="flex items-center gap-2 text-ui-base text-foreground-subtle"
          >
            <span>{CREDENTIAL_FIELD_LABELS[field]}</span>
            {hasCredential ? (
              <span
                className="rounded-full bg-muted px-1.5 py-0.5 text-ui-xs text-foreground-subtle"
                data-testid="provider-usage-query-configured"
              >
                {intl.formatMessage({ id: "settings.modelProvider.usageQuery.configured" })}
              </span>
            ) : null}
          </label>
          <Input
            {...TECHNICAL_INPUT_ATTRIBUTES}
            autoComplete="new-password"
            id={`usage-query-credential-${field}`}
            type="password"
            size="lg"
            data-testid={`provider-usage-query-credential-${field}`}
            value={draft[field] ?? ""}
            placeholder={intl.formatMessage({
              id: "settings.modelProvider.usageQuery.placeholder",
            })}
            onChange={(event) => onFieldChange(field, event.target.value)}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        data-testid="provider-usage-query-save"
        onClick={onSave}
      >
        {intl.formatMessage({ id: "settings.modelProvider.usageQuery.save" })}
      </Button>
    </div>
  );
}
