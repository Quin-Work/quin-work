import { useCallback, useEffect, useState } from "react";
import {
  RECORDING_FORMATS,
  RECORDING_REGION_MODES,
  RECORDING_RESOLUTIONS,
  RECORDING_DEFAULT_FILENAME_TEMPLATE,
  type RecordingFormat,
  type RecordingRegionMode,
  type RecordingResolution,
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

const FRAME_RATE_OPTIONS = [15, 24, 30, 60] as const;

/** 设置页「录屏」：开关、快捷键、区域模式、音频、帧率/分辨率/格式/画质、倒计时、保存与模板。 */
export function RecordingSettingsSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const label = useCallback(
    (id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values),
    [intl],
  );
  const enabled = settings?.recordingEnabled !== false;
  const shortcut = settings?.recordingShortcut ?? "";
  const regionMode = (settings?.recordingRegionMode ?? "display") as RecordingRegionMode;
  const audio = settings?.recordingAudio ?? {};
  const systemAudio = audio.system !== false;
  const microphone = audio.microphone === true;
  const frameRate = settings?.recordingFrameRate ?? 24;
  const resolution = (settings?.recordingResolution ?? "1080p") as RecordingResolution;
  const format = (settings?.recordingFormat ?? "webm") as RecordingFormat;
  const quality = settings?.recordingQuality ?? 80;
  const countdown = settings?.recordingCountdownSeconds ?? 0;
  const saveDir = settings?.recordingSaveDir ?? "";
  const template = settings?.recordingFileNameTemplate ?? RECORDING_DEFAULT_FILENAME_TEMPLATE;
  const showCursor = settings?.recordingShowCursor !== false;

  const [countdownDraft, setCountdownDraft] = useState(String(countdown));
  useEffect(() => setCountdownDraft(String(countdown)), [countdown]);

  return (
    <SettingsGroupCard>
      <SettingsRow
        label={label("settings.recording.enabled")}
        description={label("settings.recording.enabledHint")}
        control={
          <Switch
            checked={enabled}
            aria-label={label("settings.recording.enabled")}
            onCheckedChange={(checked) => void update({ recordingEnabled: checked === true })}
          />
        }
      />
      <SettingsRow
        label={label("settings.recording.shortcut")}
        description={label("settings.recording.shortcutHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            aria-label={label("settings.recording.shortcut")}
            placeholder="Alt+F9"
            value={shortcut}
            onChange={(event) => void update({ recordingShortcut: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={label("settings.recording.regionMode")}
        control={
          <Select
            value={regionMode}
            onValueChange={(value) => void update({ recordingRegionMode: value as RecordingRegionMode })}
          >
            <SelectTrigger aria-label={label("settings.recording.regionMode")} size="lg" className="min-w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {RECORDING_REGION_MODES.map((option) => (
                <SelectItem key={option} value={option}>
                  {label(`settings.recording.regionMode.${option}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.recording.systemAudio")}
        description={label("settings.recording.systemAudioHint")}
        control={
          <Switch
            checked={systemAudio}
            aria-label={label("settings.recording.systemAudio")}
            onCheckedChange={(checked) =>
              void update({ recordingAudio: { ...audio, system: checked === true } })
            }
          />
        }
      />
      <SettingsRow
        label={label("settings.recording.microphone")}
        description={label("settings.recording.microphoneHint")}
        control={
          <Switch
            checked={microphone}
            aria-label={label("settings.recording.microphone")}
            onCheckedChange={(checked) =>
              void update({ recordingAudio: { ...audio, microphone: checked === true } })
            }
          />
        }
      />
      <SettingsRow
        label={label("settings.recording.frameRate")}
        control={
          <Select
            value={String(frameRate)}
            onValueChange={(value) => void update({ recordingFrameRate: Number.parseInt(value, 10) })}
          >
            <SelectTrigger aria-label={label("settings.recording.frameRate")} size="lg" className="min-w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {FRAME_RATE_OPTIONS.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option} fps
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.recording.resolution")}
        control={
          <Select
            value={resolution}
            onValueChange={(value) => void update({ recordingResolution: value as RecordingResolution })}
          >
            <SelectTrigger aria-label={label("settings.recording.resolution")} size="lg" className="min-w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {RECORDING_RESOLUTIONS.map((option) => (
                <SelectItem key={option} value={option}>
                  {label(`settings.recording.resolution.${option}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.recording.format")}
        description={label("settings.recording.formatHint")}
        control={
          <Select
            value={format}
            onValueChange={(value) => void update({ recordingFormat: value as RecordingFormat })}
          >
            <SelectTrigger aria-label={label("settings.recording.format")} size="lg" className="min-w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {RECORDING_FORMATS.map((option) => (
                <SelectItem key={option} value={option}>
                  {label(`settings.recording.format.${option}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.recording.quality")}
        description={label("settings.recording.qualityValue", { value: String(quality) })}
        control={
          <Slider
            className="w-40"
            min={1}
            max={100}
            step={1}
            value={[quality]}
            onValueChange={(values) => {
              const next = values[0];
              if (typeof next === "number") void update({ recordingQuality: next });
            }}
          />
        }
      />
      <SettingsRow
        label={label("settings.recording.countdown")}
        description={label("settings.recording.countdownHint")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            inputMode="numeric"
            aria-label={label("settings.recording.countdown")}
            value={countdownDraft}
            onChange={(event) => setCountdownDraft(event.target.value)}
            onBlur={() => {
              const parsed = Number.parseInt(countdownDraft, 10);
              const value = Number.isFinite(parsed) ? Math.min(Math.max(parsed, 0), 60) : 0;
              void update({ recordingCountdownSeconds: value });
            }}
          />
        }
      />
      <SettingsRow
        label={label("settings.recording.saveDir")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            aria-label={label("settings.recording.saveDir")}
            placeholder={label("settings.recording.saveDirPlaceholder")}
            value={saveDir}
            onChange={(event) => void update({ recordingSaveDir: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={label("settings.recording.template")}
        controlLayout="wide"
        control={
          <Input
            size="lg"
            className="w-full"
            aria-label={label("settings.recording.template")}
            placeholder={RECORDING_DEFAULT_FILENAME_TEMPLATE}
            value={template}
            onChange={(event) => void update({ recordingFileNameTemplate: event.target.value })}
          />
        }
      />
      <SettingsRow
        label={label("settings.recording.showCursor")}
        control={
          <Switch
            checked={showCursor}
            aria-label={label("settings.recording.showCursor")}
            onCheckedChange={(checked) => void update({ recordingShowCursor: checked === true })}
          />
        }
      />
      <SettingsRow
        label={label("settings.recording.formatNote")}
        description={label("settings.recording.formatNoteHint")}
        control={<span className="text-ui-sm text-foreground-subtle">{label("settings.recording.formatNoteValue")}</span>}
      />
    </SettingsGroupCard>
  );
}
