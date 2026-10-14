import assert from "node:assert/strict";
import test from "node:test";
import type { AppUsageSnapshot } from "@quin/shared";
import {
  budgetToEntitlementBudget,
  readEntitlementUsage,
  sumUsageMicroUnits,
  usageRangeForBudget,
} from "../src/server-core/entitlementUsage.js";

/**
 * 预算/成本账本 → 权益端点的口径（FR-4.15 ↔ FR-10.5/10.6）。
 *
 * 用例盯三件容易悄悄漂移的事：
 *   ① **金额换算只在一处**（元 → 微单位整数）；
 *   ② **周期是近似**（月档用近 30 天、其余近 7 天），不假装精确对齐自然月；
 *   ③ **算不出来 = null，不是 0**（把"没算出成本"当 0 会让"额度用完"的误报变成常态）。
 */

function snapshot(overrides: Partial<AppUsageSnapshot> = {}): AppUsageSnapshot {
  return {
    dailyModelUsage: [],
    generatedAt: 1,
    heatmap: { cells: [], weeks: [] },
    media: [],
    models: [],
    range: "30d",
    source: "agent-db",
    summary: { totalTokens: 0 } as never,
    timeZone: "UTC",
    tools: [],
    ...overrides,
  } as AppUsageSnapshot;
}

test("预算：月档优先，换算成微单位整数；没配就是 null", () => {
  assert.equal(budgetToEntitlementBudget(undefined), null);
  assert.equal(budgetToEntitlementBudget({}), null);
  assert.deepEqual(budgetToEntitlementBudget({ day: { limit: 5 } }), {
    limitMicroUnits: 5_000_000,
  });
  assert.deepEqual(
    budgetToEntitlementBudget({ day: { limit: 5 }, month: { limit: 20 } }),
    { limitMicroUnits: 20_000_000 },
    "月档优先：更接近『套餐额度』的语义",
  );
  // 非法上限（非正数/非有限）一律当没配，而不是算出一个负数额度。
  assert.equal(budgetToEntitlementBudget({ month: { limit: 0 } }), null);
});

test("周期近似：有月档用 30d，其余用 7d（不假装精确对齐自然月）", () => {
  assert.equal(usageRangeForBudget({ month: { limit: 1 } }), "30d");
  assert.equal(usageRangeForBudget({ day: { limit: 1 } }), "7d");
  assert.equal(usageRangeForBudget(undefined), "7d");
});

test("已用金额：模型与媒体都算上；任何一项未知就返回 null（宁可不显示，也不显示偏低）", () => {
  const known = snapshot({
    media: [
      {
        callCount: 1,
        capability: "image",
        costAmount: 0.5,
        costUnknownCount: 0,
        quantity: 1,
        unit: "image",
      },
    ],
    models: [
      {
        costTotal: 1.25,
        inputTokens: 0,
        modelId: "m1",
        outputTokens: 0,
        requestCount: 1,
        share: 1,
        totalTokens: 0,
      },
    ],
  } as never);
  assert.equal(sumUsageMicroUnits(known), 1_750_000, "1.25 + 0.5 = 1.75 美元");

  const unknownCost = snapshot({
    models: [
      {
        costTotal: null,
        inputTokens: 0,
        modelId: "m1",
        outputTokens: 0,
        requestCount: 1,
        share: 1,
        totalTokens: 0,
      },
    ],
  } as never);
  assert.equal(sumUsageMicroUnits(unknownCost), null);

  const partlyUnknown = snapshot({
    models: [
      {
        costTotal: 1,
        costUnknownCount: 2,
        inputTokens: 0,
        modelId: "m1",
        outputTokens: 0,
        requestCount: 1,
        share: 1,
        totalTokens: 0,
      },
    ],
  } as never);
  assert.equal(sumUsageMicroUnits(partlyUnknown), null, "有记过 token 却没算出价的行 → 不能当完整");

  assert.equal(sumUsageMicroUnits(snapshot()), 0, "确实一次都没花钱 → 0 是诚实的");
});

test("合并读取：范围由预算档位决定，已用金额与预算各自独立为 null", () => {
  const reading = readEntitlementUsage({
    budget: { month: { limit: 10 } },
    snapshot: snapshot({
      models: [
        {
          costTotal: 2,
          inputTokens: 0,
          modelId: "m1",
          outputTokens: 0,
          requestCount: 1,
          share: 1,
          totalTokens: 0,
        },
      ],
    } as never),
  });
  assert.deepEqual(reading, {
    budget: { limitMicroUnits: 10_000_000 },
    usageRange: "30d",
    usedMicroUnits: 2_000_000,
  });

  const noBudget = readEntitlementUsage({ budget: undefined, snapshot: snapshot() });
  assert.equal(noBudget.budget, null);
  assert.equal(noBudget.usedMicroUnits, 0);
});
