// 消息行上的「朗读」按钮（PRD-Quin-Work.md FR-14.8）。
//
// 状态来自**会话级播放器**（`readAloudPlayer.ts`）而由按钮自己订阅：
// 这样只有按钮跟着播放状态重渲染，整条时间线不受影响；
// 同时"一个会话同时只有一条在播"这件事由播放器保证，按钮不需要互相协调。

import { useEffect } from "react";
import { LoaderIcon, SquareIcon, Volume2Icon } from "lucide-react";
import { READ_ALOUD_REJECTED_FAULT_PREFIX } from "@quin/shared/quin-protocol-v4";
import { TID_V4_READ_ALOUD_BUTTON } from "@quin/shared";
import { MessageAction } from "@/components/ai-elements/message.js";
import { toast } from "@/components/ui/toast.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  useReadAloudPlayer,
  type ReadAloudSpeak,
} from "@/v4/readAloud/readAloudPlayer.js";

export interface ReadAloudButtonProps {
  /** 行 id；播放器里统一按字符串记（两条路径都不必关心它的类型）。 */
  rowId: number | string;
  sessionId: string | null;
  /** 命令通路；缺席时不渲染按钮（没有它就只能干按）。 */
  speak: ReadAloudSpeak | null;
  /** 要朗读的正文（整轮合并后的文本）。 */
  text: string;
}

/** reasonCode → i18n 文案：词表在协议侧，界面只负责把它翻成人话。 */
function resolveErrorMessageId(reasonCode: string | undefined): string {
  const reason = reasonCode?.startsWith(READ_ALOUD_REJECTED_FAULT_PREFIX)
    ? reasonCode.slice(READ_ALOUD_REJECTED_FAULT_PREFIX.length)
    : "";
  switch (reason) {
    case "text_too_long":
      return "chat.readAloud.error.tooLong";
    case "audio_too_large":
      return "chat.readAloud.error.tooLarge";
    default:
      return "chat.readAloud.error.failed";
  }
}

export function ReadAloudButton({ rowId, sessionId, speak, text }: ReadAloudButtonProps) {
  const { intl } = useQuinIntl();
  const { state, start, stop } = useReadAloudPlayer(sessionId, speak);
  const rowKey = String(rowId);
  const isThisRow = state.rowId === rowKey;
  const active = isThisRow && state.status !== "idle";
  const failure = isThisRow ? state.error : null;

  useEffect(() => {
    if (!failure) return;
    const message = failure.message?.trim();
    const reasonCode = failure.reasonCode ?? "";
    // 播放失败（设备/自动播放策略）与其余失败分开说——这一类的修法完全不同。
    const messageId =
      reasonCode === "playback_failed" || reasonCode === "transport_failed"
        ? `chat.readAloud.error.${reasonCode === "playback_failed" ? "playback" : "failed"}`
        : resolveErrorMessageId(reasonCode);
    toast(message && message.length > 0 ? message : intl.formatMessage({ id: messageId }));
  }, [failure, intl]);

  if (!speak || !sessionId) return null;

  const label = active
    ? intl.formatMessage({ id: "chat.readAloud.stop" })
    : intl.formatMessage({ id: "chat.readAloud.start" });
  const progressLabel = active
    ? intl.formatMessage(
        { id: "chat.readAloud.progress" },
        { count: state.chunkCount, index: state.chunkIndex },
      )
    : label;

  return (
    <MessageAction
      aria-label={progressLabel}
      aria-pressed={active}
      label={progressLabel}
      tooltip={progressLabel}
      data-testid={TID_V4_READ_ALOUD_BUTTON}
      data-reading={active ? "true" : undefined}
      className={active ? "!bg-brand/10 text-brand" : undefined}
      onClick={() => {
        if (active) {
          stop();
          return;
        }
        start(rowKey, text);
      }}
    >
      {active ? (
        state.status === "loading" ? (
          <LoaderIcon className="size-3.5 animate-spin" />
        ) : (
          <SquareIcon className="size-3.5 fill-current" />
        )
      ) : (
        <Volume2Icon className="size-3.5" />
      )}
      {active && state.status === "playing" && state.chunkCount > 1 ? (
        <span className="ms-1 text-ui-xs tabular-nums">
          {state.chunkIndex}/{state.chunkCount}
        </span>
      ) : null}
    </MessageAction>
  );
}
