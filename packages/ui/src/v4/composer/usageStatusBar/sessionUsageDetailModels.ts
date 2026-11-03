import type { SessionUsageState, TurnHeaderRow } from "@quin/shared/quin-protocol-v4";
import { computeCacheHitRate } from "./computeSpeed.js";
import { formatDuration, formatPercent, formatTokens } from "./formatUsage.js";
import type {
  UsageStatusDetailModel,
  UsageStatusDetailRow,
} from "./UsageStatusDetail.js";
import { formatSpeedValue } from "./speedTiers.js";
import type {
  SessionUsageDetail,
  UsageStatusDetailLabels,
  UsageStatusFormat,
} from "./usageStatusModelTypes.js";

/**
 * 本轮 / 会话两个悬停面板的构建器。
 *
 * 从 `resolveUsageStatusModel.ts` 拆出以守住 400 行上限；状态栏格子本身的
 * 分段逻辑仍留在主文件，这里只负责 `getSessionUsageDetail` 投影出的键值面板。
 */

// 未知值的统一呈现：不要用 0 冒充「没测到」。
const UNKNOWN = "—";

/** 「按模型」明细最多展示几行（服务端已按总量降序截断，这里再兜一层）。 */
const MAX_MODEL_ROWS = 6;

/** 输入行追加缓存命中率（与原插件同口径：cacheRead ÷ input，input 已含 cache）。 */
function inputWithCacheHit(
  value: string,
  cacheReadTokens: number | undefined,
  inputTokens: number | undefined,
  detail: UsageStatusDetailLabels,
): string {
  const rate = computeCacheHitRate({ cacheReadTokens, inputTokens });
  return rate === null ? value : `${value}${detail.cacheHitInline(formatPercent(rate))}`;
}

// token 数值：字段缺省视为「没测到」，显示 —而不是补 0。
function tokensOrUnknown(value: number | undefined, locale: string): string {
  return value === undefined ? UNKNOWN : formatTokens(value, locale);
}
function durationOrUnknown(value: number | undefined): string {
  return value === undefined ? UNKNOWN : formatDuration(value);
}
// 本轮用时优先级：权威工时 activeMs → 模型生成耗时 modelDurationMs → 起止差。
export function turnDurationMs(turn: TurnHeaderRow): number | undefined {
  if (turn.activeMs !== undefined) return turn.activeMs;
  if (turn.modelDurationMs !== undefined) return turn.modelDurationMs;
  if (turn.endedAt !== undefined) return turn.endedAt - turn.startedAt;
  return undefined;
}

/** 两位补零，供 YYYY-MM-DD HH:mm 使用。 */
function twoDigit(value: number): string {
  return value < 10 ? `0${value}` : `${value}`;
}

/**
 * 会话时间范围：与原插件一致，按浏览器本地时区格式化为 `YYYY-MM-DD HH:mm`。
 * 跨数日的会话秒没有意义，所以不展示秒。
 */
function formatRangeTimestamp(ms: number | null | undefined): string | null {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return null;
  const date = new Date(ms);
  return (
    `${date.getFullYear()}-${twoDigit(date.getMonth() + 1)}-${twoDigit(date.getDate())} ` +
    `${twoDigit(date.getHours())}:${twoDigit(date.getMinutes())}`
  );
}

/** 会话时间范围文本：两端都缺时整段用 rangeEmpty，单端缺失用 — 占位。 */
function sessionRangeText(
  sessionDetail: SessionUsageDetail | null,
  detail: UsageStatusDetailLabels,
): string {
  const started = formatRangeTimestamp(sessionDetail?.startedAt);
  const ended = formatRangeTimestamp(sessionDetail?.endedAt);
  if (started === null && ended === null) return detail.rangeEmpty;
  return `${started ?? UNKNOWN} - ${ended ?? UNKNOWN}`;
}

/** 「按模型」小节：一行标题 + 每模型一行（模型名 → 总量 · 请求数）。 */
function modelRows(
  sessionDetail: SessionUsageDetail | null,
  locale: string,
  detail: UsageStatusDetailLabels,
  format: UsageStatusFormat,
): UsageStatusDetailRow[] {
  const models = sessionDetail?.models ?? [];
  if (models.length === 0) return [];
  const rows: UsageStatusDetailRow[] = [{ label: detail.model, value: "" }];
  for (const model of models.slice(0, MAX_MODEL_ROWS)) {
    rows.push({
      label: model.modelId ?? UNKNOWN,
      value: `${formatTokens(model.totalTokens, locale)} · ${format.requests(model.requests)}`,
    });
  }
  return rows;
}

/** 本轮悬停面板：输入/输出、单次耗时（总耗时 ÷ 请求数）、首字延迟与本轮总耗时。 */
export function turnDetailModel(
  turn: TurnHeaderRow | null,
  lastTurn: SessionUsageDetail["lastTurn"],
  locale: string,
  detail: UsageStatusDetailLabels,
): UsageStatusDetailModel {
  // 快照优先；冷恢复缺轮级字段时用会话明细的最近一轮兜底（旧 CLI 缺省时仍是 —）。
  const requests = turn?.modelRequestCount ?? lastTurn?.requests;
  const inputTokens = turn?.inputTokens ?? lastTurn?.inputTokens;
  const outputTokens = turn?.outputTokens ?? lastTurn?.outputTokens;
  const cacheReadTokens = turn?.cacheReadTokens ?? lastTurn?.cacheReadTokens;
  const duration =
    (turn ? turnDurationMs(turn) : undefined) ??
    (lastTurn?.startedAt != null && lastTurn.endedAt != null
      ? lastTurn.endedAt - lastTurn.startedAt
      : undefined);
  const firstTokenLatency = turn?.timeToFirstTokenMs ?? lastTurn?.timeToFirstTokenMs ?? undefined;
  // 面板常驻：新会话（无 turn 且无 DB 兜底）是「0 次请求、输入/输出 0」的真实空态；
  // 冷恢复轮缺 modelRequestCount 时请求数未知（—），但不该整块消失。
  const empty = turn === null && !lastTurn;
  const requestCountLabel = requests ?? (empty ? 0 : UNKNOWN);
  const perRequestDuration =
    duration !== undefined && requests !== undefined && requests > 0
      ? formatDuration(duration / requests)
      : UNKNOWN;
  const rows: UsageStatusDetailRow[] = [
    {
      label: detail.input,
      value: empty
        ? formatTokens(0, locale)
        : inputWithCacheHit(
            tokensOrUnknown(inputTokens, locale),
            cacheReadTokens,
            inputTokens,
            detail,
          ),
    },
    {
      label: detail.output,
      value: empty ? formatTokens(0, locale) : tokensOrUnknown(outputTokens, locale),
    },
  ];
  // 精确输出速度来自会话明细的最近一轮；tps 为 null 表示没有可测速样本，不补 0。
  if (lastTurn) {
    rows.push({
      label: detail.outputSpeed,
      value: lastTurn.tps === null ? UNKNOWN : `${formatSpeedValue(lastTurn.tps)} tok/s`,
    });
  }
  rows.push(
    { label: detail.perRequestDuration, value: perRequestDuration },
    { label: detail.firstTokenLatency, value: durationOrUnknown(firstTokenLatency) },
    { label: detail.totalDuration, value: durationOrUnknown(duration) },
  );
  // 未参与测速的 token 直接接在公式说明后面（与原插件一致），为 0 时不产生噪音。
  const note =
    lastTurn && lastTurn.unratedOutputTokens > 0
      ? detail.turnNote + detail.unratedNote(formatTokens(lastTurn.unratedOutputTokens, locale))
      : detail.turnNote;
  return { title: detail.turnTitle(requestCountLabel), rows, note };
}

/**
 * 会话悬停面板：总和 / 输入 / 输出 / 规模 + 按模型明细，底部为时间范围。
 * 规模里的请求数、时间范围与按模型明细来自 `getSessionUsageDetail`；旧 CLI 返回 null 时
 * 这些位置保持 —（不把未知伪装成 0），其余累计值仍取自 v4 快照。
 */
export function sessionDetailModel(
  cumulative: SessionUsageState["cumulative"] | null,
  sessionDetail: SessionUsageDetail | null,
  locale: string,
  detail: UsageStatusDetailLabels,
  format: UsageStatusFormat,
): UsageStatusDetailModel {
  // 轮次优先取快照；冷恢复快照缺 turnCount 时用 DB 聚合兜底（0 是真实值）。
  const turnCount = cumulative?.turnCount ?? sessionDetail?.turns;
  const turnsText = turnCount === undefined ? UNKNOWN : format.turns(turnCount);
  const requestsText = sessionDetail ? format.requests(sessionDetail.requests) : UNKNOWN;
  const scaleValue = `${turnsText} · ${requestsText}`;
  const modelDetailRows = modelRows(sessionDetail, locale, detail, format);
  const note = detail.sessionRange(sessionRangeText(sessionDetail, detail));

  // 面板常驻：快照与 DB 都没有数据时逐行显示 —，而不是整块消失。
  if (!cumulative && !sessionDetail) {
    return {
      title: detail.sessionTitle,
      rows: [
        { label: detail.sessionTotal, value: UNKNOWN },
        { label: detail.input, value: UNKNOWN },
        { label: detail.output, value: UNKNOWN },
        { label: detail.sessionScale, value: scaleValue },
        ...modelDetailRows,
      ],
      note,
    };
  }
  // 快照有值优先；冷恢复快照为空时整块取自 DB 聚合。
  const inputTokens = cumulative?.inputTokens ?? sessionDetail?.inputTokens ?? 0;
  const outputTokens = cumulative?.outputTokens ?? sessionDetail?.outputTokens ?? 0;
  const cacheReadTokens = cumulative?.cacheReadTokens ?? sessionDetail?.cacheReadTokens;
  return {
    title: detail.sessionTitle,
    rows: [
      { label: detail.sessionTotal, value: formatTokens(inputTokens + outputTokens, locale) },
      {
        label: detail.input,
        value: inputWithCacheHit(
          formatTokens(inputTokens, locale),
          cacheReadTokens,
          inputTokens,
          detail,
        ),
      },
      { label: detail.output, value: formatTokens(outputTokens, locale) },
      { label: detail.sessionScale, value: scaleValue },
      ...modelDetailRows,
    ],
    note,
  };
}
