import { describe, expect, it } from "vitest";
import {
  formatDuration,
  formatPercent,
  formatTokens,
} from "../src/v4/composer/usageStatusBar/formatUsage.js";
import {
  computeCacheHitRate,
  computeContextRemaining,
  computeTokenRate,
} from "../src/v4/composer/usageStatusBar/computeSpeed.js";

describe("formatTokens", () => {
  it("中文按万/亿", () => {
    expect(formatTokens(9_999, "zh-CN")).toBe("9,999");
    expect(formatTokens(29_770, "zh-CN")).toBe("2.98万");
    expect(formatTokens(1_094_000, "zh-CN")).toBe("109.4万");
    expect(formatTokens(100_000_000, "zh-CN")).toBe("1亿");
  });
  it("英文按 K/M/B", () => {
    expect(formatTokens(29_770, "en-US")).toBe("29.77K");
    expect(formatTokens(1_094_000, "en-US")).toBe("1.09M");
  });
});

describe("computeTokenRate", () => {
  it("优先用 modelDurationMs", () => {
    expect(computeTokenRate({ outputTokens: 400, modelDurationMs: 5_000 })).toBe(80);
  });
  it("缺失时回退 activeMs", () => {
    expect(computeTokenRate({ outputTokens: 300, activeMs: 10_000 })).toBe(30);
  });
  it("窗口越界返回 null", () => {
    expect(computeTokenRate({ outputTokens: 400, modelDurationMs: 100 })).toBeNull();
    expect(computeTokenRate({ outputTokens: 0, modelDurationMs: 5_000 })).toBeNull();
    expect(computeTokenRate({ outputTokens: 400 })).toBeNull();
  });
  it("非有限输出返回 null", () => {
    expect(computeTokenRate({ outputTokens: Number.NaN, modelDurationMs: 5_000 })).toBeNull();
  });
});

describe("computeCacheHitRate", () => {
  it("缓存读取占输入比例", () => {
    expect(computeCacheHitRate({ cacheReadTokens: 900, inputTokens: 1_000 })).toBe(90);
  });
  it("输入为 0 或缺失返回 null", () => {
    expect(computeCacheHitRate({ cacheReadTokens: 0, inputTokens: 0 })).toBeNull();
    expect(computeCacheHitRate({})).toBeNull();
  });
});

describe("computeContextRemaining", () => {
  it("计算剩余与阈值差", () => {
    expect(
      computeContextRemaining({
        usedTokens: 860_000,
        maxTokens: 1_000_000,
        autoCompactThresholdTokens: 900_000,
      }),
    ).toEqual({ remaining: 140_000, percent: 14, toCompactThreshold: 40_000 });
  });
  it("超限时不为负", () => {
    expect(
      computeContextRemaining({
        usedTokens: 1_100_000,
        maxTokens: 1_000_000,
        autoCompactThresholdTokens: null,
      }),
    ).toEqual({ remaining: 0, percent: 0, toCompactThreshold: null });
  });
  it("maxTokens 为 0 时 percent 不为 NaN", () => {
    expect(
      computeContextRemaining({ usedTokens: 100, maxTokens: 0, autoCompactThresholdTokens: null }),
    ).toEqual({ remaining: 0, percent: 0, toCompactThreshold: null });
  });
  it("超过自动压缩阈值时差值不为负", () => {
    expect(
      computeContextRemaining({
        usedTokens: 950_000,
        maxTokens: 1_000_000,
        autoCompactThresholdTokens: 900_000,
      }).toCompactThreshold,
    ).toBe(0);
  });
});

describe("formatDuration / formatPercent", () => {
  it("秒级一位小数", () => {
    expect(formatDuration(45_600)).toBe("45.6s");
    expect(formatDuration(4_900)).toBe("4.9s");
  });
  it("百分比四舍五入", () => {
    expect(formatPercent(86.4)).toBe("86%");
  });
});

// Task 3 遗留守卫：非有限入参不得渲染出 NaN 或 Infinity。
describe("非有限入参守卫", () => {
  it("formatTokens 对 NaN 返回 --", () => {
    expect(formatTokens(Number.NaN, "zh-CN")).toBe("--");
  });
  it("formatDuration 对 Infinity 返回 --", () => {
    expect(formatDuration(Number.POSITIVE_INFINITY)).toBe("--");
  });
  it("computeCacheHitRate 对 Infinity 缓存读返回 null", () => {
    expect(
      computeCacheHitRate({ cacheReadTokens: Number.POSITIVE_INFINITY, inputTokens: 1_000 }),
    ).toBeNull();
  });
  it("computeContextRemaining 对 NaN 用量不产生 NaN", () => {
    const result = computeContextRemaining({
      usedTokens: Number.NaN,
      maxTokens: 1_000,
      autoCompactThresholdTokens: null,
    });
    expect(Number.isFinite(result.remaining)).toBe(true);
    expect(Number.isFinite(result.percent)).toBe(true);
    expect(Number.isNaN(result.percent)).toBe(false);
  });
});
