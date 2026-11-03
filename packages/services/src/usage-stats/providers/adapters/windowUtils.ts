/**
 * 新增额度适配器（Kimi / MiniMax / MiMo / OpenCode Go）共用的窗口工具。
 *
 * 只服务于 Task 13.5 / 13.6 新增的适配器，既有三家适配器保持原样。
 */

/** 夹取到 0–100 并保留一位小数，去除浮点噪声。 */
export function clampPercent(value: number): number {
  const clamped = Math.min(100, Math.max(0, value));
  return Math.round(clamped * 10) / 10;
}

/**
 * 重置时间归一化为毫秒时间戳（`UsageBalanceWindow.resetAt` 是数字）。
 *
 * - 数字：正数按秒/毫秒自适应（小于 1e12 视为秒）；
 * - 字符串：交给 `Date.parse`（ISO 8601 / 带时区的控制台格式）；
 * - 空串、负数、无法解析的值 → `undefined`（不写入 resetAt）。
 */
export function resetAtMs(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value < 1e12 ? value * 1000 : value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/** 严格的对象判定：排除 null 与数组，便于安全读取上游 JSON。 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
