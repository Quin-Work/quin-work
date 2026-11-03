import { MAX_GEN_MS, MIN_GEN_MS } from "./formatUsage.js";

export function computeTokenRate(input: {
  outputTokens?: number;
  modelDurationMs?: number;
  activeMs?: number;
}): number | null {
  const output = input.outputTokens;
  const duration = input.modelDurationMs ?? input.activeMs;
  if (output === undefined || !Number.isFinite(output) || output <= 0) return null;
  if (
    duration === undefined ||
    !Number.isFinite(duration) ||
    duration < MIN_GEN_MS ||
    duration >= MAX_GEN_MS
  ) {
    return null;
  }
  return Math.round((output / duration) * 1000 * 10) / 10;
}

// 返回值是 0–100 的百分点，不是 settings/usage-stats 里 formatPercent 的 0–1 比率。
export function computeCacheHitRate(input: {
  cacheReadTokens?: number;
  inputTokens?: number;
}): number | null {
  const inputTokens = input.inputTokens;
  const cacheRead = input.cacheReadTokens;
  if (inputTokens === undefined || !Number.isFinite(inputTokens) || inputTokens <= 0) return null;
  if (cacheRead === undefined || !Number.isFinite(cacheRead)) return null;
  return Math.min(100, Math.max(0, (cacheRead / inputTokens) * 100));
}

export function computeContextRemaining(input: {
  usedTokens: number;
  maxTokens: number;
  autoCompactThresholdTokens: number | null;
}): { remaining: number; percent: number; toCompactThreshold: number | null } {
  // 非有限用量（快照损坏/冷恢复缺字段）不参与计算，避免把 NaN 传播到渲染层。
  if (!Number.isFinite(input.usedTokens) || !Number.isFinite(input.maxTokens)) {
    return { remaining: 0, percent: 0, toCompactThreshold: null };
  }
  const remaining = Math.max(0, input.maxTokens - input.usedTokens);
  // 去除浮点噪声（如 14.000000000000002），保留 6 位小数精度。
  const percent =
    input.maxTokens > 0 ? Number(((remaining / input.maxTokens) * 100).toFixed(6)) : 0;
  const toCompactThreshold =
    input.autoCompactThresholdTokens === null || !Number.isFinite(input.autoCompactThresholdTokens)
      ? null
      : Math.max(0, input.autoCompactThresholdTokens - input.usedTokens);
  return { remaining, percent, toCompactThreshold };
}
