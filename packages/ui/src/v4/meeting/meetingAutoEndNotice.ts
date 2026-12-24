import type { MeetingCaptureEvent } from "@quin/shared";
import { dismissToast, toast } from "@/components/ui/toast.js";

/** 自动结束倒计时 toast 的稳定去重键。 */
const MEETING_AUTO_END_TOAST_KEY = "meeting-auto-end";

/** toast 时长在宽限截止之后再保留的缓冲（毫秒），避免提示先于自动结束消失。 */
const MEETING_AUTO_END_TOAST_BUFFER_MS = 5_000;

type MeetingAutoEndEvent = Extract<MeetingCaptureEvent, { kind: "autoEnd" | "autoEndCancelled" }>;

export interface MeetingAutoEndIntl {
  formatMessage: (descriptor: { id: string }, values?: Record<string, string | number>) => string;
}

export interface MeetingAutoEndCancelPlatform {
  meetingAutoEndCancel?: (request: { meetingId: string }) => Promise<void>;
}

/**
 * 创建自动结束倒计时提示的处理函数（每次订阅事件创建一个，内部记住 toast id）。
 *
 * - `autoEnd`：弹出带「继续记录」按钮的警告 toast；倒计时秒数按 deadline 剩余时间
 *   向上取整（默认 30 s 宽限，避免硬编码偏差），toast 时长覆盖到截止再多留缓冲；
 * - `autoEndCancelled`：关闭倒计时 toast。
 * 返回 true 表示事件已处理（类型谓词，便于调用方继续按 `error` 收窄）。
 */
export function createMeetingAutoEndNoticeHandler(
  intl: MeetingAutoEndIntl,
  platform: MeetingAutoEndCancelPlatform | null | undefined,
  meetingIdRef: { current: string | null },
): (event: MeetingCaptureEvent) => event is MeetingAutoEndEvent {
  let toastId: number | null = null;
  const dismiss = (): void => {
    if (toastId !== null) dismissToast(toastId);
    toastId = null;
  };
  return (event): event is MeetingAutoEndEvent => {
    if (event.kind === "autoEnd") {
      dismiss();
      const remainingMs = Math.max(0, event.deadlineMs - Date.now());
      const seconds = String(Math.max(1, Math.ceil(remainingMs / 1000)));
      toastId = toast(intl.formatMessage({ id: "meeting.autoEnd.prompt" }, { seconds }), {
        variant: "warning",
        dedupeKey: MEETING_AUTO_END_TOAST_KEY,
        durationMs: remainingMs + MEETING_AUTO_END_TOAST_BUFFER_MS,
        actionLabel: intl.formatMessage({ id: "meeting.autoEnd.keep" }),
        onAction: () => {
          const meetingId = meetingIdRef.current;
          if (meetingId) void platform?.meetingAutoEndCancel?.({ meetingId });
        },
      });
      return true;
    }
    if (event.kind === "autoEndCancelled") {
      dismiss();
      return true;
    }
    return false;
  };
}
