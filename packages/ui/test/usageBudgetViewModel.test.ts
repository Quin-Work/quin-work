import assert from "node:assert/strict";
import test from "node:test";
import { resolveUsageBudgetSpend } from "../src/settings/usage-stats/usageBudgetViewModel.js";

/**
 * 预算的取数口径（PRD-Quin-Work.md FR-10.6）。
 *
 * 钉三件会直接影响"用户以为自己还剩多少钱"的判断：
 *   ① 没有记录的那天是 **0**（确实没花钱）；② 有记录却没算出价 → **未知**（不是 0）；
 *   ③ 当月只要有一天未知，整月就是未知——部分已知的和不能冒充全月。
 */

const NOW = new Date("2026-09-23T10:00:00.000Z");
const day = (date: string, costTotal?: number | null, costUnknownCount?: number) => ({
  costTotal,
  costUnknownCount,
  date,
});

test("今天没有记录 = 花了 0（不是未知）", () => {
  const spend = resolveUsageBudgetSpend({
    dailyCosts: [day("2026-09-22", 3, 0)],
    now: NOW,
  });

  assert.equal(spend.day, 0);
  // 本月只有 22 号那天有记录，且是已知金额。
  assert.equal(spend.month, 3);
});

test("今天有记录但一次都没算出价 = 未知（显示成 0 会给出「还剩很多」的假结论）", () => {
  const spend = resolveUsageBudgetSpend({
    dailyCosts: [day("2026-09-23", null, 2)],
    now: NOW,
  });

  assert.equal(spend.day, null);
  assert.equal(spend.month, null);
});

test("部分已知也算未知：有金额但仍有未计价调用时不给确定结论", () => {
  const spend = resolveUsageBudgetSpend({
    dailyCosts: [day("2026-09-23", 1.5, 1)],
    now: NOW,
  });

  assert.equal(spend.day, null);
});

test("月口径只累加当月，且跨月不会串味", () => {
  const spend = resolveUsageBudgetSpend({
    dailyCosts: [day("2026-08-31", 100, 0), day("2026-09-01", 1, 0), day("2026-09-23", 2, 0)],
    now: NOW,
  });

  assert.equal(spend.month, 3);
  assert.equal(spend.day, 2);
});

test("当月任意一天未知 → 整月未知（部分已知的和不能冒充全月）", () => {
  const spend = resolveUsageBudgetSpend({
    dailyCosts: [day("2026-09-01", 1, 0), day("2026-09-10", null, 3)],
    now: NOW,
  });

  assert.equal(spend.month, null);
});

test("旧 host 快照：有模型用量但没成本字段 → 未知；整天没有用量 → 0", () => {
  const spend = resolveUsageBudgetSpend({
    dailyCosts: [
      { date: "2026-09-23", models: [{ modelId: "m", totalTokens: 10 }] },
      { date: "2026-09-22", models: [] },
    ],
    now: NOW,
  });

  assert.equal(spend.day, null);
  // 当月有一条未知，整月同样未知。
  assert.equal(spend.month, null);

  const quiet = resolveUsageBudgetSpend({
    dailyCosts: [{ date: "2026-09-23", models: [] }],
    now: NOW,
  });
  assert.equal(quiet.day, 0);
});
