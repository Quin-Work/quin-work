import { describe, expect, it } from "vitest";

import {
  DEFAULT_AUTOCOMPACT_OUTPUT_RESERVE_TOKENS,
  estimateMessageTokens,
  getAutoCompactOutputReserveTokens,
  getAutoCompactThreshold,
  getEffectiveContextWindowSize,
  shouldAutoCompact,
} from "../src/compact/index.js";
import {
  resolveModelStepMaxOutputTokens,
  resolveNormalRequestMaxOutputTokens,
} from "../src/runtime/methods/model-token-limits.js";

const ENOUGH_MESSAGES = [
  { role: "user" as const, content: "old context" },
  { role: "assistant" as const, content: "old answer" },
];

describe("auto compact policy", () => {
  it("counts reasoning blocks in the local fallback estimate", () => {
    expect(
      estimateMessageTokens([
        {
          role: "assistant",
          content: [{ type: "reasoning", text: "r".repeat(40) }],
        },
      ]),
    ).toBe(10); // 口径切换：Kimi 口径（ASCII 4:1）下 40 个 ASCII = ceil(40/4) = 10。
    expect(
      estimateMessageTokens([
        {
          role: "assistant",
          content: [
            { type: "text", text: "text" },
            { type: "reasoning", text: "think" },
          ],
        },
      ]),
    ).toBe(3); // 口径切换："text\n\nthink" 共 11 个 ASCII = ceil(11/4) = 3。
  });

  it("uses reasoning-inclusive fallback only when provider usage is unavailable", () => {
    const messages = [
      { role: "user" as const, content: "u" },
      {
        role: "assistant" as const,
        content: [{ type: "reasoning" as const, text: "r".repeat(4_000) }],
      },
    ];
    const config = {
      bufferTokens: 1_000,
      contextWindow: 3_000,
      maxOutputTokens: 1_000,
      modelContextBudgetStrategy: "preflight-v1" as const,
    };

    // 口径切换：Kimi 口径（ASCII 4:1）下 "u" + 4000 个 "r" = ceil(1/4) + ceil(4000/4) = 1 + 1000 = 1001。
    // 阈值口径切换（Kimi 双条件）：85% 线 = floor(2000 * 0.85) = 1700，1001 不再越过触发线。
    expect(shouldAutoCompact({ config, messages })).toMatchObject({
      estimatedTokenCount: 1_001,
      reason: "below_threshold",
      shouldCompact: false,
      tokenCount: 1_001,
      tokenSource: "estimate",
    });
    expect(
      shouldAutoCompact({
        config,
        messages,
        tokenOverride: { source: "provider_usage", tokenCount: 999 },
      }),
    ).toMatchObject({
      estimatedTokenCount: 1_001,
      reason: "below_threshold",
      shouldCompact: false,
      tokenCount: 999,
      tokenSource: "provider_usage",
    });
  });

  it("uses the effective normal request output target for the input-side compact budget", () => {
    const config = {
      contextWindow: 128_000,
      maxOutputTokens: 32_000,
      modelContextBudgetStrategy: "legacy" as const,
    };

    expect(getAutoCompactOutputReserveTokens(config)).toBe(21_000);
    expect(getEffectiveContextWindowSize(config)).toBe(107_000);
    // 阈值口径切换（Kimi 双条件）：floor(107_000 * 0.85) = 90_950，取代旧 effectiveWindow - buffer(94_000)。
    expect(getAutoCompactThreshold(config)).toBe(90_950);
  });

  it("按窗口比例抬高 reserve：大窗口拿到 8%，不超过 262.5K 仍是 21K", () => {
    // 迁移自上游 v4.0.0：摘要上限曾固定 20K，1M 窗口会话的摘要常被 length 截断；
    // 现在 reserve 按窗口 8% 抬高（上限仍是模型输出预算），摘要上限等于 reserve。
    expect(
      getAutoCompactOutputReserveTokens({ contextWindow: 262_500, maxOutputTokens: 64_000 }),
    ).toBe(21_000); // floor(262_500 * 0.08) = 21_000，正好持平下限
    expect(
      getAutoCompactOutputReserveTokens({ contextWindow: 1_000_000, maxOutputTokens: 128_000 }),
    ).toBe(80_000); // floor(1_000_000 * 0.08) = 80_000
    // 模型输出预算更小时仍以预算为上限。
    expect(
      getAutoCompactOutputReserveTokens({ contextWindow: 1_000_000, maxOutputTokens: 32_000 }),
    ).toBe(32_000);
    // 未声明窗口时退回默认 200K → 8% = 16_000 < 21_000。
    expect(getAutoCompactOutputReserveTokens({ maxOutputTokens: 64_000 })).toBe(21_000);
  });

  it("uses explicit output token reserve when it is below the compact cap", () => {
    const config = {
      contextWindow: 200_000,
      maxOutputTokens: 16_000,
    };

    expect(getAutoCompactOutputReserveTokens(config)).toBe(16_000);
    expect(getEffectiveContextWindowSize(config)).toBe(184_000);
    // 阈值口径切换（Kimi 双条件）：floor(184_000 * 0.85) = 156_400。
    expect(getAutoCompactThreshold(config)).toBe(156_400);
  });

  it("uses small effective output limits without raising them to the default", () => {
    const config = {
      contextWindow: 200_000,
      maxOutputTokens: 8_000,
    };

    expect(getAutoCompactOutputReserveTokens(config)).toBe(8_000);
    expect(getEffectiveContextWindowSize(config)).toBe(192_000);
    // 阈值口径切换（Kimi 双条件）：floor(192_000 * 0.85) = 163_200。
    expect(getAutoCompactThreshold(config)).toBe(163_200);
  });

  it("defaults to preflight-v1 when the effective output target is unknown", () => {
    const config = {
      contextWindow: 200_000,
    };

    expect(DEFAULT_AUTOCOMPACT_OUTPUT_RESERVE_TOKENS).toBe(32_000);
    expect(getEffectiveContextWindowSize(config)).toBe(179_000);
    // 阈值口径切换（Kimi 双条件）：floor(179_000 * 0.85) = 152_150。
    expect(getAutoCompactThreshold(config)).toBe(152_150);
  });

  it("OTB06 兼容 legacy 输入也使用 21k reserve 和 94k threshold", () => {
    const config = {
      contextWindow: 128_000,
      maxOutputTokens: 64_000,
      modelContextBudgetStrategy: "legacy" as const,
    };

    expect(getAutoCompactOutputReserveTokens(config)).toBe(21_000);
    expect(getEffectiveContextWindowSize(config)).toBe(107_000);
    // 阈值口径切换（Kimi 双条件）：floor(107_000 * 0.85) = 90_950（用例名中的 94k 为旧口径历史 ID）。
    expect(getAutoCompactThreshold(config)).toBe(90_950);
  });

  it("OTB08 defaults to preflight-v1, preserves 21k, and removes the 95 percent threshold", () => {
    const config = {
      contextWindow: 128_000,
      maxOutputTokens: 64_000,
    };

    expect(getAutoCompactOutputReserveTokens(config)).toBe(21_000);
    expect(getEffectiveContextWindowSize(config)).toBe(107_000);
    // 阈值口径切换（Kimi 双条件）：floor(107_000 * 0.85) = 90_950。
    expect(getAutoCompactThreshold(config)).toBe(90_950);
    expect(
      shouldAutoCompact({
        config,
        messages: ENOUGH_MESSAGES,
        tokenOverride: { source: "provider_usage", tokenCount: 94_000 },
      }),
    ).toMatchObject({
      effectiveContextWindow: 107_000,
      modelContextBudgetStrategy: "preflight-v1",
      outputReserveTokens: 21_000,
      shouldCompact: true,
      threshold: 90_950,
      thresholdPercent: 100,
    });
  });

  it("keeps output reserves below 21k unchanged for preflight-v1", () => {
    const config = {
      contextWindow: 128_000,
      maxOutputTokens: 16_000,
      modelContextBudgetStrategy: "preflight-v1" as const,
    };

    expect(getAutoCompactOutputReserveTokens(config)).toBe(16_000);
    expect(getEffectiveContextWindowSize(config)).toBe(112_000);
    // 阈值口径切换（Kimi 双条件）：floor(112_000 * 0.85) = 95_200。
    expect(getAutoCompactThreshold(config)).toBe(95_200);
  });

  it("兼容 legacy 输入仍以 preflight 阈值压缩并记录真实策略", () => {
    // 阈值口径切换（Kimi 双条件）：有效窗口 107_000 下保留区线 = 107_000 - 50_000 = 57_000，
    // 低于两线（保留区线 57_000、85% 线 90_950）的对照样本取 56_999（原旧口径样本 93_999 已在两线之上）。
    const below = shouldAutoCompact({
      config: {
        contextWindow: 128_000,
        maxOutputTokens: 32_000,
        modelContextBudgetStrategy: "legacy",
      },
      messages: ENOUGH_MESSAGES,
      tokenOverride: {
        source: "provider_usage",
        tokenCount: 56_999,
      },
    });
    const above = shouldAutoCompact({
      config: {
        contextWindow: 128_000,
        maxOutputTokens: 32_000,
        modelContextBudgetStrategy: "legacy",
      },
      messages: ENOUGH_MESSAGES,
      tokenOverride: {
        source: "provider_usage",
        tokenCount: 94_000,
      },
    });

    expect(below).toMatchObject({
      effectiveContextWindow: 107_000,
      outputReserveTokens: 21_000,
      reason: "below_threshold",
      threshold: 90_950,
    });
    expect(above).toMatchObject({
      reason: "above_threshold",
      shouldCompact: true,
      thresholdPercent: 100,
      modelContextBudgetStrategy: "preflight-v1",
    });
  });

  it("旧 percent override 不再改变统一算法", () => {
    // 阈值口径切换（Kimi 双条件）：floor(179_000 * 0.85) = 152_150，thresholdPercentOverride 依旧被忽略。
    expect(
      getAutoCompactThreshold({
        contextWindow: 200_000,
        maxOutputTokens: 32_000,
        modelContextBudgetStrategy: "legacy",
        thresholdPercentOverride: 50,
      }),
    ).toBe(152_150);
  });

  it("surfaces provider context usage as the token count truth source", () => {
    const decision = shouldAutoCompact({
      config: {
        contextWindow: 200_000,
        maxOutputTokens: 131_072,
      },
      messages: ENOUGH_MESSAGES,
      tokenOverride: {
        contextUsageTokenCount: 170_000,
        incrementalTokenCount: 1_000,
        source: "provider_usage",
        tokenCount: 171_000,
      },
    });

    expect(decision).toMatchObject({
      providerContextUsageTokenCount: 170_000,
      providerIncrementalTokenCount: 1_000,
      reason: "above_threshold",
      shouldCompact: true,
      tokenCount: 171_000,
    });
  });
});

describe("normal request output target", () => {
  it.each([
    { caseId: "OTB01", expected: 32_000, modelLimit: undefined },
    { caseId: "OTB02", expected: 16_000, modelLimit: 16_000 },
    { caseId: "OTB03", expected: 64_000, modelLimit: 64_000 },
    { caseId: "invalid zero", expected: 32_000, modelLimit: 0 },
    { caseId: "invalid negative", expected: 32_000, modelLimit: -1 },
    { caseId: "invalid non-finite", expected: 32_000, modelLimit: Number.NaN },
  ])("$caseId resolves model limit $modelLimit to $expected", ({ expected, modelLimit }) => {
    expect(
      resolveNormalRequestMaxOutputTokens({
        modelMaxOutputTokens: modelLimit,
      }),
    ).toBe(expected);
  });

  it.each([
    { available: 62_999, expected: 62_999 },
    { available: 3_000, expected: 3_000 },
    { available: 2_999, expected: 2_999 },
    { available: 1, expected: 1 },
    { available: 0, expected: 64_000 },
    { available: -1, expected: 64_000 },
  ])("preflight-v1 sends the positive available budget $available", ({ available, expected }) => {
    expect(
      resolveModelStepMaxOutputTokens({
        baselineMaxOutputTokens: 64_000,
        contextWindow: 128_000,
        estimatedCurrentUsage: 127_000 - available,
        modelContextBudgetStrategy: "preflight-v1",
      }),
    ).toBe(expected);
  });

  it("legacy 也应用 preflight cap，非法估算仍保留 baseline", () => {
    const common = {
      baselineMaxOutputTokens: 64_000,
      contextWindow: 128_000,
    };
    expect(
      resolveModelStepMaxOutputTokens({
        ...common,
        estimatedCurrentUsage: 64_001,
        modelContextBudgetStrategy: "legacy",
      }),
    ).toBe(62_999);
    expect(
      resolveModelStepMaxOutputTokens({
        ...common,
        estimatedCurrentUsage: Number.NaN,
        modelContextBudgetStrategy: "preflight-v1",
      }),
    ).toBe(64_000);
  });

  it("defaults a missing strategy to the preflight-v1 model-step cap", () => {
    expect(
      resolveModelStepMaxOutputTokens({
        baselineMaxOutputTokens: 64_000,
        contextWindow: 128_000,
        estimatedCurrentUsage: 64_001,
        modelContextBudgetStrategy: undefined,
      }),
    ).toBe(62_999);
  });

  it("keeps provider-specific reasoning out of the Core preflight calculation", () => {
    expect(
      resolveModelStepMaxOutputTokens({
        baselineMaxOutputTokens: 64_000,
        contextWindow: 128_000,
        estimatedCurrentUsage: 116_000,
        modelContextBudgetStrategy: "preflight-v1",
      }),
    ).toBe(11_000);
  });
});
