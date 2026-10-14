import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { openStartupSqliteSessionStore } from "@luan/adapters/storage";
import { guardUsageBudget } from "@luan/core";
import type { ModelUsageRecord } from "@luan/contracts";

/**
 * 预算门禁读真实账本（PRD-Luan-Work.md FR-10.6）。
 *
 * 单测已经钉住判定本身（纯函数），这里钉**取数那一半**：预算的"已花多少"来自账本聚合，
 * 三个分支必须都对——超限拒绝、未超限放行、以及**一次都没算出价时放行**（没有证据就拒绝
 * 会让没配价格的用户被自己的预算锁死）。
 */

async function withStore<T>(
  run: (store: Awaited<ReturnType<typeof openStartupSqliteSessionStore>>) => Promise<T>,
): Promise<T> {
  const dir = await mkdtemp(join(tmpdir(), "luan-budget-preflight-"));
  const store = openStartupSqliteSessionStore({ dbPath: join(dir, "sessions.db") });
  try {
    await store.createSession({
      directory: "D:/workspace",
      id: "session-budget" as ModelUsageRecord["sessionID"],
      projectID: "project-budget" as Parameters<typeof store.createSession>[0]["projectID"],
      slug: "s",
      title: "t",
      version: "0.0.0",
    });
    return await run(store);
  } finally {
    store.close();
    await rm(dir, { force: true, recursive: true });
  }
}

const usage = (overrides: Partial<ModelUsageRecord>): ModelUsageRecord => ({
  attemptIndex: 0,
  id: `usage-${Math.random().toString(36).slice(2)}`,
  logicalRequestId: "logical-1",
  modelId: "model-1",
  providerId: "provider-1",
  querySource: "main",
  sessionID: "session-budget" as ModelUsageRecord["sessionID"],
  startedAt: Date.now(),
  status: "completed",
  ...overrides,
});

const runtimeWith = (
  store: Awaited<ReturnType<typeof openStartupSqliteSessionStore>>,
  usageBudget: Parameters<typeof guardUsageBudget>[0]["config"]["usageBudget"],
) => ({ config: { usageBudget }, sessionStore: store }) as never;

test("今日花费已超上限且动作为阻断：拒绝开启新轮次", async () => {
  await withStore(async (store) => {
    await store.recordModelUsage(usage({ costTotal: 12, inputTokens: 1, outputTokens: 0 }));
    const runtime = runtimeWith(store, { day: { action: "block", limit: 10 } });

    const result = await guardUsageBudget(runtime);

    assert.equal(result.blocked, true);
    assert.equal(result.scope, "day");
    assert.equal(result.limit, 10);
    assert.equal(result.spent, 12);
  });
});

test("未超限：放行", async () => {
  await withStore(async (store) => {
    await store.recordModelUsage(usage({ costTotal: 3, inputTokens: 1, outputTokens: 0 }));
    const result = await guardUsageBudget(
      runtimeWith(store, { day: { action: "block", limit: 10 } }),
    );

    assert.equal(result.blocked, false);
    assert.equal(result.spend.day, 3);
  });
});

test("有调用但一次都没算出价：没有证据就不拒绝（否则没配价的用户会被自己的预算锁死）", async () => {
  await withStore(async (store) => {
    await store.recordModelUsage(usage({ inputTokens: 1, outputTokens: 1 }));
    const result = await guardUsageBudget(
      runtimeWith(store, { day: { action: "block", limit: 1 } }),
    );

    assert.equal(result.blocked, false);
    assert.equal(result.spend.day, null);
  });
});

test("没配预算：不查账本就放行", async () => {
  await withStore(async (store) => {
    const result = await guardUsageBudget(runtimeWith(store, {}));
    assert.equal(result.blocked, false);
  });
});
