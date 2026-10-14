import { type ProviderCapability } from "@luan/provider";
import { useLuanIntl } from "@/i18n/index.js";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { ModelOptionCheckbox } from "@/settings/model-provider-section/ProviderModelMetadataFields.js";

/**
 * provider 的能力复选框（PRD-Luan-Work.md FR-3.14，N6 裁决）。
 *
 * 「图像与视频均为可选，一个 provider 可以只做图像、只做视频、或两者都做」——
 * 这组复选框就是那句话的界面形态：勾了才会被对应能力的路由看见（FR-3.15）。
 *
 * `text` **不可取消**：它是缺省能力，取消它会得到一个"什么都不能做"的 provider，
 * 而 schema 明确拒绝空能力数组。与其让用户点出一个保存时报错的组合，不如在这里禁用它。
 */

const CAPABILITY_ORDER: readonly ProviderCapability[] = [
  "text",
  "image",
  "video",
  "embedding",
  "stt",
  "tts",
];

export function ProviderCapabilitiesField({
  value,
  onChange,
  readOnly = false,
}: {
  value: readonly ProviderCapability[];
  onChange: (next: readonly ProviderCapability[]) => void;
  readOnly?: boolean;
}) {
  const { intl } = useLuanIntl();
  const label = (capability: ProviderCapability) =>
    intl.formatMessage({ id: `settings.modelProvider.capability.${capability}` });

  if (readOnly) {
    return (
      <div className="text-ui-base text-foreground" data-provider-capabilities-readonly="true">
        {CAPABILITY_ORDER.filter((capability) => value.includes(capability))
          .map((capability) => label(capability))
          .join(" / ")}
      </div>
    );
  }

  return (
    <div className="space-y-1" data-provider-capabilities-field="true">
      <div className="flex flex-wrap gap-2">
        {CAPABILITY_ORDER.map((capability) => {
          const selected = value.includes(capability);
          const locked = capability === "text";
          return (
            <Button
              key={capability}
              type="button"
              variant="outline"
              size="lg"
              aria-pressed={selected}
              disabled={locked}
              data-selected={selected}
              data-provider-capability={capability}
              className={cn("gap-2 px-3 disabled:opacity-100")}
              onClick={() => {
                if (locked) return;
                onChange(
                  selected ? value.filter((entry) => entry !== capability) : [...value, capability],
                );
              }}
            >
              <ModelOptionCheckbox selected={selected} />
              <span>{label(capability)}</span>
            </Button>
          );
        })}
      </div>
      <p className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "settings.modelProvider.capabilityHint" })}
      </p>
    </div>
  );
}
