import { computeTextCostParts, type CapabilityPricing } from "@quin/shared/model-pricing";

/**
 * 把一次模型调用的 token 用量算成账本要的四个分项（PRD-Quin-Work.md FR-10.3）。
 *
 * 放在 core 是因为"写入时即算"发生在运行时；**算术本体在 `@quin/shared/model-pricing`**，
 * 与 provider 的 `computeCapabilityCost` 共用同一份实现（两处各写一遍迟早会差一点点）。
 *
 * 三条口径：
 *
 * 1. **没有价格就什么都不返回**——不返回 0。0 是"免费"，缺席是"不知道"（FR-10.10），
 *    报表按这两者分别处理。
 * 2. **没有用量也不写成本**：连 token 都没记录时算出的"成本"没有依据。
 * 3. 账本列名与这里的分项一一对应（`cost_input` / `cost_output` / `cost_cache_read` /
 *    `cost_cache_write` / `cost_total`），调用方不需要再做映射。
 */

export interface ModelUsageCostParts {
  readonly costInput: number;
  readonly costOutput: number;
  readonly costCacheRead: number;
  readonly costCacheWrite: number;
  readonly costTotal: number;
}

export function computeModelUsageCost(input: {
  readonly pricing: CapabilityPricing | null | undefined;
  readonly inputTokens: number | undefined;
  readonly outputTokens: number | undefined;
  /** 命中缓存的输入 token（账本列 `cache_read_input_tokens`）。 */
  readonly cacheReadInputTokens: number | undefined;
  /** 写入缓存的输入 token（账本列 `cache_creation_input_tokens`）。 */
  readonly cacheCreationInputTokens: number | undefined;
}): ModelUsageCostParts | undefined {
  const price = input.pricing?.text;
  if (!price) return undefined;

  const hasUsage =
    input.inputTokens !== undefined ||
    input.outputTokens !== undefined ||
    input.cacheReadInputTokens !== undefined ||
    input.cacheCreationInputTokens !== undefined;
  if (!hasUsage) return undefined;

  const parts = computeTextCostParts(price, {
    cachedInputTokens: input.cacheReadInputTokens,
    cacheCreationInputTokens: input.cacheCreationInputTokens,
    inputTokens: input.inputTokens,
    outputTokens: input.outputTokens,
  });

  return {
    costCacheRead: parts.cacheRead,
    costCacheWrite: parts.cacheWrite,
    costInput: parts.input,
    costOutput: parts.output,
    costTotal: parts.total,
  };
}
