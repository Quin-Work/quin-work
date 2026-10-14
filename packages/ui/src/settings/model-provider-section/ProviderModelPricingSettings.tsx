import type { CapabilityPricing } from "@quin/shared/model-pricing";
import { Input } from "@/components/ui/input.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/index.js";
import { TECHNICAL_INPUT_ATTRIBUTES } from "@/lib/technicalInputAttributes.js";
import { ModelConfigHelp } from "@/settings/model-provider-section/ModelConfigHelp.js";
import {
  PROVIDER_MODEL_PRICE_GROUPS,
  PROVIDER_MODEL_PRICE_FIELD_KEYS,
  createProviderModelPricingDraft,
  type ProviderModelPriceFieldKey,
  type ProviderModelPricingDraft,
} from "@/settings/model-provider-section/pricingDraftState.js";
import { ModelSettingsGroup } from "@/settings/model-provider-section/ProviderModelSettingsGroups.js";
import { modelEditorControlStyle } from "@/settings/model-provider-section/modelEditorControlStyle.js";

/**
 * 模型价格编辑（PRD-Quin-Work.md FR-3.16 / FR-10）。
 *
 * 为什么按能力分组而不是一个大输入框：**计量单位逐能力不同**——文本按百万 token、
 * 图像按张、视频按秒、语音按分钟或千字符。塞进一个"价格"字段，用户填的 1 到底是
 * 每百万 token 还是每张，谁都说不清，账单也就无从核对。
 *
 * 留空是合法状态（= 没配价 → 成本记 unknown）；显式填 0 表示免费额度，两者不同。
 * 继承价以 placeholder 呈现：看得见但不占位，用户不填就不会被写进个人配置。
 */

function priceKeyId(key: ProviderModelPriceFieldKey): string {
  return `model-price-${key.replaceAll(".", "-")}`;
}

export function ProviderModelPricingSettings({
  draft,
  inheritedPricing,
  overridden,
  onDraftChange,
}: {
  draft: ProviderModelPricingDraft;
  /** 继承（推荐配置）里的价格；作为 placeholder 展示，不参与提交。 */
  inheritedPricing?: CapabilityPricing | null | undefined;
  /** 个人配置里是否已有价格（决定是否显示"已覆盖"样式）。 */
  overridden: boolean;
  onDraftChange: (patch: { pricingValues: ProviderModelPricingDraft }) => void;
}) {
  const { intl } = useQuinIntl();
  const inheritedDraft = createProviderModelPricingDraft(inheritedPricing);
  const fieldLabel = (key: ProviderModelPriceFieldKey) =>
    intl.formatMessage({ id: `settings.modelProvider.pricing.field.${key}` });

  return (
    <ModelSettingsGroup group="pricing">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="text-ui-base text-foreground-subtle">
            {intl.formatMessage({ id: "settings.modelProvider.pricing" })}
          </div>
          <ModelConfigHelp field="pricing" />
        </div>
        <p className="text-ui-sm text-foreground-subtlest">
          {intl.formatMessage({ id: "settings.modelProvider.pricing.hint" })}
        </p>
      </div>
      <div className="space-y-4" data-model-pricing-editor="true">
        {PROVIDER_MODEL_PRICE_GROUPS.map(({ fields, group }) => (
          <div key={group} className="space-y-2" data-model-pricing-group={group}>
            <div className="text-ui-base text-foreground-subtle">
              {intl.formatMessage({ id: `settings.modelProvider.pricing.group.${group}` })}
            </div>
            <div className="space-y-2">
              {fields.map((key) => (
                <div key={key} className="flex items-center gap-2">
                  <label
                    htmlFor={priceKeyId(key)}
                    className={cn("w-56 shrink-0 text-ui-base text-foreground-subtle")}
                  >
                    {fieldLabel(key)}
                  </label>
                  <Input
                    {...TECHNICAL_INPUT_ATTRIBUTES}
                    id={priceKeyId(key)}
                    type="text"
                    inputMode="decimal"
                    size="lg"
                    className={cn("font-mono", modelEditorControlStyle(overridden))}
                    data-personal-override={overridden}
                    data-model-price-field={key}
                    value={draft[key]}
                    placeholder={inheritedDraft[key] || "—"}
                    onChange={(event) =>
                      onDraftChange({
                        pricingValues: { ...draft, [key]: event.target.value },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="text-ui-sm text-foreground-subtlest">
        {intl.formatMessage({ id: "settings.modelProvider.pricing.currency" })}
      </p>
    </ModelSettingsGroup>
  );
}

/** 字段全集：给自检与测试用（防止增删字段时漏改界面）。 */
export const PROVIDER_MODEL_PRICING_EDITOR_FIELDS = PROVIDER_MODEL_PRICE_FIELD_KEYS;
