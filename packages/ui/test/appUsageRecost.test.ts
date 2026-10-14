import assert from "node:assert/strict";
import test from "node:test";
import { describeRecostState } from "../src/settings/usage-stats/appUsageRecostViewModel.js";
import type { AppUsageCostRecostResult } from "@luan/shared";

/**
 * "重新计算历史成本"的展示口径（PRD-Luan-Work.md FR-10.4）。
 *
 * 钉三件用户能看见的判断：
 *   ① **没有要改的行**必须是结论（说"账本与价格表一致"），不能继续要求确认；
 *   ② **有一部分行没价格**必须单独说，否则"只更新了一部分"会被读成重算坏了；
 *   ③ 进行中与初始态**不显示任何结论**（不能提前说"已更新 0 行"）。
 */

const result = (overrides: Partial<AppUsageCostRecostResult> = {}): AppUsageCostRecostResult => ({
  applied: false,
  scanned: 0,
  skippedNoPricing: 0,
  skippedNoUsage: 0,
  unchanged: 0,
  updated: 0,
  ...overrides,
});

/** 假 formatter：把 key 与取值原样暴露出来，避免测试依赖真实文案。 */
const format = (descriptor: { id: string }, values?: Record<string, number | string>) =>
  values === undefined ? descriptor.id : `${descriptor.id}(${JSON.stringify(values)})`;

test("计划态：把四分类计数摊开，而不是只给一个总数", () => {
  const text = describeRecostState(
    {
      kind: "plan",
      result: result({ skippedNoPricing: 2, skippedNoUsage: 1, unchanged: 5, updated: 3 }),
    },
    format,
  );

  assert.ok(text?.startsWith("settings.usage.textCost.recost.plan("), text ?? "");
  assert.match(text ?? "", /"count":3/u);
  assert.match(text ?? "", /"unchanged":5/u);
  assert.match(text ?? "", /"noPricing":2/u);
  assert.match(text ?? "", /"noUsage":1/u);
});

test("已写完但没有要改的行：说成结论，不虚报「已更新 0 行」", () => {
  const text = describeRecostState({ kind: "applied", result: result() }, format);
  assert.equal(text, "settings.usage.textCost.recost.nothing");
});

test("已写完且有改动：报行数，并把「没价格的行」单独说清", () => {
  const text = describeRecostState(
    { kind: "applied", result: result({ applied: true, skippedNoPricing: 4, updated: 6 }) },
    format,
  );

  assert.match(text ?? "", /recost\.applied\(/u);
  assert.match(text ?? "", /recost\.unpriced\(/u);
  assert.match(text ?? "", /"count":4/u);
});

test("全部都有价格时不追加那句提示（避免噪音）", () => {
  const text = describeRecostState(
    { kind: "applied", result: result({ applied: true, updated: 2 }) },
    format,
  );

  assert.match(text ?? "", /recost\.applied\(/u);
  assert.doesNotMatch(text ?? "", /unpriced/u);
});

test("失败：原样带上原因，不吞成一句「重算失败」", () => {
  const text = describeRecostState(
    { kind: "failed", message: "provider_pricing_unavailable" },
    format,
  );
  assert.match(text ?? "", /provider_pricing_unavailable/u);
});

test("初始态与进行中：不显示任何结论", () => {
  assert.equal(describeRecostState({ kind: "idle" }, format), null);
  assert.equal(describeRecostState({ kind: "planning" }, format), null);
  assert.equal(
    describeRecostState({ kind: "applying", result: result({ updated: 3 }) }, format),
    null,
  );
});
