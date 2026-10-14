/**
 * 自动进化周期输入框的取值归一（PRD-Luan-Work.md FR-18.E9 / E11）。
 *
 * 与记忆巡检那一个（`memorySweepIntervalInput`）同一条理由：**界面允许填的数必须能被 schema 接受**
 * （`int().min(0).max(720)`）。允许填 999 或 3.5 的话，用户只会看到"点了保存没反应"。
 *
 * 语义：**0 = 关闭自动进化**（与 `resolveEvolutionAutoCycleIntervalHours` 同口径）。
 */

export const EVOLUTION_AUTO_CYCLE_INTERVAL_MIN_HOURS = 0;
export const EVOLUTION_AUTO_CYCLE_INTERVAL_MAX_HOURS = 720;

/** 合法则返回整数小时；非法返回 null（调用方保持原值，不做静默夹取）。 */
export function normalizeEvolutionAutoCycleIntervalHoursInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
    return null;
  }
  if (
    parsed < EVOLUTION_AUTO_CYCLE_INTERVAL_MIN_HOURS ||
    parsed > EVOLUTION_AUTO_CYCLE_INTERVAL_MAX_HOURS
  ) {
    return null;
  }
  return parsed;
}
