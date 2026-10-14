/**
 * 记忆巡检间隔输入框的取值归一（PRD-Quin-Work.md FR-18.M3）。
 *
 * 存在的理由只有一条：**界面允许填的数必须能被 schema 接受**。schema 里是
 * `int().min(0).max(720)`，界面若允许 999 或 3.5，用户会得到一次静默失败的保存
 *（设置写入被 zod 拒掉，而弹层看起来"点了没反应"）。上限与下限在这里复述一次，
 * 并有测试钉住它没漂移。
 *
 * 语义：**0 = 关闭定时巡检**（与 `resolveMemorySweepIntervalHours` 同口径：
 * 缺失/非法一律当关闭）。
 */

export const MEMORY_SWEEP_INTERVAL_MIN_HOURS = 0;
export const MEMORY_SWEEP_INTERVAL_MAX_HOURS = 720;

/** 合法则返回整数小时；非法返回 null（调用方保持原值，不做静默夹取）。 */
export function normalizeMemorySweepIntervalHoursInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
    return null;
  }
  if (parsed < MEMORY_SWEEP_INTERVAL_MIN_HOURS || parsed > MEMORY_SWEEP_INTERVAL_MAX_HOURS) {
    return null;
  }
  return parsed;
}
