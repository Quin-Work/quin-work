import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { SessionUsageState, TurnHeaderRow } from "@quin/shared/quin-protocol-v4";
import { describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { V4UsageStatusBar } from "../src/v4/composer/usageStatusBar/V4UsageStatusBar.js";

/**
 * 会话明细 Hook 的桩：组件单测不接入真实服务，只验证速度格如何消费会话级 tps。
 * 默认返回 null（与旧 CLI / 无服务一致），个别用例内临时赋值为明细。
 */
const sessionDetailState = vi.hoisted(() => ({ detail: null as unknown }));
vi.mock("../src/v4/composer/usageStatusBar/useSessionUsageDetail.js", () => ({
  useSessionUsageDetail: () => sessionDetailState.detail,
}));

const usage = {
  contextWindow: { usedTokens: 860_000, maxTokens: 1_000_000, autoCompactThresholdTokens: 900_000 },
  cumulative: { inputTokens: 900_000, outputTokens: 194_000, cacheReadTokens: 800_000, cacheWriteTokens: 0 },
};

const GROUP_TEST_IDS = [
  "usage-statusbar-speed",
  "usage-statusbar-turn",
  "usage-statusbar-session",
  "usage-statusbar-tool",
  "usage-statusbar-context",
  "usage-statusbar-today",
  "usage-statusbar-subagent",
] as const;

function renderBar({
  currentUsage = usage,
  locale = "zh-CN",
  turn = null,
  streamRate = null,
  sessionId = null,
}: {
  currentUsage?: SessionUsageState | null;
  locale?: "zh-CN" | "en-US";
  turn?: TurnHeaderRow | null;
  streamRate?: number | null;
  sessionId?: string | null;
} = {}) {
  return renderToStaticMarkup(
    createElement(
      QuinIntlProvider,
      { initialLocale: locale },
      createElement(V4UsageStatusBar, { usage: currentUsage, turn, locale, streamRate, sessionId }),
    ),
  );
}

/**
 * 取出带指定 testid 的整格 HTML（开标签到对应闭合标签），便于按格断言。
 *
 * 只返回开标签会让「not.toContain("0 t/s")」这类断言恒真——数值在子 span 里；
 * 这里按 <span>/</span> 配平截取整格，保证断言真的覆盖可见内容。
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

describe("V4UsageStatusBar", () => {
  it("零值分组常驻渲染，窄窗折叠只切 display", () => {
    // 所有格子始终在 DOM 里（窄窗折叠靠容器查询切 display，不删节点）；
    // 本轮无 turn 时是真实的 0 次，今日在无服务/未就绪时是未知 `—`，子智能体占位为 0，
    // 上下文格必须渲染剩余百分比。
    const html = renderBar();
    expect(html).toContain('data-usage-statusbar="true"');
    expect(html).toContain("14%");
    expect(cellTag(html, "usage-statusbar-turn")).toContain("0次");
    expect(cellTag(html, "usage-statusbar-subagent")).toContain(">0<");

    // 完全没有 usage 时会话格是真实的 0 轮，同样常驻渲染。
    const empty = renderBar({ currentUsage: null });
    expect(cellTag(empty, "usage-statusbar-session")).toContain("0轮");
  });

  it("六个分组 testid 全部存在", () => {
    const html = renderBar();
    for (const testId of GROUP_TEST_IDS) {
      expect(html).toContain(`data-testid="${testId}"`);
    }
  });

  it("速度格在空态显示 — 而不是 0 t/s", () => {
    const html = renderBar();
    const speed = cellTag(html, "usage-statusbar-speed");
    expect(speed).not.toContain("0 t/s");
    expect(speed).not.toContain(">0<");
    expect(html).toContain("—");
  });

  it("上下文为空时仍渲染上下文格，并带空态标记", () => {
    const html = renderBar({
      currentUsage: { ...usage, contextWindow: null },
    });
    const context = cellTag(html, "usage-statusbar-context");
    expect(context).toContain('data-usage-statusbar-empty="true"');
    expect(html).toContain("—");
  });

  it("今日未就绪（无服务）时显示 — 而不是 0，并带空态标记", () => {
    const html = renderBar();
    const today = cellTag(html, "usage-statusbar-today");
    expect(today).toContain("—");
    expect(today).not.toContain(">0<");
    expect(today).toContain('data-usage-statusbar-empty="true"');
  });

  it("有上下文时上下文格不带空态标记", () => {
    const html = renderBar();
    const context = cellTag(html, "usage-statusbar-context");
    expect(context).not.toContain("data-usage-statusbar-empty");
  });

  it("en-US 下量词为英文，不出现中文量词", () => {
    // 空态才同时出现两个量词：本轮 0 req + 会话 0 turns。
    const html = renderBar({ locale: "en-US", currentUsage: null });
    expect(html).toContain("0 req");
    expect(html).toContain("0 turns");
    expect(html).not.toContain("次");
    expect(html).not.toContain("轮");
  });

  it("本轮有数据时渲染真实速率与本轮用量", () => {
    const html = renderBar({
      turn: {
        kind: "turnHeader",
        turnId: "t1",
        state: "completedSuccess",
        startedAt: 0,
        outputTokens: 400,
        inputTokens: 1_000,
        modelDurationMs: 5_000,
        modelRequestCount: 2,
      } as never,
      streamRate: 120,
    });
    // 完成态优先真实速率（80 t/s），而不是流式估算的 120。
    expect(html).toContain("80 t/s");
    expect(html).not.toContain("120 t/s");
    expect(html).toContain("1,400 2次");
  });

  it("流式阶段展示估算速率", () => {
    const html = renderBar({ currentUsage: null, streamRate: 42.5 });
    expect(html).toContain("42.5 t/s");
  });

  it("无实时速率时速度格显示会话平均 tps", () => {
    sessionDetailState.detail = {
      sessionId: "s1",
      requests: 3,
      startedAt: 0,
      endedAt: 1_000,
      inputTokens: 10,
      outputTokens: 20,
      reasoningTokens: 0,
      cacheReadTokens: 0,
      cacheWriteTokens: 0,
      models: [],
      lastTurn: null,
      ratedOutputTokens: 10,
      genMs: 400,
      tps: 48.6,
    };
    try {
      const speed = cellTag(
        renderBar({ currentUsage: null, sessionId: "s1" }),
        "usage-statusbar-speed",
      );
      // 48.6 落在 40-70 档（speed-1）；没有实时速率时用 DB 的会话平均。
      expect(speed).toContain('<span class="text-speed-1 font-bold">48.6</span>');
      expect(speed).toContain('<span class="text-foreground-subtle font-normal"> t/s</span>');
      expect(speed).not.toContain('data-usage-statusbar-empty="true"');
    } finally {
      sessionDetailState.detail = null;
    }
  });

  it("分段着色：本轮主数值白色加粗，速度主数值按档位着色，单位/次要信息灰色", () => {
    const html = renderBar();
    const turn = cellTag(html, "usage-statusbar-turn");
    // 本轮无 turn 时是真实的「0 0次」：0 白色 700 加粗，0次 灰色常规。
    expect(turn).toContain('<span class="text-foreground font-bold">0</span>');
    expect(turn).toContain('<span class="text-foreground-subtle font-normal"> 0次</span>');

    // 48.6 落在 40-70 档（speed-1），单位仍走次要色。
    const speed = cellTag(renderBar({ currentUsage: null, streamRate: 48.6 }), "usage-statusbar-speed");
    expect(speed).toContain('<span class="text-speed-1 font-bold">48.6</span>');
    expect(speed).toContain('<span class="text-foreground-subtle font-normal"> t/s</span>');
  });
});
