import { describe, expect, it } from "vitest";
import {
  KIMI_RESERVED_CONTEXT_SIZE_TOKENS,
  KIMI_TRIGGER_RATIO,
  shouldAutoCompact,
} from "../src/compact/policy.js";
import type { CompactModelMessage } from "../src/compact/manual.js";

function userMessage(text: string): CompactModelMessage {
  return { role: "user", content: text };
}

function assistantMessage(text: string): CompactModelMessage {
  return { role: "assistant", content: text };
}

// 构造刚好越过指定 token 线的双轮历史（每条中文按 1:1 计）。
function historyWithTokens(totalTokens: number): CompactModelMessage[] {
  const filler = "压".repeat(totalTokens - 2);
  return [userMessage("hi"), assistantMessage(filler), userMessage("go"), assistantMessage("ok")];
}

describe("Kimi 双条件触发", () => {
  const config = { contextWindow: 200_000 };

  it("达到 85% 线触发（200K 窗口扣 21K output 预留 → 有效窗口 179K，85% ≈ 152,150）", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(152_200),
      config,
    });
    expect(decision.shouldCompact).toBe(true);
    expect(decision.reason).toBe("above_threshold");
    expect(decision.threshold).toBe(Math.floor(179_000 * KIMI_TRIGGER_RATIO));
  });

  it("低于 85% 线但剩余空间不足 50K 保留区时同样触发（used + 50000 ≥ 179000）", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(130_000),
      config,
    });
    expect(decision.shouldCompact).toBe(true);
    expect(decision.reason).toBe("above_threshold");
  });

  it("两条线都未达到则不触发", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(100_000),
      config,
    });
    expect(decision.shouldCompact).toBe(false);
    expect(decision.reason).toBe("below_threshold");
  });

  it(`默认常量与 Kimi 一致：ratio=${KIMI_TRIGGER_RATIO}，保留区=${KIMI_RESERVED_CONTEXT_SIZE_TOKENS}`, () => {
    expect(KIMI_TRIGGER_RATIO).toBe(0.85);
    expect(KIMI_RESERVED_CONTEXT_SIZE_TOKENS).toBe(50_000);
  });
});

describe("压缩防抖（lastCompactedTokenCount）", () => {
  it("token 未超过压缩后基线 → 不触发，reason 为 no_growth_after_compaction", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(160_000),
      config: { contextWindow: 200_000, lastCompactedTokenCount: 170_000 },
    });
    expect(decision.shouldCompact).toBe(false);
    expect(decision.reason).toBe("no_growth_after_compaction");
  });

  it("token 超过基线后恢复正常触发", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(175_000),
      config: { contextWindow: 200_000, lastCompactedTokenCount: 40_000 },
    });
    expect(decision.shouldCompact).toBe(true);
  });

  it("未设置基线时不受影响", () => {
    const decision = shouldAutoCompact({
      messages: historyWithTokens(160_000),
      config: { contextWindow: 200_000 },
    });
    expect(decision.shouldCompact).toBe(true);
  });
});
