import assert from "node:assert/strict";
import test from "node:test";
import { computeModelUsageCost } from "../src/runtime/helpers/usageCost.js";

/**
 * 一次调用的用量 → 账本分项（PRD-Quin-Work.md FR-10.3 / 10.10）。
 *
 * 两条口径：
 *   ① **没有价格就没有成本**（不是 0）：0 是"免费"，缺席是"不知道"，报表要分开处理；
 *   ② **字段名与账本列一一对应**：`costInput` / `costOutput` / `costCacheRead` /
 *      `costCacheWrite` / `costTotal`，调用方不再做映射（映射散在两地就会错位）。
 */

const PRICING = {
  text: {
    cachedInputPerMillionTokens: 0.1,
    inputPerMillionTokens: 1,
    outputPerMillionTokens: 2,
  },
};

test("有价格有用量：给出四个分项与总额", () => {
  const cost = computeModelUsageCost({
    cacheCreationInputTokens: 100_000,
    cacheReadInputTokens: 200_000,
    inputTokens: 1_000_000,
    outputTokens: 500_000,
    pricing: PRICING,
  });

  assert.ok(cost);
  // 普通输入 = 1M - 200k - 100k = 700k → 0.7；输出 500k × 2 = 1.0
  assert.equal(cost.costInput, 0.7);
  assert.equal(cost.costOutput, 1);
  assert.equal(cost.costCacheRead, 0.02);
  assert.equal(cost.costCacheWrite, 0.01);
  assert.equal(
    cost.costTotal,
    cost.costInput + cost.costOutput + cost.costCacheRead + cost.costCacheWrite,
  );
});

test("没有价格：返回 undefined（不是 0）", () => {
  for (const pricing of [undefined, null, {}]) {
    assert.equal(
      computeModelUsageCost({
        inputTokens: 100,
        outputTokens: 50,
        pricing,
        cacheReadInputTokens: undefined,
        cacheCreationInputTokens: undefined,
      }),
      undefined,
    );
  }
});

test("有价格但整次调用没有用量：不写成本（算出来也没有依据）", () => {
  assert.equal(
    computeModelUsageCost({
      cacheCreationInputTokens: undefined,
      cacheReadInputTokens: undefined,
      inputTokens: undefined,
      outputTokens: undefined,
      pricing: PRICING,
    }),
    undefined,
  );
});

test("只有部分用量时按已知部分算，缺失项按 0", () => {
  const cost = computeModelUsageCost({
    cacheCreationInputTokens: undefined,
    cacheReadInputTokens: undefined,
    inputTokens: 1_000_000,
    outputTokens: undefined,
    pricing: PRICING,
  });

  assert.ok(cost);
  assert.equal(cost.costInput, 1);
  assert.equal(cost.costOutput, 0);
  assert.equal(cost.costTotal, 1);
});
