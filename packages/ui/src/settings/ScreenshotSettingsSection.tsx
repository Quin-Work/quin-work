import { useCallback, useEffect, useState } from "react";
import {
  SCREENSHOT_AFTER_COPY_ACTIONS,
  SCREENSHOT_FORMATS,
  SCREENSHOT_DEFAULT_FILENAME_TEMPLATE,
  SCREENSHOT_DEFAULT_SHORTCUT,
  type ScreenshotAfterCopyAction,
  type ScreenshotFormat,
} from "@quin/shared";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Slider } from "@/components/ui/slider.js";
import { Switch } from "@/components/ui/switch.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";

/** 设置页「截图」：独立截图工具开关、快捷键、保存与复制后动作、历史保留。 */
export function ScreenshotSettingsSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const label = useCallback(
    (id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values),
    [intl],
  );
  const enabled = settings?.screenshotEnabled !== false;
  const shortcut = settings?.screenshotShortcut ?? SCREENSHOT_DEFAULT_SHORTCUT;
  const format = (settings?.screenshotFormat ?? "png") as ScreenshotFormat;
  const afterCopy = (settings?.screenshotAfterCopyAction ?? "exit") as ScreenshotAfterCopyAction;
  const quality = settings?.screenshotQuality ?? 95;
  const delaySeconds = settings?.screenshotDelaySeconds ?? 3;
  const saveDir = settings?.screenshotSaveDir ?? "";
  const template = settings?.screenshotFileNameTemplate ?? SCREENSHOT_DEFAULT_FILENAME_TEMPLATE;
  const scrollInterval = settings?.screenshotScrollIntervalMs ?? 200;
  const scrollToolbar = settings?.screenshotScrollIncludeToolbar === true;
  const retention = settings?.screenshotHistoryRetention ?? {};
  const maxItems = retention.maxItems ?? 100;
  const maxDays = retention.maxDays ?? 7;

  const [delayDraft, setDelayDraft] = useState(String(delaySeconds));
  const [intervalDraft, setIntervalDraft] = useState(String(scrollInterval));
  const [itemsDraft, setItemsDraft] = useState(String(maxItems));
  const [daysDraft, setDaysDraft] = useState(String(maxDays));
  useEffect(() => setDelayDraft(String(delaySeconds)), [delaySeconds]);
  useEffect(() => setIntervalDraft(String(scrollInterval)), [scrollInterval]);
  useEffect(() => setItemsDraft(String(maxItems)), [maxItems]);
  useEffect(() => setDaysDraft(String(maxDays)), [maxDays]);

  const commitInt = (
    draft: string,
    min: number,
    max: number,
    fallback: number,
    apply: (value: number) => void,
  ) => {
    const parsed = Number.parseInt(draft, 10);
    const value = Number.isFinite(parsed) ? Math.min(Math.max(parsed, min), max) : fallback;
    apply(value);
  };

  return (
    <SettingsGroupCard>
      <SettingsRow
        label={label("settings.screenshot.enabled")}
        description={label("settings.screenshot.enabledHint")}
        control={
          <Switch
            checked={enabled}
            aria-label={label("settings.screenshot.enabled")}
            onCheckedChange={(checked) => void update({ screenshotEnabled: checked === true })}
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.shortcut")}
        description={label("settings.screenshot.shortcutHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            aria-label={label("settings.screenshot.shortcut")}
            placeholder={SCREENSHOT_DEFAULT_SHORTCUT}
            value={shortcut}
            onChange={(event) => void update({ screenshotShortcut: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.delay")}
        description={label("settings.screenshot.delayHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            inputMode="numeric"
            aria-label={label("settings.screenshot.delay")}
            value={delayDraft}
            onChange={(event) => setDelayDraft(event.target.value)}
            onBlur={() =>
              commitInt(delayDraft, 0, 60, 3, (value) => void update({ screenshotDelaySeconds: value }))
            }
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.saveDir")}
        description={label("settings.screenshot.saveDirHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            aria-label={label("settings.screenshot.saveDir")}
            placeholder={label("settings.screenshot.saveDirPlaceholder")}
            value={saveDir}
            onChange={(event) => void update({ screenshotSaveDir: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.template")}
        description={label("settings.screenshot.templateHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            aria-label={label("settings.screenshot.template")}
            placeholder={SCREENSHOT_DEFAULT_FILENAME_TEMPLATE}
            value={template}
            onChange={(event) => void update({ screenshotFileNameTemplate: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.format")}
        description={label("settings.screenshot.formatHint")}
        control={
          <Select value={format} onValueChange={(value) => void update({ screenshotFormat: value as ScreenshotFormat })}>
            <SelectTrigger aria-label={label("settings.screenshot.format")} size="lg" className="min-w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {SCREENSHOT_FORMATS.map((option) => (
                <SelectItem key={option} value={option} disabled={option === "webp"}>
                  {option === "webp"
                    ? label("settings.screenshot.formatWebpUnavailable")
                    : label(`settings.screenshot.format.${option}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.screenshot.quality")}
        description={label("settings.screenshot.qualityValue", { value: String(quality) })}
        control={
          <Slider
            className="w-40"
            min={1}
            max={100}
            step={1}
            value={[quality]}
            onValueChange={(values) => {
              const next = values[0];
              if (typeof next === "number") void update({ screenshotQuality: next });
            }}
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.afterCopy")}
        description={label("settings.screenshot.afterCopyHint")}
        control={
          <Select
            value={afterCopy}
            onValueChange={(value) =>
              void update({ screenshotAfterCopyAction: value as ScreenshotAfterCopyAction })
            }
          >
            <SelectTrigger aria-label={label("settings.screenshot.afterCopy")} size="lg" className="min-w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {SCREENSHOT_AFTER_COPY_ACTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {label(`settings.screenshot.afterCopy.${option}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.screenshot.scrollInterval")}
        description={label("settings.screenshot.scrollIntervalHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            inputMode="numeric"
            aria-label={label("settings.screenshot.scrollInterval")}
            value={intervalDraft}
            onChange={(event) => setIntervalDraft(event.target.value)}
            onBlur={() =>
              commitInt(intervalDraft, 20, 2000, 200, (value) =>
                void update({ screenshotScrollIntervalMs: value }),
              )
            }
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.scrollIncludeToolbar")}
        description={label("settings.screenshot.scrollIncludeToolbarHint")}
        control={
          <Switch
            checked={scrollToolbar}
            aria-label={label("settings.screenshot.scrollIncludeToolbar")}
            onCheckedChange={(checked) =>
              void update({ screenshotScrollIncludeToolbar: checked === true })
            }
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.historyMaxItems")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            inputMode="numeric"
            aria-label={label("settings.screenshot.historyMaxItems")}
            value={itemsDraft}
            onChange={(event) => setItemsDraft(event.target.value)}
            onBlur={() =>
              commitInt(itemsDraft, 1, 10000, 100, (value) =>
                void update({ screenshotHistoryRetention: { ...retention, maxItems: value } }),
              )
            }
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.historyMaxDays")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            inputMode="numeric"
            aria-label={label("settings.screenshot.historyMaxDays")}
            value={daysDraft}
            onChange={(event) => setDaysDraft(event.target.value)}
            onBlur={() =>
              commitInt(daysDraft, 1, 3650, 7, (value) =>
                void update({ screenshotHistoryRetention: { ...retention, maxDays: value } }),
              )
            }
          />
        }
      />
      <SettingsRow
        label={label("settings.screenshot.scrollNote")}
        description={label("settings.screenshot.scrollNoteHint")}
        control={<span className="text-ui-sm text-foreground-subtle">{label("settings.screenshot.scrollNoteValue")}</span>}
      />
    </SettingsGroupCard>
  );
}
