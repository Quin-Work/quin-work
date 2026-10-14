import type { UsageStorePort } from "@luan/contracts";

import type { AgentRuntimeInternal } from "../internal.js";
import {
  evaluateUsageBudgetGuard,
  type UsageBudgetGuardResult,
  type UsageBudgetWindow,
} from "./usage-budget-guard.js";

/**
 * 把预算门禁接到运行时上（PRD-Luan-Work.md FR-10.6）。
 *
 * 两件事：
 * 1. 数从哪来：账本聚合（`queryAppUsage`）——与面板同源，不另建计数器，
 *    否则"面板的金额"与"门禁看到的金额"迟早对不上；
 * 2. 数不出来时怎么办：**不阻断**（`modelCostTotal === null` = 这段窗口一次都没算出价，
 *    没有证据就拒绝会让没配价格的用户被自己的预算锁死）。这条与 `usage-budget-guard` 的注释一致。
 *
 * 会话作用域不判：它属于会话上下文，本轮只做日/月。
 */

/** 只用到 `queryAppUsage`；store 缺席或没实现该面时视为"数不出来"。 */
async function readWindowSpend(
  runtime: AgentRuntimeInternal,
  window: UsageBudgetWindow,
): Promise<number | null> {
  const store = runtime.sessionStore as Partial<UsageStorePort> | undefined;
  if (!store?.queryAppUsage) return null;
  const result = await store.queryAppUsage({
    since: window.since,
    // 账本按本地日归桶时用当前时区偏移；日/月窗口已经是本地时间算出来的，
    // 这里保持一致即可（偏移只影响按日分桶，不影响窗口求和）。
    tzOffsetMs: new Date().getTimezoneOffset() * -60_000,
    until: window.until,
  });
  return result.totals.modelCostTotal ?? null;
}

export async function guardUsageBudget(
  runtime: AgentRuntimeInternal,
): Promise<UsageBudgetGuardResult> {
  const budget = runtime.config.usageBudget;
  if (!budget) return { blocked: false, spend: {} };
  return await evaluateUsageBudgetGuard({
    budget,
    now: new Date(),
    readSpend: (window) => readWindowSpend(runtime, window),
  });
}
