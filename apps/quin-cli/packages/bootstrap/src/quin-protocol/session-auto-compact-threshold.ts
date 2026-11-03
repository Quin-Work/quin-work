import { getAutoCompactThreshold, type AutoCompactPolicyConfig } from "@quin/core";

/**
 * 冷恢复 usage 种子的「距自动压缩阈值」。
 *
 * 真值公式只在 `core/compact/policy.ts` 维护一份：这里只负责把当前模型的
 * contextWindow / maxOutputTokens 与运行时 compact 配置拼成入参，不重写算法。
 * 拿不到模型容量（例如模型已删）或 compact 被显式关闭时返回 null，
 * 由状态栏回退为「—」，不按窗口比例猜测。
 */
export function resolveSessionAutoCompactThreshold(input: {
  contextWindow: number | undefined;
  maxOutputTokens: number | undefined;
  compact: AutoCompactPolicyConfig | undefined;
}): number | null {
  if (input.contextWindow === undefined) {
    return null;
  }
  if (input.compact?.enabled === false) {
    return null;
  }
  const threshold = getAutoCompactThreshold({
    ...input.compact,
    // 当前模型真值优先于 compact 配置里可能残留的旧值。
    contextWindow: input.contextWindow,
    maxOutputTokens: input.maxOutputTokens,
  });
  return Number.isFinite(threshold) && threshold > 0 ? threshold : null;
}
