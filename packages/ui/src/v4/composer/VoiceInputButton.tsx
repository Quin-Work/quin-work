// 输入框里的麦克风按钮（PRD-Quin-Work.md FR-14「语音输入」）。
//
// 三个状态的呈现都是**为了回答用户唯一关心的问题**：
//   · idle         —— 能录，点了就开始；
//   · recording    —— 正在录（红点 + 计时 + 停止），Alt 点按可取消（不收尾、不转写）；
//   · transcribing —— 已经停了，正在等文字（此时按钮不可再点，避免并发两段录音）。
//
// 失败用 toast，不占输入框：转写是输入手段，失败了用户还要继续打字。

import { useCallback, useEffect } from "react";
import { LoaderIcon, MicIcon, SquareIcon } from "lucide-react";
import type { CommandAck } from "@quin/shared/quin-protocol-v4";
import { isDeepSeekAsrBaseUrl, TID_V4_VOICE_INPUT_BUTTON } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { toast } from "@/components/ui/toast.js";
import { useProviderSettingsView } from "@/hooks/useProviderSettingsView.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { setPendingSettingsSection } from "@/lib/settingsNavigation.js";
import { useOptionalTabStore } from "@/store/TabStoreProvider.js";
import {
  formatVoiceElapsed,
  useVoiceTranscription,
  type VoiceTranscriptionInput,
} from "@/v4/composer/useVoiceTranscription.js";
import {
  findReadyProviderForCapability,
  resolveVoiceRecordingAvailability,
} from "@/v4/composer/voiceTranscriptionAvailability.js";
import { formatVoiceByteLimitKb, voiceFailureMessageId } from "@/v4/composer/voiceRecording.js";
import { prepareVoicePayloadForDeepSeekAsr } from "@/v4/composer/voiceWav.js";
import { useLauncherHotkeyTrigger, useVoiceHotkeyTrigger } from "@/voice/useVoiceGlobalHotkey.js";

export interface VoiceInputButtonProps {
  disabled?: boolean;
  /** 转写命令（宿主注入；缺省时按钮不渲染——没有命令通路就没有语音输入）。 */
  transcribe: (payload: VoiceTranscriptionInput) => Promise<CommandAck>;
  /** 识别出的文字交给输入框。 */
  onTranscribed: (text: string) => void;
}

export function VoiceInputButton({
  disabled = false,
  transcribe,
  onTranscribed,
}: VoiceInputButtonProps) {
  const { intl } = useQuinIntl();
  const handleTranscribed = useCallback(
    (text: string) => {
      onTranscribed(text);
    },
    [onTranscribed],
  );
  const { settings } = useSettings();
  const platform = useOptionalPlatform();
  const providerSettingsRead = useProviderSettingsView();
  const providerView =
    providerSettingsRead.state.status === "ready" ? providerSettingsRead.state.view : null;
  const openSettingsTab = useOptionalTabStore((state) => state.openSettingsTab);
  // 本地转写失败时把原因透出再回退 Provider：降级可以，静默不行。
  const handleLocalFallback = useCallback((message: string) => {
    toast(message);
  }, []);
  const localTranscriptionEnabled = settings?.voice?.localTranscription?.enabled === true;
  // 录音门禁：本地转写关闭且没有任何勾了「语音识别（ASR）」的可用 provider 时，
  // 不直接开录，提示用户先去设置页完成配置。
  const availability = resolveVoiceRecordingAvailability({
    localEnabled: localTranscriptionEnabled,
    providerView,
  });
  const sttProvider = findReadyProviderForCapability(providerView, "stt");
  // 目标 ASR provider 是 DeepSeek 时把浏览器录出的 WebM 转成 WAV（官方只收 WAV / Ogg Opus）。
  const needsDeepSeekWav =
    sttProvider !== null &&
    isDeepSeekAsrBaseUrl(sttProvider.effectiveConfig.api?.baseUrl ?? "");
  const promptVoiceSettings = useCallback(() => {
    setPendingSettingsSection("voice");
    openSettingsTab?.();
  }, [openSettingsTab]);
  const promptNotConfigured = useCallback(() => {
    toast(intl.formatMessage({ id: "chat.composer.voice.notConfigured" }), {
      variant: "warning",
      durationMs: 6000,
      dedupeKey: "voice-not-configured",
      actionLabel: intl.formatMessage({ id: "chat.composer.voice.goSettings" }),
      onAction: promptVoiceSettings,
    });
  }, [intl, promptVoiceSettings]);
  const { status, elapsedMs, failure, start, stop, cancel, clearFailure } = useVoiceTranscription({
    onTranscribed: handleTranscribed,
    transcribe,
    localTranscription: settings?.voice?.localTranscription,
    transcribeLocal: platform?.voiceEngineTranscribe,
    onLocalFallback: handleLocalFallback,
    ...(needsDeepSeekWav ? { preparePayload: prepareVoicePayloadForDeepSeekAsr } : {}),
  });
  // 产品口径（2026-12-14）：tooltip 不再显示「录音将上传至 …」。

  /**
   * 全局热键（FR-14.14 ③）：按钮与热键是同一条录音通路上的两个入口，行为必须一致——
   * 录制中 → 停止；转写中 → 什么都不做（与按钮 disabled 同理）；否则开始。
   * 「开关关着」或「注册没成功」时这条回调根本不会触发（由 runtime 把关）。
   */
  const toggleVoiceFromHotkey = useCallback(() => {
    if (status === "transcribing") {
      return;
    }
    if (status === "recording") {
      stop();
      return;
    }
    if (!availability.ready) {
      promptNotConfigured();
      return;
    }
    start();
  }, [availability.ready, promptNotConfigured, status, start, stop]);

  useVoiceHotkeyTrigger(toggleVoiceFromHotkey);
  // 主窗聚焦时右 Alt 被转发到工作区：按住开始录音、松开结束（按住说话），
  // 与启动器的长按右 Alt 听写语义保持一致。
  useLauncherHotkeyTrigger((payload) => {
    if (payload.type === "down") {
      if (status === "idle") {
        if (!availability.ready) {
          promptNotConfigured();
          return;
        }
        start();
      }
      return;
    }
    if (status === "recording") {
      stop();
    }
  });
  useEffect(() => {
    const handler = () => toggleVoiceFromHotkey();
    window.addEventListener("quin:voice-input-toggle", handler);
    return () => window.removeEventListener("quin:voice-input-toggle", handler);
  }, [toggleVoiceFromHotkey]);

  useEffect(() => {
    if (!failure) return;
    // 服务端/CLI 已经给了一句具体的话（例如「没有可用于语音转写的 provider」）就用它；
    // 浏览器侧判定的失败（无麦克风权限、录到 0 字节、超上限）用本地文案。
    const message = failure.message?.trim();
    toast(
      message && message.length > 0
        ? message
        : intl.formatMessage(
            { id: voiceFailureMessageId(failure.reason) },
            { limit: formatVoiceByteLimitKb() },
          ),
    );
    clearFailure();
  }, [clearFailure, failure, intl]);

  const recording = status === "recording";
  const transcribing = status === "transcribing";
  const baseTitle = transcribing
    ? intl.formatMessage({ id: "chat.composer.voice.transcribing" })
    : recording
      ? intl.formatMessage(
          { id: "chat.composer.voice.recording" },
          { elapsed: formatVoiceElapsed(elapsedMs) },
        )
      : intl.formatMessage({ id: "chat.composer.voice.holdHint" });
  const title = baseTitle;

  return (
    // 提示走统一 ControlHintTooltip：2026-09-22 的更新风暴曾让 composer 整块崩掉，
    // 但根因是 useCollabComposerRoom 的 transport 每次渲染换身份（已修），不是这层。
    <ControlHintTooltip title={title}>
      <Button
        type="button"
        variant={recording ? "secondary" : "ghost"}
        // 录音态从 28px 图标按钮变成随内容展开的胶囊（上游同款交互）：固定 size=icon-md 会把
        // 「红点 + 计时 + 停止」挤出按钮盒，再被输入卡 overflow-hidden 裁掉。
        size={recording ? "default" : "icon-md"}
        disabled={disabled || transcribing}
        data-testid={TID_V4_VOICE_INPUT_BUTTON}
        data-recording={recording ? "true" : undefined}
        aria-label={title}
        aria-pressed={recording}
        className={recording ? "gap-1.5 rounded-full px-2.5 text-destructive" : undefined}
        onClick={(event) => {
          event.preventDefault();
          if (transcribing) {
            return;
          }
          if (!recording) {
            if (!availability.ready) {
              promptNotConfigured();
              return;
            }
            start();
            return;
          }
          if (event.altKey) {
            cancel();
            return;
          }
          stop();
        }}
      >
        {transcribing ? (
          <LoaderIcon className="size-4 animate-spin" />
        ) : recording ? (
          <>
            <span
              aria-hidden="true"
              className="size-2 shrink-0 animate-pulse rounded-full bg-destructive"
            />
            <span className="shrink-0 text-ui-xs tabular-nums">
              {formatVoiceElapsed(elapsedMs)}
            </span>
            <SquareIcon className="size-3 shrink-0 fill-current" />
          </>
        ) : (
          <MicIcon className="size-4" />
        )}
        <span className="sr-only">{title}</span>
      </Button>
    </ControlHintTooltip>
  );
}
