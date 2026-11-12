import { describe, expect, it } from "vitest";
import {
  KIMI_RESERVED_CONTEXT_SIZE_TOKENS,
  KIMI_TRIGGER_RATIO,
  MAX_AUTOCOMPACT_OUTPUT_RESERVE_WINDOW_RATIO,
  getAutoCompactThreshold,
  getEffectiveContextWindowSize,
  shouldAutoCompact,
} from "../src/compact/policy.js";
import type { CompactModelMessage } from "../src/compact/manual.js";
import {
  MAX_CONSECUTIVE_RAPID_REFILLS,
  evaluateRapidRefill,
  recordCompactSuccess,
} from "../src/runtime/methods/turn-loop-state.js";
import type { RegularTurnLoopState } from "../src/runtime/methods/turn-loop-state.js";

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

describe("小窗口退化回归（有效窗口下界 → 压缩与熔断在真实增长下成立）", () => {
  // 修前：16K 窗口 + 默认 21K 绝对 output 预留 → effectiveWindow 被压成 0，85% 触发线同为 0。
  // 于是每个模型步骤都"越过"0 线反复触发压缩，压缩连续失败 3 次后进入 circuit_breaker；
  // 而 rapid-refill 计数只在压缩成功后才有 tracking，这条链路里永不成立 ——
  // 结果同一 turn 内不再有任何压缩，模型可以一直调工具把上下文撑到 OOM。
  const smallWindow = { contextWindow: 16_384 };

  it("有效窗口保留下界（窗口一半），85% 触发线不再是 0", () => {
    const expectedEffectiveWindow = Math.floor(
      16_384 * (1 - MAX_AUTOCOMPACT_OUTPUT_RESERVE_WINDOW_RATIO),
    );
    expect(expectedEffectiveWindow).toBe(8_192);
    expect(getEffectiveContextWindowSize(smallWindow)).toBe(8_192);
    expect(getAutoCompactThreshold(smallWindow)).toBe(Math.floor(8_192 * KIMI_TRIGGER_RATIO));

    const decision = shouldAutoCompact({
      messages: historyWithTokens(5_000),
      config: smallWindow,
    });
    expect(decision.effectiveContextWindow).toBe(8_192);
    // 决策记录的 output 预留与阈值同口径，不再出现"预留 > 窗口"。
    expect(decision.outputReserveTokens).toBe(8_192);
    expect(decision.threshold).toBe(6_963);
    expect(decision.shouldCompact).toBe(false);
    expect(decision.reason).toBe("below_threshold");
  });

  it("真实增长越过触发线 → 压缩成立；同体量被防抖拦住，再增长重新压缩", () => {
    const trigger = shouldAutoCompact({
      messages: historyWithTokens(7_000),
      config: smallWindow,
    });
    expect(trigger.shouldCompact).toBe(true);
    expect(trigger.reason).toBe("above_threshold");

    // 假设本次压缩把上下文压到当前体量，之后基线不再增长：防抖生效，不重复压缩。
    const baseline = trigger.tokenCount;
    const noGrowth = shouldAutoCompact({
      messages: historyWithTokens(7_000),
      config: { ...smallWindow, lastCompactedTokenCount: baseline },
    });
    expect(noGrowth.shouldCompact).toBe(false);
    expect(noGrowth.reason).toBe("no_growth_after_compaction");

    // 真实增长（工具输出继续变多）必须重新压缩，而不是被防抖永久拦死。
    const grown = shouldAutoCompact({
      messages: historyWithTokens(7_500),
      config: { ...smallWindow, lastCompactedTokenCount: baseline },
    });
    expect(grown.tokenCount).toBeGreaterThan(baseline);
    expect(grown.shouldCompact).toBe(true);
  });

  it("真实增长链路上 rapid-refill 熔断成立", () => {
    const state = { compactTracking: undefined } as unknown as RegularTurnLoopState;
    const blocked: boolean[] = [];

    for (let index = 0; index < MAX_CONSECUTIVE_RAPID_REFILLS + 1; index += 1) {
      // 策略层：每次真实增长都越过压缩后基线，压缩持续成立（熔断的输入前提）。
      const decision = shouldAutoCompact({
        messages: historyWithTokens(9_000),
        config: { ...smallWindow, lastCompactedTokenCount: 8_000 },
      });
      expect(decision.shouldCompact).toBe(true);
      // 状态层：连续"压缩后不足 3 个工具轮又回填"累积熔断计数。
      const rapidRefill = evaluateRapidRefill(state.compactTracking);
      blocked.push(rapidRefill.shouldBlock);
      recordCompactSuccess(state, rapidRefill);
    }

    // 首次压缩只建立 tracking，从第 3 次连续快速回填起熔断拦停。
    expect(blocked).toEqual([false, false, false, true]);
  });
});
