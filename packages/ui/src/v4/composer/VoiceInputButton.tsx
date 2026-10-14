// 输入框里的麦克风按钮（PRD-Quin-Work.md FR-14「语音输入」）。
//
// 三个状态的呈现都是**为了回答用户唯一关心的问题**：
//   · idle         —— 能录，点了就开始；
//   · recording    —— 正在录（红点 + 计时 + 停止），Alt 点按可取消（不收尾、不转写）；
//   · transcribing —— 已经停了，正在等文字（此时按钮不可再点，避免并发两段录音）。
//
// 失败用 toast，不占输入框：转写是输入手段，失败了用户还要继续打字。

import { useCallback, useEffect, useMemo } from "react";
import { LoaderIcon, MicIcon, SquareIcon } from "lucide-react";
import { providerSupportsCapability } from "@quin/provider";
import type { CommandAck } from "@quin/shared/quin-protocol-v4";
import { TID_V4_VOICE_INPUT_BUTTON } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { toast } from "@/components/ui/toast.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useProviderSettingsView } from "@/hooks/useProviderSettingsView.js";
import { useSettings } from "@/hooks/useSettingService.js";
import { resolveVoiceTranscriptionDestination } from "@/voice/voicePrivacy.js";
import {
  formatVoiceElapsed,
  useVoiceTranscription,
  type VoiceTranscriptionInput,
} from "@/v4/composer/useVoiceTranscription.js";
import { formatVoiceByteLimitKb, voiceFailureMessageId } from "@/v4/composer/voiceRecording.js";
import { formatShortcutBindingLabel } from "@/shortcuts/label.js";
import { useVoiceGlobalHotkeyState, useVoiceHotkeyTrigger } from "@/voice/useVoiceGlobalHotkey.js";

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
  const { status, elapsedMs, failure, start, stop, cancel, clearFailure } = useVoiceTranscription({
    onTranscribed: handleTranscribed,
    transcribe,
  });
  const hotkey = useVoiceGlobalHotkeyState();
  const hotkeyAccelerator =
    hotkey.enabled && hotkey.registration.status === "registered"
      ? hotkey.registration.accelerator
      : null;

  /**
   * 录音数据去向（FR-14.11 / FR-14.30）：tooltip 里明说「发往本机 / 内网端点」还是
   * 「上传至哪个端点」。这是**界面侧按配置做的预测**（真正路由在 CLI 的转写端口），
   * 候选多于一个时只列候选名；provider 配置还没加载或没有候选时是 null，不显示这一行。
   */
  const { settings } = useSettings();
  const providerSettings = useProviderSettingsView();
  const privacyLine = useMemo(() => {
    if (providerSettings.state.status !== "ready") {
      return null;
    }
    const candidates = providerSettings.state.view.providers
      .filter((provider) => providerSupportsCapability(provider.effectiveConfig, "stt"))
      .map((provider) => ({
        label: provider.providerName ?? provider.providerId,
        providerId: provider.providerId,
        baseUrl: provider.effectiveConfig.api?.baseUrl ?? null,
      }));
    const destination = resolveVoiceTranscriptionDestination(settings?.voice, candidates);
    if (destination === null) {
      return null;
    }
    return intl.formatMessage(
      {
        id:
          destination.kind === "providers"
            ? "chat.composer.voice.privacy.providers"
            : destination.scope === "machine"
              ? "chat.composer.voice.privacy.machine"
              : destination.scope === "lan"
                ? "chat.composer.voice.privacy.lan"
                : "chat.composer.voice.privacy.public",
      },
      destination.kind === "endpoint"
        ? { host: destination.host }
        : { labels: destination.labels.join(" / ") },
    );
  }, [intl, providerSettings.state, settings?.voice]);

  /**
   * 全局热键（FR-14.14 ③）：按钮与热键是同一条录音通路上的两个入口，行为必须一致——
   * 录制中 → 停止；转写中 → 什么都不做（与按钮 disabled 同理）；否则开始。
   * 「开关关着」或「注册没成功」时这条回调根本不会触发（由 runtime 把关）。
   */
  useVoiceHotkeyTrigger(() => {
    if (status === "transcribing") {
      return;
    }
    if (status === "recording") {
      stop();
      return;
    }
    start();
  });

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
      : intl.formatMessage(
          { id: "chat.composer.voice.start" },
          { limit: formatVoiceByteLimitKb() },
        );
  // 注册成功才提这组键：设置里没开或没注册成功时，提示用户按一个不会响的键是误导。
  // 隐私行（PRD FR-14.11）在录前/录中/转写中都显示：ControlHintTooltip 的 title
  // 按 pre-line 渲染，用换行符接在操作提示下面。
  const title =
    (hotkeyAccelerator === null
      ? baseTitle
      : `${baseTitle} ${intl.formatMessage(
          { id: "chat.composer.voice.hotkeyHint" },
          { hotkey: formatShortcutBindingLabel(hotkeyAccelerator) },
        )}`) + (privacyLine === null ? "" : `\n${privacyLine}`);

  return (
    // 提示走统一 ControlHintTooltip：2026-09-22 的更新风暴曾让 composer 整块崩掉，
    // 但根因是 useCollabComposerRoom 的 transport 每次渲染换身份（已修），不是这层。
    <ControlHintTooltip title={title}>
      <Button
        type="button"
        variant={recording ? "secondary" : "ghost"}
        size="icon-md"
        disabled={disabled || transcribing}
        data-testid={TID_V4_VOICE_INPUT_BUTTON}
        data-recording={recording ? "true" : undefined}
        aria-label={title}
        aria-pressed={recording}
        className={recording ? "gap-1 px-2 text-destructive" : undefined}
        onClick={(event) => {
          event.preventDefault();
          if (transcribing) {
            return;
          }
          if (!recording) {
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
            <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-destructive" />
            <SquareIcon className="size-3 fill-current" />
            <span className="text-ui-xs tabular-nums">{formatVoiceElapsed(elapsedMs)}</span>
          </>
        ) : (
          <MicIcon className="size-4" />
        )}
        <span className="sr-only">{title}</span>
      </Button>
    </ControlHintTooltip>
  );
}
