import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { openStartupSqliteSessionStore } from "@quin/adapters/storage";
import { v4UsageRecostResultSchema } from "@quin/shared/quin-protocol-v4";
import type {
  ModelUsageCostUpdateInput,
  ModelUsageRecord,
  ModelUsageRecostRow,
} from "@quin/contracts";

import { recostModelUsage, type RecostModelUsageInput } from "../src/usage-recost.js";
import { exportUsage, recostUsage } from "../src/quin-protocol/server-operations.js";

/**
 * 历史成本重算的执行者（PRD-Quin-Work.md FR-10.4）。
 *
 * 计划器已经在 core 侧钉住了"要写哪些行"，这里钉的是**执行语义**：
 * 默认不写库、`apply` 只写计划里的行、以及调用方能拿到"为什么没动"的分类。
 */

const PRICE = { inputPerMillionTokens: 1, outputPerMillionTokens: 2 };

function row(overrides: Partial<ModelUsageRecostRow> = {}): ModelUsageRecostRow {
  return {
    cacheCreationInputTokens: null,
    cacheReadInputTokens: null,
    costTotal: null,
    id: "usage-1",
    inputTokens: 1_000_000,
    modelId: "model-1",
    outputTokens: 0,
    providerId: "provider-1",
    ...overrides,
  };
}

/** 记账用的假账本：只实现重算读写面，写入会被逐条记录下来。 */
function fakeStore(rows: readonly ModelUsageRecostRow[]) {
  const writes: ModelUsageCostUpdateInput[] = [];
  const queries: Array<{ since?: number; until?: number; limit?: number }> = [];
  const store = {
    async listModelUsageForRecost(input: { since?: number; until?: number; limit?: number }) {
      queries.push(input);
      return [...rows];
    },
    async updateModelUsageCost(input: ModelUsageCostUpdateInput) {
      writes.push(input);
    },
  };
  return { queries, store, writes };
}

const resolvePricing = ({ providerId }: { providerId: string }) =>
  providerId === "provider-1" ? { text: PRICE } : undefined;

test("dry run 不写库，但仍报告待重算行数", async () => {
  const { store, writes } = fakeStore([row()]);
  const report = await recostModelUsage({ resolvePricing, store });

  assert.equal(report.applied, false);
  assert.equal(report.scanned, 1);
  assert.equal(report.updated, 1);
  assert.deepEqual(writes, []);
});

test("执行结果必须原样通过 v4 线上契约（形状漂移在测试里就被拦下）", async () => {
  const { store } = fakeStore([row({ costTotal: 99 })]);
  const report = await recostModelUsage({ resolvePricing, store });

  // 报告形状是界面与 CLI 共用的口径；线上 schema 是它的正式合同。
  const parsed = v4UsageRecostResultSchema.safeParse(report);
  assert.equal(parsed.success, true, JSON.stringify(parsed.error?.issues ?? []));
});

test("apply 只写计划里的行，并带上金额分项", async () => {
  const { store, writes } = fakeStore([
    row({ id: "u-cost", costTotal: 99 }),
    row({ id: "u-same", costTotal: 1 }),
    row({ id: "u-nopricing", providerId: "provider-2" }),
    row({ id: "u-notokens", inputTokens: null, outputTokens: 0 }),
  ]);
  const report = await recostModelUsage({ apply: true, resolvePricing, store });

  assert.equal(report.applied, true);
  assert.equal(report.scanned, 4);
  assert.equal(report.updated, 1);
  assert.equal(report.unchanged, 1);
  assert.equal(report.skippedNoPricing, 1);
  assert.equal(report.skippedNoUsage, 1);
  assert.deepEqual(
    writes.map((write) => write.id),
    ["u-cost"],
  );
  // 1 元/百万输入 token × 1,000,000 token = 1
  assert.equal(writes[0]?.costInput, 1);
  assert.equal(writes[0]?.costTotal, 1);
});

test("窗口与上限原样传给账本读取面", async () => {
  const { queries, store } = fakeStore([]);
  await recostModelUsage({ limit: 7, resolvePricing, since: 100, store, until: 200 });

  assert.deepEqual(queries, [{ limit: 7, since: 100, until: 200 }]);
});

test("没有定价来源时一行也不写（不销毁原有金额）", async () => {
  const { store, writes } = fakeStore([row({ costTotal: 42 })]);
  const report = await recostModelUsage({
    apply: true,
    resolvePricing: () => undefined,
    store,
  } satisfies RecostModelUsageInput);

  assert.equal(report.skippedNoPricing, 1);
  assert.equal(report.updated, 0);
  assert.deepEqual(writes, []);
});

/**
 * v4 入口（`v4/usage/recost`）的收口：协议层只做三件事——解析参数、取定价、取账本。
 * 这里钉的是**两种"缺东西"必须报错**，而不是静默返回 0 行：
 * 静默返回会让界面显示"没有需要重算的行"，而真实原因是价格表根本不可用。
 */
test("v4 入口：价格表不可用时明确报错，不假装没有可重算的行", async () => {
  await assert.rejects(recostUsage({ deps: {} } as never, {}), /provider_pricing_unavailable/u);
});

test("v4 入口：账本不支持重算写面时同样明确报错", async () => {
  await assert.rejects(
    recostUsage({ deps: { resolveModelPricing: resolvePricing } } as never, {}),
    /usage_store_unavailable/u,
  );
});

test("v4 入口：缺省只出计划（apply 不写库），显式 apply 才写", async () => {
  const { store, writes } = fakeStore([row({ costTotal: 99, id: "usage-v4" })]);
  const context = {
    deps: { resolveModelPricing: resolvePricing, sessionStore: store },
  } as never;

  const planned = await recostUsage(context, {});
  assert.equal(planned.applied, false);
  assert.equal(planned.updated, 1);
  assert.deepEqual(writes, []);

  const applied = await recostUsage(context, { apply: true });
  assert.equal(applied.applied, true);
  assert.deepEqual(
    writes.map((write) => write.id),
    ["usage-v4"],
  );
});

test("v4 入口：非法参数按协议错误拒绝（写通道不接受未知字段）", async () => {
  const { store } = fakeStore([]);
  const context = {
    deps: { resolveModelPricing: resolvePricing, sessionStore: store },
  } as never;

  await assert.rejects(recostUsage(context, { dryRun: true }), /Invalid params/u);
});
test("真实会话库：改了价格后重算会写入金额，再跑一次零写入", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-recost-store-"));
  const dbPath = join(directory, "sessions.db");
  const store = openStartupSqliteSessionStore({ dbPath });
  try {
    // model_usage 有 session 外键：先按真实路径建一个会话，再记一条用量。
    await store.createSession({
      directory: "D:/workspace",
      id: "session-real" as ModelUsageRecord["sessionID"],
      projectID: "project-real" as Parameters<typeof store.createSession>[0]["projectID"],
      slug: "s",
      title: "t",
      version: "0.0.0",
    });
    await store.recordModelUsage({
      attemptIndex: 0,
      id: "usage-real",
      inputTokens: 1_000_000,
      logicalRequestId: "logical-real",
      modelId: "model-1",
      outputTokens: 1_000_000,
      providerId: "provider-1",
      querySource: "main",
      sessionID: "session-real" as ModelUsageRecord["sessionID"],
      startedAt: Date.now(),
      status: "completed",
    });

    const first = await recostModelUsage({ apply: true, resolvePricing, store });
    assert.equal(first.updated, 1);

    const usage = await store.queryAppUsage({
      since: 0,
      tzOffsetMs: 0,
      until: Date.now() + 60_000,
    });
    // 1 元/百万输入 + 2 元/百万输出，各 100 万 token
    assert.equal(usage.totals.modelCostTotal, 3);
    assert.equal(usage.totals.modelCostUnknownCount, 0);

    // 幂等：价格没再变，第二次重算什么都不该写。
    const second = await recostModelUsage({ apply: true, resolvePricing, store });
    assert.equal(second.updated, 0);
    assert.equal(second.unchanged, 1);
  } finally {
    store.close();
    await rm(directory, { force: true, recursive: true });
  }
});

/**
 * v4 导出入口（FR-10.11）：与重算一样是"解析参数 → 取账本"，但方向相反——
 * 它是只读的，所以**不需要价格表**，而需要账本的导出读面。
 */
test("v4 导出入口：缺读面时报错，而不是返回空表头", async () => {
  await assert.rejects(
    exportUsage({ deps: {} } as never, { format: "csv" }),
    /usage_store_unavailable/u,
  );
});

test("v4 导出入口：按协议上限裁行数（不接受调用方放大）", async () => {
  const queries: Array<{ limit?: number }> = [];
  const mediaQueries: Array<{ limit?: number }> = [];
  const context = {
    deps: {
      sessionStore: {
        async listModelUsageForExport(input: { limit?: number }) {
          queries.push(input);
          return [];
        },
        async listToolUsageForExport(input: { limit?: number }) {
          mediaQueries.push(input);
          return [];
        },
      },
    },
  } as never;

  const result = await exportUsage(context, { format: "csv" });
  assert.equal(result.format, "csv");
  assert.equal(result.rowCount, 0);
  assert.equal(result.truncated, false);
  assert.equal(queries[0]?.limit, 2_000, "缺省按界面路径上限取数");

  // 调用方自己给一个更小的上限：听他的。
  await exportUsage(context, { format: "json", limit: 50 });
  assert.equal(queries[1]?.limit, 50);
  // 放大：schema 直接拒（不让一次导出顶爆单帧上限）。
  await assert.rejects(exportUsage(context, { format: "csv", limit: 9_999 }), /Invalid params/u);

  // 媒体明细走另一条读面（单位不同，不并进文本表）。
  const media = await exportUsage(context, { format: "csv", kind: "media" });
  assert.equal(media.kind, "media");
  assert.equal(media.rowCount, 0);
  assert.equal(mediaQueries.length, 1);
  assert.equal(queries.length, 2, "媒体导出不该再打一次文本读面");
});
