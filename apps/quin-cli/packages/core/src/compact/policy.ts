import { DEFAULT_QUIN_MODEL_CONTEXT_BUDGET_STRATEGY as DEFAULT_BUDGET_STRATEGY } from "@quin/shared";
import type { CompactModelMessage } from "./manual.js";
import { estimateMessageTokens, hasEnoughMessagesToCompact } from "./manual.js";
import type { LocalMicrocompactPolicyConfig } from "./microcompact.js";

export const DEFAULT_COMPACT_CONTEXT_WINDOW = 200_000;
// 正常请求默认输出已收敛到 32K，auto compact 必须预留同一目标；
// 否则请求预算和压缩窗口会继续按两套常量计算。
export const DEFAULT_AUTOCOMPACT_OUTPUT_RESERVE_TOKENS = 32_000;
export const PREFLIGHT_AUTOCOMPACT_OUTPUT_RESERVE_TOKENS = 21_000;
/**
 * output 预留相对 contextWindow 的加大比例：大窗口按窗口比例抬高预留。
 *
 * 修因（上游 v4.0.0）：reserve 曾固定 21K、摘要上限另封 20K，1M 窗口模型在约 96 万输入时才压缩，
 * 推理和摘要挤在 20K 里常被 length 截断。现在摘要上限等于 reserve，大窗口按 8% 加大 reserve；
 * 不超过 262.5K 的窗口（8% ≤ 21K）仍是 21K。
 */
export const AUTOCOMPACT_OUTPUT_RESERVE_CONTEXT_WINDOW_RATIO = 0.08;
export const DEFAULT_AUTOCOMPACT_THRESHOLD_PERCENT = 100;
export const MAX_CONSECUTIVE_AUTOCOMPACT_FAILURES = 3;
// Kimi Code Full Compaction 触发参数（复刻）：
// 条件1 = 用量达到有效窗口的 85%；条件2 = 用量 + 保留区 ≥ 有效窗口（剩余空间不足 5 万 tokens）。
export const KIMI_TRIGGER_RATIO = 0.85;
export const KIMI_RESERVED_CONTEXT_SIZE_TOKENS = 50_000;
/**
 * output 预留相对 contextWindow 的封顶比例：预留最多吃掉一半窗口。
 *
 * 修因：小窗口模型（8K/16K 本地模型，或把 contextWindow 配得很小的自建模型）下，
 * 绝对预留（21K）会把有效窗口压成 0 → 85% 触发线也变成 0，压缩判定失去意义：
 * 每个模型步骤都"越过"0 线而反复触发压缩，压缩连续失败 3 次后进入 circuit_breaker，
 * 同一 turn 内不再有任何压缩，模型可以一直调工具把上下文撑到 OOM。
 * 因此有效窗口必须有下界：output 预留按窗口比例封顶后，effectiveWindow ≥ 窗口的一半。
 */
export const MAX_AUTOCOMPACT_OUTPUT_RESERVE_WINDOW_RATIO = 0.5;

export interface AutoCompactPolicyConfig {
  enabled?: boolean;
  contextWindow?: number;
  maxOutputTokens?: number;
  modelContextBudgetStrategy?: "legacy" | "preflight-v1";
  summaryReserveTokens?: number;
  /**
   * @deprecated Kimi 双条件复刻（85% 线 + 保留区线）后不再参与阈值计算；
   * 字段保留仅为兼容宿主既有配置（传入不报错、也无效果），新配置不应再使用。
   */
  bufferTokens?: number;
  thresholdPercentOverride?: number;
  maxConsecutiveFailures?: number;
  microcompact?: LocalMicrocompactPolicyConfig;
  /** Kimi 复刻：触发比例（默认 0.85）。 */
  triggerRatio?: number;
  /** Kimi 复刻：保留区 tokens（默认 50000；设 0 可关闭条件2）。 */
  reservedContextSize?: number;
  /** Kimi 复刻防抖：上次压缩完成后的上下文基线；未超过则不重复压缩。 */
  lastCompactedTokenCount?: number;
}

export type AutoCompactTokenSource = "estimate" | "provider_usage";

export interface AutoCompactTokenOverride {
  baseTokenCount?: number;
  cacheReadTokens?: number;
  cacheWriteTokens?: number;
  contextUsageTokenCount?: number;
  incrementalTokenCount?: number;
  outputTokens?: number;
  source: Extract<AutoCompactTokenSource, "provider_usage">;
  tokenCount: number;
}

export interface AutoCompactDecision {
  shouldCompact: boolean;
  tokenCount: number;
  tokenSource: AutoCompactTokenSource;
  estimatedTokenCount: number;
  providerCacheReadTokens?: number;
  providerCacheWriteTokens?: number;
  providerBaseTokenCount?: number;
  providerContextUsageTokenCount?: number;
  providerIncrementalTokenCount?: number;
  providerOutputTokens?: number;
  threshold: number;
  /** 保留区触发线的绝对 token 值（保留区关闭时为 Number.POSITIVE_INFINITY）。 */
  reservedLine: number;
  contextWindow: number;
  effectiveContextWindow: number;
  maxOutputTokens?: number;
  modelContextBudgetStrategy: "legacy" | "preflight-v1";
  outputReserveTokens: number;
  thresholdPercent: number;
  reason:
    | "disabled"
    | "not_enough_messages"
    | "circuit_breaker"
    | "no_growth_after_compaction"
    | "below_threshold"
    | "above_threshold";
}

export function getEffectiveContextWindowSize(config: AutoCompactPolicyConfig = {}): number {
  const contextWindow = positiveInt(config.contextWindow) ?? DEFAULT_COMPACT_CONTEXT_WINDOW;
  // provider 的 context window 是 input + output 共享窗口；自动压缩只能让出输入侧，
  // 因此阈值分母必须先扣掉当前模型允许的 output token，而不是继续吃完整 contextWindow。
  // 预留本身还要受窗口比例约束，否则小窗口会被扣成 0（见 MAX_AUTOCOMPACT_OUTPUT_RESERVE_WINDOW_RATIO）。
  return Math.max(0, contextWindow - resolveEffectiveOutputReserveTokens(contextWindow, config));
}

export function getAutoCompactOutputReserveTokens(config: AutoCompactPolicyConfig = {}): number {
  const maxOutputTokens = positiveInt(config.maxOutputTokens);
  const contextWindow = positiveInt(config.contextWindow) ?? DEFAULT_COMPACT_CONTEXT_WINDOW;
  // 旧 legacy 分支为完整模型输出预留窗口，既过早压缩又要求远端选择；现在至少保留 21K，
  // 大窗口再按 AUTOCOMPACT_OUTPUT_RESERVE_CONTEXT_WINDOW_RATIO 抬高（上限仍是模型输出预算）。
  const windowReserve = Math.max(
    PREFLIGHT_AUTOCOMPACT_OUTPUT_RESERVE_TOKENS,
    Math.floor(contextWindow * AUTOCOMPACT_OUTPUT_RESERVE_CONTEXT_WINDOW_RATIO),
  );
  return Math.min(maxOutputTokens ?? DEFAULT_AUTOCOMPACT_OUTPUT_RESERVE_TOKENS, windowReserve);
}

/**
 * 阈值计算实际使用的 output 预留：绝对预留再按窗口比例封顶。
 *
 * 保证 `contextWindow - reserve > 0`（窗口 ≥ 2 时严格大于 0），从而让 85% 触发线与
 * 保留区线都建立在正数窗口上；窗口极小时退回"预留窗口一半"的最小口径。
 */
function resolveEffectiveOutputReserveTokens(
  contextWindow: number,
  config: AutoCompactPolicyConfig = {},
): number {
  const relativeCap = Math.floor(contextWindow * MAX_AUTOCOMPACT_OUTPUT_RESERVE_WINDOW_RATIO);
  return Math.max(
    0,
    Math.min(getAutoCompactOutputReserveTokens(config), relativeCap, contextWindow),
  );
}

export function getAutoCompactThreshold(config: AutoCompactPolicyConfig = {}): number {
  const effectiveContextWindow = getEffectiveContextWindowSize(config);
  // 口径切换（Kimi 双条件）：85% 触发线取代旧 effectiveWindow - bufferTokens 公式；
  // bufferTokens / thresholdPercentOverride 不再参与阈值计算（字段保留仅为配置兼容）。
  return Math.floor(effectiveContextWindow * KIMI_TRIGGER_RATIO);
}

export function shouldAutoCompact(input: {
  messages: readonly CompactModelMessage[];
  config?: AutoCompactPolicyConfig;
  consecutiveFailures?: number;
  tokenOverride?: AutoCompactTokenOverride;
}): AutoCompactDecision {
  const config = input.config ?? {};
  const contextWindow = positiveInt(config.contextWindow) ?? DEFAULT_COMPACT_CONTEXT_WINDOW;
  const effectiveContextWindow = getEffectiveContextWindowSize(config);
  // 日志/决策里的 outputReserveTokens 必须与阈值计算同口径（含窗口比例封顶），
  // 否则小窗口下会出现"预留 > 窗口"的自相矛盾记录。
  const outputReserveTokens = resolveEffectiveOutputReserveTokens(contextWindow, config);
  const triggerRatio =
    config.triggerRatio !== undefined &&
    Number.isFinite(config.triggerRatio) &&
    config.triggerRatio > 0 &&
    config.triggerRatio <= 1
      ? config.triggerRatio
      : KIMI_TRIGGER_RATIO;
  const reservedContextSize =
    positiveInt(config.reservedContextSize) ?? KIMI_RESERVED_CONTEXT_SIZE_TOKENS;
  // Kimi 条件1：85% 线。threshold 语义沿用（willRetriggerNextTurn 继续消费它）。
  const threshold = Math.floor(effectiveContextWindow * triggerRatio);
  // Kimi 条件2：保留区线。保留区为 0 或 ≥ 有效窗口时条件2 关闭。
  const reservedLine =
    reservedContextSize > 0 && reservedContextSize < effectiveContextWindow
      ? effectiveContextWindow - reservedContextSize
      : Number.POSITIVE_INFINITY;
  const estimatedTokenCount = estimateMessageTokens(input.messages);
  const tokenCount = input.tokenOverride?.tokenCount ?? estimatedTokenCount;
  const tokenSource = input.tokenOverride?.source ?? "estimate";
  const common = {
    contextWindow,
    effectiveContextWindow,
    estimatedTokenCount,
    providerCacheReadTokens: input.tokenOverride?.cacheReadTokens,
    providerCacheWriteTokens: input.tokenOverride?.cacheWriteTokens,
    maxOutputTokens: positiveInt(config.maxOutputTokens),
    modelContextBudgetStrategy: DEFAULT_BUDGET_STRATEGY,
    outputReserveTokens,
    providerBaseTokenCount: input.tokenOverride?.baseTokenCount,
    providerContextUsageTokenCount: input.tokenOverride?.contextUsageTokenCount,
    providerIncrementalTokenCount: input.tokenOverride?.incrementalTokenCount,
    providerOutputTokens: input.tokenOverride?.outputTokens,
    threshold,
    reservedLine,
    thresholdPercent: DEFAULT_AUTOCOMPACT_THRESHOLD_PERCENT,
    tokenCount,
    tokenSource,
  } satisfies Omit<AutoCompactDecision, "reason" | "shouldCompact">;

  if (config.enabled === false) {
    return { ...common, shouldCompact: false, reason: "disabled" };
  }

  // Kimi 防抖：压缩完成后上下文若未增长越过上次基线，说明上次压缩未产生效果，
  // 不重复压缩（避免同体量历史反复摘要）。基线之后正常增长会重新越过阈值。
  if (
    config.lastCompactedTokenCount !== undefined &&
    tokenCount <= config.lastCompactedTokenCount
  ) {
    return { ...common, shouldCompact: false, reason: "no_growth_after_compaction" };
  }

  if (!hasEnoughMessagesToCompact(input.messages)) {
    return {
      ...common,
      shouldCompact: false,
      reason: "not_enough_messages",
    };
  }

  const maxFailures =
    positiveInt(config.maxConsecutiveFailures) ?? MAX_CONSECUTIVE_AUTOCOMPACT_FAILURES;
  if ((input.consecutiveFailures ?? 0) >= maxFailures) {
    return {
      ...common,
      shouldCompact: false,
      reason: "circuit_breaker",
    };
  }

  // Kimi 双条件：85% 线 或 保留区线，任一达到即压缩。
  if (tokenCount < threshold && tokenCount < reservedLine) {
    return {
      ...common,
      shouldCompact: false,
      reason: "below_threshold",
    };
  }

  return { ...common, shouldCompact: true, reason: "above_threshold" };
}

function positiveInt(value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value) || value < 0) return undefined;
  return Math.floor(value);
}
