import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { ModelUsageRecord } from "@quin/contracts";
import { runSqliteSessionMigrations } from "../src/storage/session-store/migration-runner.js";
import { recordModelUsage } from "../src/storage/session-store/repositories/usage.js";

/**
 * 文本成本进 model_usage（PRD-Quin-Work.md FR-10.2 / 10.3）。
 *
 * 两条口径必须钉住：
 *   ① **缺省 = 未知，不是 0**：没算过成本时写 null。写 0 会让报表把"没算过"读成"免费"，
 *      而这两件事对用户的意义完全相反（FR-10.10）；
 *   ② **按输入 / 输出 / 缓存分列**：缓存读写与普通输入价差常有数量级差异，
 *      合成一列就再也拆不出"缓存省了多少"。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
type DatabaseSyncInstance = InstanceType<typeof DatabaseSync>;

async function withDatabase<T>(run: (db: DatabaseSyncInstance) => T | Promise<T>): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "quin-model-usage-cost-"));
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

const columns = (db: DatabaseSyncInstance): string[] =>
  (db.prepare("pragma table_info(model_usage)").all() as unknown as { name: string }[]).map(
    (row) => row.name,
  );

const usageRecord = (overrides: Partial<ModelUsageRecord> = {}): ModelUsageRecord => ({
  id: "usage_model_1",
  logicalRequestId: "logical-1",
  attemptIndex: 0,
  sessionID: "session-1" as ModelUsageRecord["sessionID"],
  querySource: "main",
  providerId: "deepseek",
  modelId: "deepseek-chat",
  status: "completed",
  // 必须用"现在"：账本有 30 天保留期，写过去的时间戳会被 pruneUsage 当场清掉。
  startedAt: Date.now(),
  inputTokens: 1000,
  outputTokens: 200,
  ...overrides,
});

const costRow = (db: DatabaseSyncInstance) => {
  // node:sqlite 返回**无原型**对象，deepStrictEqual 会因原型不同而失败；摊平成普通对象再比。
  const stored = db
    .prepare(
      `select cost_input as costInput, cost_output as costOutput,
              cost_cache_read as costCacheRead, cost_cache_write as costCacheWrite,
              cost_total as costTotal, currency as currency
       from model_usage where id = 'usage_model_1'`,
    )
    .get() as unknown as {
    costInput: number | null;
    costOutput: number | null;
    costCacheRead: number | null;
    costCacheWrite: number | null;
    costTotal: number | null;
    currency: string | null;
  };
  return { ...stored };
};

test("迁移补上成本列（六列都在）", async () => {
  await withDatabase((db) => {
    const names = columns(db);
    for (const column of [
      "cost_input",
      "cost_output",
      "cost_cache_read",
      "cost_cache_write",
      "cost_total",
      "currency",
    ]) {
      assert.ok(names.includes(column), `缺少列：${column}`);
    }
  });
});

test("写入成本后读回一致", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(
      db,
      usageRecord({
        costInput: 0.00014,
        costOutput: 0.00028,
        costCacheRead: 0.000014,
        costCacheWrite: 0.000175,
        costTotal: 0.000609,
        currency: "USD",
      }),
    );

    assert.deepEqual(costRow(db), {
      costInput: 0.00014,
      costCacheRead: 0.000014,
      costCacheWrite: 0.000175,
      costOutput: 0.00028,
      costTotal: 0.000609,
      currency: "USD",
    });
  });
});

test("没算过成本时留空——未知不是 0", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usageRecord());

    assert.deepEqual(costRow(db), {
      costInput: null,
      costCacheRead: null,
      costCacheWrite: null,
      costOutput: null,
      costTotal: null,
      currency: null,
    });
  });
});

test("同一 id 重放（upsert）时成本跟着更新，不被旧值覆盖", async () => {
  await withDatabase(async (db) => {
    await recordModelUsage(db, usageRecord({ costTotal: 1, currency: "CNY" }));
    assert.equal(costRow(db).costTotal, 1);

    // 价格表改动后重算（FR-10.4）走的就是这条路：同 id 覆盖写。
    await recordModelUsage(db, usageRecord({ costTotal: 2, currency: "USD" }));
    assert.deepEqual(costRow(db), {
      costInput: null,
      costCacheRead: null,
      costCacheWrite: null,
      costOutput: null,
      costTotal: 2,
      currency: "USD",
    });
  });
});
