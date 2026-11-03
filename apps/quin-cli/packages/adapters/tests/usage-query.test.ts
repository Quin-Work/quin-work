import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  createProjectId,
  createSessionId,
  createToolCallId,
  createTraceId,
  createTurnId,
} from "@quin/contracts";
import { QUIN_USAGE_RETENTION_DAYS_ENV_KEY } from "@quin/shared";
import { createSqliteSessionStore } from "../src/storage/index.js";
import { resolveUsageRetentionDays } from "../src/storage/session-store/repositories/usage.js";

const DAY = 24 * 60 * 60 * 1000;

describe("queryAppUsage", () => {
  it("aggregates tokens, tools, and per-day buckets within range", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-usage-query-"));
    const dbPath = join(tempRoot, "session.sqlite");
    const store = createSqliteSessionStore({ dbPath });
    const sessionID = createSessionId("uq");
    const turnID = createTurnId("uq-turn");
    const now = 1_900_000_000_000; // 固定基准，避免依赖 Date.now()
    try {
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("uq"),
        slug: "uq",
        directory: tempRoot,
        title: "uq",
        version: "0.1.0",
      });
      await store.recordModelUsage({
        id: "m1",
        logicalRequestId: "r1",
        sessionID,
        turnID,
        traceID: createTraceId(),
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now - 1 * DAY,
        timeToFirstTokenMs: 100,
        inputTokens: 95,
        outputTokens: 5,
        cacheReadInputTokens: 80,
        cacheCreationInputTokens: 5,
        computedTotalTokens: 100,
      });
      await store.recordModelUsage({
        id: "m2",
        logicalRequestId: "r2",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "error",
        startedAt: now - 2 * DAY,
        inputTokens: 4,
        outputTokens: 0,
        computedTotalTokens: 4,
      });
      await store.upsertTurnUsage({
        sessionID,
        turnID,
        status: "completed",
        startedAt: now - 1 * DAY,
        durationMs: 2000,
        computedTotalTokens: 100,
      });
      await store.upsertToolUsage({
        id: "t1",
        sessionID,
        turnID,
        toolCallID: createToolCallId("c1"),
        toolName: "Read",
        status: "completed",
        startedAt: now - 1 * DAY,
        durationMs: 50,
      });
      await store.upsertToolUsage({
        id: "t2",
        sessionID,
        turnID,
        toolCallID: createToolCallId("c2"),
        toolName: "Read",
        status: "error",
        startedAt: now - 1 * DAY,
        durationMs: 150,
      });

      const result = await store.queryAppUsage({
        since: now - 30 * DAY,
        until: now,
        tzOffsetMs: 0,
      });

      expect(result.totals.totalTokens).toBe(104);
      expect(result.totals.inputTokens).toBe(99);
      expect(result.totals.cacheReadTokens).toBe(80);
      expect(result.totals.modelRequestCount).toBe(2);
      expect(result.totals.modelErrorCount).toBe(1);
      expect(result.turnTotals.totalSessions).toBe(1);
      expect(result.turnTotals.totalTurns).toBe(1);
      expect(result.turnTotals.longestSessionMs).toBe(2000);
      expect(result.toolTotals.toolCallCount).toBe(2);
      expect(result.toolTotals.toolErrorCount).toBe(1);

      const readTool = result.tools.find((t) => t.toolName === "Read");
      expect(readTool).toMatchObject({ toolName: "Read", callCount: 2, errorCount: 1 });
      expect(readTool?.avgDurationMs).toBe(100);

      const modelA = result.models.find((m) => m.modelId === "model-a");
      expect(modelA).toMatchObject({ modelId: "model-a", totalTokens: 104, requestCount: 2 });

      // 两条 model_usage 落在两个不同的本地日
      expect(result.days.length).toBe(2);
      const dayWithTurn = result.days.find((d) => d.turnCount === 1);
      expect(dayWithTurn?.totalTokens).toBe(100);
      expect(dayWithTurn?.toolCallCount).toBe(2);

      expect(result.dayModels.some((d) => d.modelId === "model-a" && d.totalTokens === 100)).toBe(
        true,
      );
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true });
    }
  });

  it("按日模型分项只统计 completed：error 行不计入请求数与分项", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-usage-day-models-"));
    const dbPath = join(tempRoot, "session.sqlite");
    const store = createSqliteSessionStore({ dbPath });
    const sessionID = createSessionId("uq-day-models");
    const turnID = createTurnId("uq-day-models-turn");
    // 固定为未来时刻，保证两条记录落在同一个本地日（tzOffsetMs = 0）。
    const now = 1_900_000_000_000;
    try {
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("uq-day-models"),
        slug: "uq-day-models",
        directory: tempRoot,
        title: "uq-day-models",
        version: "0.1.0",
      });
      await store.recordModelUsage({
        id: "m-completed",
        logicalRequestId: "r-completed",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now - 60 * 60 * 1000,
        inputTokens: 95,
        outputTokens: 5,
        reasoningTokens: 2,
        cacheReadInputTokens: 80,
        computedTotalTokens: 100,
      });
      await store.recordModelUsage({
        id: "m-error",
        logicalRequestId: "r-error",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "error",
        startedAt: now - 2 * 60 * 60 * 1000,
        inputTokens: 40,
        outputTokens: 7,
        reasoningTokens: 3,
        cacheReadInputTokens: 9,
        computedTotalTokens: 47,
      });

      const result = await store.queryAppUsage({
        since: now - DAY,
        until: now,
        tzOffsetMs: 0,
      });

      const dayModel = result.dayModels.find((row) => row.modelId === "model-a");
      // totalTokens 保持历史语义（全部状态）；分项与请求数只看 completed。
      expect(dayModel).toMatchObject({
        totalTokens: 147,
        inputTokens: 95,
        outputTokens: 5,
        reasoningTokens: 2,
        cacheReadTokens: 80,
        requestCount: 1,
      });
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true });
    }
  });

  it("不再按 30 天自动清理：更早的行仍可查询，显式 pruneUsage 仍能清理", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-usage-retention-off-"));
    const dbPath = join(tempRoot, "session.sqlite");
    const store = createSqliteSessionStore({ dbPath });
    const sessionID = createSessionId("uq-retention-off");
    const turnID = createTurnId("uq-retention-off-turn");
    const now = Date.now();
    try {
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("uq-retention-off"),
        slug: "uq-retention-off",
        directory: tempRoot,
        title: "uq-retention-off",
        version: "0.1.0",
      });
      await store.recordModelUsage({
        id: "m-45d",
        logicalRequestId: "r-45d",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-old",
        status: "completed",
        startedAt: now - 45 * DAY,
        inputTokens: 10,
        outputTokens: 2,
        computedTotalTokens: 12,
      });

      // 写入时不再自动删除 30 天前的数据（与原插件一致：保留全历史）。
      const kept = await store.queryAppUsage({ since: 0, until: now, tzOffsetMs: 0 });
      expect(kept.models.map((model) => model.modelId)).toContain("model-old");

      // 手动清理接口保留：显式给 beforeTime 时仍会删。
      await store.pruneUsage({ beforeTime: now - 30 * DAY });
      const pruned = await store.queryAppUsage({ since: 0, until: now, tzOffsetMs: 0 });
      expect(pruned.models.map((model) => model.modelId)).not.toContain("model-old");
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true });
    }
  });

  it("supports all-time app usage queries without the default 30 day cutoff", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-usage-all-query-"));
    const dbPath = join(tempRoot, "session.sqlite");
    const store = createSqliteSessionStore({ dbPath });
    const sessionID = createSessionId("uq-all");
    const oldTurnID = createTurnId("uq-all-old");
    const newTurnID = createTurnId("uq-all-new");
    const now = 1_900_000_000_000;
    try {
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("uq-all"),
        slug: "uq-all",
        directory: tempRoot,
        title: "uq-all",
        version: "0.1.0",
      });
      await store.recordModelUsage({
        id: "all-old-model",
        logicalRequestId: "all-old-request",
        sessionID,
        turnID: oldTurnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-old",
        status: "completed",
        startedAt: now - 45 * DAY,
        inputTokens: 100,
        outputTokens: 20,
        computedTotalTokens: 120,
      });
      await store.recordModelUsage({
        id: "all-new-model",
        logicalRequestId: "all-new-request",
        sessionID,
        turnID: newTurnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-new",
        status: "completed",
        startedAt: now - 1 * DAY,
        inputTokens: 30,
        outputTokens: 10,
        computedTotalTokens: 40,
      });
      await store.upsertTurnUsage({
        sessionID,
        turnID: oldTurnID,
        status: "completed",
        startedAt: now - 45 * DAY,
        durationMs: 3000,
        computedTotalTokens: 120,
      });
      await store.upsertTurnUsage({
        sessionID,
        turnID: newTurnID,
        status: "completed",
        startedAt: now - 1 * DAY,
        durationMs: 4000,
        computedTotalTokens: 40,
      });

      const result = await store.queryAppUsage({
        since: 0,
        until: now,
        tzOffsetMs: 0,
      });

      expect(result.totals.totalTokens).toBe(160);
      expect(result.turnTotals.totalTurns).toBe(2);
      expect(result.turnTotals.longestSessionMs).toBe(7000);
      expect(result.models.map((model) => model.modelId)).toEqual(["model-old", "model-new"]);
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true });
    }
  });
});

describe("usage retention env", () => {
  it("缺省/空串/0/非法值 = 永久，正数 = 天数", () => {
    expect(resolveUsageRetentionDays(undefined)).toBe(Number.POSITIVE_INFINITY);
    expect(resolveUsageRetentionDays("")).toBe(Number.POSITIVE_INFINITY);
    expect(resolveUsageRetentionDays("  ")).toBe(Number.POSITIVE_INFINITY);
    expect(resolveUsageRetentionDays("0")).toBe(Number.POSITIVE_INFINITY);
    expect(resolveUsageRetentionDays("-1")).toBe(Number.POSITIVE_INFINITY);
    expect(resolveUsageRetentionDays("abc")).toBe(Number.POSITIVE_INFINITY);
    expect(resolveUsageRetentionDays("30")).toBe(30);
    expect(resolveUsageRetentionDays(" 90 ")).toBe(90);
  });

  it("30 天配置下写入时清理旧数据、保留新数据", async () => {
    const original = process.env[QUIN_USAGE_RETENTION_DAYS_ENV_KEY];
    process.env[QUIN_USAGE_RETENTION_DAYS_ENV_KEY] = "30";
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-usage-retention-30-"));
    const store = createSqliteSessionStore({ dbPath: join(tempRoot, "session.sqlite") });
    const sessionID = createSessionId("uq-retention-30");
    const now = Date.now();
    try {
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("uq-retention-30"),
        slug: "uq-retention-30",
        directory: tempRoot,
        title: "uq-retention-30",
        version: "0.1.0",
      });
      for (const [id, modelId, ageDays] of [
        ["m-old", "model-old", 45],
        ["m-new", "model-new", 1],
      ] as const) {
        await store.recordModelUsage({
          id,
          logicalRequestId: id,
          sessionID,
          turnID: createTurnId(`${id}-turn`),
          querySource: "main_turn",
          providerId: "p",
          modelId,
          status: "completed",
          startedAt: now - ageDays * DAY,
          inputTokens: 10,
          outputTokens: 2,
          computedTotalTokens: 12,
        });
      }

      const result = await store.queryAppUsage({ since: 0, until: now, tzOffsetMs: 0 });
      expect(result.models.map((model) => model.modelId)).toEqual(["model-new"]);
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true });
      if (original === undefined) {
        delete process.env[QUIN_USAGE_RETENTION_DAYS_ENV_KEY];
      } else {
        process.env[QUIN_USAGE_RETENTION_DAYS_ENV_KEY] = original;
      }
    }
  });

  it("永久保留（0）时不清理旧数据", async () => {
    const original = process.env[QUIN_USAGE_RETENTION_DAYS_ENV_KEY];
    process.env[QUIN_USAGE_RETENTION_DAYS_ENV_KEY] = "0";
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-usage-retention-zero-"));
    const store = createSqliteSessionStore({ dbPath: join(tempRoot, "session.sqlite") });
    const sessionID = createSessionId("uq-retention-zero");
    const now = Date.now();
    try {
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("uq-retention-zero"),
        slug: "uq-retention-zero",
        directory: tempRoot,
        title: "uq-retention-zero",
        version: "0.1.0",
      });
      await store.recordModelUsage({
        id: "m-old",
        logicalRequestId: "m-old",
        sessionID,
        turnID: createTurnId("m-old-turn"),
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-old",
        status: "completed",
        startedAt: now - 45 * DAY,
        inputTokens: 10,
        outputTokens: 2,
        computedTotalTokens: 12,
      });

      const result = await store.queryAppUsage({ since: 0, until: now, tzOffsetMs: 0 });
      expect(result.models.map((model) => model.modelId)).toEqual(["model-old"]);
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true });
      if (original === undefined) {
        delete process.env[QUIN_USAGE_RETENTION_DAYS_ENV_KEY];
      } else {
        process.env[QUIN_USAGE_RETENTION_DAYS_ENV_KEY] = original;
      }
    }
  });
});

describe("queryTaskUsage", () => {
  it("aggregates model usage by session id", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-task-usage-query-"));
    const dbPath = join(tempRoot, "session.sqlite");
    const store = createSqliteSessionStore({ dbPath });
    const sessionID = createSessionId("task-usage");
    const otherSessionID = createSessionId("task-usage-other");
    const turnID = createTurnId("task-usage-turn");
    const now = Date.now();
    try {
      for (const id of [sessionID, otherSessionID]) {
        await store.createSession({
          id,
          projectID: createProjectId(`project-${id}`),
          slug: String(id),
          directory: tempRoot,
          title: String(id),
          version: "0.1.0",
        });
      }
      await store.recordModelUsage({
        id: "task-model-1",
        logicalRequestId: "task-request-1",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now,
        inputTokens: 35,
        outputTokens: 10,
        reasoningTokens: 5,
        cacheReadInputTokens: 3,
        cacheCreationInputTokens: 2,
        computedTotalTokens: 45,
      });
      await store.recordModelUsage({
        id: "task-model-2",
        logicalRequestId: "task-request-2",
        sessionID,
        turnID,
        querySource: "subagent",
        providerId: "p",
        modelId: "model-b",
        status: "error",
        startedAt: now + 1,
        inputTokens: 8,
        outputTokens: 0,
        computedTotalTokens: 8,
      });
      await store.recordModelUsage({
        id: "other-task-model",
        logicalRequestId: "other-task-request",
        sessionID: otherSessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now + 2,
        inputTokens: 100,
        outputTokens: 100,
        computedTotalTokens: 200,
      });

      const result = await store.queryTaskUsage({ sessionID });

      expect(result).toMatchObject({
        sessionID,
        totalTokens: 53,
        inputTokens: 43,
        outputTokens: 10,
        reasoningTokens: 5,
        cacheCreationTokens: 0,
        cacheReadTokens: 0,
        modelRequestCount: 2,
        modelErrorCount: 1,
        inputBaselineBySource: {
          main_turn: 35,
          subagent: 8,
        },
      });
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true });
    }
  });

  it("counts repeated context sources by incremental input and survives compaction resets", async () => {
    const tempRoot = await mkdtemp(join(tmpdir(), "quin-task-usage-incremental-"));
    const dbPath = join(tempRoot, "session.sqlite");
    const store = createSqliteSessionStore({ dbPath });
    const sessionID = createSessionId("task-usage-incremental");
    const turnID = createTurnId("task-usage-incremental-turn");
    const now = Date.now();
    try {
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("project-incremental"),
        slug: String(sessionID),
        directory: tempRoot,
        title: String(sessionID),
        version: "0.1.0",
      });

      await store.recordModelUsage({
        id: "main-1",
        logicalRequestId: "main-1",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now,
        inputTokens: 100,
        outputTokens: 10,
        computedTotalTokens: 110,
      });
      await store.recordModelUsage({
        id: "main-2",
        logicalRequestId: "main-2",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now + 1,
        inputTokens: 130,
        outputTokens: 20,
        computedTotalTokens: 150,
      });
      await store.recordModelUsage({
        id: "compact-1",
        logicalRequestId: "compact-1",
        sessionID,
        turnID,
        querySource: "compact",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now + 2,
        inputTokens: 200,
        outputTokens: 30,
        computedTotalTokens: 230,
      });
      await store.recordModelUsage({
        id: "main-after-compact",
        logicalRequestId: "main-after-compact",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now + 3,
        inputTokens: 80,
        outputTokens: 5,
        computedTotalTokens: 85,
      });
      await store.recordModelUsage({
        id: "main-after-compact-2",
        logicalRequestId: "main-after-compact-2",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now + 4,
        inputTokens: 95,
        outputTokens: 7,
        computedTotalTokens: 102,
      });

      const result = await store.queryTaskUsage({ sessionID });

      expect(result).toMatchObject({
        sessionID,
        // main: 100+10, then (130-100)+20; compact counts full 200+30;
        // after compaction input drops to 80 so only output 5 counts, then (95-80)+7.
        totalTokens: 417,
        inputTokens: 345,
        outputTokens: 72,
        modelRequestCount: 5,
        inputBaselineBySource: {
          main_turn: 95,
        },
      });
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true });
    }
  });
});

describe("querySessionUsageDetail", () => {
  async function withStore(
    name: string,
    run: (store: ReturnType<typeof createSqliteSessionStore>, root: string) => Promise<void>,
  ): Promise<void> {
    const tempRoot = await mkdtemp(join(tmpdir(), `quin-usage-detail-${name}-`));
    const store = createSqliteSessionStore({ dbPath: join(tempRoot, "session.sqlite") });
    try {
      await run(store, tempRoot);
    } finally {
      store.close();
      await rm(tempRoot, { force: true, recursive: true });
    }
  }

  const now = 1_900_000_000_000;

  it("completed-only 聚合、重试行数、每模型明细、时间范围与最近一轮加权速度", async () => {
    await withStore("aggregate", async (store, root) => {
      const sessionID = createSessionId("detail-main");
      const olderTurn = createTurnId("detail-older");
      const latestTurn = createTurnId("detail-latest");
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("detail-main"),
        slug: "detail-main",
        directory: root,
        title: "detail-main",
        version: "0.1.0",
      });

      // 较早一轮：completed + error 混合；error 不计请求数/分项/时间范围。
      await store.recordModelUsage({
        id: "d-old-ok",
        logicalRequestId: "d-old-ok",
        sessionID,
        turnID: olderTurn,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "completed",
        startedAt: now - 5000,
        firstTokenAt: now - 4800,
        completedAt: now - 4000,
        inputTokens: 100,
        outputTokens: 10,
        cacheReadInputTokens: 20,
        cacheCreationInputTokens: 5,
        computedTotalTokens: 110,
      });
      await store.recordModelUsage({
        id: "d-old-error",
        logicalRequestId: "d-old-error",
        sessionID,
        turnID: olderTurn,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-a",
        status: "error",
        startedAt: now - 5500,
        inputTokens: 50,
        outputTokens: 7,
        computedTotalTokens: 57,
      });

      // 最近一轮：同一逻辑请求的两次重试各一行（请求数 = 行数），再加一条窗口过短的请求。
      const latestRows = [
        {
          id: "d-new-1",
          startedAt: now - 2000,
          firstTokenAt: now - 1900,
          completedAt: now - 1500,
          inputTokens: 40,
          outputTokens: 4,
          cacheReadInputTokens: 7,
          computedTotalTokens: 42,
        },
        {
          id: "d-new-2",
          startedAt: now - 1400,
          firstTokenAt: now - 1350,
          completedAt: now - 1000,
          inputTokens: 30,
          outputTokens: 6,
          computedTotalTokens: 32,
        },
        {
          id: "d-new-3",
          startedAt: now - 900,
          firstTokenAt: now - 800,
          completedAt: now - 700,
          inputTokens: 20,
          outputTokens: 3,
          computedTotalTokens: 22,
        },
      ];
      for (const row of latestRows) {
        await store.recordModelUsage({
          ...row,
          logicalRequestId: "d-new-logical",
          sessionID,
          turnID: latestTurn,
          querySource: "main_turn",
          providerId: "p",
          modelId: "model-b",
          status: "completed",
        });
      }
      await store.recordModelUsage({
        id: "d-new-error",
        logicalRequestId: "d-new-error",
        sessionID,
        turnID: latestTurn,
        querySource: "main_turn",
        providerId: "p",
        modelId: "model-b",
        status: "error",
        startedAt: now - 600,
        inputTokens: 1,
        outputTokens: 9,
        computedTotalTokens: 10,
      });

      // 工具调用：2 次完成 + 1 次错误；子会话 2 个（parent_id 指向本会话）。
      for (const [id, status] of [
        ["d-tool-1", "completed"],
        ["d-tool-2", "completed"],
        ["d-tool-3", "error"],
      ] as const) {
        await store.upsertToolUsage({
          id,
          sessionID,
          turnID: latestTurn,
          toolCallID: createToolCallId(id),
          toolName: "Read",
          status,
          startedAt: now - 100,
        });
      }
      for (const index of [1, 2]) {
        await store.createSession({
          id: createSessionId(`detail-main-child-${index}`),
          projectID: createProjectId("detail-main"),
          parentID: sessionID,
          slug: `detail-main-child-${index}`,
          directory: root,
          title: `detail-main-child-${index}`,
          version: "0.1.0",
          taskType: "subagent_child",
        });
      }

      const detail = await store.querySessionUsageDetail({ sessionID });

      expect(detail).not.toBeNull();
      expect(detail).toMatchObject({
        sessionID,
        requests: 4,
        turns: 2,
        toolCalls: 3,
        toolErrors: 1,
        // 工具面板按类型分组：调用次数降序，错误数与耗时合计。
        tools: [{ toolName: "Read", calls: 3, errors: 1, durationMs: 0 }],
        subagents: 2,
        startedAt: now - 5000,
        endedAt: now - 700,
        inputTokens: 190,
        outputTokens: 23,
        reasoningTokens: 0,
        cacheReadTokens: 27,
        cacheWriteTokens: 5,
      });

      // 按 total 降序：model-a 110 > model-b 96；error 行不进入任何模型行。
      expect(detail?.models).toEqual([
        { modelId: "model-a", requests: 1, inputTokens: 100, outputTokens: 10, totalTokens: 110 },
        { modelId: "model-b", requests: 3, inputTokens: 90, outputTokens: 13, totalTokens: 96 },
      ]);

      // 最近一轮 = max(completed_at) 更大的 latestTurn（重试算多次）。
      expect(detail?.lastTurn).toMatchObject({
        turnID: latestTurn,
        requests: 3,
        startedAt: now - 2000,
        endedAt: now - 700,
        inputTokens: 90,
        outputTokens: 13,
        cacheReadTokens: 7,
        timeToFirstTokenMs: 100,
        ratedOutputTokens: 10,
        unratedOutputTokens: 3,
        genMs: 750,
        tps: 13.3,
      });
      // 会话级：跨轮汇总（older 10/800ms + latest 4/400ms + 6/350ms）；
      // 窗口过短的 d-new-3（100ms）不参与会话级分母 = 20 / 1.55s ≈ 12.9。
      expect(detail).toMatchObject({
        ratedOutputTokens: 20,
        genMs: 1_550,
        tps: 12.9,
      });
    });
  });

  it("reasoning 与 Claude 模型从 started_at 起算；窗口非法计入未测速", async () => {
    await withStore("windows", async (store, root) => {
      const sessionID = createSessionId("detail-windows");
      const turnID = createTurnId("detail-windows-turn");
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("detail-windows"),
        slug: "detail-windows",
        directory: root,
        title: "detail-windows",
        version: "0.1.0",
      });
      const rows = [
        // reasoning > 0：窗口 = completed_at - started_at = 2000ms。
        {
          id: "w-reasoning",
          modelId: "glm-x",
          reasoningTokens: 5,
          startedAt: now - 3000,
          firstTokenAt: now - 2900,
          completedAt: now - 1000,
          outputTokens: 20,
        },
        // Claude 系列即使 reasoning = 0 也用 started_at：窗口 = 500ms。
        {
          id: "w-claude",
          modelId: "claude-opus-5-5",
          reasoningTokens: 0,
          startedAt: now - 800,
          firstTokenAt: now - 700,
          completedAt: now - 300,
          outputTokens: 10,
        },
        // 窗口 < 200ms：不参与测速。
        {
          id: "w-short",
          modelId: "gpt-x",
          reasoningTokens: 0,
          startedAt: now - 200,
          firstTokenAt: now - 100,
          completedAt: now - 50,
          outputTokens: 5,
        },
        // 缺 first_token_at：不参与测速。
        {
          id: "w-missing",
          modelId: "gpt-x",
          reasoningTokens: 0,
          startedAt: now - 40,
          firstTokenAt: undefined,
          completedAt: now - 10,
          outputTokens: 7,
        },
      ];
      for (const row of rows) {
        await store.recordModelUsage({
          ...row,
          logicalRequestId: row.id,
          sessionID,
          turnID,
          querySource: "main_turn",
          providerId: "p",
          status: "completed",
          computedTotalTokens: row.outputTokens,
        });
      }

      const detail = await store.querySessionUsageDetail({ sessionID });
      expect(detail?.lastTurn).toMatchObject({
        requests: 4,
        outputTokens: 42,
        ratedOutputTokens: 30,
        unratedOutputTokens: 12,
        genMs: 2500,
        tps: 12,
      });
      // 全部请求都在同一轮：会话级口径必须与 lastTurn 完全一致。
      expect(detail).toMatchObject({ ratedOutputTokens: 30, genMs: 2500, tps: 12 });
    });
  });

  it("会话级测速跨轮加权：与 lastTurn 同规则，但分母覆盖全会话", async () => {
    await withStore("session-tps", async (store, root) => {
      const sessionID = createSessionId("detail-session-tps");
      const olderTurn = createTurnId("detail-session-tps-older");
      const latestTurn = createTurnId("detail-session-tps-latest");
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("detail-session-tps"),
        slug: "detail-session-tps",
        directory: root,
        title: "detail-session-tps",
        version: "0.1.0",
      });
      const rows = [
        // 较早一轮：reasoning > 0 → 窗口 = completed_at - started_at = 2000ms。
        {
          id: "st-reasoning",
          turnID: olderTurn,
          modelId: "glm-x",
          reasoningTokens: 5,
          startedAt: now - 5000,
          firstTokenAt: now - 4900,
          completedAt: now - 3000,
          outputTokens: 20,
        },
        // 最近一轮：普通请求窗口 = 500ms。
        {
          id: "st-normal",
          turnID: latestTurn,
          modelId: "gpt-x",
          reasoningTokens: 0,
          startedAt: now - 1000,
          firstTokenAt: now - 900,
          completedAt: now - 400,
          outputTokens: 10,
        },
        // 窗口 100ms < 200ms：不参与会话级分母。
        {
          id: "st-short",
          turnID: latestTurn,
          modelId: "gpt-x",
          reasoningTokens: 0,
          startedAt: now - 300,
          firstTokenAt: now - 200,
          completedAt: now - 100,
          outputTokens: 5,
        },
      ];
      for (const row of rows) {
        await store.recordModelUsage({
          ...row,
          logicalRequestId: row.id,
          sessionID,
          querySource: "main_turn",
          providerId: "p",
          status: "completed",
          computedTotalTokens: row.outputTokens,
        });
      }

      const detail = await store.querySessionUsageDetail({ sessionID });
      // 会话级 = (20+10) / ((2000+500)/1000) = 12；最近一轮 = 10 / 0.5 = 20。
      expect(detail).toMatchObject({
        ratedOutputTokens: 30,
        genMs: 2_500,
        tps: 12,
      });
      expect(detail?.lastTurn?.tps).toBe(20);
    });
  });

  it("没有任何有效测速窗口时会话级 tps 为 0（与原插件一致）", async () => {
    await withStore("session-tps-empty", async (store, root) => {
      const sessionID = createSessionId("detail-session-tps-empty");
      const turnID = createTurnId("detail-session-tps-empty-turn");
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("detail-session-tps-empty"),
        slug: "detail-session-tps-empty",
        directory: root,
        title: "detail-session-tps-empty",
        version: "0.1.0",
      });
      await store.recordModelUsage({
        id: "st-empty-short",
        logicalRequestId: "st-empty-short",
        sessionID,
        turnID,
        querySource: "main_turn",
        providerId: "p",
        modelId: "gpt-x",
        status: "completed",
        startedAt: now - 300,
        firstTokenAt: now - 200,
        completedAt: now - 100,
        outputTokens: 5,
        computedTotalTokens: 5,
      });

      const detail = await store.querySessionUsageDetail({ sessionID });
      expect(detail).toMatchObject({
        ratedOutputTokens: 0,
        genMs: 0,
        // 不是 null：原插件无有效样本时给 0。
        tps: 0,
      });
    });
  });

  it("按模型明细按 total 降序截断到 6 条", async () => {
    await withStore("limit", async (store, root) => {
      const sessionID = createSessionId("detail-limit");
      const turnID = createTurnId("detail-limit-turn");
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("detail-limit"),
        slug: "detail-limit",
        directory: root,
        title: "detail-limit",
        version: "0.1.0",
      });
      for (let index = 0; index < 7; index += 1) {
        await store.recordModelUsage({
          id: `limit-${index}`,
          logicalRequestId: `limit-${index}`,
          sessionID,
          turnID,
          querySource: "main_turn",
          providerId: "p",
          modelId: `model-${index}`,
          status: "completed",
          startedAt: now + index,
          completedAt: now + index + 10,
          inputTokens: 10,
          outputTokens: index,
          computedTotalTokens: 10 + index,
        });
      }

      const detail = await store.querySessionUsageDetail({ sessionID });
      expect(detail?.models.map((row) => row.modelId)).toEqual([
        "model-6",
        "model-5",
        "model-4",
        "model-3",
        "model-2",
        "model-1",
      ]);
    });
  });

  it("子会话 completed 用量按 parent_id 汇总：排除 error 行与无关会话", async () => {
    await withStore("subagent-usage", async (store, root) => {
      const sessionID = createSessionId("detail-subagent-parent");
      const childA = createSessionId("detail-subagent-a");
      const childB = createSessionId("detail-subagent-b");
      const unrelated = createSessionId("detail-subagent-unrelated");
      for (const id of [sessionID, childA, childB, unrelated]) {
        await store.createSession({
          id,
          projectID: createProjectId("detail-subagent"),
          ...(id === childA || id === childB ? { parentID: sessionID } : {}),
          slug: String(id),
          directory: root,
          title: String(id),
          version: "0.1.0",
          ...(id === childA || id === childB ? { taskType: "subagent_child" } : {}),
        });
      }

      const rows = [
        // 两个子会话的 completed 行参与汇总。
        { id: "sa-1", sessionID: childA, inputTokens: 100, outputTokens: 10, cacheRead: 80 },
        { id: "sa-2", sessionID: childB, inputTokens: 50, outputTokens: 5, cacheRead: 20 },
        // 子会话的 error 行不计。
        { id: "sa-error", sessionID: childA, inputTokens: 999, outputTokens: 99, cacheRead: 0 },
        // 非子会话的 completed 行不得混入。
        { id: "sa-other", sessionID: unrelated, inputTokens: 777, outputTokens: 77, cacheRead: 0 },
      ] as const;
      for (const row of rows) {
        await store.recordModelUsage({
          id: row.id,
          logicalRequestId: row.id,
          sessionID: row.sessionID,
          turnID: createTurnId(`${row.id}-turn`),
          querySource: "subagent",
          providerId: "p",
          modelId: "model-a",
          status: row.id === "sa-error" ? "error" : "completed",
          startedAt: now,
          inputTokens: row.inputTokens,
          outputTokens: row.outputTokens,
          cacheReadInputTokens: row.cacheRead,
          computedTotalTokens: row.inputTokens + row.outputTokens,
        });
      }

      const detail = await store.querySessionUsageDetail({ sessionID });
      expect(detail?.subagents).toBe(2);
      expect(detail?.subagentUsage).toEqual({
        requests: 2,
        inputTokens: 150,
        outputTokens: 15,
        cacheReadTokens: 100,
      });
    });
  });

  it("没有子会话时 subagentUsage 为 null（UI 保持 —）", async () => {
    await withStore("subagent-none", async (store, root) => {
      const sessionID = createSessionId("detail-subagent-none");
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("detail-subagent-none"),
        slug: "detail-subagent-none",
        directory: root,
        title: "detail-subagent-none",
        version: "0.1.0",
      });

      const detail = await store.querySessionUsageDetail({ sessionID });
      expect(detail?.subagents).toBe(0);
      expect(detail?.subagentUsage).toBeNull();
    });
  });

  it("会话不存在返回 null；无请求时起点回退 session.time_created", async () => {
    await withStore("empty", async (store, root) => {
      const missing = await store.querySessionUsageDetail({
        sessionID: createSessionId("detail-missing"),
      });
      expect(missing).toBeNull();

      const sessionID = createSessionId("detail-empty");
      await store.createSession({
        id: sessionID,
        projectID: createProjectId("detail-empty"),
        slug: "detail-empty",
        directory: root,
        title: "detail-empty",
        version: "0.1.0",
      });
      const session = await store.getSession(sessionID);

      const detail = await store.querySessionUsageDetail({ sessionID });
      expect(detail).toMatchObject({
        requests: 0,
        turns: 0,
        toolCalls: 0,
        toolErrors: 0,
        subagents: 0,
        startedAt: session?.time.created,
        endedAt: null,
        models: [],
        lastTurn: null,
        // 没有请求：会话级测速按原插件口径记 0（不是缺省/null）。
        ratedOutputTokens: 0,
        genMs: 0,
        tps: 0,
      });
    });
  });
});
