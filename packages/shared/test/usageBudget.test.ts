import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateUsageBudget,
  evaluateUsageBudgets,
  requiresBudgetBlock,
  usageBudgetSettingsSchema,
} from "../src/usage-budget.js";

/**
 * 预算判定（PRD-Quin-Work.md FR-10.6）。
 *
 * 判定结果是界面上"还剩多少钱"的唯一来源，所以这里钉的是几条**不能含糊**的口径：
 *   ① 花费未知时是 `unknown`，不是 `ok`；
 *   ② 用满即到顶（`spent === limit` 已经是超限，不能说"还剩 0 可以继续"）；
 *   ③ `action: "block"` 只在超限时才算数，未超限的阻断预算不阻断任何东西。
 */

test("花费未知：state 是 unknown，不是 ok（把未知显示成「还剩很多」是最危险的谎）", () => {
  const status = evaluateUsageBudget({ budget: { limit: 10 }, scope: "day", spend: null });
  assert.equal(status.state, "unknown");
  assert.equal(status.spent, null);
  assert.equal(status.remaining, null);
  assert.equal(status.ratio, null);

  // undefined 与 null 同义：都是"这段窗口的花费没算出来"。
  assert.equal(
    evaluateUsageBudget({ budget: { limit: 10 }, scope: "day", spend: undefined }).state,
    "unknown",
  );
});

test("用满即到顶：spent === limit 判为超限", () => {
  assert.equal(
    evaluateUsageBudget({ budget: { limit: 10 }, scope: "day", spend: 10 }).state,
    "exceeded",
  );
  // 刚好差一分钱：还没到顶，所以不算超限（但早已越过提醒阈值 → warning）。
  assert.equal(
    evaluateUsageBudget({ budget: { limit: 10 }, scope: "day", spend: 9.99 }).state,
    "warning",
  );
  assert.equal(
    evaluateUsageBudget({ budget: { limit: 10, warnRatio: 1 }, scope: "day", spend: 9.99 }).state,
    "ok",
  );
});

test("提醒阈值：默认 0.8，可覆盖；未到阈值不打扰", () => {
  const at80 = evaluateUsageBudget({ budget: { limit: 10 }, scope: "month", spend: 8 });
  assert.equal(at80.state, "warning");
  assert.equal(at80.remaining, 2);

  const below = evaluateUsageBudget({ budget: { limit: 10 }, scope: "month", spend: 7.99 });
  assert.equal(below.state, "ok");

  const custom = evaluateUsageBudget({
    budget: { limit: 100, warnRatio: 0.5 },
    scope: "month",
    spend: 50,
  });
  assert.equal(custom.state, "warning");
});

test("只判定配置过的作用域，顺序固定为会话 → 日 → 月", () => {
  const statuses = evaluateUsageBudgets({
    settings: { day: { limit: 5 }, month: { limit: 100 }, session: { limit: 1 } },
    spend: { day: 6, month: 50, session: 0 },
  });

  assert.deepEqual(
    statuses.map((status) => status.scope),
    ["session", "day", "month"],
  );
  assert.deepEqual(
    statuses.map((status) => status.state),
    ["ok", "exceeded", "ok"],
  );
  assert.deepEqual(evaluateUsageBudgets({ settings: undefined, spend: {} }), []);
});

test("阻断只由「超限 + action=block」触发", () => {
  const budget = { limit: 1 };
  const exceeded = evaluateUsageBudget({ budget, scope: "day", spend: 2 });
  const warning = evaluateUsageBudget({ budget, scope: "day", spend: 0.9 });

  assert.equal(requiresBudgetBlock([exceeded]), false, "默认是提醒，不该阻断");
  assert.equal(requiresBudgetBlock([{ ...exceeded, action: "block" }]), true);
  assert.equal(requiresBudgetBlock([{ ...warning, action: "block" }]), false);
  assert.equal(
    requiresBudgetBlock([
      { ...exceeded, action: "block" },
      { ...warning, action: "warn" },
    ]),
    true,
  );
});

test("schema：上限必须正数、比例限于 0.1–1、未知字段一律拒", () => {
  assert.equal(usageBudgetSettingsSchema.safeParse({ day: { limit: 0 } }).success, false);
  assert.equal(usageBudgetSettingsSchema.safeParse({ day: { limit: -1 } }).success, false);
  assert.equal(
    usageBudgetSettingsSchema.safeParse({ day: { limit: 1, warnRatio: 0 } }).success,
    false,
  );
  assert.equal(
    usageBudgetSettingsSchema.safeParse({ day: { limit: 1, warnRatio: 1.1 } }).success,
    false,
  );
  assert.equal(
    usageBudgetSettingsSchema.safeParse({ day: { limit: 1, action: "block" } }).success,
    true,
  );
  assert.equal(
    usageBudgetSettingsSchema.safeParse({ day: { limit: 1, action: "stop" } }).success,
    false,
  );
  assert.equal(usageBudgetSettingsSchema.safeParse({ week: { limit: 1 } }).success, false);
});
