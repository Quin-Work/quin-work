import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { SessionUsageState, TurnHeaderRow } from "@quin/shared/quin-protocol-v4";
import { describe, expect, it } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { V4UsageStatusBar } from "../src/v4/composer/usageStatusBar/V4UsageStatusBar.js";

const liveUsage = {
  contextWindow: { usedTokens: 860_000, maxTokens: 1_000_000, autoCompactThresholdTokens: 900_000 },
  cumulative: {
    inputTokens: 900_000,
    outputTokens: 194_000,
    cacheReadTokens: 800_000,
    cacheWriteTokens: 0,
  },
};

const liveTurn = {
  kind: "turnHeader",
  turnId: "t1",
  state: "completedSuccess",
  startedAt: 0,
  inputTokens: 1_000,
  outputTokens: 400,
  cacheReadTokens: 900,
  modelDurationMs: 5_000,
  modelRequestCount: 2,
} as never;

function renderBar({
  usage = liveUsage,
  turn = null,
  locale = "zh-CN",
}: {
  usage?: SessionUsageState | null;
  turn?: TurnHeaderRow | null;
  locale?: "zh-CN" | "en-US";
} = {}) {
  return renderToStaticMarkup(
    createElement(
      QuinIntlProvider,
      { initialLocale: locale },
      createElement(V4UsageStatusBar, { usage, turn, locale }),
    ),
  );
}

/**
 * 取出带指定 testid 的整格 HTML（开标签到对应闭合标签）。
 *
 * 只取开标签会让「not.toContain("0 t/s")」这类断言恒真，所以这里按 <span>/</span>
 * 配平截取整格；格子内不再嵌套其他 span 的假设也不成立（图标层就是 span）。
 */
function cell(html: string, testId: string): string {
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

describe("V4UsageStatusBar 布局与悬停", () => {
  it("所有格都有悬停面板（含空态与冷恢复）", () => {
    // 空会话：本轮、会话、上下文、速度、子代理都有可解释的空面板。
    const html = renderBar();
    for (const testId of [
      "usage-statusbar-speed",
      "usage-statusbar-turn",
      "usage-statusbar-session",
      "usage-statusbar-context",
      "usage-statusbar-subagent",
    ]) {
      expect(cell(html, testId)).toContain('data-slot="tooltip-trigger"');
    }

    // 本轮补齐请求数后仍保留触发器（数值换成真实值）。
    const withTurn = renderBar({ turn: liveTurn });
    expect(cell(withTurn, "usage-statusbar-turn")).toContain('data-slot="tooltip-trigger"');
    // 纯渲染单测没有 ServiceProvider，今日格拿不到数据源，仍是无面板的占位；
    // 真实应用里今日格走 useTodayUsage，同样常驻面板。
    expect(cell(withTurn, "usage-statusbar-today")).not.toContain('data-slot="tooltip-trigger"');

    // 无 usage 时工具格展示「无工具调用记录」，其余格照样保留空面板。
    const empty = renderBar({ usage: null });
    for (const testId of [
      "usage-statusbar-speed",
      "usage-statusbar-turn",
      "usage-statusbar-session",
      "usage-statusbar-context",
      "usage-statusbar-tool",
      "usage-statusbar-subagent",
    ]) {
      expect(cell(empty, testId)).toContain('data-slot="tooltip-trigger"');
    }
  });

  it("低优先级分组带容器查询折叠类，高优先级始终显示", () => {
    const html = renderBar();
    for (const testId of [
      "usage-statusbar-turn",
      "usage-statusbar-session",
      "usage-statusbar-tool",
      "usage-statusbar-today",
      "usage-statusbar-subagent",
    ]) {
      const group = cell(html, testId);
      expect(group).toContain("hidden");
      expect(group).toContain("@[520px]:inline-flex");
      expect(group).toContain('data-usage-statusbar-priority="low"');
    }
    for (const testId of ["usage-statusbar-speed", "usage-statusbar-context"]) {
      const group = cell(html, testId);
      expect(group).toContain("inline-flex");
      expect(group).not.toContain("@[520px]");
      expect(group).toContain('data-usage-statusbar-priority="high"');
    }
  });

  it("容器整行分布：justify-between、py-0.5，不再用 gap-3 挤在左侧", () => {
    const html = renderBar();
    expect(html).toContain("justify-between");
    expect(html).toContain("py-0.5");
    // 容器向左外扩 4px，为悬停底色的左半圆留出空间，同时保持与工具栏对齐。
    expect(html).toContain("-mx-1");
    expect(html).toContain("text-ui-caption");
    expect(html).toContain("text-foreground-subtle");
    expect(html).not.toContain("gap-3");
    // 分隔线是独立 flex 项：无 provider 时 7 格之间有 6 条。
    expect(html.match(/data-usage-statusbar-divider="true"/g)).toHaveLength(6);
    expect(html).toContain("bg-border/60");
  });

  it("容器声明 inline-size 容器查询，且不改变分组顺序", () => {
    const html = renderBar();
    expect(html).toContain("[container-type:inline-size]");
    const order = [
      "usage-statusbar-speed",
      "usage-statusbar-turn",
      "usage-statusbar-session",
      "usage-statusbar-context",
      "usage-statusbar-tool",
      "usage-statusbar-today",
      "usage-statusbar-subagent",
    ].map((testId) => html.indexOf(`data-testid="${testId}"`));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("格子根节点带统一悬停底色，且用负 margin 保持与工具栏对齐", () => {
    const html = renderBar();
    for (const testId of [
      "usage-statusbar-speed",
      "usage-statusbar-turn",
      "usage-statusbar-session",
      "usage-statusbar-context",
      "usage-statusbar-tool",
      "usage-statusbar-today",
      "usage-statusbar-subagent",
    ]) {
      const group = cell(html, testId);
      expect(group).toContain("hover:bg-hover");
      expect(group).toContain("hover:text-foreground");
      // 所有格的悬停底色统一为圆角矩形（参考图的高亮框）。
      expect(group).toContain("rounded-md");
      // 外扩由容器承担（-mx-1），格内只保留 px-1，否则圆角会被父级 overflow-hidden 裁平。
      expect(group).toContain("px-1");
      expect(group).not.toContain("-mx-1");
      expect(group).toContain("transition-colors");
      // 所有格统一最小高度，hover 底色高度与文字行高对齐。
      expect(group).toContain("min-h-5");
    }
    // 速度格只有一个单位（— / 48.6 t/s）时给最小宽度，避免 hover 块变成窄方块。
    expect(cell(html, "usage-statusbar-speed")).toContain("min-w-[64px]");
    for (const testId of [
      "usage-statusbar-turn",
      "usage-statusbar-session",
      "usage-statusbar-context",
      "usage-statusbar-tool",
      "usage-statusbar-today",
      "usage-statusbar-subagent",
    ]) {
      expect(cell(html, testId)).not.toContain("min-w-");
    }
    // 负 margin 补偿 px-1：整行仍以 justify-between 分布，分隔线数量不变。
    expect(html.match(/data-usage-statusbar-divider="true"/g)).toHaveLength(6);
  });

  it("aria-label 同时包含标签与可见数值", () => {
    const html = renderBar({ turn: liveTurn });
    expect(cell(html, "usage-statusbar-speed")).toContain('aria-label="速度: 80 t/s"');
    expect(cell(html, "usage-statusbar-context")).toContain('aria-label="上下文: 14%"');
    expect(cell(html, "usage-statusbar-today")).toContain('aria-label="今日: —"');
    expect(cell(renderBar({ locale: "en-US" }), "usage-statusbar-speed")).toContain(
      'aria-label="Speed: —"',
    );
  });
});
