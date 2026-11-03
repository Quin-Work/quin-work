// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { act, cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { AppUsageDailyModelUsage, AppUsageSnapshot } from "@quin/shared";
import { USAGE_STATS_INVALIDATED_CHANNEL } from "@quin/shared";
import { ServiceProvider } from "@/hooks/useServices.js";
import { QuinIntlProvider } from "@/i18n/IntlProvider.js";
import {
  resolveLocalDateKey,
  sumTodayTokens,
  sumTodayUsage,
} from "@/v4/composer/usageStatusBar/computeToday.js";
import { useTodayUsage } from "@/v4/composer/usageStatusBar/useTodayUsage.js";
import { V4UsageStatusBar } from "@/v4/composer/usageStatusBar/V4UsageStatusBar.js";

// 固定用东八区做时区断言：测试机时区不影响结果。
const LOCAL_TZ = "Asia/Shanghai";

function daily(date: string, tokens: number[]): AppUsageDailyModelUsage {
  return {
    date,
    models: tokens.map((totalTokens, index) => ({ modelId: `model-${index}`, totalTokens })),
  };
}

/** 钩子只读 dailyModelUsage；其余字段与本组测试无关，用宽松快照占位。 */
function snapshotWith(rows: AppUsageDailyModelUsage[]): AppUsageSnapshot {
  return { dailyModelUsage: rows } as unknown as AppUsageSnapshot;
}

/** 与钩子取时区的口径一致：默认格式化即浏览器本地时区。 */
function localDateKey(now: Date | number): string {
  const date = typeof now === "number" ? new Date(now) : now;
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function makeService(impl: () => Promise<AppUsageSnapshot>) {
  return { getAppUsageSnapshot: vi.fn(impl) };
}

type TodayUsageService = ReturnType<typeof makeService>;

type BroadcastMessage = { channel: string; payload: unknown };

/** 最小广播服务：只实现 onMessage 的订阅/退订，测试里用 fire 模拟宿主推送。 */
function makeBroadcast() {
  const listeners = new Set<(message: BroadcastMessage) => void>();
  return {
    send: vi.fn(async () => {}),
    onMessage: vi.fn((listener: (message: BroadcastMessage) => void) => {
      listeners.add(listener);
      return { dispose: () => listeners.delete(listener) };
    }),
    fire(channel: string) {
      for (const listener of listeners) listener({ channel, payload: {} });
    },
    get listenerCount() {
      return listeners.size;
    },
  };
}

function wrapperFor(service: TodayUsageService, broadcast?: ReturnType<typeof makeBroadcast>) {
  const services = broadcast
    ? { usageStatsService: service, broadcastService: broadcast }
    : { usageStatsService: service };
  return ({ children }: { children: ReactNode }) =>
    createElement(ServiceProvider, { services: services as never }, children);
}

beforeAll(() => {
  // 失败分支会走 logger.warn，测试里关掉日志避免噪音。
  vi.stubGlobal("__QUIN_RENDERER_DISABLE_LOGGING__", true);
});

afterAll(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("sumTodayTokens 今日用量合计", () => {
  it("有今日与昨日两行时只累加今日", () => {
    const rows = [daily("2026-10-30", [100, 20]), daily("2026-10-29", [999])];
    // 上海 2026-10-30 10:00
    const now = new Date("2026-10-30T02:00:00Z");

    expect(sumTodayTokens(rows, { timeZone: LOCAL_TZ, now })).toBe(120);
  });

  it("没有今日行时返回 0", () => {
    const rows = [daily("2026-10-29", [999]), daily("2026-10-28", [1])];
    const now = new Date("2026-10-30T02:00:00Z");

    expect(sumTodayTokens(rows, { timeZone: LOCAL_TZ, now })).toBe(0);
  });

  it("时区边界按本地日期命中，而不是 UTC 日期", () => {
    // UTC 仍是 10-29，但上海已经是 10-30 凌晨 01:30。
    const now = new Date("2026-10-29T17:30:00Z");
    expect(resolveLocalDateKey(now, LOCAL_TZ)).toBe("2026-10-30");

    const rows = [daily("2026-10-30", [42]), daily("2026-10-29", [7])];
    expect(sumTodayTokens(rows, { timeZone: LOCAL_TZ, now })).toBe(42);
  });

  it("忽略非有限值与负数 token，不把脏数据算进今日", () => {
    const rows = [
      {
        date: "2026-10-30",
        models: [
          { modelId: "a", totalTokens: 10 },
          { modelId: "b", totalTokens: Number.NaN },
          { modelId: "c", totalTokens: -5 },
          { modelId: "d", totalTokens: 2.5 },
        ],
      },
    ];

    expect(
      sumTodayTokens(rows, { timeZone: LOCAL_TZ, now: new Date("2026-10-30T02:00:00Z") }),
    ).toBe(12.5);
  });
});

describe("sumTodayUsage 今日分项合计", () => {
  const now = new Date("2026-10-30T02:00:00Z");

  it("当天模型项带 input/output/requestCount 时按字段汇总", () => {
    const rows = [
      {
        date: "2026-10-30",
        models: [
          { modelId: "a", totalTokens: 600, inputTokens: 500, outputTokens: 100, requestCount: 2 },
          { modelId: "b", totalTokens: 400, inputTokens: 300, outputTokens: 100, requestCount: 1 },
        ],
      },
      {
        date: "2026-10-29",
        models: [
          { modelId: "c", totalTokens: 9_999, inputTokens: 9_000, outputTokens: 999, requestCount: 9 },
        ],
      },
    ] as AppUsageDailyModelUsage[];

    expect(sumTodayUsage(rows, { timeZone: LOCAL_TZ, now })).toEqual({
      totalTokens: 1_000,
      inputTokens: 800,
      outputTokens: 200,
      requestCount: 3,
    });
  });

  it("协议未提供分项时保持 undefined，不补 0", () => {
    const rows = [daily("2026-10-30", [100, 20])];

    expect(sumTodayUsage(rows, { timeZone: LOCAL_TZ, now })).toEqual({
      totalTokens: 120,
      inputTokens: undefined,
      outputTokens: undefined,
      requestCount: undefined,
    });
  });
});

describe("useTodayUsage 取数与刷新", () => {
  it("按 7d 范围取数；refreshKey 变化触发刷新但仍受 60s 缓存约束", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const service = makeService(async () =>
      snapshotWith([daily(localDateKey(Date.now()), [42])]),
    );
    const hook = renderHook(({ key }: { key: number }) => useTodayUsage("zh-CN", key), {
      wrapper: wrapperFor(service),
      initialProps: { key: 1 },
    });
    await act(async () => {});

    // 只取最近 7 天，不再让 agent 做全历史聚合。
    expect(service.getAppUsageSnapshot).toHaveBeenCalledWith(
      expect.objectContaining({ range: "7d" }),
    );
    expect(hook.result.current).toMatchObject({ text: "42", ready: true, stale: false });
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(1);

    // TTL 内换 key：触发 refresh，但命中缓存，不打服务。
    now.mockReturnValue(1_000_000 + 1_000);
    hook.rerender({ key: 2 });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(1);

    // 缓存过期后再换 key：真正重取并换成新值。
    service.getAppUsageSnapshot.mockImplementation(async () =>
      snapshotWith([daily(localDateKey(Date.now()), [100])]),
    );
    now.mockReturnValue(1_000_000 + 61_000);
    hook.rerender({ key: 3 });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(2);
    expect(hook.result.current.text).toBe("100");
  });

  it("收到宿主失效广播时绕过 60s 缓存重取；重复通知按 1.5s 合并", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const service = makeService(async () =>
      snapshotWith([daily(localDateKey(Date.now()), [42])]),
    );
    const broadcast = makeBroadcast();
    const hook = renderHook(() => useTodayUsage("zh-CN", 1), {
      wrapper: wrapperFor(service, broadcast),
    });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(1);
    expect(hook.result.current.text).toBe("42");

    // 仍在 60s TTL 内，但写库通知必须绕过缓存拿到新值。
    service.getAppUsageSnapshot.mockImplementation(async () =>
      snapshotWith([daily(localDateKey(Date.now()), [100])]),
    );
    await act(async () => {
      broadcast.fire(USAGE_STATS_INVALIDATED_CHANNEL);
    });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(2);
    expect(hook.result.current.text).toBe("100");

    // 多窗口各发一条：1.5s 内的重复通知不再触发请求。
    await act(async () => {
      broadcast.fire(USAGE_STATS_INVALIDATED_CHANNEL);
    });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(2);

    // 其他频道不触发。
    now.mockReturnValue(1_000_000 + 2_000);
    await act(async () => {
      broadcast.fire("state:other");
    });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(2);
  });

  it("页面不可见时收到通知不取数，恢复可见后补取一次", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const service = makeService(async () =>
      snapshotWith([daily(localDateKey(Date.now()), [42])]),
    );
    const broadcast = makeBroadcast();
    renderHook(() => useTodayUsage("zh-CN", 1), { wrapper: wrapperFor(service, broadcast) });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(1);

    const visibility = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden");
    await act(async () => {
      broadcast.fire(USAGE_STATS_INVALIDATED_CHANNEL);
    });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(1);

    visibility.mockReturnValue("visible");
    vi.spyOn(Date, "now").mockReturnValue(1_000_000 + 2_000);
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(2);
  });

  it("分项缺失时 hook 返回 —，不把未知伪装成 0", async () => {    vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const service = makeService(async () =>
      snapshotWith([daily(localDateKey(Date.now()), [42])]),
    );
    const hook = renderHook(() => useTodayUsage("zh-CN", 1), { wrapper: wrapperFor(service) });
    await act(async () => {});

    expect(hook.result.current).toMatchObject({
      text: "42",
      inputText: "—",
      outputText: "—",
      requestsText: "—",
      ready: true,
    });
  });

  it("当天数据带分项时 hook 返回对应的输入/输出/请求文案", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const service = makeService(async () =>
      snapshotWith([
        {
          date: localDateKey(Date.now()),
          models: [
            { modelId: "a", totalTokens: 120, inputTokens: 100, outputTokens: 20, requestCount: 2 },
          ],
        } as unknown as AppUsageDailyModelUsage,
      ]),
    );
    const hook = renderHook(() => useTodayUsage("zh-CN", 1), { wrapper: wrapperFor(service) });
    await act(async () => {});

    expect(hook.result.current).toMatchObject({
      text: "120",
      inputText: "100",
      outputText: "20",
      requestsText: "2",
    });
  });

  it("常驻跨午夜：到本地 00:00 绕过缓存重取并显示新一天", async () => {
    vi.useFakeTimers();
    const start = new Date(2026, 10, 1, 23, 59, 30); // 本地 11-01 23:59:30
    vi.setSystemTime(start);
    const yesterday = localDateKey(start);
    const today = localDateKey(start.getTime() + 30_000);
    const service = makeService(async () =>
      snapshotWith([daily(yesterday, [42]), daily(today, [100])]),
    );
    const hook = renderHook(() => useTodayUsage("zh-CN", 7), { wrapper: wrapperFor(service) });
    await act(async () => {});
    expect(hook.result.current.text).toBe("42");
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(1);

    // 推进到 00:00：定时器应主动重取，而不是让缓存里的昨日快照继续冒充今日。
    await act(async () => {
      vi.advanceTimersByTime(30_000);
    });
    await act(async () => {});
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(2);
    expect(hook.result.current.text).toBe("100");
  });

  it("请求失败时保留上次值并标记 stale，不清零", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const service = makeService(async () =>
      snapshotWith([daily(localDateKey(Date.now()), [42])]),
    );
    const hook = renderHook(({ key }: { key: number }) => useTodayUsage("zh-CN", key), {
      wrapper: wrapperFor(service),
      initialProps: { key: 1 },
    });
    await act(async () => {});
    expect(hook.result.current).toMatchObject({ text: "42", ready: true, stale: false });

    service.getAppUsageSnapshot.mockRejectedValueOnce(new Error("network down"));
    now.mockReturnValue(1_000_000 + 61_000);
    hook.rerender({ key: 2 });
    await act(async () => {});

    expect(hook.result.current).toMatchObject({ text: "42", ready: true, stale: true });
  });

  it("首次请求就失败时回落 0，但仍标记 stale", async () => {
    const service = makeService(async () => {
      throw new Error("boom");
    });
    const hook = renderHook(() => useTodayUsage("zh-CN", 1), { wrapper: wrapperFor(service) });
    await act(async () => {});

    expect(hook.result.current).toMatchObject({ text: "0", ready: false, stale: true });
  });
});

describe("状态栏今日格的未知 / 就绪呈现", () => {
  function renderBar(service?: TodayUsageService) {
    const bar = createElement(V4UsageStatusBar, { usage: null, turn: null, locale: "zh-CN" });
    const content = service
      ? createElement(
          ServiceProvider,
          { services: { usageStatsService: service } as never },
          bar,
        )
      : bar;
    return render(createElement(QuinIntlProvider, { initialLocale: "zh-CN" }, content));
  }

  it("未就绪且无旧值：显示 — 并带空态标记，不冒充 0", () => {
    renderBar();
    const cell = screen.getByTestId("usage-statusbar-today");
    expect(cell.textContent).toContain("—");
    expect(cell.textContent).not.toContain("0");
    expect(cell.getAttribute("data-usage-statusbar-empty")).toBe("true");
  });

  it("取数就绪后显示真实合计，且去掉空态标记", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    const service = makeService(async () =>
      snapshotWith([daily(localDateKey(Date.now()), [42])]),
    );
    renderBar(service);

    await waitFor(() => {
      const cell = screen.getByTestId("usage-statusbar-today");
      expect(cell.textContent).toContain("42");
      expect(cell.getAttribute("data-usage-statusbar-empty")).toBeNull();
    });
  });
});
