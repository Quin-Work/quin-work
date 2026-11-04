/** 勿扰时长：1 小时。 */
export const PET_DND_DURATION_MS = 3_600_000;

/**
 * 勿扰是否仍然生效。
 * `dndUntil` 为 0 表示未开启；时间戳过期后自动失效，无需额外清理字段。
 */
export function isPetDndActive(dndUntil: number, now: number): boolean {
  return dndUntil > 0 && now < dndUntil;
}

/**
 * 切换勿扰：
 * - 当前生效 → 提前结束，返回 0；
 * - 当前未生效 → 从 `now` 起顺延一小时。
 */
export function togglePetDnd(dndUntil: number, now: number): number {
  return isPetDndActive(dndUntil, now) ? 0 : now + PET_DND_DURATION_MS;
}
