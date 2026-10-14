import type { UsageBudgetScope, UsageBudgetSettings, UsageBudgetSpend } from "@luan/shared";
import { evaluateUsageBudgets, requiresBudgetBlock } from "@luan/shared";

/**
 * 运行时的预算门禁（PRD-Luan-Work.md FR-10.6 的"阻断"半）。
 *
 * 与面板共用 `@luan/shared` 的判定（`evaluateUsageBudgets`），差别只在**取数与取向**：
 *
 * - 面板看的是快照里的逐日成本，取向是"显示得更保守"（部分已知就显示未知）；
 * - 这里看的是账本聚合，取向是"**只在有证明时拒绝**"：`modelCostTotal` 是已算出金额的合计，
 *   它是真实花费的**下界**。下界已经到顶就足以证明超限——此时拒绝是安全的；
 *   而一次都没算出价（`null`）时没有任何证明，一律**不阻断**，只让它继续跑并记账。
 *
 * 时间段按进程本地时间切（自托管是本地优先的产品，用户说的"今天/本月"就是他的本地日/月）。
 */

/** 一次判定要读的窗口；由调用方按本地时间算好，便于测试注入固定时刻。 */
export interface UsageBudgetWindow {
  since: number;
  until: number;
}

export interface UsageBudgetGuardResult {
  blocked: boolean;
  /** 触发阻断的作用域（未阻断时为 undefined）。 */
  scope?: UsageBudgetScope;
  limit?: number;
  spent?: number | null;
  /** 所有已配置作用域的判定结果，供日志与调试使用。 */
  spend: UsageBudgetSpend;
}

/** 本地日/月起点。用本地时间而不是 UTC：用户说的"今天"是本地今天。 */
export function resolveLocalBudgetWindows(now: Date): {
  day: UsageBudgetWindow;
  month: UsageBudgetWindow;
} {
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const until = now.getTime();
  return {
    day: { since: startOfDay.getTime(), until },
    month: { since: startOfMonth.getTime(), until },
  };
}

/**
 * 判定是否要在**开启新轮次**前拒绝。
 *
 * `readSpend` 由调用方注入（生产 = 账本聚合查询），因此这条判定可以在没有数据库的情况下被测试：
 * 三个分支——没配预算、没超限、超限且 `action=block`——都有独立用例。
 */
export async function evaluateUsageBudgetGuard(input: {
  budget: UsageBudgetSettings | undefined;
  now: Date;
  readSpend: (window: UsageBudgetWindow) => Promise<number | null>;
}): Promise<UsageBudgetGuardResult> {
  const budget = input.budget;
  if (
    !budget ||
    (budget.day === undefined && budget.month === undefined && budget.session === undefined)
  ) {
    return { blocked: false, spend: {} };
  }

  const windows = resolveLocalBudgetWindows(input.now);
  // 会话作用域不在这里判：它属于会话上下文（本轮不做），此处只发日/月两条查询。
  const [day, month] = await Promise.all([
    budget.day === undefined ? Promise.resolve(null) : input.readSpend(windows.day),
    budget.month === undefined ? Promise.resolve(null) : input.readSpend(windows.month),
  ]);
  const spend: UsageBudgetSpend = { day, month };
  const statuses = evaluateUsageBudgets({
    settings: {
      ...(budget.day ? { day: budget.day } : {}),
      ...(budget.month ? { month: budget.month } : {}),
    },
    spend,
  });
  if (!requiresBudgetBlock(statuses)) return { blocked: false, spend };

  const blocking = statuses.find(
    (status) => status.state === "exceeded" && status.action === "block",
  );
  return {
    blocked: true,
    spend,
    ...(blocking === undefined
      ? {}
      : { limit: blocking.limit, scope: blocking.scope, spent: blocking.spent }),
  };
}
