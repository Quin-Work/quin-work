import { useCallback, useEffect, useState } from "react";
import { OCR_MODES, OCR_REMOTE_CREDENTIAL_KEY, type OcrMode } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Switch } from "@/components/ui/switch.js";
import { useServices } from "@/hooks/useServices.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";

/** 设置页「OCR」：本地离线 / 远程视觉模型切换、接口地址与模型、密钥保存、语言与复制行为。 */
export function OcrSettingsSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const { credentialService } = useServices();
  const label = useCallback(
    (id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values),
    [intl],
  );
  const mode = (settings?.ocrMode ?? "local") as OcrMode;
  const baseUrl = settings?.ocrRemoteBaseUrl ?? "";
  const model = settings?.ocrRemoteModel ?? "";
  const language = settings?.ocrLanguage ?? "";
  const copyResult = settings?.ocrCopyResult === true;
  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [apiKeySaved, setApiKeySaved] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void credentialService
      .load(OCR_REMOTE_CREDENTIAL_KEY)
      .then((value) => {
        if (!cancelled) setApiKeySaved(typeof value === "string" && value.trim().length > 0);
      })
      .catch(() => {
        if (!cancelled) setApiKeySaved(false);
      });
    return () => {
      cancelled = true;
    };
  }, [credentialService]);

  const saveApiKey = async () => {
    const trimmed = apiKeyDraft.trim();
    if (!trimmed) return;
    try {
      await credentialService.save(OCR_REMOTE_CREDENTIAL_KEY, trimmed);
      setApiKeySaved(true);
      setApiKeyDraft("");
      setStatus(label("settings.ocr.apiKeySaved"));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <SettingsGroupCard>
      <SettingsRow
        label={label("settings.ocr.mode")}
        description={label("settings.ocr.modeHint")}
        control={
          <Select value={mode} onValueChange={(value) => void update({ ocrMode: value as OcrMode })}>
            <SelectTrigger aria-label={label("settings.ocr.mode")} size="lg" className="min-w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {OCR_MODES.map((option) => (
                <SelectItem key={option} value={option}>
                  {label(`settings.ocr.mode.${option}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.ocr.localNote")}
        description={label("settings.ocr.localNoteHint")}
        control={<span className="text-ui-sm text-foreground-subtle">{label("settings.ocr.localNoteValue")}</span>}
      />
      <SettingsRow
        label={label("settings.ocr.remoteBaseUrl")}
        description={label("settings.ocr.remoteBaseUrlHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            aria-label={label("settings.ocr.remoteBaseUrl")}
            placeholder="https://ark.cn-beijing.volces.com/api/v3"
            value={baseUrl}
            onChange={(event) => void update({ ocrRemoteBaseUrl: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={label("settings.ocr.remoteModel")}
        description={label("settings.ocr.remoteModelHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            aria-label={label("settings.ocr.remoteModel")}
            placeholder={label("settings.ocr.remoteModelPlaceholder")}
            value={model}
            onChange={(event) => void update({ ocrRemoteModel: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={label("settings.ocr.apiKey")}
        description={
          apiKeySaved ? label("settings.ocr.apiKeySavedHint") : label("settings.ocr.apiKeyHint")
        }
        controlLayout="wide"
        control={
          <div className="flex w-full items-center gap-2">
            <Input
              size="lg"
              type="password"
              className="w-full"
              autoComplete="off"
              aria-label={label("settings.ocr.apiKey")}
              placeholder={label("settings.ocr.apiKeyPlaceholder")}
              value={apiKeyDraft}
              onChange={(event) => setApiKeyDraft(event.target.value)}
            />
            <Button size="lg" variant="outline" disabled={!apiKeyDraft.trim()} onClick={() => void saveApiKey()}>
              {label("settings.ocr.saveApiKey")}
            </Button>
          </div>
        }
        detail={status ? <span className="text-ui-xs text-foreground-subtle">{status}</span> : undefined}
      />
      <SettingsRow
        label={label("settings.ocr.language")}
        description={label("settings.ocr.languageHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            aria-label={label("settings.ocr.language")}
            placeholder="zh-Hans"
            value={language}
            onChange={(event) => void update({ ocrLanguage: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={label("settings.ocr.copyResult")}
        description={label("settings.ocr.copyResultHint")}
        control={
          <Switch
            checked={copyResult}
            aria-label={label("settings.ocr.copyResult")}
            onCheckedChange={(checked) => void update({ ocrCopyResult: checked === true })}
          />
        }
      />
    </SettingsGroupCard>
  );
}
