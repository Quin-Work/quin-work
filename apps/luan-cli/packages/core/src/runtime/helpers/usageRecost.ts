import { computeTextCostParts, type CapabilityPricing } from "@luan/shared/model-pricing";
import type { ModelUsageRecostRow } from "@luan/contracts";

/**
 * 历史成本重算的计划器（PRD-Luan-Work.md FR-10.4）。
 *
 * 纯函数：给一批账本行与一个定价解析器，算出**要写哪些行**。拆出来的理由与其它纯函数一样——
 * 这段逻辑决定"用户改了价格之后，历史金额会变成什么"，只能靠测试而不是靠手点验证。
 *
 * 四条规则：
 *
 * 1. **只写真正变了的行**（比较到 6 位小数）：重算是幂等的，跑两次第二次应该零写入；
 * 2. **没有价格的行不动**：不能把原来算出来的金额抹掉——用户可能只是临时删了某个 model 配置，
 *    抹掉等于销毁证据（宁可留着旧值并计入 `skippedNoPricing`）；
 * 3. **没记 token 的行不参与**（读取时已过滤，这里再兜一层）；
 * 4. **记账与结果分离**：计划器只产出 `updates` 与统计，写库由调用方按 id 覆盖。
 */

/** 金额比较精度：与界面显示一致（6 位小数），避免浮点噪声导致"每次都重写一遍"。 */
const AMOUNT_EPSILON = 1e-6;

export interface ModelUsageRecostUpdate {
  id: string;
  costInput: number;
  costOutput: number;
  costCacheRead: number;
  costCacheWrite: number;
  costTotal: number;
}

export interface ModelUsageRecostPlan {
  updates: ModelUsageRecostUpdate[];
  scanned: number;
  /** 当前价格表里找不到这个模型（或它没有 text 价）：保持原值不动。 */
  skippedNoPricing: number;
  /** 该行没有任何 token（理论上读取阶段已过滤）。 */
  skippedNoUsage: number;
  /** 价格没变、金额也没变：不写。 */
  unchanged: number;
}

export function planModelUsageRecost(input: {
  rows: readonly ModelUsageRecostRow[];
  resolvePricing: (query: {
    providerId: string;
    modelId: string;
  }) => CapabilityPricing | null | undefined;
}): ModelUsageRecostPlan {
  const updates: ModelUsageRecostUpdate[] = [];
  let skippedNoPricing = 0;
  let skippedNoUsage = 0;
  let unchanged = 0;

  for (const row of input.rows) {
    const hasUsage =
      (row.inputTokens ?? 0) > 0 ||
      (row.outputTokens ?? 0) > 0 ||
      (row.cacheReadInputTokens ?? 0) > 0 ||
      (row.cacheCreationInputTokens ?? 0) > 0;
    if (!hasUsage) {
      skippedNoUsage += 1;
      continue;
    }

    const price = input.resolvePricing({ modelId: row.modelId, providerId: row.providerId })?.text;
    if (!price) {
      skippedNoPricing += 1;
      continue;
    }

    const parts = computeTextCostParts(price, {
      cacheCreationInputTokens: row.cacheCreationInputTokens ?? undefined,
      cachedInputTokens: row.cacheReadInputTokens ?? undefined,
      inputTokens: row.inputTokens ?? undefined,
      outputTokens: row.outputTokens ?? undefined,
    });

    if (row.costTotal !== null && Math.abs(row.costTotal - parts.total) < AMOUNT_EPSILON) {
      unchanged += 1;
      continue;
    }

    updates.push({
      costCacheRead: parts.cacheRead,
      costCacheWrite: parts.cacheWrite,
      costInput: parts.input,
      costOutput: parts.output,
      costTotal: parts.total,
      id: row.id,
    });
  }

  return { scanned: input.rows.length, skippedNoPricing, skippedNoUsage, unchanged, updates };
}
