import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { recordShortcutBinding, setShortcutRecordingActive } from "@/shortcuts/bindings.js";
import { formatShortcutBindingLabel } from "@/shortcuts/label.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import { cn } from "@/components/lib/utils.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";

/**
 * 语音设置（对齐官方 m3 精简形态）：仅保留 麦克风 + 听写组（按住/切换快捷键）。
 * 转写服务商、合成、语言、全局热键等重配置已按需求移除——听写走系统默认麦克风即可开箱即用。
 *
 * 快捷键持久化在 localStorage（luan-voice-dictation-shortcuts）：听写快捷键是
 * **本机输入习惯**，不是跨设备同步的账号配置。
 * 麦克风设备同理（luan-voice-mic-device）。
 */

const SHORTCUTS_KEY = "luan-voice-dictation-shortcuts";
const MIC_KEY = "luan-voice-mic-device";

interface DictationShortcuts {
  readonly hold: string;
  readonly toggle: string;
}

const DEFAULT_SHORTCUTS: DictationShortcuts = { hold: "", toggle: "" };

function readShortcuts(): DictationShortcuts {
  try {
    const raw = window.localStorage.getItem(SHORTCUTS_KEY);
    if (raw === null) return DEFAULT_SHORTCUTS;
    return { ...DEFAULT_SHORTCUTS, ...(JSON.parse(raw) as Partial<DictationShortcuts>) };
  } catch {
    return DEFAULT_SHORTCUTS;
  }
}

function writeShortcuts(shortcuts: DictationShortcuts): void {
  try {
    window.localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(shortcuts));
  } catch {
    // 隐私模式下 localStorage 可能被禁：静默降级为会话内生效。
  }
}

type RecordingKind = "hold" | "toggle" | null;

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
  const { intl } = useLuanIntl();
  const label = useCallback((id: string) => intl.formatMessage({ id }), [intl]);
  const [micDeviceId, setMicDeviceId] = useState<string>("");
  const [micDevices, setMicDevices] = useState<readonly MediaDeviceInfo[]>([]);
  const [shortcuts, setShortcuts] = useState<DictationShortcuts>(() => readShortcuts());
  const [recording, setRecording] = useState<RecordingKind>(null);
  const areaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShortcuts(readShortcuts());
    const saved = window.localStorage.getItem(MIC_KEY);
    if (saved !== null) setMicDeviceId(saved);
  }, []);

  // 枚举音频输入设备（无权限时 label 为空，只显示设备 ID 截断）。
  useEffect(() => {
    let disposed = false;
    const enumerate = (): void => {
      void navigator.mediaDevices
        ?.enumerateDevices()
        .then((devices) => {
          if (disposed) return;
          setMicDevices(devices.filter((device) => device.kind === "audioinput"));
        })
        .catch(() => {});
    };
    enumerate();
    navigator.mediaDevices?.addEventListener("devicechange", enumerate);
    return () => {
      disposed = true;
      navigator.mediaDevices?.removeEventListener("devicechange", enumerate);
    };
  }, []);

  const persistMic = useCallback((deviceId: string): void => {
    try {
      window.localStorage.setItem(MIC_KEY, deviceId);
    } catch {
      // 隐私模式下降级为会话内生效。
    }
  }, []);

  // 录制期间让出全局键位（与全局热键录制同一套机制）。
  useEffect(() => {
    setShortcutRecordingActive(recording !== null);
    return () => {
      setShortcutRecordingActive(false);
    };
  }, [recording]);

  useEffect(() => {
    if (recording === null) return undefined;
    const kind = recording;
    const onKey = (event: KeyboardEvent): void => {
      event.preventDefault();
      event.stopPropagation();
      const recorded = recordShortcutBinding(event);
      if (recorded.kind === "pending") return;
      const accelerator = recorded.kind === "binding" ? recorded.binding : "";
      setShortcuts((current) => ({
        ...current,
        [kind]: accelerator,
      }));
      writeShortcuts({
        ...readShortcuts(),
        [kind]: accelerator,
      });
      setRecording(null);
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
    };
  }, [recording]);

  const shortcutButton = (kind: "hold" | "toggle"): ReactNode => {
    const isRecording = recording === kind;
    const value = shortcuts[kind];
    return (
      <button
        className={cn(
          "flex h-8 min-w-32 items-center justify-center rounded-md border border-border px-3 text-ui-sm",
          isRecording
            ? "border-brand text-brand"
            : value !== ""
              ? "text-foreground"
              : "text-foreground-subtlest",
        )}
        type="button"
        onBlur={() => { if (recording === kind) setRecording(null); }}
        onClick={() => setRecording(kind)}
      >
        {isRecording
          ? label("settings.voice.dictation.recording")
          : value !== ""
            ? formatShortcutBindingLabel(value)
            : label("settings.voice.dictation.unset")}
      </button>
    );
  };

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

      {/* 麦克风（对齐官方：用于听写语音输入） */}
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
                  .filter((device) => device.deviceId !== "default")
                  .map((device) => (
                    <SelectItem key={device.deviceId} value={device.deviceId}>
                      {device.label || device.deviceId.slice(0, 12)}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          }
        />
      </SettingsGroupCard>

      {/* 听写组（对齐官方：按住 / 切换两种听写快捷键） */}
      <div>
        <div className="mb-1 text-ui-base font-medium text-foreground">
          {label("settings.voice.dictation.title")}
        </div>
        <SettingsGroupCard>
          <SettingsRow
            label={label("settings.voice.dictation.hold")}
            description={label("settings.voice.dictation.holdHint")}
            control={shortcutButton("hold")}
          />
          <SettingsRow
            label={label("settings.voice.dictation.toggle")}
            description={label("settings.voice.dictation.toggleHint")}
            control={shortcutButton("toggle")}
          />
        </SettingsGroupCard>
      </div>
    </div>
  );
}
