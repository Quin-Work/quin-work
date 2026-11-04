import type { PetTask } from "@quin/shared";

/** 任务完成后气泡保留「完成态」的时长（ms）：显示对勾 + 标题后再按原逻辑消失。 */
export const POPUP_COMPLETION_HOLD_MS = 1_500;

/**
 * 完成保持窗口是否仍然有效。
 *
 * completedAt 缺省（首次快照里的历史完成、或被 dismiss 清理）一律视为不保持，
 * 避免主窗口最小化后把 10 分钟内的陈旧 completed 任务重新拉起成气泡。
 */
export function isCompletionHoldActive(
  completedAt: number | undefined,
  now: number,
  holdMs: number = POPUP_COMPLETION_HOLD_MS,
): boolean {
  if (completedAt === undefined) return false;
  return now - completedAt < holdMs;
}

/**
 * 气泡需要展示的任务：
 * - 非 completed 任务全量保留（attention / error / running）；
 * - completed 仅在「完成边沿」后 holdMs 内保留，供完成态展示；
 * - 其他 completed（历史快照 / 已超过保持窗口）不进入气泡。
 *
 * 顺序沿用任务桥聚合结果的排序，attention 始终在最前，
 * 因此完成态期间来了新的 attention 任务会自然抢到首位。
 */
export function selectPopupTasks(
  tasks: readonly PetTask[],
  completedAt: ReadonlyMap<string, number>,
  now: number,
  holdMs: number = POPUP_COMPLETION_HOLD_MS,
): PetTask[] {
  return tasks.filter(
    (task) =>
      task.status !== "completed" ||
      isCompletionHoldActive(completedAt.get(task.threadId), now, holdMs),
  );
}

/**
 * 最近的完成保持到期时间戳（绝对毫秒）；没有仍在保持的 completed 时返回 null。
 * 主进程据此安排一次定时刷新，让气泡在 1.5s 后自然收起，而不是等 500ms 轮询。
 */
export function resolveNextCompletionExpiry(
  tasks: readonly PetTask[],
  completedAt: ReadonlyMap<string, number>,
  now: number,
  holdMs: number = POPUP_COMPLETION_HOLD_MS,
): number | null {
  let next: number | null = null;
  for (const task of tasks) {
    if (task.status !== "completed") continue;
    const at = completedAt.get(task.threadId);
    if (!isCompletionHoldActive(at, now, holdMs)) continue;
    const expiresAt = (at as number) + holdMs;
    if (next === null || expiresAt < next) next = expiresAt;
  }
  return next;
}
