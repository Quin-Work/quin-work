import { describe, expect, it, vi } from "vitest";
import {
  USAGE_STATS_INVALIDATED_CHANNEL,
  type AppUsageSnapshot,
} from "@quin/shared";
import type { IUsageStatsService } from "../src/usage-stats/usageStats.js";
import type { AppUsageInvalidationWatcher } from "../src/usage-stats/appUsageInvalidationWatcher.js";
import { withAppUsageInvalidation } from "../src/usage-stats/appUsageInvalidationWatcher.js";

function snapshot(): AppUsageSnapshot {
  return { range: "7d", dailyModelUsage: [] } as unknown as AppUsageSnapshot;
}

describe("withAppUsageInvalidation 写库失效广播", () => {
  it("首次取数启动监听，写库回调经广播发出 usage-stats:invalidated", async () => {
    let onInvalidate: (() => void) | undefined;
    const watcher: AppUsageInvalidationWatcher = {
      start: vi.fn((callback: () => void) => {
        onInvalidate = callback;
        return true;
      }),
      dispose: vi.fn(),
    };
    const broadcast = { send: vi.fn(async () => {}) };
    const base = {
      getAppUsageSnapshot: vi.fn(async () => snapshot()),
    } as unknown as IUsageStatsService;
    const service = withAppUsageInvalidation(base, broadcast, watcher);

    await service.getAppUsageSnapshot({ range: "7d", timeZone: "Asia/Shanghai" });
    expect(base.getAppUsageSnapshot).toHaveBeenCalledWith({
      range: "7d",
      timeZone: "Asia/Shanghai",
    });
    expect(watcher.start).toHaveBeenCalledTimes(1);

    // 监听器触发 = agent 库刚写过；广播只带频道，具体数值仍由界面重新查询。
    onInvalidate?.();
    expect(broadcast.send).toHaveBeenCalledWith({
      channel: USAGE_STATS_INVALIDATED_CHANNEL,
      payload: {},
    });

    service.disposeAll();
    expect(watcher.dispose).toHaveBeenCalledTimes(1);
  });

  it("其余方法与原服务保持一致（装饰不丢方法）", async () => {
    const entitlement = vi.fn(async () => ({ authenticated: false }) as never);
    const base = {
      getAppUsageSnapshot: vi.fn(async () => snapshot()),
      getEntitlementSnapshot: entitlement,
    } as unknown as IUsageStatsService;
    const service = withAppUsageInvalidation(
      base,
      { send: vi.fn(async () => {}) },
      { start: vi.fn(() => true), dispose: vi.fn() },
    );

    await service.getEntitlementSnapshot();
    expect(entitlement).toHaveBeenCalledTimes(1);
  });
});
