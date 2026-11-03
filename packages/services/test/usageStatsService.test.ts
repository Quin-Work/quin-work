import { describe, expect, it, vi } from "vitest";
import type { AppUsageSnapshot } from "@quin/shared";
import type { IQuinAgentService } from "../src/agent-runtime/quinAgent.js";
import { createUsageStatsService } from "../src/usage-stats/usageStatsService.js";

/**
 * `getAppUsageSnapshot` 是使用统计页唯一保留的数据链路：
 * 它必须**原样**把请求透传给 agent 账本（Quin Work Protocol），
 * 不自己读本地 session、也不因为存在套餐 key 就切到已下线的 monitor 接口。
 */

function createAppUsageSnapshot(): AppUsageSnapshot {
  return {
    range: "30d",
    generatedAt: 1_900_000_000_000,
    timeZone: "UTC",
    source: "agent-db",
    summary: {
      totalTokens: 104,
      inputTokens: 14,
      outputTokens: 5,
      reasoningTokens: 0,
      cacheCreationTokens: 5,
      cacheReadTokens: 80,
      cacheHitRate: 0.8,
      totalSessions: 1,
      totalTurns: 1,
      toolCallCount: 2,
      toolErrorRate: 0.5,
      modelErrorRate: 0.5,
      avgTimeToFirstTokenMs: 100,
      avgTurnDurationMs: 2000,
      activeDays: 2,
      currentStreakDays: 2,
      longestSessionMs: 2000,
      longestStreakDays: 2,
      peakDayTokens: 104,
      favoriteModel: { modelId: "model-a", totalTokens: 104, share: 1 },
    },
    heatmap: { startDate: null, endDate: null, maxTokens: 100, weeks: [] },
    dailyModelUsage: [],
    models: [],
    tools: [],
  } as AppUsageSnapshot;
}

function createCredentialService() {
  const values = new Map<string, string>();
  return {
    load: async (key: string) => values.get(key) ?? null,
    save: async (key: string, value: string) => {
      values.set(key, value);
    },
    delete: async (key: string) => {
      values.delete(key);
    },
  };
}

function createUsageStatsServiceForTest(params: {
  getAppUsageStats?: IQuinAgentService["getAppUsageStats"];
}) {
  return createUsageStatsService({
    quinAgentService: {
      getAppUsageStats: params.getAppUsageStats ?? vi.fn(async () => createAppUsageSnapshot()),
    },
    credentialService: createCredentialService(),
  });
}

describe("createUsageStatsService", () => {
  it("App Usage 经 Quin Work Protocol 读取 agent 数据库统计", async () => {
    const getAppUsageStats = vi.fn(async () => createAppUsageSnapshot());
    const service = createUsageStatsServiceForTest({ getAppUsageStats });

    const snapshot = await service.getAppUsageSnapshot({
      range: "30d",
      timeZone: "UTC",
    });

    expect(getAppUsageStats).toHaveBeenCalledWith({
      range: "30d",
      timeZone: "UTC",
    });
    expect(snapshot.source).toBe("agent-db");
    expect(snapshot.summary.totalSessions).toBe(1);
    expect(snapshot.summary.totalTokens).toBe(104);
  });

  it("App Usage 全量概览用 all range 透传到 agent 数据库统计", async () => {
    const getAppUsageStats = vi.fn(async () => ({
      ...createAppUsageSnapshot(),
      range: "all" as const,
    }));
    const service = createUsageStatsServiceForTest({ getAppUsageStats });

    const snapshot = await service.getAppUsageSnapshot({
      range: "all",
      timeZone: "Asia/Shanghai",
    });

    expect(getAppUsageStats).toHaveBeenCalledWith({
      range: "all",
      timeZone: "Asia/Shanghai",
    });
    expect(snapshot.range).toBe("all");
  });

  it("不传 timeZone 时把 undefined 原样交给 agent，由 host 侧回退系统时区", async () => {
    const getAppUsageStats = vi.fn(async () => createAppUsageSnapshot());
    const service = createUsageStatsServiceForTest({ getAppUsageStats });

    await service.getAppUsageSnapshot({ range: "7d" });

    expect(getAppUsageStats).toHaveBeenCalledWith({
      range: "7d",
      timeZone: undefined,
    });
  });
});
