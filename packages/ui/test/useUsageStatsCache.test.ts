// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AppUsageSnapshot } from "@quin/shared";
import { ServiceProvider } from "@/hooks/useServices.js";
import { useAppUsageStats } from "@/hooks/useUsageStats.js";

/**
 * App Usage 内存缓存（今日格与状态栏共用）的行为约束：
 * - TTL 内复用成功快照，避免重挂载反复拉统计；
 * - 过期后重新请求；
 * - `cacheTtlMs` 缺省（0）表示「不读也不写」，设置页每次打开都取新数据，
 *   也不该把自己的结果留给别的调用方。
 */

const CACHE_TTL_MS = 60_000;

/** 钩子只透传快照，字段细节与本测试无关。 */
function snapshot(): AppUsageSnapshot {
  return { dailyModelUsage: [] } as unknown as AppUsageSnapshot;
}

function makeService() {
  return { getAppUsageSnapshot: vi.fn(async () => snapshot()) };
}

type AppUsageService = ReturnType<typeof makeService>;

function wrapperFor(service: AppUsageService) {
  return ({ children }: { children: ReactNode }) =>
    createElement(ServiceProvider, { services: { usageStatsService: service } as never }, children);
}

async function mount(service: AppUsageService, options: { cacheTtlMs?: number } = {}) {
  const hook = renderHook(() => useAppUsageStats("7d", options), {
    wrapper: wrapperFor(service),
  });
  await act(async () => {});
  return hook;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useAppUsageStats 60s 缓存", () => {
  it("TTL 内第二次挂载复用缓存，不再触发 service", async () => {
    const service = makeService();
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000_000);

    const first = await mount(service, { cacheTtlMs: CACHE_TTL_MS });
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(1);
    first.unmount();

    now.mockReturnValue(1_000_000 + CACHE_TTL_MS - 1);
    const second = await mount(service, { cacheTtlMs: CACHE_TTL_MS });
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(1);
    // 缓存命中也要把快照交给调用方，而不是空态。
    expect(second.result.current.snapshot).not.toBeNull();
    expect(second.result.current.error).toBeNull();
  });

  it("缓存过期后再次挂载会重新请求", async () => {
    const service = makeService();
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000_000);

    const first = await mount(service, { cacheTtlMs: CACHE_TTL_MS });
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(1);
    first.unmount();

    // 恰好在 TTL 边界：按「< ttl」判定为过期。
    now.mockReturnValue(1_000_000 + CACHE_TTL_MS);
    await mount(service, { cacheTtlMs: CACHE_TTL_MS });
    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(2);
  });

  it("cacheTtlMs 缺省（0）时不读缓存：两次挂载各请求一次", async () => {
    const service = makeService();

    const first = await mount(service);
    first.unmount();
    await mount(service);

    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(2);
  });

  it("cacheTtlMs 缺省（0）时不写缓存：之后开启缓存仍会请求", async () => {
    const service = makeService();

    const first = await mount(service);
    first.unmount();
    // 若默认调用把快照写进缓存，这里会命中缓存而不请求。
    await mount(service, { cacheTtlMs: CACHE_TTL_MS });

    expect(service.getAppUsageSnapshot).toHaveBeenCalledTimes(2);
  });
});
