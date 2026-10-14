import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateUsageBudgetGuard,
  resolveLocalBudgetWindows,
} from "../src/runtime/helpers/usage-budget-guard.js";

/**
 * 运行时预算门禁（PRD-Luan-Work.md FR-10.6 的阻断半）。
 *
 * 与面板共用同一套判定，但取向不同：**只在有证明时拒绝**。
 * 这里钉四条：
 *   ① 没配预算 = 不判定、不查库；② 未超限不阻断；③ 超限但 action=warn 不阻断；
 *   ④ 超限且 action=block 才阻断，并把作用域/上限/已花一并带回（错误信息要能说清原因）。
 */

const NOW = new Date("2026-09-23T10:00:00.000Z");

test("没配预算：直接放行，且不去查账本", async () => {
  let reads = 0;
  const result = await evaluateUsageBudgetGuard({
    budget: undefined,
    now: NOW,
    readSpend: async () => {
      reads += 1;
      return 0;
    },
  });

  assert.equal(result.blocked, false);
  assert.equal(reads, 0);
  // 空对象（清空过预算）与 undefined 同义。
  assert.equal(
    (await evaluateUsageBudgetGuard({ budget: {}, now: NOW, readSpend: async () => 0 })).blocked,
    false,
  );
});

test("未超限：不阻断（提醒阈值本身不阻断任何东西）", async () => {
  const result = await evaluateUsageBudgetGuard({
    budget: { day: { action: "block", limit: 100 } },
    now: NOW,
    readSpend: async () => 80,
  });

  assert.equal(result.blocked, false);
  assert.equal(result.spend.day, 80);
});

test("超限但动作是提醒：只记账不阻断", async () => {
  const result = await evaluateUsageBudgetGuard({
    budget: { day: { limit: 10 } },
    now: NOW,
    readSpend: async () => 12,
  });

  assert.equal(result.blocked, false);
});

test("超限且动作为阻断：拒绝，并带回作用域、上限与已花", async () => {
  const result = await evaluateUsageBudgetGuard({
    budget: { day: { action: "block", limit: 10 } },
    now: NOW,
    readSpend: async () => 12,
  });

  assert.equal(result.blocked, true);
  assert.equal(result.scope, "day");
  assert.equal(result.limit, 10);
  assert.equal(result.spent, 12);
});

test("花费数不出来（null）时不阻断：没有证明就拒绝，会让没配价的用户被自己的预算锁死", async () => {
  const result = await evaluateUsageBudgetGuard({
    budget: { month: { action: "block", limit: 10 } },
    now: NOW,
    readSpend: async () => null,
  });

  assert.equal(result.blocked, false);
  assert.equal(result.spend.month, null);
});

test("只对配过的作用域查账本：只配月预算时不该多打一次日查询", async () => {
  const reads: Array<{ since: number; until: number }> = [];
  await evaluateUsageBudgetGuard({
    budget: { month: { limit: 100 } },
    now: NOW,
    readSpend: async (window) => {
      reads.push(window);
      return 1;
    },
  });

  assert.equal(reads.length, 1);
});

test("窗口按本地时间切：日 = 本地 00:00 起，月 = 本地 1 号 00:00 起", () => {
  const windows = resolveLocalBudgetWindows(new Date(2026, 8, 23, 10, 30, 0, 0));

  assert.deepEqual(new Date(windows.day.since).getDate(), 23);
  assert.deepEqual(new Date(windows.day.since).getHours(), 0);
  assert.deepEqual(new Date(windows.month.since).getDate(), 1);
  assert.equal(windows.day.until, windows.month.until);
});
