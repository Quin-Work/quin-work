import type {
  SessionUsageState,
  SubagentRow,
  TurnHeaderRow,
} from "@quin/shared/quin-protocol-v4";
import { computeCacheHitRate, computeContextRemaining, computeTokenRate } from "./computeSpeed.js";
import { formatDuration, formatPercent, formatTokens } from "./formatUsage.js";
import type { UsageStatusDetailModel } from "./UsageStatusDetail.js";
import { speedDetailModel, speedSegments, type SpeedSource } from "./speedTiers.js";
import {
  sessionDetailModel,
  turnDetailModel,
  turnDurationMs,
} from "./sessionUsageDetailModels.js";
import type {
  SessionUsageDetail,
  UsageStatusDetailLabels,
  UsageStatusFormat,
  UsageStatusModel,
  UsageValueSegment,
} from "./usageStatusModelTypes.js";

// 对外仍从本模块导出：调用方不需要知道类型被拆到了单独文件。
export type {
  SessionUsageDetail,
  UsageStatusDetailLabels,
  UsageStatusFormat,
  UsageStatusModel,
  UsageValueSegment,
} from "./usageStatusModelTypes.js";

// 未知值的统一呈现：不要用 0 冒充「没测到」。
const UNKNOWN = "—";

/**
 * 本轮格的分段：token 总量白色，请求数 / 用时 / 首 token 延迟走次要色。
 * 快照有 `modelRequestCount` 时优先（实时性）；冷恢复缺轮级字段时用
 * `sessionDetail.lastTurn`（DB 聚合）兜底；两者都没有才是「未知」。
 */
function turnSegments(
  turn: TurnHeaderRow | null,
  lastTurn: SessionUsageDetail["lastTurn"],
  locale: string,
  format: UsageStatusFormat,
): UsageValueSegment[] {
  if (turn?.modelRequestCount !== undefined) {
    const total = (turn.inputTokens ?? 0) + (turn.outputTokens ?? 0);
    const segments: UsageValueSegment[] = [
      { text: formatTokens(total, locale), tone: "primary" },
      { text: ` ${format.requests(turn.modelRequestCount)}`, tone: "muted" },
    ];
    const duration = turnDurationMs(turn);
    if (duration !== undefined) {
      segments.push({ text: ` ${formatDuration(duration)}`, tone: "muted" });
    }
    if (turn.timeToFirstTokenMs !== undefined) {
      segments.push({ text: ` ⇒ ${formatDuration(turn.timeToFirstTokenMs)}`, tone: "muted" });
    }
    return segments;
  }
  // DB 最近一轮兜底：旧 CLI 不返回 inputTokens 时只展示输出 token。
  if (lastTurn) {
    const total = (lastTurn.inputTokens ?? 0) + lastTurn.outputTokens;
    const segments: UsageValueSegment[] = [
      { text: formatTokens(total, locale), tone: "primary" },
      { text: ` ${format.requests(lastTurn.requests)}`, tone: "muted" },
    ];
    if (lastTurn.startedAt !== null && lastTurn.endedAt !== null) {
      const duration = lastTurn.endedAt - lastTurn.startedAt;
      if (duration >= 0) segments.push({ text: ` ${formatDuration(duration)}`, tone: "muted" });
    }
    if (lastTurn.timeToFirstTokenMs != null) {
      segments.push({ text: ` ⇒ ${formatDuration(lastTurn.timeToFirstTokenMs)}`, tone: "muted" });
    }
    return segments;
  }
  if (turn === null) {
    return [
      { text: "0", tone: "primary" },
      { text: ` ${format.requests(0)}`, tone: "muted" },
    ];
  }
  return [{ text: UNKNOWN }];
}
/**
 * 会话格的分段：token 总量白色，轮次/请求数走次要色。
 * 快照 `cumulative` 有值时优先；冷恢复没有快照时用 DB 聚合兜底（0 是真实值）。
 */
function sessionSegments(
  cumulative: SessionUsageState["cumulative"] | null,
  sessionDetail: SessionUsageDetail | null,
  locale: string,
  format: UsageStatusFormat,
): UsageValueSegment[] {
  // 冷恢复会给出「全 0 的快照累计」，它不是真实 0，而是没有数据；
  // 此时若 DB 聚合有真实用量，以 DB 为准（否则历史会话会被显示成 0 0轮）。
  const snapshotTotal = cumulative ? cumulative.inputTokens + cumulative.outputTokens : 0;
  const detailTotal = sessionDetail ? sessionDetail.inputTokens + sessionDetail.outputTokens : 0;
  const preferDetail = sessionDetail !== null && snapshotTotal === 0 && detailTotal > 0;
  if (cumulative && !preferDetail) {
    const total = snapshotTotal;
    const turnsText =
      cumulative.turnCount === undefined ? UNKNOWN : format.turns(cumulative.turnCount);
    return [
      { text: formatTokens(total, locale), tone: "primary" },
      { text: ` ${turnsText}`, tone: "muted" },
    ];
  }
  if (sessionDetail) {
    const total = sessionDetail.inputTokens + sessionDetail.outputTokens;
    const turnsText =
      sessionDetail.turns === undefined ? UNKNOWN : format.turns(sessionDetail.turns);
    return [
      { text: formatTokens(total, locale), tone: "primary" },
      { text: ` ${turnsText}`, tone: "muted" },
      { text: ` ${format.requests(sessionDetail.requests)}`, tone: "muted" },
    ];
  }
  return [
    { text: formatTokens(0, locale), tone: "primary" },
    { text: ` ${format.turns(0)}`, tone: "muted" },
  ];
}
/**
 * 上下文悬停面板：已用/上限/剩余/距自动压缩阈值；调用方保证 used/max 可信。
 *
 * 「距压缩阈值」只认快照的 autoCompactThresholdTokens：冷恢复时由 CLI runtime
 * 按当前模型容量与 compact 配置算好，经 usage seed 注入；拿不到模型配置或 compact
 * 被关闭时保持 null，UI 显示 —，不按 maxTokens 比例猜。
 */
function contextDetailModel(
  context: NonNullable<SessionUsageState["contextWindow"]> | null,
  locale: string,
  detail: UsageStatusDetailLabels,
): UsageStatusDetailModel {
  // 面板常驻：没有上下文读数时逐行显示 —，而不是整块消失。
  if (!context) {
    return {
      title: detail.contextTitle,
      rows: [
        { label: detail.used, value: UNKNOWN },
        { label: detail.max, value: UNKNOWN },
        { label: detail.remaining, value: UNKNOWN },
        { label: detail.toCompactThreshold, value: UNKNOWN },
      ],
      note: detail.contextNote,
    };
  }
  const remaining = computeContextRemaining({
    usedTokens: context.usedTokens,
    maxTokens: context.maxTokens,
    autoCompactThresholdTokens: context.autoCompactThresholdTokens,
  });
  const toCompact =
    remaining.toCompactThreshold === null
      ? UNKNOWN
      : formatTokens(remaining.toCompactThreshold, locale);
  return {
    title: detail.contextTitle,
    rows: [
      { label: detail.used, value: formatTokens(context.usedTokens, locale) },
      { label: detail.max, value: formatTokens(context.maxTokens, locale) },
      { label: detail.remaining, value: formatTokens(remaining.remaining, locale) },
      { label: detail.toCompactThreshold, value: toCompact },
    ],
    note: detail.contextNote,
  };
}
/**
 * 子代理面板：四行用量来自 DB 按父会话汇总的子会话 completed 请求；没有子会话时
 * 协议返回 null，逐行保持 —。运行状态取可见窗口行（窗口外无法得知运行中数量）。
 * 缓存命中率口径与其它面板一致：cacheRead ÷ input；input=0 时没有可信分母 → —。
 */
function subagentDetailModel(
  running: number,
  detail: UsageStatusDetailLabels,
  sessionDetail: SessionUsageDetail | null,
  locale: string,
): UsageStatusDetailModel {
  const usage = sessionDetail?.subagentUsage ?? null;
  const cacheHitRate = usage
    ? computeCacheHitRate({
        cacheReadTokens: usage.cacheReadTokens,
        inputTokens: usage.inputTokens,
      })
    : null;
  const runningValue = running > 0 ? detail.runningCount(running) : detail.noneRunning;
  return {
    title: detail.subagentPanelTitle,
    rows: [
      {
        label: detail.input,
        value: usage ? formatTokens(usage.inputTokens, locale) : UNKNOWN,
      },
      {
        label: detail.output,
        value: usage ? formatTokens(usage.outputTokens, locale) : UNKNOWN,
      },
      {
        label: detail.cacheHit,
        value: cacheHitRate === null ? UNKNOWN : formatPercent(cacheHitRate),
      },
      { label: detail.requests, value: usage ? `${usage.requests}` : UNKNOWN },
      { label: detail.runningStatus, value: runningValue },
    ],
    note: detail.subagentSeparateNote,
  };
}
// 终态轮才有可信的「真实速率」；running 态若已有局部 modelDurationMs 会算出陈旧值。
function isCompletedTurn(turn: TurnHeaderRow | null): turn is TurnHeaderRow {
  return (
    !!turn &&
    (turn.state === "completedSuccess" ||
      turn.state === "completedInterrupted" ||
      turn.state === "failed")
  );
}
export function resolveUsageStatusModel(input: {
  usage: SessionUsageState | null;
  turn: TurnHeaderRow | null;
  locale: string;
  streamRate: number | null;
  format: UsageStatusFormat;
  /** 当前可见窗口内 status=error 的 toolCall 行数（窗口近似，非本轮精确值）。 */
  toolErrorRows?: number;
  /** 当前可见窗口内的 subagent 行；只用于统计总数与运行中数量。 */
  subagentRows?: readonly Pick<SubagentRow, "status">[];
  /** 单会话明细（请求数 / 时间范围 / 按模型 / 最近一轮速度）；缺省或 null 时保持 —。 */
  sessionDetail?: SessionUsageDetail | null;
}): UsageStatusModel {
  const { usage, turn, locale, streamRate, format } = input;
  const sessionDetail = input.sessionDetail ?? null;
  const labels = format.detail;
  // 完成态优先用真实速率；流式阶段回退到 tracker 估算；都没有才显示未知。
  const completedRate = isCompletedTurn(turn) ? computeTokenRate(turn) : null;
  const rate = completedRate ?? streamRate;
  const knownRate = rate !== null && Number.isFinite(rate) ? rate : null;
  // 会话平均来自 DB 聚合；0 / 缺省都表示「没有可测速样本」，不显示成 0 t/s。
  const sessionTps = sessionDetail?.tps;
  const sessionRate =
    sessionTps !== undefined && Number.isFinite(sessionTps) && sessionTps > 0 ? sessionTps : null;
  // 速度格：实时速率优先（生成中要有即时反馈），没有实时值才用会话平均。
  const cellRate = knownRate ?? sessionRate;
  // 面板「当前读数」：会话平均优先，无则回退实时速率（与格子同源，口径一致）。
  const currentRate = sessionRate ?? knownRate;
  // 面板「最近一段」：只取 DB 最近一轮；0/null 表示没有可测速样本，显示 —（行保留）。
  const lastTurnTps = sessionDetail?.lastTurn?.tps ?? null;
  const lastTurnRate =
    lastTurnTps !== null && Number.isFinite(lastTurnTps) && lastTurnTps > 0 ? lastTurnTps : null;
  const recentRate = lastTurnRate;
  const speedKnown = cellRate !== null;
  const speedSource: SpeedSource = !speedKnown
    ? null
    : completedRate !== null
      ? "completed"
      : "stream";
  const cumulative = usage?.cumulative ?? null;
  const context = usage?.contextWindow ?? null;
  // 上下文占用只有在 used/max 均为有限值且 max > 0 时才能算出可信百分比。
  const contextKnown =
    context !== null &&
    Number.isFinite(context.usedTokens) &&
    Number.isFinite(context.maxTokens) &&
    context.maxTokens > 0;
  // 非有限用量/容量视为未知，不输出 0%（computeContextRemaining 会把坏数据折成 0）。
  const remaining =
    contextKnown && context !== null
      ? computeContextRemaining({
          usedTokens: context.usedTokens,
          maxTokens: context.maxTokens,
          autoCompactThresholdTokens: context.autoCompactThresholdTokens,
        })
      : null;
  const contextText = remaining ? formatPercent(remaining.percent) : UNKNOWN;
  const turnUnknown = turn !== null && turn.modelRequestCount === undefined;
  // 工具格：本轮快照的 toolCallCount 优先；冷恢复缺快照时用 DB 聚合兜底。
  // 快照有值时错误数仍只数当前可见行（窗口近似），因此明细里注明来源。
  const dbToolCalls = sessionDetail?.toolCalls;
  const toolFromDb = turn?.toolCallCount === undefined && dbToolCalls !== undefined;
  const toolErrors = toolFromDb
    ? Math.max(0, sessionDetail?.toolErrors ?? 0)
    : Math.max(0, input.toolErrorRows ?? 0);
  const toolCalls = Math.max(0, turn?.toolCallCount ?? dbToolCalls ?? 0);
  // 快照与 DB 都没有工具数才是未知（新会话 turn=null 仍是真实的 0）。
  const toolUnknown =
    turn?.toolCallCount === undefined && dbToolCalls === undefined && turnUnknown;
  const toolSegments: UsageValueSegment[] = toolUnknown
    ? [{ text: UNKNOWN }]
    : [
        { text: `${toolCalls}`, tone: "primary" },
        // 调用数与错误数始终成对展示（与原插件一致）；0 错误用中性徽章，有错误才染红。
        { text: `${toolErrors}`, badge: "error" as const, tone: "danger" as const },
      ];
  // 空会话（0 调用）也保留面板：用一行「无工具调用记录」替代键值表。
  // 标题与行内的错误段单独染红（与原插件工具面板一致）。
  const toolTitleParts = [
    { text: labels.toolTitle(toolCalls) },
    // 标题与徽章成对：错误为 0 也标注，便于一眼确认「确实没有错误」。
    { text: labels.toolErrorsSuffix(toolErrors), tone: "danger" as const },
  ];
  const toolGroups = sessionDetail?.tools ?? [];
  const toolGroupRows = toolGroups.map((group) => {
    const valueParts = [
      { text: labels.toolCallCount(group.calls) },
      { text: `  ${formatDuration(group.durationMs)}` },
      ...(group.errors > 0
        ? [{ text: labels.toolErrorsSuffix(group.errors), tone: "danger" as const }]
        : []),
    ];
    return {
      label: group.toolName,
      value: valueParts.map((part) => part.text).join(""),
      valueParts,
    };
  });
  const toolDetail: UsageStatusDetailModel | undefined = toolUnknown
    ? undefined
    : toolCalls === 0
      ? {
          title: toolTitleParts.map((part) => part.text).join(""),
          rows: [],
          emptyText: labels.toolsEmpty,
          note: labels.toolsNote,
        }
      : {
          title: toolTitleParts.map((part) => part.text).join(""),
          titleParts: toolTitleParts,
          rows:
            toolGroupRows.length > 0
              ? toolGroupRows
              : [
                  { label: labels.calls, value: `${toolCalls}` },
                  { label: labels.errors, value: `${toolErrors}` },
                ],
          // DB 分组是会话全量口径，不再需要「当前可见行」的近似说明。
          note: toolGroupRows.length > 0 ? undefined : labels.toolsNote,
        };

  // 子代理格：可见窗口有行时按窗口统计；窗口为空时回退 DB 总数（运行中数仍只能来自窗口）。
  const subagentRows = input.subagentRows ?? [];
  const windowSubagents = subagentRows.length;
  const dbSubagents = sessionDetail?.subagents;
  const subagentTotal = windowSubagents === 0 && dbSubagents !== undefined ? dbSubagents : windowSubagents;
  const subagentRunning = subagentRows.filter((row) => row.status === "running").length;
  const subagentSegments: UsageValueSegment[] = [
    { text: `${subagentTotal}`, tone: "primary" },
    ...(subagentRunning > 0
      ? [{ text: ` · ${format.subagentRunning(subagentRunning)}`, tone: "muted" as const }]
      : []),
  ];

  return {
    speed: speedSegments(cellRate),
    speedDetail: speedDetailModel(currentRate, recentRate, labels),
    turn: turnSegments(turn, sessionDetail?.lastTurn ?? null, locale, format),
    turnDetail: turnDetailModel(turn, sessionDetail?.lastTurn ?? null, locale, labels),
    session: sessionSegments(cumulative, sessionDetail, locale, format),
    sessionDetail: sessionDetailModel(cumulative, sessionDetail, locale, labels, format),
    context: [{ text: contextText, ...(contextKnown ? { tone: "primary" as const } : {}) }],
    contextDetail:
      contextDetailModel(contextKnown ? context : null, locale, labels),
    tool: toolSegments,
    toolErrors,
    toolDetail,
    subagent: subagentSegments,
    subagentDetail: subagentDetailModel(subagentRunning, labels, sessionDetail, locale),
    unknown: {
      speed: !speedKnown,
      turn: turnUnknown && !sessionDetail?.lastTurn,
      context: !contextKnown,
      tool: toolUnknown,
    },
  };
}
