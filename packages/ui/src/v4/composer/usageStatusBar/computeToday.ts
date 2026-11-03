import type { AppUsageDailyModelItem, AppUsageDailyModelUsage } from "@quin/shared";

/** 汇总「今日」所需的外界输入；`now` 允许注入，便于测试时区边界。 */
export interface TodayTokensInput {
  /** IANA 时区名；必须与 App Usage 请求使用的时区一致，否则日期桶对不上。 */
  timeZone: string;
  /** 用于确定「今天」的时刻。 */
  now: Date | number;
}

/**
 * 今日汇总结果。
 *
 * input/output/requestCount 是**可选**的：`appUsageDailyModelItemSchema` 已把它们
 * 声明为 optional（兼容旧 host），数据源没提供时保持 undefined（界面显示 —），不补 0。
 */
export interface TodayUsageTotals {
  totalTokens: number;
  inputTokens?: number;
  outputTokens?: number;
  requestCount?: number;
}

/**
 * 日+模型聚合项的分项明细。
 *
 * 字段在 shared schema 里是 optional：旧 host 只返回 modelId + totalTokens，
 * 这里读取时保持 undefined 语义，兼容 additive 升级。
 */
type DailyModelItemDetail = AppUsageDailyModelItem;

/**
 * 按指定时区取 `YYYY-MM-DD`。
 *
 * 用 `en-CA` 是因为它的短日期格式固定为 ISO 顺序（2026-10-30），无需再拼 parts；
 * 显式传 `timeZone`，**不落 UTC**：跨时区边界时「今天」必须与用户本地日历一致。
 */
export function resolveLocalDateKey(now: Date | number, timeZone: string): string {
  const date = typeof now === "number" ? new Date(now) : now;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/** 累加可选字段：缺失/非有限/负数视为脏数据跳过；全部缺失时保持 undefined。 */
function addField(current: number | undefined, value: number | undefined): number | undefined {
  if (value === undefined || !Number.isFinite(value) || value < 0) return current;
  return (current ?? 0) + value;
}

/**
 * 从 App Usage 的按日聚合结果里求和当天的总量与可用的分项。
 *
 * `dailyModelUsage` 已按「日 + 模型」聚合好 `totalTokens`，这里只做日期过滤与求和，
 * 不再按 input/output 反推（字段语义由 agent 侧保证）。分项只有在数据源真的给出时
 * 才汇总，否则返回 undefined，让界面显示 — 而不是 0。
 */
export function sumTodayUsage(
  dailyModelUsage: readonly AppUsageDailyModelUsage[],
  { timeZone, now }: TodayTokensInput,
): TodayUsageTotals {
  const today = resolveLocalDateKey(now, timeZone);
  let totalTokens = 0;
  let inputTokens: number | undefined;
  let outputTokens: number | undefined;
  let requestCount: number | undefined;
  for (const day of dailyModelUsage) {
    if (day.date !== today) continue;
    for (const model of day.models as readonly DailyModelItemDetail[]) {
      if (Number.isFinite(model.totalTokens) && model.totalTokens > 0) {
        totalTokens += model.totalTokens;
      }
      inputTokens = addField(inputTokens, model.inputTokens);
      outputTokens = addField(outputTokens, model.outputTokens);
      requestCount = addField(requestCount, model.requestCount);
    }
  }
  return { totalTokens, inputTokens, outputTokens, requestCount };
}

/** 仅求当天 token 合计（保留给只需要总数的调用方）。 */
export function sumTodayTokens(
  dailyModelUsage: readonly AppUsageDailyModelUsage[],
  input: TodayTokensInput,
): number {
  return sumTodayUsage(dailyModelUsage, input).totalTokens;
}
