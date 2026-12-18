import { useCallback, useEffect, useState } from "react";
import {
  VOICE_LOCAL_TRANSCRIPTION_DEFAULT_MODEL,
  VOICE_LOCAL_TRANSCRIPTION_MODELS,
  type VoiceEngineProgressPayload,
  type VoiceEngineStatusPayload,
  type VoiceLocalTranscriptionModel,
} from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import { Switch } from "@/components/ui/switch.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { formatBytes } from "@/resource-manager/resourceUsageView.js";
import { SettingsGroupCard, SettingsRow } from "@/settings/SettingsPageParts.js";
import { VoiceLocalModelCards } from "@/settings/VoiceLocalModelCards.js";

/**
 * 设置页「语音 › 本地转写」区块（语音输入与会议助手共用同一套引擎）。
 *
 * 2026-12-17 起不再有「远程 ASR」标签页：远程识别统一由模型设置里的 provider 能力
 * 「语音识别（ASR）」承担，语音页只保留一个「启用本地转写」开关（默认关）。
 * 引擎与模型都不随安装包，用户点「下载」才从官方源（失败切镜像）下载；
 * 按档位列卡片（SenseVoice / Whisper Base / Whisper Small），下载完成后自动启用。
 * 本地失败回退 Provider 并把原因透出，不静默降级。
 *
 * 平台没有语音引擎桥（Web / 旧 preload）时整块不渲染——不摆一个点了没反应的按钮。
 */
function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

export function VoiceLocalTranscriptionSection() {
  const { intl } = useQuinIntl();
  const { settings, update } = useSettings();
  const platform = useOptionalPlatform();
  const label = useCallback(
    (id: string, values?: Record<string, string>) => intl.formatMessage({ id }, values),
    [intl],
  );

  const local = settings?.voice?.localTranscription;
  const model = local?.model ?? VOICE_LOCAL_TRANSCRIPTION_DEFAULT_MODEL;
  const enabled = local?.enabled === true;
  const [statuses, setStatuses] = useState<
    Partial<Record<VoiceLocalTranscriptionModel, VoiceEngineStatusPayload>>
  >({});
  const [progress, setProgress] = useState<VoiceEngineProgressPayload | null>(null);
  const [downloading, setDownloading] = useState<VoiceLocalTranscriptionModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enginePathDraft, setEnginePathDraft] = useState(local?.enginePath ?? "");

  const available =
    platform?.voiceEngineStatus !== undefined &&
    platform.voiceEngineDownload !== undefined &&
    platform.voiceEngineRemove !== undefined;
  const enginePath = local?.enginePath ?? "";

  // 设置快照回填（其它窗口改动 / 保存后刷新）时对齐输入框。
  useEffect(() => {
    setEnginePathDraft(enginePath);
  }, [enginePath]);

  const refreshStatus = useCallback(
    async (target: VoiceLocalTranscriptionModel): Promise<VoiceEngineStatusPayload | null> => {
      const statusFn = platform?.voiceEngineStatus;
      if (!statusFn) return null;
      try {
        const next = await statusFn(target);
        setStatuses((previous) => ({ ...previous, [target]: next }));
        setError(null);
        return next;
      } catch (cause) {
        setError(errorMessage(cause));
        return null;
      }
    },
    [platform],
  );

  // 各档位的就绪状态分别查询：用户可能只下载了其中一部分。
  useEffect(() => {
    if (!available) return;
    let cancelled = false;
    const statusFn = platform?.voiceEngineStatus;
    if (!statusFn) return;
    for (const option of VOICE_LOCAL_TRANSCRIPTION_MODELS) {
      void statusFn(option)
        .then((next) => {
          if (!cancelled) setStatuses((previous) => ({ ...previous, [option]: next }));
        })
        .catch((cause: unknown) => {
          if (!cancelled) setError(errorMessage(cause));
        });
    }
    return () => {
      cancelled = true;
    };
  }, [available, platform]);

  // 进度只来自本窗口发起的下载（main 按窗口定向广播）。
  useEffect(() => {
    const subscribe = platform?.onVoiceEngineProgress;
    if (!subscribe) return undefined;
    return subscribe(setProgress);
  }, [platform]);

  /**
   * 写入 `voice.localTranscription`。
   *
   * 关闭时传 `{ enabled: false }` 而不是删除字段：`normalizeVoiceSettings` 只保留显式启用的
   * 配置，传 false 会让整项从 setting.json 消失（于是 `voice` 为空时也整体回落 undefined）。
   */
  const saveLocal = useCallback(
    async (next: {
      enabled: boolean;
      model: VoiceLocalTranscriptionModel;
      enginePath?: string;
    }): Promise<void> => {
      const trimmedPath = next.enginePath?.trim();
      await update({
        voice: {
          ...settings?.voice,
          localTranscription: next.enabled
            ? {
                enabled: true,
                model: next.model,
                ...(trimmedPath ? { enginePath: trimmedPath } : {}),
              }
            : { enabled: false },
        },
      });
    },
    [settings?.voice, update],
  );

  const handleToggle = (checked: boolean): void => {
    void saveLocal({ enabled: checked, model, enginePath }).catch((cause: unknown) => {
      setError(errorMessage(cause));
    });
  };

  const handleUse = (option: VoiceLocalTranscriptionModel): void => {
    setError(null);
    void saveLocal({ enabled: true, model: option, enginePath }).catch((cause: unknown) => {
      setError(errorMessage(cause));
    });
  };

  const handleDownload = (option: VoiceLocalTranscriptionModel): void => {
    const downloadFn = platform?.voiceEngineDownload;
    if (!downloadFn) return;
    setDownloading(option);
    setError(null);
    setProgress(null);
    void downloadFn(option)
      .then(async () => {
        await refreshStatus(option);
        await saveLocal({ enabled: true, model: option, enginePath });
      })
      .catch((cause: unknown) => setError(errorMessage(cause)))
      .finally(() => {
        setDownloading(null);
        setProgress(null);
      });
  };

  const handleRemove = (): void => {
    const removeFn = platform?.voiceEngineRemove;
    if (!removeFn) return;
    setError(null);
    void removeFn()
      .then(async () => {
        setStatuses({});
        await saveLocal({ enabled: false, model, enginePath });
        await refreshStatus(model);
      })
      .catch((cause: unknown) => setError(errorMessage(cause)));
  };

  const commitEnginePath = (): void => {
    const trimmed = enginePathDraft.trim();
    if (trimmed === enginePath.trim()) return;
    void saveLocal({ enabled, model, enginePath: trimmed }).catch((cause: unknown) => {
      setError(errorMessage(cause));
    });
  };

  if (!available) return null;

  const percent =
    progress && progress.totalBytes > 0
      ? Math.min(Math.max((progress.receivedBytes / progress.totalBytes) * 100, 0), 100)
      : undefined;
  const totalSizeBytes = Math.max(
    ...VOICE_LOCAL_TRANSCRIPTION_MODELS.map((option) => statuses[option]?.sizeBytes ?? 0),
    0,
  );

  return (
    <div data-voice-local-section="true">
      <div className="mb-1 text-ui-base font-medium text-foreground">
        {label("settings.voice.local.title")}
      </div>
      <SettingsGroupCard>
        <SettingsRow
          label={label("settings.voice.local.enabled")}
          description={label("settings.voice.local.description")}
          control={
            <Switch
              checked={enabled}
              disabled={downloading !== null}
              onCheckedChange={handleToggle}
              aria-label={label("settings.voice.local.enabled")}
            />
          }
        />
        <div className="border-t border-border px-4 py-3">
          <div className="text-ui-base font-medium text-foreground">
            {label("settings.voice.local.model")}
          </div>
          <VoiceLocalModelCards
            selectedModel={model}
            enabled={enabled}
            statuses={statuses}
            downloading={downloading}
            progress={progress}
            percent={percent}
            onDownload={handleDownload}
            onUse={handleUse}
          />
          <p className="mt-3 text-ui-sm leading-5 text-foreground-subtle">
            {label("settings.voice.local.recommendation")}
          </p>
          {error !== null ? (
            <div className="mt-2 break-words text-ui-sm text-destructive" role="alert">
              {error}
            </div>
          ) : null}
          {totalSizeBytes > 0 ? (
            <div className="mt-3 flex justify-end">
              <Button
                variant="destructive"
                size="sm"
                disabled={downloading !== null}
                onClick={handleRemove}
              >
                {label("settings.voice.local.remove", { size: formatBytes(totalSizeBytes) })}
              </Button>
            </div>
          ) : null}
        </div>
        <SettingsRow
          label={label("settings.voice.local.enginePath")}
          controlLayout="wide"
          control={
            <Input
              aria-label={label("settings.voice.local.enginePath")}
              className="w-full"
              disabled={downloading !== null || !enabled}
              placeholder={statuses[model]?.rootDir ?? ""}
              size="lg"
              value={enginePathDraft}
              onChange={(event) => setEnginePathDraft(event.target.value)}
              onBlur={commitEnginePath}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitEnginePath();
                }
              }}
            />
          }
        />
      </SettingsGroupCard>
    </div>
  );
}
