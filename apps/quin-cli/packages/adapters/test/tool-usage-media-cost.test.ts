import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { ToolUsageRecord } from "@quin/contracts";
import { runSqliteSessionMigrations } from "../src/storage/session-store/migration-runner.js";
import { upsertToolUsage } from "../src/storage/session-store/repositories/usage.js";

/**
 * 媒体成本与用量进工具账本（PRD-Quin-Work.md FR-10.12）。
 *
 * 两条口径要钉住：
 *   ① **单位不同不能相加**：用量必须自带单位（image / second / minute / thousand-chars），
 *      否则"3 张图 + 3 秒视频 = 6"这种没有意义的和迟早会出现在报表里；
 *   ② **缺省 = 未知，不是 0**：没算过成本时写 null，写 0 会让账本把"没算过"读成"免费"。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
type DatabaseSyncInstance = InstanceType<typeof DatabaseSync>;

async function withDatabase<T>(run: (db: DatabaseSyncInstance) => T | Promise<T>): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "quin-tool-usage-"));
  const dbPath = join(directory, "sessions.db");
  const db = new DatabaseSync(dbPath);
  try {
    runSqliteSessionMigrations(db, dbPath);
    db.prepare(
      `insert into session (id, project_id, slug, directory, title, version, time_created, time_updated)
       values (?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run("session-1", "project-1", "s", "/workspace", "t", "0.0.0", 1, 1);
    // 必须 await：调用方是 async，提前 close 会让读取报 "database is not open"。
    return await run(db);
  } finally {
    db.close();
    await rm(directory, { force: true, recursive: true });
  }
}

const columns = (db: DatabaseSyncInstance): string[] =>
  (db.prepare("pragma table_info(tool_usage)").all() as unknown as { name: string }[]).map(
    (row) => row.name,
  );

const usageRecord = (overrides: Partial<ToolUsageRecord> = {}): ToolUsageRecord => ({
  id: "usage_tool_1",
  sessionID: "session-1" as ToolUsageRecord["sessionID"],
  status: "completed",
  // 必须用"现在"：账本有 30 天保留期，写一个过去的时间戳会被 pruneUsage 当场清掉。
  startedAt: Date.now(),
  toolCallID: "call-1",
  toolName: "generate_image",
  ...overrides,
});

const row = (db: DatabaseSyncInstance) => {
  // node:sqlite 返回**无原型**对象，deepStrictEqual 会因原型不同而失败；摊平成普通对象再比。
  const stored = db
    .prepare(
      `select cost_amount as costAmount, usage_capability as usageCapability,
              usage_unit as usageUnit, usage_quantity as usageQuantity
       from tool_usage where id = 'usage_tool_1'`,
    )
    .get() as unknown as {
    costAmount: number | null;
    usageCapability: string | null;
    usageQuantity: number | null;
    usageUnit: string | null;
  };
  return { ...stored };
};

test("迁移 0023：工具账本多出成本与用量四列", async () => {
  await withDatabase((db) => {
    const names = columns(db);
    for (const name of ["cost_amount", "usage_capability", "usage_unit", "usage_quantity"]) {
      assert.ok(names.includes(name), `缺列 ${name}：${names.join(", ")}`);
    }
  });
});

test("写入图像用量：能力/单位/数量与成本一起落库（单位必须自带）", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(
      db,
      usageRecord({
        costAmount: 0.08,
        usageCapability: "image",
        usageQuantity: 2,
        usageUnit: "image",
      }),
    );

    assert.deepEqual(row(db), {
      costAmount: 0.08,
      usageCapability: "image",
      usageQuantity: 2,
      usageUnit: "image",
    });
  });
});

test("没报成本与用量：写 null（未知），不是 0（免费）", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(db, usageRecord({ toolName: "read" }));

    const stored = row(db);
    assert.equal(stored.costAmount, null, "没算过不能写成 0");
    assert.equal(stored.usageQuantity, null);
    assert.equal(stored.usageUnit, null);
  });
});

test("两次 upsert：后一次不带成本时不得抹掉先写的成本（coalesce 语义）", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(
      db,
      usageRecord({
        costAmount: 0.5,
        usageCapability: "video",
        usageQuantity: 5,
        usageUnit: "second",
      }),
    );
    // 第二次是"补状态"的写入（例如运行中 → 已完成），它不带成本。
    await upsertToolUsage(db, usageRecord({ status: "completed" }));

    assert.deepEqual(row(db), {
      costAmount: 0.5,
      usageCapability: "video",
      usageQuantity: 5,
      usageUnit: "second",
    });
  });
});

test("成本为 0 是真值：显式 0 必须落成 0，而不是被当成没配", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(
      db,
      usageRecord({
        costAmount: 0,
        usageCapability: "tts",
        usageQuantity: 0.5,
        usageUnit: "thousand-chars",
      }),
    );

    assert.equal(row(db).costAmount, 0);
  });
});
