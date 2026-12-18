import {
  VOICE_LOCAL_TRANSCRIPTION_MODELS,
  type VoiceEngineProgressPayload,
  type VoiceEngineStatusPayload,
  type VoiceLocalTranscriptionModel,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { cn } from "@/components/lib/utils.js";
import { Progress } from "@/components/ui/progress.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { formatBytes } from "@/resource-manager/resourceUsageView.js";
import { SettingsBadge } from "@/settings/SettingsPageParts.js";
import { StatusDot } from "@/settings/StatusDot.js";

/** 各档位的展示信息（体积与引擎资产清单里的文件总大小一致）。 */
const MODEL_PRESENTATION: Record<
  VoiceLocalTranscriptionModel,
  { label: string; descriptionId: string; sizeBytes: number }
> = {
  sensevoice: {
    label: "SenseVoice",
    descriptionId: "settings.voice.local.sensevoiceDescription",
    sizeBytes: 239_549_735,
  },
  "whisper-base": {
    label: "Whisper Base",
    descriptionId: "settings.voice.local.whisperBaseDescription",
    sizeBytes: 160_609_290,
  },
  "whisper-small": {
    label: "Whisper Small",
    descriptionId: "settings.voice.local.whisperDescription",
    sizeBytes: 375_485_327,
  },
};

/** 下载源只展示主机名：完整 URL 太长，用户关心的是「走的是官方还是镜像」。 */
function sourceHost(source: string): string {
  try {
    return new URL(source).host;
  } catch {
    return source;
  }
}

/**
 * 「本地识别」的模型卡片列表（对齐 huiyi 的模型选择页）。
 *
 * 每张卡显示名称、语言/精度描述、体积与自己的下载状态；当前档位高亮。
 * 纯展示组件：下载、使用、进度都由父组件持有（父组件负责与设置和引擎 IPC 交互）。
 */
export function VoiceLocalModelCards({
  selectedModel,
  enabled,
  statuses,
  downloading,
  progress,
  percent,
  onDownload,
  onUse,
}: {
  selectedModel: VoiceLocalTranscriptionModel;
  enabled: boolean;
  statuses: Partial<Record<VoiceLocalTranscriptionModel, VoiceEngineStatusPayload>>;
  downloading: VoiceLocalTranscriptionModel | null;
  progress: VoiceEngineProgressPayload | null;
  percent: number | undefined;
  onDownload: (model: VoiceLocalTranscriptionModel) => void;
  onUse: (model: VoiceLocalTranscriptionModel) => void;
}) {
  const { intl } = useQuinIntl();
  const label = (id: string) => intl.formatMessage({ id });

  return (
    <div className="mt-3 flex flex-col gap-2">
      {VOICE_LOCAL_TRANSCRIPTION_MODELS.map((option) => {
        const presentation = MODEL_PRESENTATION[option];
        const ready = statuses[option]?.ready === true;
        const selected = option === selectedModel;
        const isDownloading = downloading === option;
        return (
          <div
            key={option}
            className={cn(
              "flex items-start justify-between gap-4 rounded-lg border p-3",
              selected ? "border-input-border-focused bg-accent" : "border-border",
            )}
          >
            <div className="min-w-0">
              <div className="text-ui-base font-medium text-foreground">
                {presentation.label}
              </div>
              <div className="mt-0.5 text-ui-sm leading-5 text-foreground-subtle">
                {`${label(presentation.descriptionId)} · ${formatBytes(
                  presentation.sizeBytes,
                )}`}
              </div>
              {isDownloading ? (
                <div className="mt-2 flex min-w-0 items-center gap-2">
                  <Progress
                    className="w-40"
                    value={percent}
                    indeterminate={percent === undefined}
                  />
                  {percent === undefined ? null : (
                    <span className="text-ui-sm tabular-nums text-foreground-subtle">
                      {`${Math.round(percent)}%`}
                    </span>
                  )}
                  {progress ? (
                    <span className="min-w-0 truncate text-ui-sm text-foreground-subtlest">
                      {sourceHost(progress.source)}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2 pt-0.5">
              {isDownloading ? (
                <StatusDot tone="amber" spinning />
              ) : ready && selected && enabled ? (
                <SettingsBadge>{label("settings.voice.local.inUse")}</SettingsBadge>
              ) : ready ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={downloading !== null}
                  onClick={() => onUse(option)}
                >
                  {label("settings.voice.local.use")}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={downloading !== null}
                  onClick={() => onDownload(option)}
                >
                  {label("settings.voice.local.download")}
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
