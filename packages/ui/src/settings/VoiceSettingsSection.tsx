import { useCallback, useEffect, useState } from "react";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import { VoiceLocalTranscriptionSection } from "@/settings/VoiceLocalTranscriptionSection.js";
import { useAudioInputDevices } from "@/hooks/useAudioInputDevices.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";

/**
 * 语音设置：麦克风 + 本地转写。
 * 转写服务商、合成、语言、全局热键等重配置已按需求移除；听写快捷键面板也已移除
 * （右 Alt 的按住语音输入由启动器/B 端主窗统一处理）。麦克风设备仍存本机
 * （quin-voice-mic-device）。
 */
const MIC_KEY = "quin-voice-mic-device";

export function VoiceSettingsSection({
  showTitle = false,
}: {
  readonly showTitle?: boolean;
  // 迁移期兼容：SettingsPage 还在传这些 props，精简版一律忽略。
  readonly initialVoice?: unknown;
  readonly transcriptionProviders?: unknown;
  readonly synthesisProviders?: unknown;
  readonly shortcutOverrides?: unknown;
  readonly onSave?: (voice: unknown) => void;
}) {
  const { intl } = useQuinIntl();
  const label = useCallback((id: string) => intl.formatMessage({ id }), [intl]);
  const [micDeviceId, setMicDeviceId] = useState<string>("");
  const { devices: micDevices } = useAudioInputDevices();

  useEffect(() => {
    const saved = window.localStorage.getItem(MIC_KEY);
    if (saved !== null) setMicDeviceId(saved);
  }, []);

  const persistMic = useCallback((deviceId: string): void => {
    try {
      window.localStorage.setItem(MIC_KEY, deviceId);
    } catch {
      // 隐私模式下降级为会话内生效。
    }
  }, []);

  return (
    <div className="flex flex-col gap-6" data-voice-section="true">
      {/* 语音节描述（对齐其它节：标题下有描述 + 与内容有间距） */}
      <div>
        <div className="text-ui-base text-foreground-subtle">
          {label("settings.voice.description")}
        </div>
        <div className="mt-4" />
      </div>

      {showTitle ? (
        <div className="text-ui-lg font-medium text-foreground">
          {label("settings.voice.title")}
        </div>
      ) : null}

      {/* 麦克风（用于听写语音输入） */}
      <SettingsGroupCard>
        <SettingsRow
          label={label("settings.voice.microphone")}
          description={label("settings.voice.microphoneHint")}
          control={
            <Select
              value={micDeviceId === "" ? "default" : micDeviceId}
              onValueChange={(value) => {
                setMicDeviceId(value);
                persistMic(value === "default" ? "" : value);
              }}
            >
              <SelectTrigger
                aria-label={label("settings.voice.microphone")}
                className="w-44 justify-between"
                data-voice-mic="true"
                size="lg"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectItem value="default">
                  {label("settings.voice.microphoneDefault")}
                </SelectItem>
                {micDevices
                  // 空 deviceId 是「未授权」时的占位，不能作为 SelectItem value（Radix 会抛错）；
                  // 伪设备 "default" 由上面的哨兵代表，这里排除并去重。
                  .filter((device) => device.deviceId !== "" && device.deviceId !== "default")
                  .filter(
                    (device, index, all) =>
                      all.findIndex((candidate) => candidate.deviceId === device.deviceId) ===
                      index,
                  )
                  .map((device, index) => (
                    <SelectItem key={device.deviceId} value={device.deviceId}>
                      {device.label || `${label("settings.voice.microphone")} ${index + 1}`}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          }
        />
      </SettingsGroupCard>

      {/* 本地转写（引擎与模型运行时按需下载，语音输入与会议助手共用） */}
      <VoiceLocalTranscriptionSection />
    </div>
  );
}
