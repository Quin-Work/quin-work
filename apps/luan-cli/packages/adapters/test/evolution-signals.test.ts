import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { ToolUsageRecord, TurnUsageRecord } from "@luan/contracts";
import { runSqliteSessionMigrations } from "../src/storage/session-store/migration-runner.js";
import { queryEvolutionSignals } from "../src/storage/session-store/repositories/evolutionSignals.js";
import {
  upsertToolUsage,
  upsertTurnUsage,
} from "../src/storage/session-store/repositories/usage.js";

/**
 * 进化信号采集（PRD-Luan-Work.md FR-18.E1）。
 *
 * 这些断言守的是"报表不会骗人"这件事：
 *   ① 窗口是硬边界，窗口外的失败不许混进来（否则周期任务会把旧账算到新一轮头上）；
 *   ② 没有错误码的失败**也要出现**（真实数据里有），不能被当成空值丢掉；
 *   ③ 重试要按来源分开数：模型重试发生在 `model_usage`，turn 层只统计"发生过重试的 turn"；
 *   ④ 权限拒绝与普通工具错误是两类信号——一个要改权限配置，一个要修工具调用。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
type DatabaseSyncInstance = InstanceType<typeof DatabaseSync>;

const NOW = Date.now();
const WINDOW = { since: NOW - 60_000, until: NOW + 60_000 };

async function withDatabase<T>(run: (db: DatabaseSyncInstance) => Promise<T>): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-evolution-signals-"));
  const dbPath = join(directory, "sessions.db");
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    return await run(db);
  } finally {
    db.close();
    await rm(directory, { force: true, recursive: true });
  }
}

let sequence = 0;
async function turn(db: DatabaseSyncInstance, overrides: Partial<TurnUsageRecord> = {}) {
  sequence += 1;
  await upsertTurnUsage(db, {
    sessionID: "session-1" as TurnUsageRecord["sessionID"],
    startedAt: NOW,
    status: "completed",
    turnID: `turn-${sequence}` as TurnUsageRecord["turnID"],
    ...overrides,
  });
}

async function tool(db: DatabaseSyncInstance, overrides: Partial<ToolUsageRecord> = {}) {
  sequence += 1;
  await upsertToolUsage(db, {
    id: `usage_tool_${sequence}`,
    sessionID: "session-1" as ToolUsageRecord["sessionID"],
    startedAt: NOW,
    status: "completed",
    toolCallID: `call-${sequence}`,
    toolName: "read",
    ...overrides,
  });
}

test("空库：全部计数为 0，且不凭空造出错误模式", async () => {
  await withDatabase(async (db) => {
    const signals = queryEvolutionSignals(db, WINDOW);

    assert.deepEqual(signals.turns, {
      total: 0,
      failed: 0,
      cancelled: 0,
      retried: 0,
      contextExceeded: 0,
    });
    assert.deepEqual(signals.failurePatterns, []);
    assert.deepEqual(signals.toolFailurePatterns, []);
    assert.deepEqual(signals.permissionDenials, []);
    assert.deepEqual(signals.window, WINDOW);
  });
});

test("窗口是硬边界：窗口外的失败不参与统计", async () => {
  await withDatabase(async (db) => {
    await turn(db, { errorCode: "rate_limit", errorType: "provider", status: "error" });
    await turn(db, {
      errorCode: "old_failure",
      errorType: "provider",
      startedAt: NOW - 10 * 60_000,
      status: "error",
    });

    const signals = queryEvolutionSignals(db, WINDOW);

    assert.equal(signals.turns.total, 1);
    assert.equal(signals.turns.failed, 1);
    assert.equal(signals.failurePatterns.length, 1);
    assert.equal(signals.failurePatterns[0]?.errorCode, "rate_limit");
  });
});

test("没有错误码的失败也要出现，并且和同名错误码分开归类", async () => {
  await withDatabase(async (db) => {
    await turn(db, { status: "error" });
    await turn(db, { status: "error" });
    await turn(db, { errorCode: "context_length", errorType: "limit", status: "error" });

    const signals = queryEvolutionSignals(db, WINDOW);

    assert.equal(signals.turns.failed, 3);
    // 没有错误码的那一类占多数，必须排在前面而不是被合并或丢掉。
    assert.deepEqual(
      signals.failurePatterns.map((pattern) => [
        pattern.errorType,
        pattern.errorCode,
        pattern.count,
      ]),
      [
        [null, null, 2],
        ["limit", "context_length", 1],
      ],
    );
    assert.ok((signals.failurePatterns[0]?.sampleTurnIds.length ?? 0) > 0, "要有样本 id 能回看");
  });
});

test("重试按来源分别计数：turn 级只数「发生过重试的 turn」", async () => {
  await withDatabase(async (db) => {
    await turn(db, { modelRetryCount: 2 });
    await turn(db, { modelRetryCount: 0 });
    await turn(db, { status: "cancelled", cancelledByUser: true });
    await turn(db, { contextExceeded: true });

    const signals = queryEvolutionSignals(db, WINDOW);

    assert.equal(signals.turns.total, 4);
    assert.equal(signals.turns.retried, 1, "两次重试仍只算一个 turn 重试过");
    assert.equal(signals.turns.cancelled, 1);
    assert.equal(signals.turns.contextExceeded, 1);
  });
});

test("工具失败按「工具 + 错误码」归类并带错误信息样本；权限拒绝另算一类", async () => {
  await withDatabase(async (db) => {
    await tool(db, {
      approvalStatus: "denied",
      errorCode: "permission_denied",
      errorMessage: "用户拒绝执行 rm -rf",
      status: "error",
      toolName: "bash",
    });
    await tool(db, {
      approvalStatus: "denied",
      errorCode: "permission_denied",
      errorMessage: "用户拒绝执行 curl",
      status: "error",
      toolName: "bash",
    });
    await tool(db, {
      errorCode: "timeout",
      errorMessage: "命令超时",
      status: "error",
      toolName: "bash",
    });
    await tool(db, { status: "completed", toolName: "bash" });
    await tool(db, { status: "completed", toolName: "read", truncated: true });

    const signals = queryEvolutionSignals(db, WINDOW);

    assert.equal(signals.tools.total, 5);
    assert.equal(signals.tools.errored, 3);
    assert.equal(signals.tools.truncated, 1);
    assert.deepEqual(
      signals.toolFailurePatterns.map((pattern) => [
        pattern.toolName,
        pattern.errorCode,
        pattern.count,
      ]),
      [
        ["bash", "permission_denied", 2],
        ["bash", "timeout", 1],
      ],
    );
    assert.match(signals.toolFailurePatterns[0]?.sampleMessages.join("\n") ?? "", /用户拒绝/u);
    assert.deepEqual(signals.permissionDenials, [
      { toolName: "bash", approvalStatus: "denied", count: 2 },
    ]);
  });
});

test("样本被截断到少量几条：信号是线索，不是把历史搬过来", async () => {
  await withDatabase(async (db) => {
    for (let index = 0; index < 8; index += 1) {
      await turn(db, { errorCode: "flaky", errorType: "network", status: "error" });
    }

    const signals = queryEvolutionSignals(db, WINDOW);

    assert.equal(signals.failurePatterns[0]?.count, 8);
    assert.equal(signals.failurePatterns[0]?.sampleTurnIds.length, 3);
  });
});
