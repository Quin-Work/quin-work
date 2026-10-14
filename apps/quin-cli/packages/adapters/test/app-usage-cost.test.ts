import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { ModelUsageRecord } from "@quin/contracts";
import { runSqliteSessionMigrations } from "../src/storage/session-store/migration-runner.js";
import {
  queryAppUsage,
  recordModelUsage,
} from "../src/storage/session-store/repositories/usage.js";

/**
 * App Usage 读文本成本（PRD-Quin-Work.md FR-10.5 / 10.10）。
 *
 * 两条口径必须钉住，它们是这一层唯一容易做错的地方：
 *   ① **一次都没算出来时给 null，不给 0**——"没配价格"与"免费"对用户意义相反；
 *   ② **"未计价"只统计有成本语义的行**（记过 token）；没记 token 的调用谈不上定价，
 *      把它算进"未计价"会让报表每次都对用户喊一声"有东西没算价"。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
type DatabaseSyncInstance = InstanceType<typeof DatabaseSync>;
const DAY_MS = 86_400_000;

async function withDatabase<T>(run: (db: DatabaseSyncInstance) => T | Promise<T>): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "quin-app-usage-cost-"));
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

const usage = (overrides: Partial<ModelUsageRecord>): ModelUsageRecord => ({
  id: `usage-${Math.random().toString(36).slice(2)}`,
  logicalRequestId: "logical-1",
  attemptIndex: 0,
  sessionID: "session-1" as ModelUsageRecord["sessionID"],
  querySource: "main",
  providerId: "deepseek",
  modelId: "deepseek-chat",
  status: "completed",
  startedAt: Date.now(),
  inputTokens: 1000,
  outputTokens: 100,
  ...overrides,
});

const query = (db: DatabaseSyncInstance) =>
  queryAppUsage(db, { since: Date.now() - DAY_MS, until: Date.now() + DAY_MS, tzOffsetMs: 0 });

test("合计：算得出价的行累加，未计价行数只数有 token 的行", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usage({ costTotal: 0.25 }));
    await recordModelUsage(db, usage({ costTotal: 0.5 }));
    // 记过 token 但没算出价 → 计入"未计价"
    await recordModelUsage(db, usage({}));
    // 没记 token：谈不上定价，不该计入"未计价"
    await recordModelUsage(db, usage({ inputTokens: 0, outputTokens: 0 }));

    const result = await query(db);
    assert.equal(result.totals.modelCostTotal, 0.75);
    assert.equal(result.totals.modelCostUnknownCount, 1);
  });
});

test("一行都没算出来时合计是 null（不是 0）", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usage({}));

    const result = await query(db);
    assert.equal(result.totals.modelCostTotal, null);
    assert.equal(result.totals.modelCostUnknownCount, 1);
  });
});

test("按模型的金额与未计价行数分开统计", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usage({ costTotal: 1, modelId: "cheap" }));
    await recordModelUsage(db, usage({ costTotal: 3, modelId: "cheap" }));
    await recordModelUsage(db, usage({ modelId: "expensive" }));

    const result = await query(db);
    const cheap = result.models.find((row) => row.modelId === "cheap");
    const expensive = result.models.find((row) => row.modelId === "expensive");

    assert.equal(cheap?.costTotal, 4);
    assert.equal(cheap?.costUnknownCount, 0);
    assert.equal(expensive?.costTotal, null);
    assert.equal(expensive?.costUnknownCount, 1);
  });
});

test("按天归桶同样带上金额与未计价行数", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usage({ costTotal: 0.125 }));

    const result = await query(db);
    assert.equal(result.days.length, 1);
    assert.equal(result.days[0]?.costTotal, 0.125);
    assert.equal(result.days[0]?.costUnknownCount, 0);
  });
});

test("媒体成本原有的口径不受影响（工具账本仍然分开记）", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usage({ costTotal: 2 }));

    const result = await query(db);
    // 文本成本只统计 model_usage；没调用过工具时工具侧金额保持 null。
    assert.equal(result.totals.modelCostTotal, 2);
    assert.equal(result.toolTotals.toolCostAmount, null);
  });
});
