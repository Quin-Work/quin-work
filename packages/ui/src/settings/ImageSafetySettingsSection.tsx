import { useCallback, useState } from "react";
import { IMAGE_SAFETY_DEFAULT_THRESHOLD, type ImageSafetySettings } from "@luan/shared";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Switch } from "@/components/ui/switch.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import {
  imageSafetyDraftFrom,
  imageSafetySettingsFrom,
  type ImageSafetyDraft,
} from "@/settings/imageSafetySettingsDraft.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";

/**
 * 本地生成内容过滤（PRD-Luan-Work.md FR-15.10）。
 *
 * 这一屏刻意把**开关与地址放在一起**：只给开关而没地方填地址，用户打开之后只会得到
 * "已开启但没有配置分类器"的拒绝（那是正确但令人困惑的体验，见 `local-image-safety.ts` 的 fail-closed）。
 * 因此 `enabled` 与 `classifierUrl` 是一组：填了地址才谈得上"开着"。
 *
 * 阈值也在这里，而不是交给分类器：多数本地审核服务只回分数，判定策略属于使用者
 * （同一台机器上不同团队可以设不同阈值）。
 */

export function ImageSafetySettingsSection({
  initialSettings,
  onSave,
}: {
  initialSettings: ImageSafetySettings | undefined;
  onSave: (next: ImageSafetySettings) => Promise<void>;
}) {
  const { intl } = useLuanIntl();
  const [draft, setDraft] = useState<ImageSafetyDraft>(() => imageSafetyDraftFrom(initialSettings));
  const [status, setStatus] = useState<"error" | "idle" | "saved">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const save = useCallback(() => {
    setStatus("idle");
    void onSave(imageSafetySettingsFrom(draft)).then(
      () => {
        setErrorMessage(null);
        setStatus("saved");
      },
      (error: unknown) => {
        setErrorMessage(error instanceof Error ? error.message : String(error));
        setStatus("error");
      },
    );
  }, [draft, onSave]);

  const missingUrl = draft.enabled && draft.classifierUrl.trim() === "";

  return (
    <div className="min-w-0 space-y-3" data-image-safety-settings="true">
      <div>
        <h3 className="text-ui-lg font-semibold text-foreground">
          {intl.formatMessage({ id: "settings.imageSafety.title" })}
        </h3>
        <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
          {intl.formatMessage({ id: "settings.imageSafety.description" })}
        </p>
      </div>

      <SettingsGroupCard>
        <SettingsRow
          label={intl.formatMessage({ id: "settings.imageSafety.enabled" })}
          description={intl.formatMessage({ id: "settings.imageSafety.enabledHint" })}
          control={
            <Switch
              checked={draft.enabled}
              data-image-safety-enabled="true"
              onCheckedChange={(checked) => setDraft((previous) => ({ ...previous, enabled: checked }))}
            />
          }
        />
        <SettingsRow
          label={intl.formatMessage({ id: "settings.imageSafety.classifierUrl" })}
          description={
            missingUrl
              ? intl.formatMessage({ id: "settings.imageSafety.classifierUrlMissing" })
              : intl.formatMessage({ id: "settings.imageSafety.classifierUrlHint" })
          }
          control={
            <Input
              className="w-[320px]"
              data-image-safety-url="true"
              placeholder="http://127.0.0.1:9000/check"
              size="lg"
              value={draft.classifierUrl}
              onChange={(event) =>
                setDraft((previous) => ({ ...previous, classifierUrl: event.target.value }))
              }
            />
          }
        />
        <SettingsRow
          label={intl.formatMessage({ id: "settings.imageSafety.threshold" })}
          description={intl.formatMessage({ id: "settings.imageSafety.thresholdHint" })}
          control={
            <Input
              className="w-[120px]"
              data-image-safety-threshold="true"
              inputMode="decimal"
              placeholder={String(IMAGE_SAFETY_DEFAULT_THRESHOLD)}
              size="lg"
              value={draft.threshold}
              onChange={(event) =>
                setDraft((previous) => ({ ...previous, threshold: event.target.value }))
              }
            />
          }
        />
      </SettingsGroupCard>

      <div className="flex items-center gap-3">
        <Button data-image-safety-save="true" onClick={save} size="lg" type="button">
          {intl.formatMessage({ id: "settings.imageSafety.save" })}
        </Button>
        {status === "saved" ? (
          <span className="text-ui-base text-foreground-subtle">
            {intl.formatMessage({ id: "settings.imageSafety.saved" })}
          </span>
        ) : null}
        {status === "error" && errorMessage !== null ? (
          <span className="text-ui-base text-destructive">{errorMessage}</span>
        ) : null}
      </div>
    </div>
  );
}
