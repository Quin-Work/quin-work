import type { AppUsageQueryResult } from "@quin/contracts";
import type {
  AppUsageHeatmap,
  AppUsageHeatmapCell,
  AppUsageHeatmapWeek,
  AppUsageRange,
  AppUsageSnapshot,
} from "@quin/shared";

const DAY_MS = 86_400_000;

export interface BuildAppUsageOptions {
  range: AppUsageRange;
  timeZone: string;
  tzOffsetMs: number;
  generatedAt: number;
  since: number;
  until: number;
}

/** 用 Intl 计算 timeZone 在 atMs 时刻相对 UTC 的偏移（ms）。无法解析时回退 0。 */
export function resolveTzOffsetMs(timeZone: string, atMs: number): number {
  try {
    const dtf = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const parts = dtf.formatToParts(new Date(atMs));
    const lookup = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    const asUtc = Date.UTC(
      lookup("year"),
      lookup("month") - 1,
      lookup("day"),
      lookup("hour"),
      lookup("minute"),
      lookup("second"),
    );
    return asUtc - Math.trunc(atMs / 1000) * 1000;
  } catch {
    return 0;
  }
}

function dayIndexToDate(dayIndex: number): string {
  // dayIndex*DAY 是「本地午夜当作 UTC」的时刻，取其 UTC 日历分量即本地日期。
  return new Date(dayIndex * DAY_MS).toISOString().slice(0, 10);
}

function levelFor(tokens: number, max: number): AppUsageHeatmapCell["level"] {
  if (tokens <= 0 || max <= 0) return 0;
  const ratio = tokens / max;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  return 1;
}

function resolveUsageStartDayIndex(
  result: AppUsageQueryResult,
  opts: BuildAppUsageOptions,
  endDayIndex: number,
): number {
  if (opts.range !== "all") {
    return Math.floor((opts.since + opts.tzOffsetMs) / DAY_MS);
  }

  const dayIndexes = [
    ...result.days.map((day) => day.dayIndex),
    ...result.dayModels.map((dayModel) => dayModel.dayIndex),
  ];
  if (dayIndexes.length === 0) {
    return endDayIndex;
  }
  return Math.min(...dayIndexes);
}

/** 按日+模型聚合时的累加器；分项缺失保持 undefined，不补 0。 */
interface DailyModelAggregate {
  totalTokens: number;
  inputTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  cacheReadTokens?: number;
  requestCount?: number;
}

/** 累加可选分项：来源缺失时保持 undefined；有值才累加。 */
function addOptionalCount(
  current: number | undefined,
  value: number | undefined,
): number | undefined {
  if (value === undefined) return current;
  return (current ?? 0) + value;
}

/** 组装协议行：只展开真正提供的分项，旧 host 缺字段时键不存在（= undefined）。 */
function dailyModelItem(modelId: string | null, aggregate: DailyModelAggregate) {
  return {
    modelId,
    totalTokens: aggregate.totalTokens,
    ...(aggregate.inputTokens === undefined ? {} : { inputTokens: aggregate.inputTokens }),
    ...(aggregate.outputTokens === undefined ? {} : { outputTokens: aggregate.outputTokens }),
    ...(aggregate.reasoningTokens === undefined
      ? {}
      : { reasoningTokens: aggregate.reasoningTokens }),
    ...(aggregate.cacheReadTokens === undefined
      ? {}
      : { cacheReadTokens: aggregate.cacheReadTokens }),
    ...(aggregate.requestCount === undefined ? {} : { requestCount: aggregate.requestCount }),
  };
}

export function buildAppUsageSnapshot(
  result: AppUsageQueryResult,
  opts: BuildAppUsageOptions,
): AppUsageSnapshot {
  const { totals, turnTotals, toolTotals } = result;

  // 用量库的 inputTokens 已是 total input，cache 字段只是 breakdown。
  // 命中率分母不能再加 cacheRead/cacheCreation，否则会把命中率压低。
  const cacheDenom =
    totals.inputTokens > 0
      ? totals.inputTokens
      : totals.cacheCreationTokens + totals.cacheReadTokens;
  const cacheHitRate = cacheDenom > 0 ? totals.cacheReadTokens / cacheDenom : 0;
  const modelErrorRate =
    totals.modelRequestCount > 0 ? totals.modelErrorCount / totals.modelRequestCount : 0;
  const toolErrorRate =
    toolTotals.toolCallCount > 0 ? toolTotals.toolErrorCount / toolTotals.toolCallCount : 0;

  // 按日 token 映射，用于 activeDays / streak / heatmap
  const dayTokenMap = new Map<
    number,
    { totalTokens: number; turnCount: number; toolCallCount: number }
  >();
  for (const d of result.days) {
    dayTokenMap.set(d.dayIndex, {
      totalTokens: d.totalTokens,
      turnCount: d.turnCount,
      toolCallCount: d.toolCallCount,
    });
  }

  const endDayIndex = Math.floor((opts.until + opts.tzOffsetMs) / DAY_MS);
  const startDayIndex = resolveUsageStartDayIndex(result, opts, endDayIndex);

  let activeDays = 0;
  let currentStreakDays = 0;
  let longestStreakDays = 0;
  let runningStreakDays = 0;
  let streakBroken = false;
  for (let di = endDayIndex; di >= startDayIndex; di--) {
    const tokens = dayTokenMap.get(di)?.totalTokens ?? 0;
    if (tokens > 0) {
      activeDays++;
      runningStreakDays++;
      longestStreakDays = Math.max(longestStreakDays, runningStreakDays);
      if (!streakBroken) currentStreakDays++;
    } else if (!streakBroken) {
      streakBroken = true;
      runningStreakDays = 0;
    } else {
      runningStreakDays = 0;
    }
  }

  const maxTokens = result.days.reduce((m, d) => Math.max(m, d.totalTokens), 0);

  // heatmap：从 startDayIndex 到 endDayIndex，按 7 天一周切片（与现有 GitHub 式一致）
  const weeks: AppUsageHeatmapWeek[] = [];
  let week: Array<AppUsageHeatmapCell | null> = [];
  for (let di = startDayIndex; di <= endDayIndex; di++) {
    const day = dayTokenMap.get(di);
    week.push({
      date: dayIndexToDate(di),
      level: levelFor(day?.totalTokens ?? 0, maxTokens),
      totalTokens: day?.totalTokens ?? 0,
      turnCount: day?.turnCount ?? 0,
      toolCallCount: day?.toolCallCount ?? 0,
    });
    if (week.length === 7) {
      weeks.push({ weekIndex: weeks.length, days: week });
      week = [];
    }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null);
    weeks.push({ weekIndex: weeks.length, days: week });
  }

  const heatmap: AppUsageHeatmap = {
    startDate: dayIndexToDate(startDayIndex),
    endDate: dayIndexToDate(endDayIndex),
    maxTokens,
    weeks,
  };

  // trend：按日聚合 dayModels。
  // 分项（input/output/reasoning/cacheRead/requestCount）与原插件同口径，只来自
  // completed 行；旧 host 的行缺字段时继续保持 undefined（界面显示 —），不能补 0。
  const dailyMap = new Map<number, Map<string | null, DailyModelAggregate>>();
  for (const dm of result.dayModels) {
    const inner = dailyMap.get(dm.dayIndex) ?? new Map<string | null, DailyModelAggregate>();
    const aggregate = inner.get(dm.modelId) ?? { totalTokens: 0 };
    aggregate.totalTokens += dm.totalTokens;
    aggregate.inputTokens = addOptionalCount(aggregate.inputTokens, dm.inputTokens);
    aggregate.outputTokens = addOptionalCount(aggregate.outputTokens, dm.outputTokens);
    aggregate.reasoningTokens = addOptionalCount(aggregate.reasoningTokens, dm.reasoningTokens);
    aggregate.cacheReadTokens = addOptionalCount(aggregate.cacheReadTokens, dm.cacheReadTokens);
    aggregate.requestCount = addOptionalCount(aggregate.requestCount, dm.requestCount);
    inner.set(dm.modelId, aggregate);
    dailyMap.set(dm.dayIndex, inner);
  }
  // 日成本单独成图：dayModels 只带 token，预算（FR-10.6）要的是"今天花了多少"。
  // 与 models/tool 的成本一样，null 表示当天一次都没算出价，不能用 0 冒充。
  const dailyCostMap = new Map<number, { costTotal: number | null; costUnknownCount: number }>();
  for (const day of result.days) {
    if (day.costTotal === undefined && day.costUnknownCount === undefined) continue;
    dailyCostMap.set(day.dayIndex, {
      costTotal: day.costTotal ?? null,
      costUnknownCount: day.costUnknownCount ?? 0,
    });
  }
  const dailyModelUsage: AppUsageSnapshot["dailyModelUsage"] = [];
  for (let di = startDayIndex; di <= endDayIndex; di++) {
    const inner = dailyMap.get(di);
    const cost = dailyCostMap.get(di);
    dailyModelUsage.push({
      date: dayIndexToDate(di),
      models: inner
        ? [...inner.entries()].map(([modelId, aggregate]) => dailyModelItem(modelId, aggregate))
        : [],
      costTotal: cost?.costTotal ?? null,
      costUnknownCount: cost?.costUnknownCount ?? 0,
    });
  }

  // 模型排行 + favorite
  const totalModelTokens = result.models.reduce((s, m) => s + m.totalTokens, 0);
  const models = result.models.map((m) => ({
    modelId: m.modelId,
    totalTokens: m.totalTokens,
    inputTokens: m.inputTokens,
    outputTokens: m.outputTokens,
    requestCount: m.requestCount,
    share: totalModelTokens > 0 ? m.totalTokens / totalModelTokens : 0,
    // 文本成本按模型透传：界面要能看出"贵的是哪个模型"，而不只是一个总额。
    costTotal: m.costTotal ?? null,
    costUnknownCount: m.costUnknownCount ?? 0,
  }));
  const favoriteModel =
    models.length > 0
      ? { modelId: models[0].modelId, totalTokens: models[0].totalTokens, share: models[0].share }
      : null;

  const tools = result.tools.map((t) => ({
    toolName: t.toolName,
    callCount: t.callCount,
    errorCount: t.errorCount,
    errorRate: t.callCount > 0 ? t.errorCount / t.callCount : 0,
    avgDurationMs: t.avgDurationMs,
  }));

  return {
    range: opts.range,
    generatedAt: opts.generatedAt,
    timeZone: opts.timeZone,
    source: "agent-db",
    summary: {
      totalTokens: totals.totalTokens,
      inputTokens: totals.inputTokens,
      outputTokens: totals.outputTokens,
      reasoningTokens: totals.reasoningTokens,
      cacheCreationTokens: totals.cacheCreationTokens,
      cacheReadTokens: totals.cacheReadTokens,
      cacheHitRate,
      totalSessions: turnTotals.totalSessions,
      totalTurns: turnTotals.totalTurns,
      toolCallCount: toolTotals.toolCallCount,
      toolErrorRate,
      modelErrorRate,
      avgTimeToFirstTokenMs: totals.avgTimeToFirstTokenMs,
      avgTurnDurationMs: turnTotals.avgTurnDurationMs,
      activeDays,
      currentStreakDays,
      longestSessionMs: turnTotals.longestSessionMs,
      longestStreakDays,
      peakDayTokens: maxTokens,
      favoriteModel,
      toolCostAmount: toolTotals.toolCostAmount,
      toolCostUnknownCount: toolTotals.toolCostUnknownCount,
      // 文本成本（FR-10.5）：与工具成本同一套口径——null = 一次都没算出来。
      modelCostTotal: result.totals.modelCostTotal,
      modelCostUnknownCount: result.totals.modelCostUnknownCount,
    },
    heatmap,
    dailyModelUsage,
    models,
    tools,
    media: result.media.map((row) => ({
      callCount: row.callCount,
      capability: row.capability,
      costAmount: row.costAmount,
      costUnknownCount: row.costUnknownCount,
      quantity: row.quantity,
      unit: row.unit,
    })),
  };
}
