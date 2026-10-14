import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { ToolUsageRecord } from "@luan/contracts";
import { runSqliteSessionMigrations } from "../src/storage/session-store/migration-runner.js";
import {
  queryAppUsage,
  settleToolUsageMedia,
  upsertToolUsage,
} from "../src/storage/session-store/repositories/usage.js";

/**
 * 用量汇总里的成本与媒体用量（PRD-Luan-Work.md FR-10.12）。
 *
 * 这一层是"账本 → 界面"之间最容易出错的地方，两个坑都在这里钉住：
 *   ① **单位不能相加**：汇总按 (capability, unit) 分行，跨单位的数字不合并；
 *   ② **未知 ≠ 0**：一次都没算出成本时给 `null` 并给出"未计算次数"，
 *      而不是 0（0 会被读成免费，且掩盖"还有 N 次没算"这件事）。
 */

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
type DatabaseSyncInstance = InstanceType<typeof DatabaseSync>;

const NOW = Date.now();

async function withDatabase<T>(run: (db: DatabaseSyncInstance) => Promise<T>): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-app-usage-"));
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
const toolCall = (overrides: Partial<ToolUsageRecord> = {}): ToolUsageRecord => {
  sequence += 1;
  return {
    id: `usage_tool_${sequence}`,
    sessionID: "session-1" as ToolUsageRecord["sessionID"],
    // 保留期是 30 天：必须用"现在"，否则写入会被 pruneUsage 当场清掉。
    startedAt: NOW,
    status: "completed",
    toolCallID: `call-${sequence}`,
    toolName: "generate_image",
    ...overrides,
  };
};

const query = (db: DatabaseSyncInstance) =>
  queryAppUsage(db, { since: NOW - 60_000, until: NOW + 60_000, tzOffsetMs: 0 });

test("媒体用量按 (能力, 单位) 分行：张与秒不被合并成一个数", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(
      db,
      toolCall({
        costAmount: 0.08,
        usageCapability: "image",
        usageQuantity: 2,
        usageUnit: "image",
      }),
    );
    await upsertToolUsage(
      db,
      toolCall({
        costAmount: 0.5,
        toolName: "generate_video",
        usageCapability: "video",
        usageQuantity: 5,
        usageUnit: "second",
      }),
    );

    const result = await query(db);

    assert.deepEqual(result.media, [
      {
        callCount: 1,
        capability: "image",
        costAmount: 0.08,
        costUnknownCount: 0,
        quantity: 2,
        unit: "image",
      },
      {
        callCount: 1,
        capability: "video",
        costAmount: 0.5,
        costUnknownCount: 0,
        quantity: 5,
        unit: "second",
      },
    ]);
  });
});

test("同一能力的多次调用累加，且把'没算出成本'的次数单独数出来", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(
      db,
      toolCall({
        costAmount: 0.08,
        usageCapability: "image",
        usageQuantity: 2,
        usageUnit: "image",
      }),
    );
    // 没配价的那次：有成本语义（记了用量），但算不出金额。
    await upsertToolUsage(
      db,
      toolCall({ usageCapability: "image", usageQuantity: 1, usageUnit: "image" }),
    );

    const result = await query(db);

    assert.deepEqual(result.media, [
      {
        callCount: 2,
        capability: "image",
        costAmount: 0.08,
        costUnknownCount: 1,
        quantity: 3,
        unit: "image",
      },
    ]);
    assert.equal(result.toolTotals.toolCostAmount, 0.08);
    assert.equal(result.toolTotals.toolCostUnknownCount, 1, "未计算的次数要能显示出来");
  });
});

test("一次都没算出成本：金额是 null，不是 0", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(
      db,
      toolCall({ usageCapability: "tts", usageQuantity: 1.5, usageUnit: "thousand-chars" }),
    );

    const result = await query(db);

    assert.equal(result.toolTotals.toolCostAmount, null, "没算过不能显示成 0");
    assert.equal(result.toolTotals.toolCostUnknownCount, 1);
    assert.equal(result.media[0]?.costAmount, null);
  });
});

test("非媒体工具调用不进媒体汇总，也不计入'未计算'次数", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(db, toolCall({ toolName: "read" }));
    await upsertToolUsage(db, toolCall({ toolName: "bash" }));

    const result = await query(db);

    assert.deepEqual(result.media, []);
    assert.equal(result.toolTotals.toolCostAmount, null);
    assert.equal(
      result.toolTotals.toolCostUnknownCount,
      0,
      "read/bash 没有成本语义，不该被算成'未计算成本'",
    );
  });
});

test("免费额度（成本 0）与没算过（null）在汇总里可区分", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(
      db,
      toolCall({ costAmount: 0, usageCapability: "image", usageQuantity: 1, usageUnit: "image" }),
    );

    const result = await query(db);

    assert.equal(result.toolTotals.toolCostAmount, 0, "显式 0 是结论：这次免费");
    assert.equal(result.toolTotals.toolCostUnknownCount, 0);
  });
});

test("终态补账（FR-10.12）：按 (session, tool_call) 只补成本/用量四列，不碰别的列", async () => {
  await withDatabase(async (db) => {
    // 调用时只有句柄：成本/用量都还不知道（与后台化的 generate_video 同形）。
    await upsertToolUsage(
      db,
      toolCall({
        id: "usage_tool_settle",
        status: "completed",
        toolCallID: "call-settle",
        toolName: "generate_video",
      }),
    );

    await settleToolUsageMedia(db, {
      costAmount: 0.5,
      sessionID: "session-1",
      toolCallID: "call-settle",
      usageCapability: "video",
      usageQuantity: 5,
      usageUnit: "second",
    });

    const row = db
      .prepare(
        `select status, cost_amount, usage_capability, usage_unit, usage_quantity
         from tool_usage where session_id = 'session-1' and tool_call_id = 'call-settle'`,
      )
      .get() as Record<string, unknown>;
    assert.equal(row.status, "completed", "补账不动状态列");
    assert.equal(row.cost_amount, 0.5);
    assert.equal(row.usage_capability, "video");
    assert.equal(row.usage_unit, "second");
    assert.equal(row.usage_quantity, 5);

    // 汇总里这一次调用从"未知"变成"算出来了"。
    const summary = await query(db);
    assert.deepEqual(summary.media, [
      {
        callCount: 1,
        capability: "video",
        costAmount: 0.5,
        costUnknownCount: 0,
        quantity: 5,
        unit: "second",
      },
    ]);
  });
});

test("终态补账：空值不覆盖已有事实；不存在的行静默无操作", async () => {
  await withDatabase(async (db) => {
    await upsertToolUsage(
      db,
      toolCall({
        costAmount: 0.08,
        id: "usage_tool_keep",
        toolCallID: "call-keep",
        usageCapability: "image",
        usageQuantity: 2,
        usageUnit: "image",
      }),
    );

    // 第二次补账不带值时（例如终态拿不到时长），既有事实保持原样。
    await settleToolUsageMedia(db, {
      costAmount: 0.08,
      sessionID: "session-1",
      toolCallID: "call-keep",
    });

    const row = db
      .prepare(
        `select cost_amount, usage_capability, usage_quantity, usage_unit
         from tool_usage where tool_call_id = 'call-keep'`,
      )
      .get() as Record<string, unknown>;
    assert.equal(row.usage_capability, "image");
    assert.equal(row.usage_quantity, 2);
    assert.equal(row.usage_unit, "image");

    // 对不上的 (session, tool_call)：0 行受影响就是正确结果，不抛错。
    await settleToolUsageMedia(db, {
      costAmount: 1,
      sessionID: "session-1",
      toolCallID: "call-missing",
    });
  });
});
