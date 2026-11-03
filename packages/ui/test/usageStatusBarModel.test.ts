import { describe, expect, it } from "vitest";
import {
  resolveUsageStatusModel,
  type UsageStatusDetailLabels,
  type UsageStatusFormat,
  type UsageValueSegment,
} from "../src/v4/composer/usageStatusBar/resolveUsageStatusModel.js";

/** 分段拼接成可见文本：断言仍以完整文本为准。 */
function text(segments: readonly UsageValueSegment[]): string {
  return segments.map((segment) => segment.text).join("");
}

// 数值文案由组件的 useQuinIntl() 注入；模型层不再硬编码量词与空格。
const zhDetail: UsageStatusDetailLabels = {
  turnTitle: (requests) => `本轮 · ${requests} 次请求`,
  sessionTitle: "会话累计 · 全部请求",
  sessionTotal: "总和",
  sessionScale: "规模",
  sessionRange: (range) => `时间范围：${range}`,
  rangeEmpty: "— — —",
  model: "按模型",
  outputSpeed: "输出速度",
  unratedNote: (tokens) => `另有 ${tokens} token 未参与测速`,
  contextTitle: "上下文窗口",
  speedTitle: "生成速度 · 会话平均",
  speedCurrent: "当前读数",
  speedTier: "档位",
  speedScope: "口径",
  speedScopeText: "会话全部已完成请求：Σ输出（含思考）÷ Σ生成耗时，工具等待不计，不含子代理",
  speedTierNames: ["很慢", "一般", "流畅", "快", "很快", "极快", "超快", "极速", "超极速", "Ultra"],
  speedAverage: "平均",
  speedRecent: "最近一段",
  speedSource: "估算来源",
  speedSourceCompleted: "完成态",
  speedSourceStream: "流式估算",
  speedNote: "完成态取真实生成时长；生成中按字符增量估算。",
  speedScaleTitle: "速度档位：",
  speedScaleLabels: [
    "<40",
    "40-70",
    "70-150",
    "150-200",
    "200-300",
    "300-500",
    "500-800",
    "800-1000",
    "1000-2000",
    "✦≥2000",
  ],
  toolTitle: (calls) => `工具调用 · 共 ${calls} 次`,
  toolErrorsSuffix: (errors) => ` · 错误 ${errors}`,
  toolCallCount: (calls) => `${calls} 次`,
  toolsEmpty: "无工具调用记录",
  subagentPanelTitle: "子代理 · 当前会话",
  subagentSeparateNote: "独立统计，不计入会话累计。",
  input: "输入",
  output: "输出",
  cacheHit: "缓存命中",
  cacheHitInline: (pct: string) => `（命中 ${pct}）`,
  requests: "请求数",
  perRequestDuration: "单次耗时",
  firstTokenLatency: "首字延迟",
  totalDuration: "本轮总耗时",
  used: "已用",
  max: "上限",
  remaining: "剩余",
  toCompactThreshold: "距压缩阈值",
  calls: "调用",
  errors: "错误",
  runningStatus: "运行状态",
  noneRunning: "无运行中子代理",
  runningCount: (count) => `${count} 个运行中`,
  turnNote: "速度 = Σ有效输出 ÷ Σ有效段生成时长，段间工具等待不计。",
  contextNote: "接近阈值时建议压缩上下文。",
  toolsNote: "基于当前可见行统计。",
};

const zhFormat: UsageStatusFormat = {
  requests: (count: number) => `${count}次`,
  turns: (count: number) => `${count}轮`,
  subagentRunning: (running: number) => `${running}运行中`,
  detail: zhDetail,
};
const enFormat: UsageStatusFormat = {
  requests: (count: number) => `${count} req`,
  turns: (count: number) => `${count} turns`,
  subagentRunning: (running: number) => `${running} running`,
  detail: {
    ...zhDetail,
    turnTitle: (requests) => `Turn · ${requests} requests`,
    sessionTitle: "Session total · all requests",
  },
};

const completedTurn = {
  kind: "turnHeader",
  turnId: "t1",
  state: "completedSuccess",
  startedAt: 0,
  outputTokens: 400,
  modelDurationMs: 5_000,
  inputTokens: 1_000,
  cacheReadTokens: 900,
  modelRequestCount: 2,
  timeToFirstTokenMs: 1_400,
} as never;

/** 速度分档对照行：前缀 + 十档，文案来自注入的 labels。 */
const zhScaleParts = [
  { text: "速度档位：" },
  { text: "<40", tone: "speed0" },
  { text: " · 40-70", tone: "speed1" },
  { text: " · 70-150", tone: "speed2" },
  { text: " · 150-200", tone: "speed3" },
  { text: " · 200-300", tone: "speed4" },
  { text: " · 300-500", tone: "speed5" },
  { text: " · 500-800", tone: "speed6" },
  { text: " · 800-1000", tone: "speed7" },
  { text: " · 1000-2000", tone: "speed8" },
  { text: " · ✦≥2000", tone: "speed9" },
];

describe("resolveUsageStatusModel", () => {
  it("无数据时本地指标为 0，速度与上下文为未知", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
    });
    expect(text(model.speed)).toBe("—");
    expect(text(model.turn)).toBe("0 0次");
    expect(text(model.session)).toBe("0 0轮");
    expect(text(model.context)).toBe("—");
    // 新会话本轮是真实的 0，不算未知；速度与上下文没测到；本轮无 turn 时工具同样是 0。
    expect(model.unknown).toEqual({ speed: true, turn: false, context: true, tool: false });
  });

  it("完成态优先使用真实速率（覆盖流式估算）", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: completedTurn,
      locale: "zh-CN",
      streamRate: 120,
      format: zhFormat,
    });
    expect(text(model.speed)).toBe("80 t/s");
    expect(text(model.turn)).toBe("1,400 2次 5.0s ⇒ 1.4s");
    expect(model.unknown.speed).toBe(false);
    expect(model.unknown.turn).toBe(false);
    // 数值分段：主数值按速度档位着色（80 → 70-150 绿），单位与次要信息灰色。
    expect(model.speed).toEqual([
      { text: "80", tone: "speed2" },
      { text: " t/s", tone: "muted" },
    ]);
    expect(model.turn?.[0]).toEqual({ text: "1,400", tone: "primary" });
    expect(model.turn?.slice(1).every((segment) => segment.tone === "muted")).toBe(true);
  });

  it("速度档位边界：上界归入下一档，单位始终次要色", () => {
    const toneAt = (rate: number) =>
      resolveUsageStatusModel({
        usage: null,
        turn: null,
        locale: "zh-CN",
        streamRate: rate,
        format: zhFormat,
      }).speed[0]?.tone;
    expect([0, 39.9, 40, 70, 150, 200, 300, 500, 800, 1000, 2000].map(toneAt)).toEqual([
      "speed0",
      "speed0",
      "speed1",
      "speed2",
      "speed3",
      "speed4",
      "speed5",
      "speed6",
      "speed7",
      "speed8",
      "speed9",
    ]);
  });

  it("速度格恒有面板：平均为 —，最近仅有 DB 最近一轮时才显示", () => {
    const completed = resolveUsageStatusModel({
      usage: null,
      turn: completedTurn,
      locale: "zh-CN",
      streamRate: 120,
      format: zhFormat,
    });
    expect(completed.speedDetail).toEqual({
      title: "生成速度 · 会话平均",
      rows: [
        { label: "当前读数", value: "80 t/s" },
        // 没有会话明细时「最近一段」没有可信样本，显示 — 但保留该行。
        { label: "最近一段", value: "—" },
        { label: "档位", value: "流畅 · 70-150" },
      ],
      // 口径不是键值对：独立说明块渲染，天然左对齐。
      description: { label: "口径", text: zhDetail.speedScopeText },
      scaleParts: zhScaleParts,
      note: zhDetail.speedNote,
      // 速度面板含长口径说明，固定宽面板；其余面板按内容自适应。
      wide: true,
    });

    const streaming = resolveUsageStatusModel({
      usage: null,
      turn: null,
      locale: "zh-CN",
      streamRate: 42.5,
      format: zhFormat,
    });
    expect(streaming.speedDetail.rows).toEqual([
      { label: "当前读数", value: "42.5 t/s" },
      { label: "最近一段", value: "—" },
      { label: "档位", value: "一般 · 40-70" },
    ]);

    const unknown = resolveUsageStatusModel({
      usage: null,
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
    });
    expect(unknown.speedDetail.rows).toEqual([
      { label: "当前读数", value: "—" },
      { label: "最近一段", value: "—" },
      { label: "档位", value: "—" },
    ]);
  });

  it("速度格：无实时速率时显示会话平均；实时速率（完成态/流式）优先", () => {
    const base = {
      usage: null,
      locale: "zh-CN",
      format: zhFormat,
      sessionDetail: { ...sessionDetail, lastTurn: null, tps: 48.6 } as never,
    };
    const fromSession = resolveUsageStatusModel({ ...base, turn: null, streamRate: null });
    expect(text(fromSession.speed)).toBe("48.6 t/s");
    expect(fromSession.unknown.speed).toBe(false);

    // 完成态真实速率存在时优先，会话平均只作为无实时值时的兜底。
    const completedWins = resolveUsageStatusModel({
      ...base,
      turn: completedTurn,
      streamRate: 120,
    });
    expect(text(completedWins.speed)).toBe("80 t/s");

    // 生成中同样保持实时感。
    const streamingWins = resolveUsageStatusModel({
      ...base,
      turn: { kind: "turnHeader", turnId: "t1", state: "running", startedAt: 0 } as never,
      streamRate: 42.5,
    });
    expect(text(streamingWins.speed)).toBe("42.5 t/s");

    // 会话级 tps = 0 表示没有可测速样本，按未知处理（与格子口径一致）。
    const noSamples = resolveUsageStatusModel({
      usage: null,
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: { ...sessionDetail, lastTurn: null, tps: 0 } as never,
    });
    expect(text(noSamples.speed)).toBe("—");
    expect(noSamples.unknown.speed).toBe(true);
  });

  it("速度面板：当前读数取会话平均，最近一段取 DB 最近一轮", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: sessionDetail as never,
    });
    expect(model.speedDetail.rows).toEqual([
      { label: "当前读数", value: "48.6 t/s" },
      { label: "最近一段", value: "60 t/s" },
      // 档位跟随当前读数（48.6 → 40-70 档）。
      { label: "档位", value: "一般 · 40-70" },
    ]);
    // 格子与面板的当前读数同源：没有实时速率时都显示会话平均。
    expect(text(model.speed)).toBe("48.6 t/s");
  });

  it("速度面板：最近一段缺失或 tps=0 时显示 —，行不隐藏", () => {
    const fallback = resolveUsageStatusModel({
      usage: null,
      turn: null,
      locale: "zh-CN",
      streamRate: 42.5,
      format: zhFormat,
      sessionDetail: { ...sessionDetail, lastTurn: null, tps: 0 } as never,
    });
    expect(fallback.speedDetail.rows).toEqual([
      { label: "当前读数", value: "42.5 t/s" },
      { label: "最近一段", value: "—" },
      { label: "档位", value: "一般 · 40-70" },
    ]);

    const unknown = resolveUsageStatusModel({
      usage: null,
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: { ...sessionDetail, lastTurn: null, tps: 0 } as never,
    });
    expect(unknown.speedDetail.rows[1]).toEqual({ label: "最近一段", value: "—" });
  });

  it("会话格分段：token 主色，轮次次要色；请求数缺数据不追加段", () => {
    const model = resolveUsageStatusModel({
      usage: {
        contextWindow: null,
        cumulative: {
          inputTokens: 900_000,
          outputTokens: 194_000,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
          turnCount: 3,
        },
      },
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
    });
    expect(model.session).toEqual([
      { text: "109.4万", tone: "primary" },
      { text: " 3轮", tone: "muted" },
    ]);
  });

  it("本轮/会话明细为结构化悬停面板", () => {
    const model = resolveUsageStatusModel({
      usage: {
        contextWindow: null,
        cumulative: {
          inputTokens: 900_000,
          outputTokens: 194_000,
          cacheReadTokens: 800_000,
          cacheWriteTokens: 0,
          turnCount: 3,
        },
      },
      turn: completedTurn,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
    });
    expect(model.turnDetail?.title).toBe("本轮 · 2 次请求");
    expect(model.turnDetail?.rows).toEqual([
      { label: "输入", value: "1,000（命中 90%）" },
      { label: "输出", value: "400" },
      { label: "单次耗时", value: "2.5s" },
      { label: "首字延迟", value: "1.4s" },
      { label: "本轮总耗时", value: "5.0s" },
    ]);
    expect(model.turnDetail?.note).toBe(zhDetail.turnNote);
    expect(model.sessionDetail?.title).toBe("会话累计 · 全部请求");
    expect(model.sessionDetail?.rows).toEqual([
      { label: "总和", value: "109.4万" },
      { label: "输入", value: "90万（命中 89%）" },
      { label: "输出", value: "19.4万" },
      // 轮次来自 turnCount；协议没有会话级请求数，恒为 —。
      { label: "规模", value: "3轮 · —" },
    ]);
    expect(model.sessionDetail?.note).toBe("时间范围：— — —");
  });

  it("会话轮次缺省时显示 —，不补 0", () => {
    const model = resolveUsageStatusModel({
      usage: {
        contextWindow: null,
        cumulative: {
          inputTokens: 1_000,
          outputTokens: 200,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
        },
      },
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
    });
    // 缺 turnCount 时轮次未知，请求数同样是协议缺口。
    expect(text(model.session)).toBe("1,200 —");
    expect(model.sessionDetail?.rows.at(-1)).toEqual({ label: "规模", value: "— · —" });
  });

  it("流式阶段用估算速率", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: { kind: "turnHeader", turnId: "t1", state: "running", startedAt: 0 } as never,
      locale: "zh-CN",
      streamRate: 42.5,
      format: zhFormat,
    });
    expect(text(model.speed)).toBe("42.5 t/s");
  });

  it("running 态不用可能陈旧的真实速率，改用流式估算", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: {
        kind: "turnHeader",
        turnId: "t1",
        state: "running",
        startedAt: 0,
        outputTokens: 400,
        modelDurationMs: 5_000,
      } as never,
      locale: "zh-CN",
      streamRate: 42.5,
      format: zhFormat,
    });
    expect(text(model.speed)).toBe("42.5 t/s");
  });

  it("缺失/非有限速率为 —，负速率钳制为 0", () => {
    const base = { usage: null, turn: null, locale: "zh-CN", streamRate: null, format: zhFormat };
    expect(text(resolveUsageStatusModel({ ...base }).speed)).toBe("—");
    expect(resolveUsageStatusModel({ ...base }).unknown.speed).toBe(true);
    expect(text(resolveUsageStatusModel({ ...base, streamRate: -12 }).speed)).toBe("0 t/s");
    expect(resolveUsageStatusModel({ ...base, streamRate: -12 }).unknown.speed).toBe(false);
    expect(text(resolveUsageStatusModel({ ...base, streamRate: Number.NaN }).speed)).toBe("—");
    expect(resolveUsageStatusModel({ ...base, streamRate: Number.NaN }).unknown.speed).toBe(true);
  });

  it("会话累计与上下文", () => {
    const model = resolveUsageStatusModel({
      usage: {
        contextWindow: {
          usedTokens: 860_000,
          maxTokens: 1_000_000,
          autoCompactThresholdTokens: 900_000,
        },
        cumulative: {
          inputTokens: 900_000,
          outputTokens: 194_000,
          cacheReadTokens: 800_000,
          cacheWriteTokens: 0,
        },
      },
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
    });
    expect(text(model.session)).toBe("109.4万 —");
    expect(text(model.context)).toBe("14%");
    // 上下文只有一个百分比数值：白色高亮，不做分段。
    expect(model.context).toEqual([{ text: "14%", tone: "primary" }]);
    expect(model.contextDetail).toEqual({
      title: "上下文窗口",
      rows: [
        { label: "已用", value: "86万" },
        { label: "上限", value: "100万" },
        { label: "剩余", value: "14万" },
        { label: "距压缩阈值", value: "4万" },
      ],
      note: zhDetail.contextNote,
    });
    expect(model.unknown.context).toBe(false);
  });

  it("拿不到压缩阈值时只把该行显示为 —，其余容量读数照常", () => {
    const model = resolveUsageStatusModel({
      usage: {
        contextWindow: {
          usedTokens: 860_000,
          maxTokens: 1_000_000,
          autoCompactThresholdTokens: null,
        },
        cumulative: {
          inputTokens: 900_000,
          outputTokens: 194_000,
          cacheReadTokens: 800_000,
          cacheWriteTokens: 0,
        },
      },
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
    });
    expect(model.contextDetail?.rows).toEqual([
      { label: "已用", value: "86万" },
      { label: "上限", value: "100万" },
      { label: "剩余", value: "14万" },
      { label: "距压缩阈值", value: "—" },
    ]);
    expect(model.unknown.context).toBe(false);
  });

  it("上下文用量非有限时显示未知，而不是 0%", () => {
    const model = resolveUsageStatusModel({
      usage: {
        contextWindow: {
          usedTokens: Number.NaN,
          maxTokens: 1_000_000,
          autoCompactThresholdTokens: null,
        },
        cumulative: {
          inputTokens: 1_000,
          outputTokens: 200,
          cacheReadTokens: 0,
          cacheWriteTokens: 0,
        },
      },
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
    });
    expect(text(model.context)).toBe("—");
    // 未知上下文仍有常驻面板（每格都能悬停看明细），行值一律 —。
    expect(model.contextDetail?.rows.map((row) => row.value)).toEqual(["—", "—", "—", "—"]);
    expect(model.unknown.context).toBe(true);
  });

  it("冷恢复轮缺 modelRequestCount 时本轮为未知，而不是 0 次", () => {
    const model = resolveUsageStatusModel({
      usage: {
        contextWindow: null,
        cumulative: {
          inputTokens: 900_000,
          outputTokens: 194_000,
          cacheReadTokens: 800_000,
          cacheWriteTokens: 0,
        },
      },
      // 冷恢复种子只有累计值，轮级字段可能整体缺省。
      turn: { kind: "turnHeader", turnId: "t1", state: "completedSuccess", startedAt: 0 } as never,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
    });
    expect(text(model.turn)).toBe("—");
    expect(model.unknown.turn).toBe(true);
    // 会话累计仍有真值，照常显示。
    expect(text(model.session)).toBe("109.4万 —");
  });

  it("en-US 模板在数值与单位间保留空格", () => {
    // locale 用 zh-CN 让 formatTokens 保留千分位，聚焦「1,400 2 req」的空格。
    const model = resolveUsageStatusModel({
      usage: null,
      turn: completedTurn,
      locale: "zh-CN",
      streamRate: null,
      format: enFormat,
    });
    expect(text(model.turn)).toBe("1,400 2 req 5.0s ⇒ 1.4s");
    expect(text(model.turn)).toContain("1,400 2 req");
  });

  it("en-US 空态量词来自注入的 format", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      turn: null,
      locale: "en-US",
      streamRate: null,
      format: enFormat,
    });
    expect(text(model.turn)).toBe("0 0 req");
    expect(text(model.session)).toBe("0 0 turns");
  });

  // 单会话明细：请求数 / 时间范围 / 按模型 / 最近一轮精确速度。时间用本地构造，
  // 断言不受测试机时区影响。
  const sessionDetail = {
    sessionId: "s1",
    requests: 5,
    startedAt: new Date(2026, 9, 30, 10, 5).getTime(),
    endedAt: new Date(2026, 9, 30, 12, 34).getTime(),
    inputTokens: 900_000,
    outputTokens: 194_000,
    reasoningTokens: 0,
    cacheReadTokens: 800_000,
    cacheWriteTokens: 0,
    models: [
      {
        modelId: "claude-sonnet-5",
        requests: 3,
        inputTokens: 600_000,
        outputTokens: 120_000,
        totalTokens: 720_000,
      },
      {
        modelId: "gpt-5",
        requests: 2,
        inputTokens: 300_000,
        outputTokens: 74_000,
        totalTokens: 374_000,
      },
    ],
    lastTurn: {
      turnId: "t1",
      requests: 2,
      startedAt: 0,
      endedAt: 5_000,
      outputTokens: 400,
      ratedOutputTokens: 300,
      unratedOutputTokens: 100,
      genMs: 5_000,
      tps: 60,
    },
    // 会话级加权速度（跨全部 completed 请求），无有效样本时为 0。
    ratedOutputTokens: 340,
    genMs: 7_000,
    tps: 48.6,
  };

  const cumulative = {
    inputTokens: 900_000,
    outputTokens: 194_000,
    cacheReadTokens: 800_000,
    cacheWriteTokens: 0,
    turnCount: 3,
  };

  it("有 detail 时：规模带请求数、时间范围按本地时区、按模型逐行展示", () => {
    const model = resolveUsageStatusModel({
      usage: { contextWindow: null, cumulative },
      turn: completedTurn,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: sessionDetail as never,
    });
    expect(model.sessionDetail?.rows).toEqual([
      { label: "总和", value: "109.4万" },
      { label: "输入", value: "90万（命中 89%）" },
      { label: "输出", value: "19.4万" },
      // 请求数来自 getSessionUsageDetail；缺省时仍是 —。
      { label: "规模", value: "3轮 · 5次" },
      { label: "按模型", value: "" },
      { label: "claude-sonnet-5", value: "72万 · 3次" },
      { label: "gpt-5", value: "37.4万 · 2次" },
    ]);
    expect(model.sessionDetail?.note).toBe("时间范围：2026-10-30 10:05 - 2026-10-30 12:34");
    // 状态栏会话格本身不追加请求数，仍以 token + 轮次为主。
    expect(text(model.session)).toBe("109.4万 3轮");
  });

  it("lastTurn 存在时本轮面板追加输出速度与未测速说明", () => {
    const model = resolveUsageStatusModel({
      usage: { contextWindow: null, cumulative },
      turn: completedTurn,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: sessionDetail as never,
    });
    expect(model.turnDetail?.rows).toEqual([
      { label: "输入", value: "1,000（命中 90%）" },
      { label: "输出", value: "400" },
      { label: "输出速度", value: "60 tok/s" },
      { label: "单次耗时", value: "2.5s" },
      { label: "首字延迟", value: "1.4s" },
      { label: "本轮总耗时", value: "5.0s" },
    ]);
    expect(model.turnDetail?.note).toBe(`${zhDetail.turnNote}另有 100 token 未参与测速`);
  });

  it("lastTurn 的 tps 为 null 时显示 —；未测速为 0 时不追加说明", () => {
    const model = resolveUsageStatusModel({
      usage: { contextWindow: null, cumulative },
      turn: completedTurn,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: {
        ...sessionDetail,
        lastTurn: { ...sessionDetail.lastTurn, tps: null, unratedOutputTokens: 0 },
      } as never,
    });
    expect(model.turnDetail?.rows.find((row) => row.label === "输出速度")).toEqual({
      label: "输出速度",
      value: "—",
    });
    expect(model.turnDetail?.note).toBe(zhDetail.turnNote);
  });

  it("无 detail 时规模请求数、时间范围与按模型都保持占位", () => {
    const model = resolveUsageStatusModel({
      usage: { contextWindow: null, cumulative },
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: null,
    });
    expect(model.sessionDetail?.rows).toEqual([
      { label: "总和", value: "109.4万" },
      { label: "输入", value: "90万（命中 89%）" },
      { label: "输出", value: "19.4万" },
      { label: "规模", value: "3轮 · —" },
    ]);
    expect(model.sessionDetail?.note).toBe("时间范围：— — —");
    // 没有按模型数据时不插入小节标题。
    expect(model.sessionDetail?.rows.some((row) => row.label === "按模型")).toBe(false);
  });

  it("按模型明细最多 6 行，时间范围单端缺失时用 — 占位", () => {
    const models = Array.from({ length: 8 }, (_value, index) => ({
      modelId: `model-${index}`,
      requests: 1,
      inputTokens: 10,
      outputTokens: 5,
      totalTokens: 15 - index,
    }));
    const model = resolveUsageStatusModel({
      usage: { contextWindow: null, cumulative },
      turn: null,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: {
        ...sessionDetail,
        models,
        endedAt: null,
      } as never,
    });
    const modelLabels = model.sessionDetail?.rows
      .map((row) => row.label)
      .filter((label) => label.startsWith("model-"));
    expect(modelLabels).toEqual([
      "model-0",
      "model-1",
      "model-2",
      "model-3",
      "model-4",
      "model-5",
    ]);
    expect(model.sessionDetail?.note).toBe("时间范围：2026-10-30 10:05 - —");
  });

  // 历史会话冷恢复：v4 快照（cumulative/turnHeader）为空，格子全部走 DB 聚合兜底。
  const dbDetail = {
    sessionId: "s1",
    requests: 4,
    turns: 2,
    toolCalls: 7,
    toolErrors: 2,
    subagents: 3,
    startedAt: new Date(2026, 9, 30, 10, 5).getTime(),
    endedAt: new Date(2026, 9, 30, 12, 34).getTime(),
    inputTokens: 1_200,
    outputTokens: 300,
    reasoningTokens: 0,
    cacheReadTokens: 400,
    cacheWriteTokens: 0,
    models: [],
    lastTurn: {
      turnId: "t9",
      requests: 3,
      startedAt: 1_000,
      endedAt: 6_000,
      inputTokens: 500,
      outputTokens: 100,
      cacheReadTokens: 400,
      timeToFirstTokenMs: 800,
      ratedOutputTokens: 100,
      unratedOutputTokens: 0,
      genMs: 4_000,
      tps: 25,
    },
    ratedOutputTokens: 300,
    genMs: 12_000,
    tps: 12.5,
  };

  it("快照为空时：会话/本轮/工具/子智能体格用 DB 聚合兜底", () => {
    const model = resolveUsageStatusModel({
      usage: null,
      // 冷恢复种子：只有轮标识，没有 modelRequestCount/toolCallCount。
      turn: { kind: "turnHeader", turnId: "t9", state: "completedSuccess", startedAt: 0 } as never,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: dbDetail as never,
    });
    // 会话格：DB 的 input+output / 轮次 / 请求数。
    expect(text(model.session)).toBe("1,500 2轮 4次");
    // 本轮格：DB 最近一轮的 token / 请求数 / 起止差 / 首字延迟。
    expect(text(model.turn)).toBe("600 3次 5.0s ⇒ 0.8s");
    // 工具格：DB 的调用数与独立错误徽章（不再依赖可见窗口）。
    expect(model.tool).toEqual([
      { text: "7", tone: "primary" },
      { text: "2", badge: "error", tone: "danger" },
    ]);
    expect(model.toolErrors).toBe(2);
    // 子智能体：窗口为空时回退 DB 总数，运行中数仍只能来自窗口。
    expect(text(model.subagent)).toBe("3");
    // 历史会话没有实时速率：速度格回退 DB 的会话级加权平均。
    expect(text(model.speed)).toBe("12.5 t/s");
    expect(model.unknown.speed).toBe(false);
    expect(model.unknown.turn).toBe(false);
    expect(model.unknown.tool).toBe(false);
    // 悬停面板同样用 DB 兜底，不再整块 —。
    expect(model.sessionDetail?.rows).toEqual([
      { label: "总和", value: "1,500" },
      { label: "输入", value: "1,200（命中 33%）" },
      { label: "输出", value: "300" },
      { label: "规模", value: "2轮 · 4次" },
    ]);
    expect(model.turnDetail?.title).toBe("本轮 · 3 次请求");
    expect(model.turnDetail?.rows).toEqual([
      { label: "输入", value: "500（命中 80%）" },
      { label: "输出", value: "100" },
      { label: "输出速度", value: "25 tok/s" },
      { label: "单次耗时", value: "1.7s" },
      { label: "首字延迟", value: "0.8s" },
      { label: "本轮总耗时", value: "5.0s" },
    ]);
  });

  it("sessionDetail 为 null 时冷恢复仍显示 —，DB 0 才是真实 0", () => {
    const coldTurn = {
      kind: "turnHeader",
      turnId: "t1",
      state: "completedSuccess",
      startedAt: 0,
    } as never;
    const unknown = resolveUsageStatusModel({
      usage: null,
      turn: coldTurn,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: null,
    });
    expect(text(unknown.session)).toBe("0 0轮");
    expect(text(unknown.turn)).toBe("—");
    expect(text(unknown.tool)).toBe("—");
    expect(unknown.unknown.turn).toBe(true);
    expect(unknown.unknown.tool).toBe(true);

    // DB 明确返回 0：历史会话确实没有工具/子智能体，显示 0 而不是 —。
    const zero = resolveUsageStatusModel({
      usage: null,
      turn: coldTurn,
      locale: "zh-CN",
      streamRate: null,
      format: zhFormat,
      sessionDetail: {
        ...dbDetail,
        turns: 0,
        toolCalls: 0,
        toolErrors: 0,
        subagents: 0,
        lastTurn: null,
      } as never,
    });
    // 调用数与错误数成对展示：0 次调用 + 中性错误徽章 0。
    expect(text(zero.tool)).toBe("00");
    expect(text(zero.subagent)).toBe("0");
    expect(zero.unknown.tool).toBe(false);
    // 没有最近一轮时本轮仍未知（DB 只说明没有 completed 轮）。
    expect(text(zero.turn)).toBe("—");
  });
});
