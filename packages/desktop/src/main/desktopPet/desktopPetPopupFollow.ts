/**
 * 拖拽跟随节流窗口（毫秒）。
 *
 * 渲染层拖拽 move 阶段已用 rAF 节流（约 60fps）；主进程再把气泡重定位压到
 * 25fps 左右，避免每帧 setPosition 引起的合成器抖动，同时保证跟手不迟滞。
 */
export const POPUP_FOLLOW_INTERVAL_MS = 40;

/**
 * 判断 now 时刻是否允许重定位气泡。
 *
 * - `lastAt <= 0` 表示本次拖拽尚未跟随过：首帧立即执行，避免起步时气泡落后；
 * - 时钟回拨（now < lastAt）时放行一次并让调用方把基线重置为 now，避免节流永久卡死；
 * - 其余情况按窗口间隔限制，保证两次 setPosition 之间至少间隔 intervalMs。
 */
export function shouldFollowPopup(
  now: number,
  lastAt: number,
  intervalMs: number = POPUP_FOLLOW_INTERVAL_MS,
): boolean {
  if (lastAt <= 0) return true;
  if (now < lastAt) return true;
  return now - lastAt >= intervalMs;
}
