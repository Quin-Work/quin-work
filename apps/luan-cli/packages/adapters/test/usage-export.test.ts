import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { ModelUsageRecord } from "@luan/contracts";
import { runSqliteSessionMigrations } from "../src/storage/session-store/migration-runner.js";
import { recordModelUsage } from "../src/storage/session-store/repositories/usage.js";
import { listModelUsageForExport } from "../src/storage/session-store/repositories/usageExport.js";
import { listToolUsageForExport } from "../src/storage/session-store/repositories/usageMediaExport.js";

/**
 * 成本明细导出的读面（PRD-Luan-Work.md FR-10.11）。
 *
 * 与重算读面的差别正是这里要钉住的：**明细要能对上"我一共调了多少次"**，
 * 所以错误行、零 token 行也必须出现；金额列原样取出（`null` 不被补 0）。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
type DatabaseSyncInstance = InstanceType<typeof DatabaseSync>;

async function withDatabase<T>(run: (db: DatabaseSyncInstance) => T | Promise<T>): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-usage-export-"));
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
  attemptIndex: 0,
  id: `usage-${Math.random().toString(36).slice(2)}`,
  logicalRequestId: "logical-1",
  modelId: "model-1",
  providerId: "provider-1",
  querySource: "main",
  sessionID: "session-1" as ModelUsageRecord["sessionID"],
  startedAt: Date.now(),
  status: "completed",
  ...overrides,
});

test("明细包含零 token 行与错误行（对得上调用次数，而不只是花钱的那几次）", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usage({ id: "with-tokens", inputTokens: 10, outputTokens: 5 }));
    await recordModelUsage(db, usage({ id: "no-tokens", inputTokens: 0, outputTokens: 0 }));
    await recordModelUsage(db, usage({ errorCode: "rate_limit", id: "errored", status: "error" }));

    const rows = await listModelUsageForExport(db, {});
    assert.deepEqual(
      new Set(rows.map((row) => row.id)),
      new Set(["with-tokens", "no-tokens", "errored"]),
    );
  });
});

test("金额列原样取出：null 保持 null（不补 0），已知值精确保留", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usage({ costInput: 0.000123, costTotal: 0.000123, id: "priced" }));
    await recordModelUsage(db, usage({ id: "unpriced" }));

    const rows = await listModelUsageForExport(db, {});
    const byId = new Map(rows.map((row) => [row.id, row]));

    assert.equal(byId.get("priced")?.costTotal, 0.000123);
    assert.equal(byId.get("priced")?.costOutput, null, "没算过的分项是 null，不是 0");
    assert.equal(byId.get("unpriced")?.costTotal, null);
  });
});

test("按时间倒序 + 时间窗过滤（导出只要那一段）", async () => {
  await withDatabase(async (db) => {
    const now = Date.now();
    await recordModelUsage(db, usage({ id: "old", startedAt: now - 10_000_000 }));
    await recordModelUsage(db, usage({ id: "recent", startedAt: now }));

    const rows = await listModelUsageForExport(db, { since: now - 1_000_000 });
    assert.deepEqual(
      rows.map((row) => row.id),
      ["recent"],
    );

    const all = await listModelUsageForExport(db, {});
    assert.deepEqual(
      all.map((row) => row.id),
      ["recent", "old"],
      "最近的在前",
    );
  });
});

test("媒体明细：只取有媒体用量的行，数量与单位一起取出（FR-10.12）", async () => {
  await withDatabase(async (db) => {
    db.prepare(
      `insert into tool_usage (id, session_id, tool_call_id, tool_name, status, started_at,
                               usage_capability, usage_unit, usage_quantity, cost_amount)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("media-1", "session-1", "call-1", "generate_image", "completed", 100, "image", "image", 2, 0.08);
    db.prepare(
      `insert into tool_usage (id, session_id, tool_call_id, tool_name, status, started_at)
       values (?, ?, ?, ?, ?, ?)`,
    ).run("plain-1", "session-1", "call-2", "read", "completed", 200);

    const rows = await listToolUsageForExport(db, {});
    assert.deepEqual(
      rows.map((row) => row.id),
      ["media-1"],
      "普通工具行没有媒体计量，不进媒体明细",
    );
    assert.equal(rows[0]?.capability, "image");
    assert.equal(rows[0]?.unit, "image");
    assert.equal(rows[0]?.quantity, 2);
    assert.equal(rows[0]?.costAmount, 0.08);
  });
});

test("媒体明细：没算出成本的行 costAmount 是 null（不是 0）", async () => {
  await withDatabase(async (db) => {
    db.prepare(
      `insert into tool_usage (id, session_id, tool_call_id, tool_name, status, started_at,
                               usage_capability, usage_unit, usage_quantity)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("media-unpriced", "session-1", "call-3", "generate_video", "completed", 300, "video", "second", 5);

    const rows = await listToolUsageForExport(db, {});
    assert.equal(rows[0]?.costAmount, null);
    assert.equal(rows[0]?.unit, "second");
  });
});
