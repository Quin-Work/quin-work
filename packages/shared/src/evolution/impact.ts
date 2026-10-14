/**
 * 只声明"效果度量需要看到的那几列"。
 *
 * 采集器（`@quin/adapters/storage` 的 `EvolutionSignals`）结构上满足它，
 * 但 shared 不该为了一个类型去依赖 adapters —— 跨包依赖方向要保持在"上层依赖下层"。
 */
export interface EvolutionImpactSignals {
  turns: { total: number; failed: number; retried: number };
  modelRequests: { errored: number };
  tools: { errored: number };
  permissionDenials: readonly { count: number }[];
}

/**
 * 效果度量（PRD-Quin-Work.md FR-18.E10）：应用之后，相关指标是好是坏。
 *
 * 这一层的价值是**闭环的最后一环**：没有它，"自动进化"就只能凭一次回放通过与否下结论；
 * 有了它，应用之后能回答"失败率有没有降、重试有没有涨"，指标变差时**建议回滚**（而不是自动回滚，
 * 回滚同样要人点头——这一点与 N3 一致）。
 *
 * 三条刻意的判定：
 *
 * 1. **只看可比指标**：失败回合数、重试回合数、工具错误数、模型错误数、权限拒绝数——
 *    它们各自有明确的"变差"方向；token 消耗这类受任务影响的量不做结论。
 * 2. **先看样本量**：总回合数不足 `MIN_IMPACT_SAMPLE` 时一律 `insufficient`，
 *    绝不凭两三个回合就给结论（小样本噪音比信号大）。
 * 3. **多数变差才建议回滚**：单一指标变差可能是别的因素（换了任务类型、外部服务抖动），
 *    所以要求"可比指标里多数变差"，并且理由里逐条列出。
 */

/** 低于这个回合数不下结论。 */
export const MIN_IMPACT_SAMPLE = 5;

export type EvolutionImpactDirection = "improved" | "unchanged" | "worsened" | "insufficient";

export interface EvolutionImpactMetric {
  metric: string;
  before: number;
  after: number;
  direction: Exclude<EvolutionImpactDirection, "insufficient">;
}

export interface EvolutionImpactComparison {
  verdict: EvolutionImpactDirection;
  metrics: EvolutionImpactMetric[];
  reason: string;
}

export function compareEvolutionImpact(params: {
  before: EvolutionImpactSignals;
  after: EvolutionImpactSignals;
}): EvolutionImpactComparison {
  const sample = params.before.turns.total + params.after.turns.total;
  const metrics: EvolutionImpactMetric[] = [
    metric("turns.failed", params.before.turns.failed, params.after.turns.failed),
    metric("turns.retried", params.before.turns.retried, params.after.turns.retried),
    metric("tools.errored", params.before.tools.errored, params.after.tools.errored),
    metric(
      "modelRequests.errored",
      params.before.modelRequests.errored,
      params.after.modelRequests.errored,
    ),
    metric("permissionDenials", totalDenials(params.before), totalDenials(params.after)),
  ];

  if (sample < MIN_IMPACT_SAMPLE) {
    return {
      metrics,
      reason: `样本不足（前后合计 ${sample} 个回合，至少需要 ${MIN_IMPACT_SAMPLE} 个）`,
      verdict: "insufficient",
    };
  }

  // 只把"前后至少有一侧出现过"的指标算进可比集合。
  // 全零的指标（这次改动没碰到的能力）既不该拉低也不该抬高结论——
  // 早期版本按"全部指标"算多数，导致"唯一有数据的指标明显变差"被判成 unchanged（踩过一次）。
  const comparable = metrics.filter((item) => item.before + item.after > 0);
  if (comparable.length === 0) {
    return {
      metrics,
      reason: `指标全为零（前后合计 ${sample} 个回合里没有任何失败/重试/拒绝），没有可比的量`,
      verdict: "insufficient",
    };
  }

  const worsened = comparable.filter((item) => item.direction === "worsened").length;
  const improved = comparable.filter((item) => item.direction === "improved").length;
  const detail = metrics.map((item) => `${item.metric} ${item.before}→${item.after}`).join("；");

  if (worsened > comparable.length / 2) {
    return { metrics, reason: `多数可比指标变差：${detail}`, verdict: "worsened" };
  }
  if (improved > 0 && worsened === 0) {
    return { metrics, reason: `指标变好且无变差：${detail}`, verdict: "improved" };
  }
  return { metrics, reason: `指标无明显变化：${detail}`, verdict: "unchanged" };
}

/** 是否建议回滚（**建议**，不是自动回滚——回滚同样要人点头）。 */
export function evaluateRollbackSuggestion(comparison: EvolutionImpactComparison): {
  suggestRollback: boolean;
  reason: string;
} {
  if (comparison.verdict === "worsened") {
    return {
      reason: `应用后效果变差，建议回滚：${comparison.reason}`,
      suggestRollback: true,
    };
  }
  if (comparison.verdict === "insufficient") {
    return {
      reason: `证据不足，暂不建议回滚（${comparison.reason}）`,
      suggestRollback: false,
    };
  }
  return {
    reason: comparison.reason,
    suggestRollback: false,
  };
}

function metric(name: string, before: number, after: number): EvolutionImpactMetric {
  return {
    after,
    before,
    direction: after < before ? "improved" : after > before ? "worsened" : "unchanged",
    metric: name,
  };
}

function totalDenials(signals: EvolutionImpactSignals): number {
  return signals.permissionDenials.reduce((sum, item) => sum + item.count, 0);
}
