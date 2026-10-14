// 语音自动发送的倒计时撤销条（PRD-Quin-Work.md FR-14.17 / FR-14.28 的第三档）。
//
// 这条提示要回答两个问题：「现在还没发出去」和「还来得及反悔吗」。
// 所以它出现在输入框上方（与输入区同一个 surface，视觉上属于草稿而不是消息列表），
// 并带一条随时间收缩的进度条——倒计时是这里唯一的时间事实，模糊处理只会让人误判。
//
// 文案不说「已发送」：本仓库没有撤回已发送消息的能力，撤销只能是发送前的反悔
// （理由见 `useVoiceAutoSend.ts`）。界面上写清楚，用户才不会以为点撤销能从会话里抠掉一条消息。

import { UndoIcon } from "lucide-react";
import { TID_V4_VOICE_AUTO_SEND_BAR, TID_V4_VOICE_AUTO_SEND_UNDO } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";

export interface VoiceAutoSendUndoBarProps {
  /** 距到点还剩几秒。 */
  secondsRemaining: number;
  /** 窗口总长（进度条分母）。 */
  totalSeconds: number;
  /** 撤销：取消这次自动发送，正文留在输入框。 */
  onUndo: () => void;
}

export function VoiceAutoSendUndoBar({
  secondsRemaining,
  totalSeconds,
  onUndo,
}: VoiceAutoSendUndoBarProps) {
  const { intl } = useQuinIntl();
  const ratio = totalSeconds > 0 ? Math.min(1, Math.max(0, secondsRemaining / totalSeconds)) : 0;
  return (
    <div
      data-testid={TID_V4_VOICE_AUTO_SEND_BAR}
      data-voice-auto-send-seconds={secondsRemaining}
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="mb-1 flex min-h-9 w-full items-center gap-2 rounded-xl border border-border/70 bg-surface-raised px-3 py-1.5 text-ui-base text-foreground"
    >
      {/*
        屏幕阅读器只报一次「还有几秒会自动发送」，不跟着秒数每秒重播：
        倒计时数字是给眼睛看的，键盘用户关心的是那个能按的撤销按钮。
      */}
      <span className="sr-only">
        {intl.formatMessage(
          { id: "chat.composer.voice.autoSend.undoWindow" },
          { seconds: totalSeconds },
        )}
      </span>
      <span aria-hidden="true" className="min-w-0 flex-1 truncate">
        {intl.formatMessage(
          { id: "chat.composer.voice.autoSend.countdown" },
          { seconds: secondsRemaining },
        )}
      </span>
      <span
        aria-hidden="true"
        data-voice-auto-send-progress="true"
        className="hidden h-1 w-24 overflow-hidden rounded-full bg-foreground-subtlest/30 sm:block"
      >
        <span
          className="block h-full rounded-full bg-foreground-subtle transition-[width] duration-200 ease-linear"
          style={{ width: `${String(Math.round(ratio * 100))}%` }}
        />
      </span>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        data-icon="inline-start"
        data-testid={TID_V4_VOICE_AUTO_SEND_UNDO}
        aria-label={intl.formatMessage(
          { id: "chat.composer.voice.autoSend.undoLabel" },
          { seconds: secondsRemaining },
        )}
        onClick={onUndo}
      >
        <UndoIcon aria-hidden="true" className="size-3.5" />
        {intl.formatMessage({ id: "chat.composer.voice.autoSend.undo" })}
      </Button>
    </div>
  );
}
