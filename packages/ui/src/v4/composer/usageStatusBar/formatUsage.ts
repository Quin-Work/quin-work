import { formatCompactTokenNumber } from "@/lib/tokenNumberFormat.js";

const MIN_GEN_MS = 200;
const MAX_GEN_MS = 3_600_000;

export function formatTokens(n: number, locale: string): string {
  if (!Number.isFinite(n)) return "--";
  const zh = locale.toLowerCase().startsWith("zh");
  // 中文 compact 会把 1000–9999 也折成“万”，此区间显式保留千分位写法。
  if (zh && n >= 1e3 && n < 1e4) return n.toLocaleString("zh-CN");
  return formatCompactTokenNumber(locale, n, { maximumFractionDigits: 2 });
}

export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms)) return "--";
  return `${(ms / 1000).toFixed(1)}s`;
}

export function formatPercent(value: number): string {
  // 入参是 0–100 的百分点，不是 settings/usage-stats 里 formatPercent 的 0–1 比率。
  if (!Number.isFinite(value)) return "--";
  return `${Math.round(value)}%`;
}

export { MIN_GEN_MS, MAX_GEN_MS };
