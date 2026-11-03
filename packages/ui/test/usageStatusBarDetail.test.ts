// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import type { AppUsageSnapshot } from "@quin/shared";
import type { V4UsageSessionDetailResult } from "@quin/shared/quin-protocol-v4";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import { ServiceProvider } from "@/hooks/useServices.js";
import { V4UsageStatusBar } from "../src/v4/composer/usageStatusBar/V4UsageStatusBar.js";
import { UsageStatusDetail } from "../src/v4/composer/usageStatusBar/UsageStatusDetail.js";
import { useSessionUsageDetail } from "../src/v4/composer/usageStatusBar/useSessionUsageDetail.js";

beforeAll(() => {
  // Radix Tooltip 的浮层定位依赖这些浏览器 API，jsdom 里需要兜底。
  vi.stubGlobal(
    "ResizeObserver",
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("PointerEvent", MouseEvent);
  Object.defineProperties(HTMLElement.prototype, {
    hasPointerCapture: { configurable: true, value: () => false },
    releasePointerCapture: { configurable: true, value: () => undefined },
    setPointerCapture: { configurable: true, value: () => undefined },
  });
});

afterEach(() => {
  cleanup();
});

describe("UsageStatusDetail", () => {
  it("渲染标题、键值行与底部说明，并按插件规格左对齐", () => {
    const { container } = render(
      createElement(UsageStatusDetail, {
        title: "本轮 · 2 次请求",
        rows: [
          { label: "输入", value: "1,000" },
          { label: "输出", value: "400" },
        ],
        note: "速度 = Σ有效输出 ÷ Σ有效段生成时长，段间工具等待不计。",
      }),
    );

    const title = screen.getByText("本轮 · 2 次请求");
    expect(title.className).toContain("text-ui-base");
    expect(title.className).toContain("font-semibold");
    expect(screen.getByText("输入")).toBeTruthy();
    expect(screen.getByText("1,000")).toBeTruthy();
    expect(screen.getByText(/速度 = Σ有效输出/)).toBeTruthy();

    const dl = container.querySelector("dl");
    expect(dl?.className).toContain("grid-cols-[auto_1fr]");
    expect(dl?.className).toContain("gap-x-6");
    expect(dl?.className).toContain("gap-y-1");
    expect(dl?.className).toContain("text-ui-caption");
    expect(dl?.className).toContain("leading-relaxed");
    // 数值列与标签列都靠左，不再右对齐。
    for (const dd of container.querySelectorAll("dd")) {
      expect(dd.className).toContain("text-start");
      expect(dd.className).not.toContain("text-end");
    }
  });

  it("标题分段与行内分段着色：工具错误数单独染红", () => {
    const { container } = render(
      createElement(UsageStatusDetail, {
        title: "工具调用 · 共 2 次 · 错误 1",
        titleParts: [
          { text: "工具调用 · 共 2 次" },
          { text: " · 错误 1", tone: "danger" },
        ],
        rows: [
          {
            label: "Bash",
            value: "1 次  1.0s · 错误 1",
            valueParts: [
              { text: "1 次" },
              { text: "  1.0s" },
              { text: " · 错误 1", tone: "danger" },
            ],
          },
          { label: "Read", value: "1 次  0.0s" },
        ],
      }),
    );

    const titleSpans = container.querySelector("div")?.querySelectorAll("span");
    expect(titleSpans?.[1]?.textContent).toBe(" · 错误 1");
    expect(titleSpans?.[1]?.className).toContain("text-destructive");
    // Bash 行最后一个分段是红色错误段。
    const bashRow = screen.getByText("Bash").parentElement;
    const errorSpan = Array.from(bashRow?.querySelectorAll("span") ?? []).find((span) =>
      span.textContent?.includes("错误"),
    );
    expect(errorSpan?.className).toContain("text-destructive");
    expect(screen.getByText("Read")).toBeTruthy();
  });

  it("noteParts 逐段渲染：红/蓝/绿各自带对应 class，余额行也按 tone 着色", () => {
    const { container } = render(
      createElement(UsageStatusDetail, {
        title: "额度",
        rows: [{ label: "余额", value: "¥8.00", tone: "danger" }],
        noteParts: [
          { text: "档位：" },
          { text: "红", tone: "danger" },
          { text: " 蓝", tone: "info" },
          { text: " 绿", tone: "success" },
        ],
      }),
    );

    const parts = container.querySelectorAll("p span");
    expect(parts).toHaveLength(4);
    // 无 tone 的前缀段不带分档色。
    expect(parts[0]?.className).toBe("");
    expect(parts[1]?.className).toContain("text-destructive");
    expect(parts[2]?.className).toContain("text-sky-500");
    expect(parts[3]?.className).toContain("text-success");
    // 说明区拿到全部段落文本。
    expect(container.querySelector("p")?.textContent).toBe("档位：红 蓝 绿");
    // 余额行与状态栏格子同色。
    expect(container.querySelector("dd")?.className).toContain("text-destructive");
  });

  it("scaleParts 渲染在说明之上：十档各自带对应颜色", () => {
    const { container } = render(
      createElement(UsageStatusDetail, {
        title: "速度 · 最近一次请求",
        rows: [{ label: "最近", value: "80 t/s" }],
        scaleParts: [
          { text: "速度档位：" },
          { text: "<40", tone: "danger" },
          { text: " · 40-70", tone: "warning" },
          { text: " · 70-150", tone: "success" },
          { text: " · 150-200", tone: "teal" },
          { text: " · 200-300", tone: "info" },
          { text: " · 300-500", tone: "violet-400" },
          { text: " · 500-800", tone: "violet-500" },
          { text: " · 800-1000", tone: "violet-600" },
          { text: " · 1000-2000", tone: "violet-700" },
          { text: " · ✦≥2000", tone: "fuchsia" },
        ],
        note: "完成态取真实生成时长。",
      }),
    );

    const paragraphs = container.querySelectorAll("p");
    // 第一段是分档对照，第二段才是底部说明。
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]?.textContent).toBe(
      "速度档位：<40 · 40-70 · 70-150 · 150-200 · 200-300 · 300-500 · 500-800 · 800-1000 · 1000-2000 · ✦≥2000",
    );
    expect(paragraphs[0]?.querySelectorAll("span")).toHaveLength(11);
    const classes = Array.from(paragraphs[0]?.querySelectorAll("span") ?? []).map(
      (span) => span.className,
    );
    expect(classes).toEqual([
      "",
      "text-destructive font-semibold",
      "text-warning font-semibold",
      "text-success font-semibold",
      "text-teal-400 font-semibold",
      "text-sky-500 font-semibold",
      "text-violet-400 font-semibold",
      "text-violet-500 font-semibold",
      "text-violet-600 font-semibold",
      "text-violet-700 font-semibold",
      "text-fuchsia-500 font-semibold",
    ]);
    expect(paragraphs[1]?.textContent).toBe("完成态取真实生成时长。");
  });

  it("noteParts 优先于 note 字符串", () => {
    const { container } = render(
      createElement(UsageStatusDetail, {
        title: "额度",
        rows: [{ label: "余额", value: "¥8.00" }],
        note: "旧说明",
        noteParts: [{ text: "新说明" }],
      }),
    );
    expect(container.querySelector("p")?.textContent).toBe("新说明");
    expect(screen.queryByText("旧说明")).toBeNull();
  });

  it("不含说明时不渲染说明区", () => {
    const { container } = render(
      createElement(UsageStatusDetail, {
        title: "工具调用 · 共 0 次",
        rows: [{ label: "调用", value: "3" }],
      }),
    );
    expect(container.querySelector("p")).toBeNull();
  });

  it("emptyText 有值时只渲染该行，替代键值表", () => {
    const { container } = render(
      createElement(UsageStatusDetail, {
        title: "工具调用 · 共 0 次",
        rows: [{ label: "调用", value: "0" }],
        emptyText: "无工具调用记录",
      }),
    );
    expect(screen.getByText("无工具调用记录")).toBeTruthy();
    // rows 不再渲染：没有 dl，也没有「调用」行。
    expect(container.querySelector("dl")).toBeNull();
    expect(screen.queryByText("调用")).toBeNull();
  });
});

describe("状态栏悬停面板", () => {
  const usage = {
    contextWindow: null,
    cumulative: {
      inputTokens: 900_000,
      outputTokens: 194_000,
      cacheReadTokens: 800_000,
      cacheWriteTokens: 0,
    },
  };

  it("聚焦会话格后出现结构化面板（标题 / 键值行 / 时间范围）", async () => {
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(V4UsageStatusBar, { usage, turn: null, locale: "zh-CN" }),
      ),
    );

    fireEvent.focus(screen.getByTestId("usage-statusbar-session"));

    // Radix 会同时渲染可见面板与 aria-describedby 的隐藏副本，故用 getAllByText。
    await waitFor(() =>
      expect(screen.getAllByText("会话累计 · 全部请求").length).toBeGreaterThan(0),
    );
    for (const text of ["总和", "规模", "109.4万", "时间范围：— — —"]) {
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
    // 协议没有会话级请求数：规模行是「无轮次 · —」或「N轮 · —」。
    expect(screen.getAllByText(/· —$/).length).toBeGreaterThan(0);
  });

  it("今日面板固定三行：输入 / 输出 / 请求", async () => {
    const today = new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const service = {
      getAppUsageSnapshot: vi.fn(async () => {
        return {
          dailyModelUsage: [
            {
              date: today,
              models: [
                {
                  modelId: "a",
                  totalTokens: 120,
                  inputTokens: 100,
                  outputTokens: 20,
                  requestCount: 2,
                },
              ],
            },
          ],
        } as unknown as AppUsageSnapshot;
      }),
    };
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(
          ServiceProvider,
          { services: { usageStatsService: service } as never },
          createElement(V4UsageStatusBar, { usage: null, turn: null, locale: "zh-CN" }),
        ),
      ),
    );

    // 等今日格拿到数据（不再是 —）后再展开面板。
    await waitFor(() => expect(screen.getByTestId("usage-statusbar-today").textContent).toContain("120"));
    fireEvent.focus(screen.getByTestId("usage-statusbar-today"));

    await waitFor(() =>
      expect(screen.getAllByText("今日合计 · 今天所有会话").length).toBeGreaterThan(0),
    );
    for (const [label, value] of [
      ["输入", "100"],
      ["输出", "20"],
      ["请求", "2"],
    ]) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
      expect(screen.getAllByText(value).length).toBeGreaterThan(0);
    }
  });

  it("会话格面板接线单会话明细：规模 / 时间范围 / 按模型", async () => {
    const service = { getSessionUsageDetail: vi.fn(async () => sessionDetailResult) };
    const usageWithTurns = {
      contextWindow: null,
      cumulative: {
        inputTokens: 900_000,
        outputTokens: 194_000,
        cacheReadTokens: 800_000,
        cacheWriteTokens: 0,
        turnCount: 3,
      },
    };
    render(
      createElement(
        QuinIntlProvider,
        { initialLocale: "zh-CN" },
        createElement(
          ServiceProvider,
          { services: { usageStatsService: service } as never },
          createElement(V4UsageStatusBar, {
            usage: usageWithTurns,
            turn: null,
            locale: "zh-CN",
            sessionId: "session-1",
          }),
        ),
      ),
    );

    await waitFor(() => expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(1));
    fireEvent.focus(screen.getByTestId("usage-statusbar-session"));

    await waitFor(() => expect(screen.getAllByText("按模型").length).toBeGreaterThan(0));
    for (const text of [
      "规模",
      "3轮 · 5次",
      "时间范围：2026-10-30 10:05 - 2026-10-30 12:34",
      "claude-sonnet-5",
      "109.4万 · 5次",
    ]) {
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
  });
});

// 单会话明细的取数语义：挂载一次、refreshKey 重取、TTL 缓存、旧 CLI 降级、失败保留。
const sessionDetailResult: NonNullable<V4UsageSessionDetailResult> = {
  sessionId: "session-1",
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
      requests: 5,
      inputTokens: 900_000,
      outputTokens: 194_000,
      totalTokens: 1_094_000,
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
};

function makeSessionDetailService(impl: () => Promise<V4UsageSessionDetailResult>) {
  return { getSessionUsageDetail: vi.fn(impl) };
}

type SessionDetailService = ReturnType<typeof makeSessionDetailService>;

function sessionWrapper(service: SessionDetailService) {
  return ({ children }: { children: ReactNode }) =>
    createElement(ServiceProvider, { services: { usageStatsService: service } as never }, children);
}

describe("useSessionUsageDetail", () => {
  it("挂载取一次，相同参数重渲染不重复请求", async () => {
    const service = makeSessionDetailService(async () => sessionDetailResult);
    const hook = renderHook(
      ({ key }: { key: number }) => useSessionUsageDetail({ sessionId: "session-1", refreshKey: key }),
      { wrapper: sessionWrapper(service), initialProps: { key: 1 } },
    );
    await act(async () => {});

    expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(1);
    expect(hook.result.current?.sessionId).toBe("session-1");

    hook.rerender({ key: 1 });
    await act(async () => {});
    expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(1);
  });

  it("refreshKey 变化时绕过缓存重取", async () => {
    const service = makeSessionDetailService(async () => sessionDetailResult);
    const hook = renderHook(
      ({ key }: { key: number }) => useSessionUsageDetail({ sessionId: "session-1", refreshKey: key }),
      { wrapper: sessionWrapper(service), initialProps: { key: 1 } },
    );
    await act(async () => {});
    expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(1);

    hook.rerender({ key: 2 });
    await act(async () => {});
    expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(2);
  });

  it("60s 内重挂载命中缓存，不再打查询", async () => {
    const service = makeSessionDetailService(async () => sessionDetailResult);
    const first = renderHook(() => useSessionUsageDetail({ sessionId: "session-1", refreshKey: 1 }), {
      wrapper: sessionWrapper(service),
    });
    await act(async () => {});
    expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(1);
    first.unmount();

    const second = renderHook(
      () => useSessionUsageDetail({ sessionId: "session-1", refreshKey: 1 }),
      { wrapper: sessionWrapper(service) },
    );
    await act(async () => {});
    expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(1);
    expect(second.result.current?.sessionId).toBe("session-1");
  });

  it("旧 CLI 返回 null 时同样返回 null，不抛错", async () => {
    const service = makeSessionDetailService(async () => null);
    const hook = renderHook(() => useSessionUsageDetail({ sessionId: "session-1", refreshKey: 1 }), {
      wrapper: sessionWrapper(service),
    });
    await act(async () => {});

    expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(1);
    expect(hook.result.current).toBeNull();
  });

  it("失败时保留上次成功值，不清空", async () => {
    const service = makeSessionDetailService(async () => sessionDetailResult);
    const hook = renderHook(
      ({ key }: { key: number }) => useSessionUsageDetail({ sessionId: "session-1", refreshKey: key }),
      { wrapper: sessionWrapper(service), initialProps: { key: 1 } },
    );
    await act(async () => {});
    expect(hook.result.current?.requests).toBe(5);

    service.getSessionUsageDetail.mockRejectedValueOnce(new Error("network down"));
    hook.rerender({ key: 2 });
    await act(async () => {});

    expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(2);
    expect(hook.result.current?.requests).toBe(5);
  });

  it("sessionId 为 null 时不查询", async () => {
    const service = makeSessionDetailService(async () => sessionDetailResult);
    const hook = renderHook(() => useSessionUsageDetail({ sessionId: null, refreshKey: 1 }), {
      wrapper: sessionWrapper(service),
    });
    await act(async () => {});

    expect(service.getSessionUsageDetail).not.toHaveBeenCalled();
    expect(hook.result.current).toBeNull();
  });

  it("切换会话后返回新会话的值", async () => {
    const service = makeSessionDetailService(async () => sessionDetailResult);
    const hook = renderHook(
      ({ sessionId }: { sessionId: string }) => useSessionUsageDetail({ sessionId, refreshKey: 1 }),
      { wrapper: sessionWrapper(service), initialProps: { sessionId: "session-1" } },
    );
    await act(async () => {});
    expect(hook.result.current?.sessionId).toBe("session-1");

    service.getSessionUsageDetail.mockImplementationOnce(async () => ({
      ...sessionDetailResult,
      sessionId: "session-2",
      requests: 2,
    }));
    hook.rerender({ sessionId: "session-2" });
    await act(async () => {});

    expect(service.getSessionUsageDetail).toHaveBeenCalledTimes(2);
    expect(hook.result.current).toMatchObject({ sessionId: "session-2", requests: 2 });
  });
});
