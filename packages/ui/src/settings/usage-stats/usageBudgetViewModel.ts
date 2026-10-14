import type { UsageBudgetSpend } from "@quin/shared";

/**
 * 预算要用的"已经花了多少"（PRD-Quin-Work.md FR-10.6）。
 *
 * 数据来自用量快照的**逐日成本**（`dailyModelUsage[].costTotal`），而不是面板当前选中区间
 * 的总额——日/月预算必须按自然日/自然月切，跟随面板的 7 天/30 天会让同一个预算
 * 在不同标签页下显示成不同结论。
 *
 * 三条与 FR-10.10 同源的判断：
 *
 * 1. **没有记录的那天是 0，不是未知**：当天一行用量都没有，说明确实没花钱；
 * 2. **有记录但一次都没算出价 → 未知**：`costTotal === null` 且 `costUnknownCount > 0` 时
 *    返回 `null`，界面显示"金额未知"。把它当 0 会给出"预算还剩很多"的假结论；
 * 3. **月份同理**：当月只要有一天的成本未知，整月就是未知——部分已知的和不能冒充全月。
 *
 * 会话作用域不在这里：它要的是**当前会话**的花费，属于会话上下文而不是设置页快照。
 */

export interface UsageDailyCostRow {
  date: string;
  costTotal?: number | null;
  costUnknownCount?: number;
  /** 当天用过的模型条目；旧 host 没有成本字段时，用它区分"没花钱"与"不知道花了多少"。 */
  models?: readonly unknown[];
}

export interface UsageBudgetSpendInput {
  dailyCosts: readonly UsageDailyCostRow[];
  /** 判定"今天/本月"的基准时刻（测试注入，生产传 `new Date()`）。 */
  now: Date;
}

/** `YYYY-MM-DD`（与快照里的 `date` 同一格式，避免时区二次换算）。 */
function toLocalDateString(now: Date): string {
  const year = now.getFullYear();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const day = `${now.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** 一行成本：已知金额、未知、或"这天什么都没发生"。 */
type DayCost = { kind: "known"; amount: number } | { kind: "unknown" } | { kind: "none" };

function readDayCost(row: UsageDailyCostRow | undefined): DayCost {
  if (!row) return { kind: "none" };
  if (row.costTotal === undefined) {
    // 旧 host 的快照里根本没有成本字段：这一天**有模型用量**就说明"花了钱但没数字"，
    // 不是"没花钱"。用条目数区分这两件事，避免把未知读成 0。
    return (row.models?.length ?? 0) > 0 ? { kind: "unknown" } : { kind: "none" };
  }
  const amount = row.costTotal;
  if (amount === null) {
    return (row.costUnknownCount ?? 0) > 0 ? { kind: "unknown" } : { kind: "none" };
  }
  // 已知金额但仍然有未计价的调用：这是"部分已知"，按未知处理最诚实。
  return (row.costUnknownCount ?? 0) > 0 ? { kind: "unknown" } : { kind: "known", amount };
}

export function resolveUsageBudgetSpend(input: UsageBudgetSpendInput): UsageBudgetSpend {
  const today = toLocalDateString(input.now);
  const monthPrefix = today.slice(0, 7);

  const todayRow = input.dailyCosts.find((row) => row.date === today);
  const monthRows = input.dailyCosts.filter((row) => row.date.startsWith(monthPrefix));

  return {
    day: spendOf([readDayCost(todayRow)]),
    month: spendOf(monthRows.map((row) => readDayCost(row))),
  };
}

/** 一组日成本合成一个数：任一天未知 → 整段未知；否则求和（没有记录的天就是 0）。 */
function spendOf(costs: readonly DayCost[]): number | null {
  let total = 0;
  for (const cost of costs) {
    if (cost.kind === "unknown") return null;
    if (cost.kind === "known") total += cost.amount;
  }
  return total;
}
