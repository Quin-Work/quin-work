import {
  normalizeMeetingSettings,
  type AppSettings,
  type MeetingCaptureEvent,
} from "@quin/shared";
import { MeetingDetector } from "./meeting/meetingDetection.js";
import { startMeetingAutoEndLoop } from "./meetingAutoEndLoop.js";
import { startMeetingDetectionLoop } from "./meetingDetectionLoop.js";
import { logger } from "./logger.js";

/**
 * 会议后台循环接线（检测提示 P2 + 挂断自动结束 Task 13）。
 *
 * 从 meetingIpc 抽出，保持单文件行数门禁：两个循环共用同一份会议设置读取
 * 与 `isRecording` 判定，停止时一并清理。
 */
export interface MeetingLoopsBase {
  loadSettings: () => Promise<AppSettings>;
}

export interface MeetingLoopsHooks {
  isRecording: () => boolean;
  broadcast: (event: MeetingCaptureEvent) => void;
  stopActive: () => Promise<void>;
}

export function startMeetingLoops(
  base: MeetingLoopsBase,
  hooks: MeetingLoopsHooks,
): {
  /** 取消即将触发的自动结束（供 renderer 点「继续记录」）。 */
  cancelAutoEnd: () => void;
  /** 停止检测提示与自动结束两个循环。 */
  stop: () => void;
} {
  const readSettings = async () =>
    normalizeMeetingSettings((await base.loadSettings().catch(() => undefined))?.meeting);
  // 检测提示（P2）：只提示，绝不自动录；录制中不提示。
  const stopDetection = startMeetingDetectionLoop({
    readSettings,
    isRecording: hooks.isRecording,
  });
  // 挂断自动结束（Task 13）：会议应用不再占用后，30 秒宽限到期自动结束采集。
  // 使用 ignoreEnabled 检测：自动结束不受「是否提示」开关影响，只看白名单应用是否还在。
  const detector = new MeetingDetector({ readSettings });
  const autoEnd = startMeetingAutoEndLoop({
    readSettings,
    isRecording: hooks.isRecording,
    detectApp: () => detector.detect({ ignoreEnabled: true }),
    onGraceStart: (deadlineMs) => hooks.broadcast({ kind: "autoEnd", deadlineMs }),
    onGraceCancel: () => hooks.broadcast({ kind: "autoEndCancelled" }),
    onExpire: () => {
      void hooks.stopActive().catch((error: unknown) => {
        logger.warn("[meeting] 挂断自动结束失败", {
          error: error instanceof Error ? error.message : String(error),
        });
      });
    },
  });
  return {
    cancelAutoEnd: autoEnd.cancel,
    stop: () => {
      stopDetection();
      autoEnd.stop();
    },
  };
}
