import { describe, expect, it, vi } from "vitest";
import type { AppUsageSnapshot } from "@quin/shared";
import type { V4UsageSessionDetailResult } from "@quin/shared/quin-protocol-v4";
import type { IQuinAgentService } from "../src/agent-runtime/quinAgent.js";
import { createUsageStatsService } from "../src/usage-stats/usageStatsService.js";

function emptySnapshot(): AppUsageSnapshot {
  return {
    range: "7d",
    generatedAt: 1_900_000_000_000,
    timeZone: "UTC",
    source: "agent-db",
    summary: {
      totalTokens: 0,
      inputTokens: 0,
      outputTokens: 0,
      reasoningTokens: 0,
      cacheCreationTokens: 0,
      cacheReadTokens: 0,
      cacheHitRate: null,
      totalSessions: 0,
      totalTurns: 0,
      toolCallCount: 0,
      toolErrorRate: 0,
      modelErrorRate: 0,
      avgTimeToFirstTokenMs: null,
      avgTurnDurationMs: null,
      activeDays: 0,
      currentStreakDays: 0,
      longestSessionMs: 0,
      longestStreakDays: 0,
      peakDayTokens: 0,
      favoriteModel: null,
    },
    heatmap: { startDate: null, endDate: null, maxTokens: 0, weeks: [] },
    dailyModelUsage: [],
    models: [],
    tools: [],
    media: [],
  } as AppUsageSnapshot;
}

function createService(agent: {
  getSessionUsageDetail?: IQuinAgentService["getSessionUsageDetail"];
}) {
  return createUsageStatsService({
    quinAgentService: {
      getAppUsageStats: vi.fn(async () => emptySnapshot()),
      ...(agent.getSessionUsageDetail
        ? { getSessionUsageDetail: agent.getSessionUsageDetail }
        : {}),
    },
    credentialService: {
      load: async () => null,
      save: async () => {},
      delete: async () => {},
    },
  });
}

const detail: V4UsageSessionDetailResult = {
  sessionId: "sess-detail",
  requests: 2,
  turns: 1,
  toolCalls: 3,
  toolErrors: 1,
  subagents: 2,
  startedAt: 1_900_000_000_000,
  endedAt: 1_900_000_010_000,
  inputTokens: 100,
  outputTokens: 20,
  reasoningTokens: 0,
  cacheReadTokens: 80,
  cacheWriteTokens: 5,
  models: [{ modelId: "model-a", requests: 2, inputTokens: 100, outputTokens: 20, totalTokens: 120 }],
  lastTurn: {
    turnId: "turn-1",
    requests: 2,
    startedAt: 1_900_000_000_000,
    endedAt: 1_900_000_010_000,
    inputTokens: 100,
    outputTokens: 20,
    cacheReadTokens: 80,
    timeToFirstTokenMs: 400,
    ratedOutputTokens: 20,
    unratedOutputTokens: 0,
    genMs: 2000,
    tps: 10,
  },
};

describe("IUsageStatsService.getSessionUsageDetail", () => {
  it("透传 sessionId 与 workspace 路由字段", async () => {
    const getSessionUsageDetail = vi.fn(async () => detail);
    const service = createService({ getSessionUsageDetail });

    const result = await service.getSessionUsageDetail({
      sessionId: "sess-detail",
      workspacePath: "/workspace/app",
      workspaceIdentity: "ssh:wsl",
      remoteSessionId: "remote-1",
    });

    expect(result).toEqual(detail);
    expect(getSessionUsageDetail).toHaveBeenCalledWith({
      sessionId: "sess-detail",
      workspacePath: "/workspace/app",
      workspaceIdentity: "ssh:wsl",
      remoteSessionId: "remote-1",
    });
  });

  it("旧 CLI 返回未知方法（-32601）时降级为 null", async () => {
    const service = createService({
      getSessionUsageDetail: vi.fn(async () => {
        throw Object.assign(new Error("Method not found: v4/usage/sessionDetail"), { code: -32601 });
      }),
    });

    await expect(service.getSessionUsageDetail({ sessionId: "sess-detail" })).resolves.toBeNull();
  });

  it("未装配新入口时返回 null；其它传输错误继续上抛", async () => {
    await expect(
      createService({}).getSessionUsageDetail({ sessionId: "sess-detail" }),
    ).resolves.toBeNull();

    const service = createService({
      getSessionUsageDetail: vi.fn(async () => {
        throw new Error("transport closed");
      }),
    });
    await expect(service.getSessionUsageDetail({ sessionId: "sess-detail" })).rejects.toThrow(
      "transport closed",
    );
  });
});
