import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ConversationRow, TurnHeaderRow } from "@quin/shared/quin-protocol-v4";
import { describe, expect, it } from "vitest";
import zhCN from "../src/i18n/locales/zh-CN.js";
import { QuinIntlProvider } from "../src/i18n/IntlProvider.js";
import { V4UsageStatusBar } from "../src/v4/composer/usageStatusBar/V4UsageStatusBar.js";
import {
  resolveUsageStatusModel,
  type UsageStatusFormat,
  type UsageValueSegment,
} from "../src/v4/composer/usageStatusBar/resolveUsageStatusModel.js";

/** 分段拼接成可见文本：断言仍以完整文本为准。 */
function text(segments: readonly UsageValueSegment[]): string {
  return segments.map((segment) => segment.text).join("");
}

// 直接用真实中文文案做插值，保证「基于当前可见行」确实来自 i18n 而不是测试硬编码。
function zhMessage(id: string, values: Record<string, string | number> = {}): string {
  const template = zhCN[id] ?? id;
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => String(values[key] ?? `{${key}}`));
}

const zhFormat: UsageStatusFormat = {
  requests: (count) => zhMessage("usageStatusBar.count.requests", { count }),
  turns: (count) => zhMessage("usageStatusBar.count.turns", { count }),
  subagentRunning: (running) => zhMessage("usageStatusBar.subagentRunning", { running }),
  detail: {
    turnTitle: (requests) => zhMessage("usageStatusBar.detail.turnTitle", { requests }),
    sessionTitle: zhMessage("usageStatusBar.detail.sessionTitle"),
    sessionTotal: zhMessage("usageStatusBar.detail.sessionTotal"),
    sessionScale: zhMessage("usageStatusBar.detail.sessionScale"),
    sessionRange: (range) => zhMessage("usageStatusBar.detail.sessionRange", { range }),
    rangeEmpty: zhMessage("usageStatusBar.detail.rangeEmpty"),
    model: zhMessage("usageStatusBar.detail.model"),
    outputSpeed: zhMessage("usageStatusBar.detail.outputSpeed"),
    unratedNote: (tokens) => zhMessage("usageStatusBar.detail.unratedNote", { tokens }),
    contextTitle: zhMessage("usageStatusBar.detail.contextTitle"),
    speedTitle: zhMessage("usageStatusBar.detail.speedTitle"),
    speedAverage: zhMessage("usageStatusBar.detail.speedAverage"),
    speedRecent: zhMessage("usageStatusBar.detail.speedRecent"),
    speedSource: zhMessage("usageStatusBar.detail.speedSource"),
    speedSourceCompleted: zhMessage("usageStatusBar.detail.speedSourceCompleted"),
    speedSourceStream: zhMessage("usageStatusBar.detail.speedSourceStream"),
    speedNote: zhMessage("usageStatusBar.detail.speedNote"),
    speedScaleTitle: zhMessage("usageStatusBar.detail.speedScale.title"),
    speedScaleLabels: [
      "lt40",
      "40to70",
      "70to150",
      "150to200",
      "200to300",
      "300to500",
      "500to800",
      "800to1000",
      "1000to2000",
      "gt2000",
    ].map((key) => zhMessage(`usageStatusBar.detail.speedScale.${key}`)),
    toolTitle: (calls) => zhMessage("usageStatusBar.detail.toolTitle", { calls }),
    toolErrorsSuffix: (errors) => zhMessage("usageStatusBar.detail.toolErrorsSuffix", { errors }),
    toolCallCount: (calls) => zhMessage("usageStatusBar.detail.toolCallCount", { calls }),
    toolsEmpty: zhMessage("usageStatusBar.detail.toolsEmpty"),
    subagentPanelTitle: zhMessage("usageStatusBar.detail.subagentPanelTitle"),
    subagentSeparateNote: zhMessage("usageStatusBar.detail.subagentSeparateNote"),
    input: zhMessage("usageStatusBar.detail.input"),
    output: zhMessage("usageStatusBar.detail.output"),
    cacheHit: zhMessage("usageStatusBar.detail.cacheHit"),
    cacheHitInline: (pct: string) => zhMessage("usageStatusBar.detail.cacheHitInline", { pct }),
    requests: zhMessage("usageStatusBar.detail.requests"),
    perRequestDuration: zhMessage("usageStatusBar.detail.perRequestDuration"),
    firstTokenLatency: zhMessage("usageStatusBar.detail.firstTokenLatency"),
    totalDuration: zhMessage("usageStatusBar.detail.totalDuration"),
    used: zhMessage("usageStatusBar.detail.used"),
    max: zhMessage("usageStatusBar.detail.max"),
    remaining: zhMessage("usageStatusBar.detail.remaining"),
    toCompactThreshold: zhMessage("usageStatusBar.detail.toCompactThreshold"),
    calls: zhMessage("usageStatusBar.detail.calls"),
    errors: zhMessage("usageStatusBar.detail.errors"),
    runningStatus: zhMessage("usageStatusBar.detail.runningStatus"),
    noneRunning: zhMessage("usageStatusBar.detail.subagentNoneRunning"),
    runningCount: (count) => zhMessage("usageStatusBar.detail.subagentRunningCount", { count }),
    turnNote: zhMessage("usageStatusBar.detail.turnNote"),
    contextNote: zhMessage("usageStatusBar.detail.contextNote"),
    toolsNote: zhMessage("usageStatusBar.detail.toolsNote"),
  },
};

/**
 * 取出带指定 testid 的整格 HTML（开标签到对应闭合标签），与 v4UsageStatusBar.test.ts 同款。
 *
 * 只取开标签会让「17 + 错误徽章」这类断言匹配到相邻格，因此按 <span>/</span> 配平截取，把断言
 * 限定到目标格本身。
 */
function cellTag(html: string, testId: string): string {
  const open = new RegExp(`<span[^>]*data-testid="${testId}"[^>]*>`).exec(html);
  if (!open) throw new Error(`未找到 ${testId} 的单元格`);
  const start = open.index;
  let depth = 1;
  let cursor = start + open[0].length;
  while (depth > 0) {
    const nextOpen = html.indexOf("<span", cursor);
    const nextClose = html.indexOf("</span>", cursor);
    if (nextClose === -1) throw new Error(`${testId} 缺少闭合标签`);
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth += 1;
      cursor = nextOpen + "<span".length;
    } else {
      depth -= 1;
      cursor = nextClose + "</span>".length;
    }
  }
  return html.slice(start, cursor);
}

// 本轮已投影出 toolCallCount（P0 累计字段），请求数在场才算「已知」。
const turnWithTools = {
  kind: "turnHeader",
  turnId: "t1",
  state: "running",
  startedAt: 0,
  modelRequestCount: 3,
  toolCallCount: 17,
} as never;

// 冷恢复种子：只有累计值，轮级字段整体缺省 → 工具数为未知。
const coldTurn = {
  kind: "turnHeader",
  turnId: "t1",
  state: "completedSuccess",
  startedAt: 0,
} as never;

function resolve(overrides: {
  turn?: TurnHeaderRow | null;
  toolErrorRows?: number;
  subagentRows?: readonly { status: string }[];
  sessionDetail?: Record<string, unknown> | null;
}) {
  return resolveUsageStatusModel({
    usage: null,
    turn: overrides.turn ?? null,
    locale: "zh-CN",
    streamRate: null,
    toolErrorRows: overrides.toolErrorRows,
    subagentRows: overrides.subagentRows as never,
    sessionDetail: overrides.sessionDetail as never,
    format: zhFormat,
  });
}

describe("resolveUsageStatusModel 工具与子智能体", () => {
  it("工具次数取本轮累计，有错误时追加独立错误徽章", () => {
    const model = resolve({ turn: turnWithTools, toolErrorRows: 2 });
    expect(model.toolErrors).toBe(2);
    expect(model.unknown.tool).toBe(false);
    // 次数主色；错误为独立徽章段（badge: "error"），不再把 🔴N 拼进文本。
    expect(model.tool).toEqual([
      { text: "17", tone: "primary" },
      { text: "2", badge: "error", tone: "danger" },
    ]);
  });

  it("无错误时仍成对展示：次数 + 红色徽章", () => {
    const model = resolve({ turn: turnWithTools, toolErrorRows: 0 });
    expect(text(model.tool)).toBe("170");
    expect(model.tool).toEqual([
      { text: "17", tone: "primary" },
      { text: "0", badge: "error", tone: "danger" },
    ]);
    expect(model.toolErrors).toBe(0);
  });

  it("冷恢复缺 modelRequestCount 时工具格为未知", () => {
    const model = resolve({ turn: coldTurn, toolErrorRows: 2 });
    expect(text(model.tool)).toBe("—");
    expect(model.unknown.tool).toBe(true);
    expect(model.toolDetail).toBeUndefined();
  });

  it("工具明细标题带调用总数与错误数，错误段为 danger（文案走 i18n）", () => {
    const model = resolve({ turn: turnWithTools, toolErrorRows: 2 });
    expect(model.toolDetail?.title).toBe("工具调用 · 共 17 次 · 错误 2");
    expect(model.toolDetail?.titleParts).toEqual([
      { text: "工具调用 · 共 17 次" },
      { text: " · 错误 2", tone: "danger" },
    ]);
    expect(model.toolDetail?.rows).toEqual([
      { label: "调用", value: "17" },
      { label: "错误", value: "2" },
    ]);
    expect(model.toolDetail?.note).toBe("基于当前可见行统计。");
  });

  it("工具明细按类型分组：Bash/Read/TaskOutput 行、错误段为红色、无错误不显示错误段", () => {
    const model = resolve({
      turn: { ...turnWithTools, toolCallCount: 24 } as never,
      toolErrorRows: 2,
      sessionDetail: {
        toolCalls: 24,
        toolErrors: 2,
        tools: [
          { toolName: "Bash", calls: 16, errors: 2, durationMs: 1_002_500 },
          { toolName: "Read", calls: 4, errors: 0, durationMs: 200 },
          { toolName: "TaskOutput", calls: 4, errors: 0, durationMs: 679_300 },
        ],
      },
    });
    expect(model.toolDetail?.rows).toEqual([
      {
        label: "Bash",
        value: "16 次  1002.5s · 错误 2",
        valueParts: [
          { text: "16 次" },
          { text: "  1002.5s" },
          { text: " · 错误 2", tone: "danger" },
        ],
      },
      {
        label: "Read",
        value: "4 次  0.2s",
        valueParts: [{ text: "4 次" }, { text: "  0.2s" }],
      },
      {
        label: "TaskOutput",
        value: "4 次  679.3s",
        valueParts: [{ text: "4 次" }, { text: "  679.3s" }],
      },
    ]);
    // 全量分组口径不再需要「当前可见行」的近似说明。
    expect(model.toolDetail?.note).toBeUndefined();
  });

  it("调用数为 0 时整块只显示「无工具调用记录」，不渲染键值行", () => {
    const model = resolve({
      turn: { ...turnWithTools, toolCallCount: 0 } as never,
      toolErrorRows: 0,
    });
    expect(model.toolDetail?.title).toBe("工具调用 · 共 0 次 · 错误 0");
    expect(model.toolDetail?.rows).toEqual([]);
    expect(model.toolDetail?.emptyText).toBe("无工具调用记录");
    expect(model.toolDetail?.note).toBe("基于当前可见行统计。");
  });

  it("无子智能体时显示 0，面板仍在（token/请求数逐行 —）", () => {
    const model = resolve({ subagentRows: [] });
    expect(text(model.subagent)).toBe("0");
    expect(model.subagent).toEqual([{ text: "0", tone: "primary" }]);
    expect(model.subagentDetail).toEqual({
      title: "子代理 · 当前会话",
      rows: [
        { label: "输入", value: "—" },
        { label: "输出", value: "—" },
        { label: "缓存命中", value: "—" },
        { label: "请求数", value: "—" },
        { label: "运行状态", value: "无运行中子代理" },
      ],
      note: "独立统计，不计入会话累计。",
    });
  });

  it("两个子智能体其中 1 个运行中时显示「2 · 1运行中」", () => {
    const model = resolve({ subagentRows: [{ status: "running" }, { status: "success" }] });
    expect(text(model.subagent)).toBe("2 · 1运行中");
    expect(model.subagent).toEqual([
      { text: "2", tone: "primary" },
      { text: " · 1运行中", tone: "muted" },
    ]);
    expect(model.subagentDetail?.title).toBe("子代理 · 当前会话");
    expect(model.subagentDetail?.rows.at(-1)).toEqual({ label: "运行状态", value: "1 个运行中" });
    expect(model.subagentDetail?.note).toBe("独立统计，不计入会话累计。");
  });

  it("有子会话用量时面板四行取 DB 汇总，缓存命中率 = cacheRead / input", () => {
    const model = resolve({
      subagentRows: [{ status: "success" }],
      sessionDetail: {
        subagents: 2,
        subagentUsage: {
          requests: 3,
          inputTokens: 400_000,
          outputTokens: 20_000,
          cacheReadTokens: 300_000,
        },
      },
    });
    expect(model.subagentDetail?.rows).toEqual([
      { label: "输入", value: "40万" },
      { label: "输出", value: "2万" },
      { label: "缓存命中", value: "75%" },
      { label: "请求数", value: "3" },
      { label: "运行状态", value: "无运行中子代理" },
    ]);
  });

  it("有子会话但还没有 completed 请求时显示真实 0，而不是 —", () => {
    const model = resolve({
      subagentRows: [],
      sessionDetail: {
        subagents: 1,
        subagentUsage: { requests: 0, inputTokens: 0, outputTokens: 0, cacheReadTokens: 0 },
      },
    });
    expect(model.subagentDetail?.rows.slice(0, 4)).toEqual([
      { label: "输入", value: "0" },
      { label: "输出", value: "0" },
      // input=0 没有可信分母，命中率保持 —。
      { label: "缓存命中", value: "—" },
      { label: "请求数", value: "0" },
    ]);
  });

  it("全部结束时只显示总数", () => {
    const model = resolve({ subagentRows: [{ status: "success" }, { status: "failed" }] });
    expect(text(model.subagent)).toBe("2");
    expect(model.subagentDetail?.rows.at(-1)).toEqual({
      label: "运行状态",
      value: "无运行中子代理",
    });
  });
});

// 窗口里 1 条 error 工具行 + 1 个运行中的子智能体，用于验证组件自行过滤的口径。
const windowRows = [
  { kind: "toolCall", toolCallId: "c1", toolName: "Bash", status: "error", inputText: "" },
  { kind: "toolCall", toolCallId: "c2", toolName: "Bash", status: "success", inputText: "" },
  { kind: "subagent", subagentType: "explore", status: "running", summaryText: "" },
  { kind: "subagent", subagentType: "explore", status: "success", summaryText: "" },
] as never;

function renderBar(turn: TurnHeaderRow | null, rowsWindow?: readonly ConversationRow[]) {
  return renderToStaticMarkup(
    createElement(
      QuinIntlProvider,
      { initialLocale: "zh-CN" },
      createElement(V4UsageStatusBar, { usage: null, turn, locale: "zh-CN", rowsWindow }),
    ),
  );
}

describe("V4UsageStatusBar 工具与子智能体接线", () => {
  it("组件自行过滤窗口行：工具错误渲染为红色圆角徽章（图标 + 数字）", () => {
    const html = renderBar(turnWithTools, windowRows);
    const tool = cellTag(html, "usage-statusbar-tool");
    // 主数值 + 独立徽章：红底圆角块、CircleSlash 图标、红色数字。
    expect(tool).toContain(">17<");
    expect(tool).toContain("bg-destructive/15");
    expect(tool).toContain("rounded-full");
    expect(tool).toContain("lucide-circle-slash");
    expect(tool).toContain(">1</span>");
    // 格子整体仍按错误态染红（tone=error）。
    expect(tool).toContain("text-destructive");
    expect(cellTag(html, "usage-statusbar-subagent")).toContain("2 · 1运行中");
  });

  it("错误为 0 时仍成对展示，徽章同样为红色", () => {
    const html = renderBar(turnWithTools, []);
    const tool = cellTag(html, "usage-statusbar-tool");
    expect(tool).toContain(">17<");
    expect(tool).toContain("bg-destructive/15");
    expect(tool).toContain("lucide-circle-slash");
  });

  it("有 detail 时该格渲染 tooltip 触发器", () => {
    const html = renderBar(turnWithTools, windowRows);
    expect(cellTag(html, "usage-statusbar-tool")).toContain('data-slot="tooltip-trigger"');
    expect(cellTag(html, "usage-statusbar-subagent")).toContain('data-slot="tooltip-trigger"');
  });
});
