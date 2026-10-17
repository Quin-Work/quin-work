import type { AutoCompactDecision } from "../../compact/policy.js";

export function autoCompactDecisionLogContext(decision: AutoCompactDecision) {
  return {
    contextWindow: decision.contextWindow,
    effectiveContextWindow: decision.effectiveContextWindow,
    estimatedTokenCount: decision.estimatedTokenCount,
    inputBudgetTokens: decision.effectiveContextWindow,
    maxOutputTokens: decision.maxOutputTokens,
    modelContextBudgetStrategy: decision.modelContextBudgetStrategy,
    outputReserveTokens: decision.outputReserveTokens,
    providerBaseTokenCount: decision.providerBaseTokenCount,
    providerCacheReadTokens: decision.providerCacheReadTokens,
    providerCacheWriteTokens: decision.providerCacheWriteTokens,
    providerContextUsageTokenCount: decision.providerContextUsageTokenCount,
    providerIncrementalTokenCount: decision.providerIncrementalTokenCount,
    providerOutputTokens: decision.providerOutputTokens,
    threshold: decision.threshold,
    // reservedLine 为保留区触发线：保留区关闭时是 Infinity，直接透传会在 JSON 序列化
    // 中变成 null 且丢失"无穷"语义，这里显式投影为 null（日志消费方以 null 表示无保留区线）。
    reservedLine: Number.isFinite(decision.reservedLine) ? decision.reservedLine : null,
    thresholdPercent: decision.thresholdPercent,
    tokenCount: decision.tokenCount,
    tokenSource: decision.tokenSource,
  };
}
