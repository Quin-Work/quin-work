import type { AppUsageSnapshot, UsageBudgetSettings } from "@luan/shared";
import { ENTITLEMENT_MICRO_UNITS_PER_USD } from "@luan/services";
import type { EntitlementBudget } from "./entitlementRoutes.js";

/**
 * 把"本地预算设置 + 成本账本快照"折算成权益端点要的形状（PRD FR-4.15 ↔ FR-10.5/10.6）。
 *
 * 这一层刻意是纯函数：它是两个子系统之间的**口径**（金额单位、周期选择、未知 vs 0），
 * 而口径正是最容易悄悄漂移的地方——放进 `core.ts` 的装配里就没法单测了。
 *
 * 三条口径：
 * 1. **金额统一用微单位整数**（1 美元 = 1_000_000）：预算设置里是元，成本账本里也是元，
 *    换算只在这一处做（浮点误差不该跨层传播）。
 * 2. **周期按预算档位选范围**：`month` → 近 30 天、`day` → 近 7 天。
 *    PRD 的预算按自然日/自然月，而账本快照只有 `all/7d/30d` 三档——
 *    这是**近似**，写在注释里，不假装精确对齐自然月（要做精确对齐需要账本提供按周期聚合的查询）。
 * 3. **算不出来就是 `null`，不是 0**：某模型的 `costTotal` 为 `null` 表示"没算出成本"；
 *    把它当 0 会让"额度用完"的误报变成常态。只要有未知项，已用额度就返回 `null`。
 */

export interface EntitlementUsageReading {
  readonly budget: EntitlementBudget | null;
  readonly usedMicroUnits: number | null;
  /** 读取用量时应使用的账本范围（按预算档位推导）。 */
  readonly usageRange: "7d" | "30d";
}

function toMicroUnits(amount: number): number {
  return Math.round(amount * ENTITLEMENT_MICRO_UNITS_PER_USD);
}

export function budgetToEntitlementBudget(
  budget: UsageBudgetSettings | undefined,
): EntitlementBudget | null {
  // 月预算更接近"套餐额度"的语义：有月档就用月，否则退到日档。
  const entry = budget?.month ?? budget?.day ?? budget?.session;
  if (entry === undefined) return null;
  if (!Number.isFinite(entry.limit) || entry.limit <= 0) return null;
  return { limitMicroUnits: toMicroUnits(entry.limit) };
}

/** 选了哪个档位就用哪个账本范围（month→30d，其余→7d）。 */
export function usageRangeForBudget(budget: UsageBudgetSettings | undefined): "7d" | "30d" {
  return budget?.month !== undefined ? "30d" : "7d";
}

export function sumUsageMicroUnits(snapshot: AppUsageSnapshot): number | null {
  let total = 0;
  for (const model of snapshot.models) {
    const cost = model.costTotal ?? null;
    // 任何一项算不出来 → 整个"已用额度"返回 null（宁可不显示，也不显示偏低的数）。
    if (cost === null || (model.costUnknownCount ?? 0) > 0) return null;
    total += cost;
  }
  for (const media of snapshot.media) {
    if (media.costAmount === null || media.costUnknownCount > 0) return null;
    total += media.costAmount;
  }
  return toMicroUnits(total);
}

export function readEntitlementUsage(input: {
  readonly budget: UsageBudgetSettings | undefined;
  readonly snapshot: AppUsageSnapshot;
}): EntitlementUsageReading {
  return {
    budget: budgetToEntitlementBudget(input.budget),
    usageRange: usageRangeForBudget(input.budget),
    usedMicroUnits: sumUsageMicroUnits(input.snapshot),
  };
}
