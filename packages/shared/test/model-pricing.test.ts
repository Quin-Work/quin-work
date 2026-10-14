import assert from "node:assert/strict";
import test from "node:test";
import { computeTextCostParts } from "../src/model-pricing.js";

/**
 * 文本成本的分项计算（PRD-Quin-Work.md FR-10.3 / 10.10）。
 *
 * 三条口径：
 *   ① **命中缓存的输入按缓存价算，且不重复计费**——先减掉缓存命中与缓存写入的 token，
 *      否则同一批 token 会被收两次；
 *   ② 四个分项加起来必须等于 `total`（账本分列写，报表求和时不至于是两笔账）；
 *   ③ 单价以「每百万 token」为单位，结果要除以 1e6。
 */

const PRICE = {
  cachedInputPerMillionTokens: 0.1,
  inputPerMillionTokens: 1,
  outputPerMillionTokens: 2,
};

test("普通输入与输出分别计价", () => {
  const parts = computeTextCostParts(PRICE, { inputTokens: 1_000_000, outputTokens: 500_000 });

  assert.equal(parts.input, 1);
  assert.equal(parts.output, 1);
  assert.equal(parts.cacheRead, 0);
  assert.equal(parts.cacheWrite, 0);
  assert.equal(parts.total, 2);
});

test("缓存命中按缓存价算，且不重复计入普通输入", () => {
  const parts = computeTextCostParts(PRICE, {
    cachedInputTokens: 400_000,
    inputTokens: 1_000_000,
    outputTokens: 0,
  });

  // 600k 普通输入 × 1/1M = 0.6；400k 缓存 × 0.1/1M = 0.04
  assert.equal(parts.input, 0.6);
  assert.equal(parts.cacheRead, 0.04);
  assert.equal(parts.total, 0.64);
});

test("缓存写入单独一列（同一批 token 不会被收两次）", () => {
  const parts = computeTextCostParts(PRICE, {
    cacheCreationInputTokens: 200_000,
    inputTokens: 500_000,
    outputTokens: 0,
  });

  // 300k 普通 × 1 = 0.3；200k 缓存写 × 0.1 = 0.02
  assert.equal(parts.input, 0.3);
  assert.equal(parts.cacheWrite, 0.02);
  assert.equal(parts.total, 0.32);
});

test("没有缓存价时按普通输入价算（不是 0，也不是免费）", () => {
  const parts = computeTextCostParts(
    { inputPerMillionTokens: 1, outputPerMillionTokens: 2 },
    {
      cachedInputTokens: 1_000_000,
      inputTokens: 1_000_000,
    },
  );

  assert.equal(parts.cacheRead, 1);
  assert.equal(parts.total, 1);
});

test("四项之和恒等于 total（报表分列求和与总额一致）", () => {
  const parts = computeTextCostParts(PRICE, {
    cacheCreationInputTokens: 123,
    cachedInputTokens: 4567,
    inputTokens: 89_012,
    outputTokens: 3456,
  });

  assert.equal(parts.total, parts.input + parts.output + parts.cacheRead + parts.cacheWrite);
});

test("缺失用量按 0 处理（一次调用没输出 token 不等于算不出来）", () => {
  const parts = computeTextCostParts(PRICE, {});

  assert.deepEqual(parts, { cacheRead: 0, cacheWrite: 0, input: 0, output: 0, total: 0 });
});
