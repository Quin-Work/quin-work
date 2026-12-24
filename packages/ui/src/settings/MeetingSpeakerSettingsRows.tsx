import {
  MEETING_SPEAKER_DISPLAY_MODES,
  type MeetingSettings,
  type MeetingSpeakerDisplayMode,
} from "@quin/shared";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Switch } from "@/components/ui/switch.js";
import { useAudioInputDevices } from "@/hooks/useAudioInputDevices.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";

/**
 * 会议设置里的「音频 / 识别语言 / 说话人」相关行。
 * 从 `MeetingSettingsSection` 拆出，避免单文件触发行数上限（oxlint max-lines）。
 */
export interface MeetingSettingsRowsProps {
  readonly current: MeetingSettings;
  readonly save: (patch: Partial<MeetingSettings>) => void;
  readonly label: (id: string, values?: Record<string, string>) => string;
}

/**
 * 识别语言选项：auto 表示跟随本地识别自动判定；其余为常见语言提示码。
 * 选项文案键 `settings.meeting.languageOption.*` 由 Task 17 统一补齐 10 个 locale。
 */
const MEETING_LANGUAGE_OPTIONS = [
  { value: "auto", labelId: "settings.meeting.languageAuto" },
  { value: "zh", labelId: "settings.meeting.languageOption.zh" },
  { value: "en", labelId: "settings.meeting.languageOption.en" },
  { value: "ja", labelId: "settings.meeting.languageOption.ja" },
  { value: "ko", labelId: "settings.meeting.languageOption.ko" },
  { value: "yue", labelId: "settings.meeting.languageOption.yue" },
] as const;

const SPEAKER_DISPLAY_OPTIONS = [
  { value: "name", labelId: "settings.meeting.speakerDisplay.name" },
  { value: "name-number", labelId: "settings.meeting.speakerDisplay.nameNumber" },
  { value: "number", labelId: "settings.meeting.speakerDisplay.number" },
] as const;

/** 麦克风设备 + 识别语言。 */
export function MeetingAudioSettingsRows({
  current,
  save,
  label,
}: MeetingSettingsRowsProps) {
  const { devices: micDevices } = useAudioInputDevices();

  return (
    <>
      <SettingsRow
        label={label("settings.meeting.micDevice")}
        description={label("settings.meeting.micDeviceHint")}
        control={
          <Select
            value={current.micDeviceId ? current.micDeviceId : "default"}
            onValueChange={(value) => save({ micDeviceId: value === "default" ? "" : value })}
          >
            <SelectTrigger aria-label={label("settings.meeting.micDevice")} size="lg">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="default">
                {label("settings.voice.microphoneDefault")}
              </SelectItem>
              {micDevices
                // 空 deviceId 是「未授权」时的占位，不能作为 SelectItem value（Radix 会抛错）；
                // 伪设备 "default" 由上面的哨兵代表，这里排除并去重（同语音设置）。
                .filter((device) => device.deviceId !== "" && device.deviceId !== "default")
                .filter(
                  (device, index, all) =>
                    all.findIndex((candidate) => candidate.deviceId === device.deviceId) === index,
                )
                .map((device, index) => (
                  <SelectItem key={device.deviceId} value={device.deviceId}>
                    {device.label ||
                      `${label("settings.meeting.micDevice")} ${String(index + 1)}`}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.meeting.language")}
        description={label("settings.meeting.languageHint")}
        control={
          <Select
            value={current.language ?? "auto"}
            onValueChange={(value) => save({ language: value === "auto" ? "" : value })}
          >
            <SelectTrigger aria-label={label("settings.meeting.language")} size="lg">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {MEETING_LANGUAGE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {label(option.labelId)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
    </>
  );
}

/** 说话人显示 + 猜名 / 回声去重 / 挂断自动结束 / 实时增量纪要。 */
export function MeetingSpeakerSettingsRows({
  current,
  save,
  label,
}: MeetingSettingsRowsProps) {
  return (
    <>
      <SettingsRow
        label={label("settings.meeting.speakerDisplay")}
        description={label("settings.meeting.speakerDisplayHint")}
        control={
          <Select
            value={current.speakerDisplayMode}
            onValueChange={(value) => {
              if ((MEETING_SPEAKER_DISPLAY_MODES as readonly string[]).includes(value)) {
                save({ speakerDisplayMode: value as MeetingSpeakerDisplayMode });
              }
            }}
          >
            <SelectTrigger aria-label={label("settings.meeting.speakerDisplay")} size="lg">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {SPEAKER_DISPLAY_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {label(option.labelId)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.meeting.speakerGuess")}
        description={label("settings.meeting.speakerGuessHint")}
        control={
          <Switch
            checked={current.speakerGuessEnabled}
            onCheckedChange={(checked) => save({ speakerGuessEnabled: checked === true })}
            aria-label={label("settings.meeting.speakerGuess")}
          />
        }
      />
      <SettingsRow
        label={label("settings.meeting.echoDedupe")}
        description={label("settings.meeting.echoDedupeHint")}
        control={
          <Switch
            checked={current.echoDedupeEnabled}
            onCheckedChange={(checked) => save({ echoDedupeEnabled: checked === true })}
            aria-label={label("settings.meeting.echoDedupe")}
          />
        }
      />
      <SettingsRow
        label={label("settings.meeting.autoEnd")}
        description={label("settings.meeting.autoEndHint")}
        control={
          <Switch
            checked={current.autoEndEnabled}
            onCheckedChange={(checked) => save({ autoEndEnabled: checked === true })}
            aria-label={label("settings.meeting.autoEnd")}
          />
        }
      />
      <SettingsRow
        label={label("settings.meeting.incrementalSummary")}
        description={label("settings.meeting.incrementalSummaryHint")}
        control={
          <Switch
            checked={current.incrementalSummaryEnabled}
            onCheckedChange={(checked) => save({ incrementalSummaryEnabled: checked === true })}
            aria-label={label("settings.meeting.incrementalSummary")}
          />
        }
      />
    </>
  );
}
