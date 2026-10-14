import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { ModelUsageRecord } from "@luan/contracts";
import { runSqliteSessionMigrations } from "../src/storage/session-store/migration-runner.js";
import { recordModelUsage } from "../src/storage/session-store/repositories/usage.js";
import {
  listModelUsageForRecost,
  updateModelUsageCost,
} from "../src/storage/session-store/repositories/usageRecost.js";

/**
 * 历史成本重算的读写面（PRD-Luan-Work.md FR-10.4）。
 *
 * 两条要钉住：**只挑有成本语义的行**（没记 token 的行谈不上定价，重算也改变不了它们），
 * **写入按 id 覆盖且幂等**（同一次重算跑两次结果一致）。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
type DatabaseSyncInstance = InstanceType<typeof DatabaseSync>;

async function withDatabase<T>(run: (db: DatabaseSyncInstance) => T | Promise<T>): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-usage-recost-"));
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

const costOf = (db: DatabaseSyncInstance, id: string) => ({
  ...(db
    .prepare(
      `select cost_input as costInput, cost_cache_read as costCacheRead,
              cost_total as costTotal, currency as currency
       from model_usage where id = ?`,
    )
    .get(id) as unknown as {
    costInput: number | null;
    costCacheRead: number | null;
    costTotal: number | null;
    currency: string | null;
  }),
});

test("只挑有 token 的行：没记 token 的行不进重算清单", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usage({ id: "with-tokens", costTotal: 1 }));
    await recordModelUsage(db, usage({ id: "no-tokens", inputTokens: 0, outputTokens: 0 }));

    const rows = await listModelUsageForRecost(db, {});
    assert.deepEqual(
      rows.map((row) => row.id),
      ["with-tokens"],
    );
    assert.equal(rows[0]?.providerId, "deepseek");
  });
});

test("按时间窗过滤（只重算需要重算的那一段）", async () => {
  await withDatabase(async (db) => {
    const now = Date.now();
    await recordModelUsage(db, usage({ id: "old", startedAt: now - 10_000_000 }));
    await recordModelUsage(db, usage({ id: "recent", startedAt: now }));

    const rows = await listModelUsageForRecost(db, { since: now - 1_000_000 });
    assert.deepEqual(
      rows.map((row) => row.id),
      ["recent"],
    );
  });
});

test("按 id 覆盖写金额：token 列与时间戳不受影响，重复写结果一致", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usage({ id: "usage-1", costTotal: 1 }));

    await updateModelUsageCost(db, {
      costCacheRead: 0.04,
      costCacheWrite: 0,
      costInput: 0.6,
      costOutput: 0.2,
      costTotal: 0.84,
      currency: "USD",
      id: "usage-1",
    });
    const first = costOf(db, "usage-1");
    assert.deepEqual(first, {
      costCacheRead: 0.04,
      costInput: 0.6,
      costTotal: 0.84,
      currency: "USD",
    });

    // 幂等：再写一次同样的值，结果一致。
    await updateModelUsageCost(db, {
      costCacheRead: 0.04,
      costCacheWrite: 0,
      costInput: 0.6,
      costOutput: 0.2,
      costTotal: 0.84,
      currency: "USD",
      id: "usage-1",
    });
    assert.deepEqual(costOf(db, "usage-1"), first);

    // token 事实列没被重算动过。
    const tokens = db
      .prepare(
        `select input_tokens as inputTokens, output_tokens as outputTokens from model_usage where id = 'usage-1'`,
      )
      .get() as unknown as { inputTokens: number; outputTokens: number };
    assert.equal(tokens.inputTokens, 1000);
    assert.equal(tokens.outputTokens, 100);
  });
});
