// 语音自动发送的「待发送意图」（FR-14.17 / FR-14.28）。
//
// 为什么需要一个 hook 而不是在转写完成的回调里直接发送：转写结果要**先落进编辑器**
// （Lexical 的程序化 update 不在同一个 tick 里提交），而"发送"读的是 composer 的正文。
// 所以这里不猜时序也不拿 setTimeout 凑，而是把意图挂起来，等编辑器的 onChange
// ——正文真正进入 textRef 的那一刻——再落地（见 composer 里 `onContentSettled` 的调用点）。
//
// 若编辑器因为任何原因没报告这次变化，意图就一直挂着、什么也不会发：退化成
// "仅插入待确认"，这是三档里最保守的一种失败（不会替用户把别的内容发出去）。

import { useCallback, useEffect, useRef, useState } from "react";
import {
  VOICE_AUTO_SEND_TICK_MS,
  voiceAutoSendSecondsRemaining,
  type VoiceAutoSendAction,
} from "./voiceAutoSend.js";

/** 撤销条的显示状态；`null` = 没有待发送的语音消息。 */
export interface VoiceAutoSendPending {
  /** 距到点还剩几秒（1..totalSeconds）。 */
  readonly secondsRemaining: number;
  /** 窗口总长（渲染进度条用）。 */
  readonly totalSeconds: number;
}

/** 转写结果即将写进编辑器时的登记内容。 */
export interface VoiceAutoSendSchedule {
  readonly action: VoiceAutoSendAction;
  /** 这次要追加的转写文本。 */
  readonly appendedText: string;
  /** 追加之前的正文；用来确认落定确实改变了内容。 */
  readonly previousText: string;
}

export interface UseVoiceAutoSendOptions {
  /** 撤销窗口秒数；调用方用 `resolveVoiceAutoSendUndoSeconds` 归一后再传。 */
  undoSeconds: number;
  /** 真正发送（等价于点发送）；发没发出去由调用方自己收口（例如给一句提示）。 */
  send: () => void;
}

export interface UseVoiceAutoSendResult {
  pending: VoiceAutoSendPending | null;
  /**
   * 转写结果即将写进编辑器时登记，**必须在 appendText 之前**：程序化写入若是同步提交，
   * 编辑器的 onChange 会在 appendText 返回之前就把意图消费掉。
   */
  schedule: (schedule: VoiceAutoSendSchedule) => void;
  /** 正文落定（编辑器 onChange）后调用；`text` 是落定后的完整正文。 */
  onContentSettled: (text: string) => void;
  /** 取消待发送：不发送，正文留在输入框。幂等。 */
  cancel: () => void;
}

export function useVoiceAutoSend(options: UseVoiceAutoSendOptions): UseVoiceAutoSendResult {
  const [pending, setPending] = useState<VoiceAutoSendPending | null>(null);
  const armedRef = useRef<VoiceAutoSendSchedule | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const optionsRef = useRef(options);

  useEffect(() => {
    optionsRef.current = options;
  });

  const stopTimer = useCallback(() => {
    if (timerRef.current === null) return;
    clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  // 卸载兜底：组件没了还去摸编辑器与命令通路是没有意义的（session 已经切走）。
  useEffect(() => stopTimer, [stopTimer]);

  const cancel = useCallback(() => {
    armedRef.current = null;
    stopTimer();
    setPending(null);
  }, [stopTimer]);

  const schedule = useCallback((next: VoiceAutoSendSchedule) => {
    armedRef.current = next.action === "insert" ? null : next;
  }, []);

  const onContentSettled = useCallback(
    (text: string) => {
      const armed = armedRef.current;
      if (!armed) return;
      // 先消费再判断：无论这次落定是不是语音写入，意图都不该跨过编辑器变更留到以后——
      // 留着的话，用户下一次敲字就可能把那段内容发出去。
      armedRef.current = null;
      if (text === armed.previousText || !text.includes(armed.appendedText)) return;
      if (armed.action === "send") {
        optionsRef.current.send();
        return;
      }
      const totalSeconds = Math.max(1, Math.round(optionsRef.current.undoSeconds));
      const deadline = Date.now() + totalSeconds * 1000;
      setPending({ secondsRemaining: totalSeconds, totalSeconds });
      stopTimer();
      timerRef.current = setInterval(() => {
        const secondsRemaining = voiceAutoSendSecondsRemaining(deadline, Date.now());
        if (secondsRemaining <= 0) {
          stopTimer();
          setPending(null);
          optionsRef.current.send();
          return;
        }
        setPending((previous) =>
          previous === null ? previous : { secondsRemaining, totalSeconds },
        );
      }, VOICE_AUTO_SEND_TICK_MS);
    },
    [stopTimer],
  );

  return { cancel, onContentSettled, pending, schedule };
}
