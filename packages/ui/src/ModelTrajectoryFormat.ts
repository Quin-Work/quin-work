import type { LocaleFormatters } from "@/i18n/formatters.js";

/**
 * 时间显示必须**显式**接收格式化器：这是一个纯模块，没有 React 上下文可用，
 * 而 `toLocaleTimeString(undefined, …)` 会跟随系统区域（FR-9.7 要求跟随应用语言）。
 * 传入而不是在模块里读全局，也让「谁决定语言」这件事在调用点可见。
 */
export function formatTrajectoryClockTime(value: string, formatters: LocaleFormatters): string {
  const time = Date.parse(value);
  if (Number.isNaN(time)) return value;
  // 定宽到秒：这是轨迹里对齐多行的需要，与语言无关。
  return formatters.time(new Date(time), {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function formatTrajectoryDateTime(value: string, formatters: LocaleFormatters): string {
  const time = Date.parse(value);
  return Number.isNaN(time) ? value : formatters.preciseDateTime(new Date(time));
}

export function formatTrajectoryDuration(durationMs: number): string {
  if (durationMs < 1000) return `${durationMs}ms`;
  return `${(durationMs / 1000).toFixed(durationMs < 10000 ? 2 : 1)}s`;
}
