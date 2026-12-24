import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCwIcon } from "lucide-react";
import { normalizeMeetingSettings, type MeetingSettings } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { MeetingAppsMultiSelect } from "@/settings/MeetingAppsMultiSelect.js";
import {
  MeetingAudioSettingsRows,
  MeetingSpeakerSettingsRows,
} from "@/settings/MeetingSpeakerSettingsRows.js";
import { cn } from "@/components/lib/utils.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { Switch } from "@/components/ui/switch.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useProviderSettingsView } from "@/hooks/useProviderSettingsView.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { findReadyProviderForCapability } from "@/v4/composer/voiceTranscriptionAvailability.js";
import { SettingsRow } from "@/settings/SettingsPageParts.js";

/**
 * 设置 › 会议助手（P4）。
 *
 * 所有开关都写入 `settings.meeting`（shared 的 `MeetingSettings`）；缺省值由
 * `normalizeMeetingSettings` 补齐。这里不提供「开始记录」——录制入口在主视图，
 * 设置页只负责策略与隐私说明。
 */
const COOLDOWN_OPTIONS = [5, 15, 30, 60, 120] as const;
const RETENTION_OPTIONS = [0, 30, 90, 180, 365] as const;

export function MeetingSettingsSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const platform = useOptionalPlatform();
  const current = useMemo(() => normalizeMeetingSettings(settings?.meeting), [settings?.meeting]);
  const [extraAppsDraft, setExtraAppsDraft] = useState(current.extraApps.join(", "));
  const [engineReady, setEngineReady] = useState<boolean | null>(null);
  /** 声纹模型是否就绪；null = 未知（平台/旧 preload 未返回 speakerReady）。 */
  const [speakerReady, setSpeakerReady] = useState<boolean | null>(null);
  const [speakerDownloading, setSpeakerDownloading] = useState(false);
  const [speakerError, setSpeakerError] = useState<string | null>(null);

  const label = useCallback(
    (id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values),
    [intl],
  );

  useEffect(() => {
    setExtraAppsDraft(current.extraApps.join(", "));
  }, [current.extraApps]);

  const voiceEngineStatus = platform?.voiceEngineStatus;
  const localTranscriptionEnabled = settings?.voice?.localTranscription?.enabled === true;
  const providerSettingsRead = useProviderSettingsView();
  const providerView =
    providerSettingsRead.state.status === "ready" ? providerSettingsRead.state.view : null;
  // 远程识别改由模型设置里的「语音识别（ASR）」能力承担（不再有独立的远程 ASR 配置）。
  const remoteAsrReady = findReadyProviderForCapability(providerView, "stt") !== null;
  const refreshEngine = useCallback(() => {
    // 会议转写跟随配置：本地转写开启看本地引擎；否则看是否有可用的 ASR 能力 provider。
    if (!localTranscriptionEnabled) {
      setEngineReady(remoteAsrReady);
      setSpeakerReady(null);
      return;
    }
    if (!voiceEngineStatus) {
      setEngineReady(false);
      setSpeakerReady(null);
      return;
    }
    void voiceEngineStatus()
      .then((status) => {
        setEngineReady(status.ready);
        // 旧 preload 的 status 不含 speakerReady：按未知处理，不误报模型缺失。
        setSpeakerReady(typeof status.speakerReady === "boolean" ? status.speakerReady : null);
      })
      .catch(() => {
        setEngineReady(false);
        setSpeakerReady(null);
      });
  }, [localTranscriptionEnabled, remoteAsrReady, voiceEngineStatus]);

  useEffect(() => {
    refreshEngine();
  }, [refreshEngine]);

  /** 老用户升级后 ASR 已就绪但缺 CAM++ 声纹模型：只补下载声纹模型并刷新状态。 */
  const handleEnsureSpeakerModel = useCallback(async (): Promise<void> => {
    const ensure = platform?.voiceEngineEnsureSpeakerModel;
    if (!ensure) return;
    setSpeakerDownloading(true);
    setSpeakerError(null);
    try {
      const status = await ensure();
      setEngineReady(status.ready);
      setSpeakerReady(typeof status.speakerReady === "boolean" ? status.speakerReady : null);
    } catch (cause) {
      setSpeakerError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setSpeakerDownloading(false);
    }
  }, [platform]);

  const save = useCallback(
    (patch: Partial<MeetingSettings>) => {
      void update({ meeting: normalizeMeetingSettings({ ...current, ...patch }) });
    },
    [current, update],
  );

  const commitExtraApps = useCallback(() => {
    const next = extraAppsDraft
      .split(/[,，\n]/u)
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    save({ extraApps: next });
  }, [extraAppsDraft, save]);

  return (
    <div className="flex flex-col gap-3" data-testid="settings-meeting-section">
      <SettingsRow
        label={label("settings.meeting.detectEnabled")}
        description={label("settings.meeting.detectEnabledHint")}
        control={
          <Switch
            checked={current.detectEnabled}
            onCheckedChange={(checked) => save({ detectEnabled: checked === true })}
            aria-label={label("settings.meeting.detectEnabled")}
          />
        }
      />
      <SettingsRow
        label={label("settings.meeting.cooldown")}
        description={label("settings.meeting.cooldownHint")}
        control={
          <Select
            value={String(current.detectCooldownMinutes)}
            onValueChange={(value) =>
              save({ detectCooldownMinutes: Number.parseInt(value, 10) })
            }
          >
            <SelectTrigger aria-label={label("settings.meeting.cooldown")} size="lg">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {COOLDOWN_OPTIONS.map((minutes) => (
                <SelectItem key={minutes} value={String(minutes)}>
                  {label("settings.meeting.cooldownOption", { minutes: String(minutes) })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.meeting.systemAudio")}
        description={label("settings.meeting.systemAudioHint")}
        control={
          <Switch
            checked={current.captureSystemAudio}
            onCheckedChange={(checked) => save({ captureSystemAudio: checked === true })}
            aria-label={label("settings.meeting.systemAudio")}
          />
        }
      />
      <SettingsRow
        label={label("settings.meeting.retention")}
        description={label("settings.meeting.retentionHint")}
        control={
          <Select
            value={String(current.retentionDays)}
            onValueChange={(value) => save({ retentionDays: Number.parseInt(value, 10) })}
          >
            <SelectTrigger aria-label={label("settings.meeting.retention")} size="lg">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {RETENTION_OPTIONS.map((days) => (
                <SelectItem key={days} value={String(days)}>
                  {days === 0
                    ? label("settings.meeting.retentionForever")
                    : label("settings.meeting.retentionDays", { days: String(days) })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <SettingsRow
        label={label("settings.meeting.apps")}
        description={label("settings.meeting.appsHint")}
        controlLayout="wide"
        align="start"
        control={
          <MeetingAppsMultiSelect
            enabledApps={current.enabledApps}
            onChange={(next) => save({ enabledApps: next })}
            label={label}
          />
        }
      />
      <SettingsRow
        label={label("settings.meeting.extraAppsAdvanced")}
        description={label("settings.meeting.extraAppsHint")}
        controlLayout="wide"
        control={
          <Input
            aria-label={label("settings.meeting.extraAppsAdvanced")}
            placeholder="obs.exe, my-meeting.exe"
            value={extraAppsDraft}
            onChange={(event) => setExtraAppsDraft(event.target.value)}
            onBlur={commitExtraApps}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitExtraApps();
              }
            }}
          />
        }
      />
      {/* 麦克风与识别语言 */}
      <MeetingAudioSettingsRows current={current} save={save} label={label} />
      <SettingsRow
        label={label("settings.meeting.engine")}
        description={label("settings.meeting.engineHint")}
        control={
          <div className="flex items-center justify-end gap-2">
            <span
              data-testid="meeting-engine-status"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-ui-xs",
                engineReady === true
                  ? "border-success/40 text-success"
                  : engineReady === false
                    ? "border-warning/40 text-warning"
                    : "border-border text-foreground-subtle",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  engineReady === true
                    ? "bg-success"
                    : engineReady === false
                      ? "bg-warning"
                      : "bg-foreground-subtlest",
                )}
                aria-hidden="true"
              />
              {engineReady === null
                ? label("settings.meeting.engineStatus.checking")
                : engineReady
                  ? label("settings.meeting.engineStatus.ready")
                  : label("settings.meeting.engineStatus.missing")}
            </span>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={label("settings.meeting.engineRecheck")}
              onClick={() => {
                refreshEngine();
                providerSettingsRead.reload();
              }}
            >
              <RefreshCwIcon className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        }
      />
      {/* 老用户升级后 ASR 引擎已就绪但缺 CAM++ 声纹模型：提示并可只补下载声纹模型 */}
      {engineReady === true && speakerReady === false ? (
        <SettingsRow
          label={label("settings.meeting.speakerModel")}
          description={
            speakerError
              ? `${label("settings.meeting.speakerModelMissing")} ${label(
                  "settings.meeting.speakerModelFailed",
                  { error: speakerError },
                )}`
              : label("settings.meeting.speakerModelMissing")
          }
          control={
            platform?.voiceEngineEnsureSpeakerModel ? (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={speakerDownloading}
                onClick={() => void handleEnsureSpeakerModel()}
              >
                {speakerDownloading
                  ? label("settings.meeting.speakerModelDownloading")
                  : label("settings.meeting.speakerModelDownload")}
              </Button>
            ) : undefined
          }
        />
      ) : null}
      {/* 说话人显示 / 猜名 / 回声去重 / 挂断自动结束 / 实时增量纪要 */}
      <MeetingSpeakerSettingsRows current={current} save={save} label={label} />
      <p className="m-0 max-w-2xl text-ui-sm text-foreground-subtle">
        {label("settings.meeting.privacy")}
      </p>
      <p className="m-0 max-w-2xl text-ui-sm text-foreground-subtle">
        {label("settings.meeting.platformNote")}
      </p>
    </div>
  );
}
