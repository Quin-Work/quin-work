import assert from "node:assert/strict";
import test from "node:test";
import type { ModelUsageRecostRow } from "@luan/contracts";
import { planModelUsageRecost } from "../src/runtime/helpers/usageRecost.js";

/**
 * 历史成本重算的计划器（PRD-Luan-Work.md FR-10.4）。
 *
 * 用户改了价格表之后，历史金额应该变成什么——这件事只能靠测试确认。四条规则：
 * **只写变了的行**（幂等）、**没价格的行不动**（不销毁证据）、**没 token 的行不参与**、
 * **统计要能说明"为什么这行没动"**。
 */

const PRICE = { inputPerMillionTokens: 1, outputPerMillionTokens: 2 };

const row = (overrides: Partial<ModelUsageRecostRow> = {}): ModelUsageRecostRow => ({
  cacheCreationInputTokens: null,
  cacheReadInputTokens: null,
  costTotal: null,
  id: "usage-1",
  inputTokens: 1_000_000,
  modelId: "m",
  outputTokens: 0,
  providerId: "p",
  ...overrides,
});

const pricing = (value: typeof PRICE | undefined) => () =>
  value === undefined ? undefined : { text: value };

test("价格没变的历史行：金额没变就不写（重算是幂等的）", () => {
  const plan = planModelUsageRecost({
    resolvePricing: pricing(PRICE),
    // 当前金额与按现价算出来的一致（1M 输入 × 1/1M = 1）
    rows: [row({ costTotal: 1 })],
  });

  assert.deepEqual(plan.updates, []);
  assert.equal(plan.unchanged, 1);
  assert.equal(plan.scanned, 1);
});

test("价格改了：算出新金额并给出该写哪一行", () => {
  const plan = planModelUsageRecost({
    resolvePricing: pricing({ inputPerMillionTokens: 3, outputPerMillionTokens: 6 }),
    rows: [row({ costTotal: 1 })],
  });

  assert.equal(plan.updates.length, 1);
  assert.equal(plan.updates[0]?.id, "usage-1");
  assert.equal(plan.updates[0]?.costInput, 3);
  assert.equal(plan.updates[0]?.costTotal, 3);
  assert.equal(plan.unchanged, 0);
});

test("当前价格表里找不到这个模型：保持原值不动，并计入 skippedNoPricing", () => {
  const plan = planModelUsageRecost({
    resolvePricing: pricing(undefined),
    rows: [row({ costTotal: 0.5 })],
  });

  assert.deepEqual(plan.updates, []);
  assert.equal(plan.skippedNoPricing, 1);
});

test("没有 token 的行不参与重算", () => {
  const plan = planModelUsageRecost({
    resolvePricing: pricing(PRICE),
    rows: [
      row({
        cacheCreationInputTokens: null,
        cacheReadInputTokens: null,
        inputTokens: 0,
        outputTokens: 0,
      }),
    ],
  });

  assert.deepEqual(plan.updates, []);
  assert.equal(plan.skippedNoUsage, 1);
});

test("浮点噪声不算变化（精度到 6 位小数，避免每次重写全表）", () => {
  const plan = planModelUsageRecost({
    resolvePricing: pricing(PRICE),
    rows: [row({ costTotal: 1 + 1e-9 })],
  });

  assert.deepEqual(plan.updates, []);
  assert.equal(plan.unchanged, 1);
});

test("缓存分项也一起重算（缓存价改了同样要生效）", () => {
  const plan = planModelUsageRecost({
    resolvePricing: () => ({
      text: {
        cachedInputPerMillionTokens: 0.1,
        inputPerMillionTokens: 1,
        outputPerMillionTokens: 2,
      },
    }),
    rows: [row({ cacheReadInputTokens: 400_000, inputTokens: 1_000_000, costTotal: 1.4 })],
  });

  // 600k 普通 × 1 + 400k 缓存 × 0.1 = 0.64，与旧值 1.4 不同 → 要重写
  assert.equal(plan.updates[0]?.costInput, 0.6);
  assert.equal(plan.updates[0]?.costCacheRead, 0.04);
  assert.equal(plan.updates[0]?.costTotal, 0.64);
});
