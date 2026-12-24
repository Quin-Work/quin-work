// @vitest-environment jsdom

import { createElement } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import {
  TOOLTIP_DELAY_DURATION,
  TOOLTIP_SKIP_DELAY_DURATION,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip.js";
import { V4UsageStatusBar } from "../src/v4/composer/usageStatusBar/V4UsageStatusBar.js";

/**
 * 用量状态栏的会话明细 Hook 桩：本文件只验证 hover 延迟，不接真实服务。
 */
vi.mock("../src/v4/composer/usageStatusBar/useSessionUsageDetail.js", () => ({
  useSessionUsageDetail: () => null,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Tooltip 默认显示延迟", () => {
  it("默认延迟为 600ms 且不启用跳过延迟，避免连续扫过时逐个弹出", () => {
    expect(TOOLTIP_DELAY_DURATION).toBe(600);
    expect(TOOLTIP_SKIP_DELAY_DURATION).toBe(0);
  });

  it("hover 不会在 0ms 立即弹出，稳定停留达到延迟后才显示", () => {
    vi.useFakeTimers();
    render(
      createElement(
        TooltipProvider,
        null,
        createElement(
          Tooltip,
          null,
          createElement(
            TooltipTrigger,
            { asChild: true },
            createElement("button", { type: "button" }, "触发"),
          ),
          createElement(TooltipContent, null, "延迟提示"),
        ),
      ),
    );

    fireEvent.pointerMove(screen.getByRole("button", { name: "触发" }), {
      pointerType: "mouse",
    });

    // 鼠标刚经过时不应立刻出提示。
    expect(screen.queryByText("延迟提示")).toBeNull();

    // 未达到延迟前仍不显示。
    act(() => {
      vi.advanceTimersByTime(TOOLTIP_DELAY_DURATION - 1);
    });
    expect(screen.queryByText("延迟提示")).toBeNull();

    // 达到延迟后正常显示，悬停提示功能本身保留。
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByText("延迟提示", { selector: '[data-slot="tooltip-content"]' })).toBeTruthy();
  });

  it("用量状态栏格子循统一延迟，不再经过即弹出结构化面板", () => {
    vi.useFakeTimers();
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(V4UsageStatusBar, {
          usage: {
            contextWindow: { usedTokens: 860_000, maxTokens: 1_000_000, autoCompactThresholdTokens: 900_000 },
            cumulative: { inputTokens: 900_000, outputTokens: 194_000, cacheReadTokens: 800_000, cacheWriteTokens: 0 },
          },
          turn: null,
          locale: "zh-CN",
        }),
      ),
    );

    const turnCell = screen.getByTestId("usage-statusbar-turn");
    fireEvent.pointerMove(turnCell, { pointerType: "mouse" });

    // 格子自身是触发器；面板挂在 tooltip-content 上，刚经过时不应出现。
    expect(document.querySelector('[data-slot="tooltip-content"]')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(TOOLTIP_DELAY_DURATION - 1);
    });
    expect(document.querySelector('[data-slot="tooltip-content"]')).toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(document.querySelector('[data-slot="tooltip-content"]')).not.toBeNull();
  });
});
