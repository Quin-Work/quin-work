import { z } from "zod";

/**
 * 用量预算与告警（PRD-Quin-Work.md FR-10.6）。
 *
 * 为什么预算要单独一层，而不是塞进用量面板的状态里：预算的判定结果同时被三处消费——
 * 面板上的进度、超限时的提醒、以及（下一步）运行时拒绝新调用。三处必须给出**同一个结论**，
 * 否则会出现"面板说超了、调用却照跑"这种最难解释的不一致。所以判定是**纯函数**，
 * 输入只有"预算"与"这段时间已经花了多少"。
 *
 * 三条口径（与 FR-10.10 一脉相承）：
 *
 * 1. **花费未知 ≠ 没花钱**：`spent` 为 `null`（这段时间一次都没算出价）时状态是 `unknown`，
 *    不是 `ok`——把未知显示成"还剩很多"是最危险的谎；
 * 2. **用满即到顶**：`spent >= limit` 视为超限（预算是"可用上限"，不是"超过再算"）；
 * 3. **金额不做币种换算**：与价格表同一套数字口径（FR-10 明确不在这里引入汇率）。
 */

export const USAGE_BUDGET_SCOPES = ["session", "day", "month"] as const;
export type UsageBudgetScope = (typeof USAGE_BUDGET_SCOPES)[number];

export const USAGE_BUDGET_ACTIONS = ["warn", "block"] as const;
export type UsageBudgetAction = (typeof USAGE_BUDGET_ACTIONS)[number];

/** 默认提醒比例：到 80% 就该说一声，而不是等到超了才说。 */
export const DEFAULT_USAGE_BUDGET_WARN_RATIO = 0.8;

export const usageBudgetEntrySchema = z
  .object({
    /** 金额上限（正数；单位与价格表一致）。 */
    limit: z.number().finite().positive(),
    /** 达到多少比例开始提醒；缺省 0.8。 */
    warnRatio: z.number().min(0.1).max(1).optional(),
    /** `warn` = 只提醒；`block` = 超限后拒绝新的模型调用（运行时落地见 FR-10.6 的阻断半）。 */
    action: z.enum(USAGE_BUDGET_ACTIONS).optional(),
  })
  .strict();

export const usageBudgetSettingsSchema = z
  .object({
    day: usageBudgetEntrySchema.optional(),
    month: usageBudgetEntrySchema.optional(),
    session: usageBudgetEntrySchema.optional(),
  })
  .strict();

export type UsageBudgetEntry = z.infer<typeof usageBudgetEntrySchema>;
export type UsageBudgetSettings = z.infer<typeof usageBudgetSettingsSchema>;

/** 各作用域已经花掉的金额；`null` = 这段时间一次都没算出价（未知，不是 0）。 */
export interface UsageBudgetSpend {
  day?: number | null;
  month?: number | null;
  session?: number | null;
}

export type UsageBudgetState = "unknown" | "ok" | "warning" | "exceeded";

export interface UsageBudgetStatus {
  scope: UsageBudgetScope;
  limit: number;
  /** 已花金额；`null` = 未知。 */
  spent: number | null;
  /** 还能花多少；未知时为 `null`。可以为负（超出的部分）。 */
  remaining: number | null;
  /** 已用比例；未知时为 `null`。 */
  ratio: number | null;
  state: UsageBudgetState;
  action: UsageBudgetAction;
}

/**
 * 单个作用域的判定。
 *
 * `spend` 为 `undefined` 与 `null` 同义：**这段窗口的花费没算出来**。
 * 之所以不把它当成 0：0 会让 `ok` 成立，而用户真正需要知道的是"数字不可信"。
 */
export function evaluateUsageBudget(input: {
  budget: UsageBudgetEntry;
  scope: UsageBudgetScope;
  spend: number | null | undefined;
}): UsageBudgetStatus {
  const { budget, scope } = input;
  const action = budget.action ?? "warn";
  const limit = budget.limit;
  const spent = input.spend ?? null;

  if (spent === null) {
    return { action, limit, ratio: null, remaining: null, scope, spent: null, state: "unknown" };
  }

  const ratio = spent / limit;
  const remaining = limit - spent;
  const warnRatio = budget.warnRatio ?? DEFAULT_USAGE_BUDGET_WARN_RATIO;
  // 用满即到顶：`spent === limit` 时已经花掉了全部额度，不能再说"还剩 0 可以继续"。
  const state: UsageBudgetState =
    spent >= limit ? "exceeded" : ratio >= warnRatio ? "warning" : "ok";

  return { action, limit, ratio, remaining, scope, spent, state };
}

/** 按固定顺序（会话 → 日 → 月）判定所有已配置的作用域；没配的作用域不出现在结果里。 */
export function evaluateUsageBudgets(input: {
  settings: UsageBudgetSettings | undefined;
  spend: UsageBudgetSpend;
}): UsageBudgetStatus[] {
  const settings = input.settings;
  if (!settings) return [];
  return USAGE_BUDGET_SCOPES.flatMap((scope) => {
    const budget = settings[scope];
    return budget ? [evaluateUsageBudget({ budget, scope, spend: input.spend[scope] })] : [];
  });
}

/** 有任何一个已配置的预算处于"超限且要求阻断"时，运行时应当拒绝新的模型调用。 */
export function requiresBudgetBlock(statuses: readonly UsageBudgetStatus[]): boolean {
  return statuses.some((status) => status.state === "exceeded" && status.action === "block");
}
