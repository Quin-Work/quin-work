import type { MeetingSettings } from "@quin/shared";
import { logger } from "./logger.js";
import type { MeetingDetectionHit } from "./meeting/meetingDetection.js";

/**
 * 挂断自动结束循环（Task 13）：会议应用已不再运行/占用麦克风时，给出 30 秒宽限，
 * 宽限内可被「继续记录」取消；到期后由调用方结束采集。
 *
 * 规则：
 * - 仅当**当前录制会话内曾检测到会议应用命中**（`everSeen`）才允许进入宽限 ——
 *   手动录制（从未命中过会议应用）不会被自动结束；跨会话（未录制 tick / `stop()`）
 *   以及用户点「继续记录」（`cancel()`）都会复位 `everSeen`，检测器再次命中才重新武装。
 * - 未录制 / `autoEndEnabled === false` 时清除宽限状态（不广播取消事件）。
 * - 宽限中再次命中或检测抛错 → 取消宽限。
 * - 宽限中 `now() >= deadline` → 触发 `onExpire` 并清除状态。
 * - `cancel()` / `stop()` 递增 `generation`，让在飞 tick 恢复后放弃本次结论，
 *   避免「刚点继续记录/刚停止」后被旧 tick 重新拉进宽限或触发到期。
 */
export interface MeetingAutoEndLoopOptions {
  readSettings: () => Promise<MeetingSettings>;
  isRecording: () => boolean;
  detectApp: () => Promise<MeetingDetectionHit | null>;
  onGraceStart: (deadlineMs: number) => void;
  onGraceCancel: () => void;
  onExpire: () => void;
  /** 宽限时长（毫秒），默认 30 秒。 */
  graceMs?: number;
  /** 轮询间隔（毫秒），默认 15 秒。 */
  intervalMs?: number;
  /** 当前时钟（毫秒），默认 `Date.now`。 */
  now?: () => number;
}

export interface MeetingAutoEndLoopHandle {
  /** 手动驱动一次检测（测试用；定时器也调用它）。 */
  tick(): Promise<void>;
  /** 「继续记录」：清除宽限并复位 everSeen（原本处于宽限时触发 `onGraceCancel`），直到检测器再次命中才重新武装。 */
  cancel(): void;
  /** 停止定时器并清除状态（不触发任何回调）。 */
  stop(): void;
}

const DEFAULT_GRACE_MS = 30_000;
const DEFAULT_INTERVAL_MS = 15_000;

export function startMeetingAutoEndLoop(
  options: MeetingAutoEndLoopOptions,
): MeetingAutoEndLoopHandle {
  const graceMs = options.graceMs ?? DEFAULT_GRACE_MS;
  const intervalMs = options.intervalMs ?? DEFAULT_INTERVAL_MS;
  const now = options.now ?? Date.now;

  /** 当前录制会话内是否曾检测到会议应用（仅在录制期间命中时置 true；未录制/cancel/stop 时复位）。 */
  let everSeen = false;
  /** 当前宽限截止时刻；null 表示不在宽限中。 */
  let deadlineMs: number | null = null;
  let stopped = false;
  /** 取消/停止时递增，用于让在飞 tick 的旧决策作废。 */
  let generation = 0;
  /** 防止上一 tick 尚未完成时重入。 */
  let inFlight = false;

  /** 清除宽限状态；`notify` 为 true 时额外广播取消。 */
  const clearGrace = (notify: boolean): void => {
    if (deadlineMs === null) return;
    deadlineMs = null;
    if (notify) options.onGraceCancel();
  };

  const tick = async (): Promise<void> => {
    if (stopped || inFlight) return;
    inFlight = true;
    const tickGeneration = generation;
    try {
      // 未录制：清掉宽限状态与 everSeen（跨录制会话复位）但不广播取消，避免录制结束后误发事件。
      if (!options.isRecording()) {
        deadlineMs = null;
        everSeen = false;
        return;
      }
      let settings: MeetingSettings;
      try {
        settings = await options.readSettings();
      } catch {
        // 设置读取失败不改变宽限状态
        return;
      }
      // await 期间被 cancel()/stop()：本次 tick 的决策已过期，放弃后续状态修改与回调。
      if (stopped || generation !== tickGeneration) return;
      if (!settings.autoEndEnabled) {
        deadlineMs = null;
        return;
      }
      let hit: MeetingDetectionHit | null = null;
      let failed = false;
      try {
        hit = await options.detectApp();
      } catch {
        failed = true;
      }
      // 同上：detectApp 等待期间被 cancel()/stop() 时丢弃旧结果。
      if (stopped || generation !== tickGeneration) return;
      if (failed) {
        // 检测抛错当作「仍在会议中」：取消宽限，不视为命中过
        clearGrace(true);
        return;
      }
      if (hit) {
        everSeen = true;
        clearGrace(true);
        return;
      }
      // detectApp 返回 null：会议应用已不在。
      if (deadlineMs === null) {
        // 从未命中过（手动会议）永不进入宽限
        if (!everSeen) return;
        deadlineMs = now() + graceMs;
        options.onGraceStart(deadlineMs);
        return;
      }
      if (now() >= deadlineMs) {
        deadlineMs = null;
        options.onExpire();
      }
    } finally {
      inFlight = false;
    }
  };

  const cancel = (): void => {
    if (stopped) return;
    // 递增 generation 让在飞 tick 的旧结论作废；清除当前宽限并复位 everSeen
    // （等价于「取消后不再自动结束，直到检测器再次命中」）。
    generation += 1;
    clearGrace(true);
    everSeen = false;
  };

  const timer = setInterval(() => {
    void tick().catch((error: unknown) => {
      logger.warn("[meeting] 自动结束检测 tick 失败", {
        error: error instanceof Error ? error.message : String(error),
      });
    });
  }, intervalMs);
  // 不阻止进程退出
  timer.unref?.();

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    generation += 1;
    clearInterval(timer);
    // 停止只清状态，不触发任何回调
    deadlineMs = null;
    everSeen = false;
  };

  return { tick, cancel, stop };
}
