import assert from "node:assert/strict";
import test from "node:test";
import type { ToolUsageRecord } from "@luan/contracts";
import { recordToolUsageFromResult } from "../src/runtime/methods/turn-tool-usage.js";

/**
 * 工具账本写入（PRD-Luan-Work.md FR-10.12）。
 *
 * 这一层是"工具自己报了什么"到"账本里记了什么"的桥：只有工具**报出来**的成本与用量才会落库，
 * 没报就是未知（字段缺席），绝不写 0——写 0 会让账本把"没算过"读成"免费"。
 */

function harness() {
  const writes: ToolUsageRecord[] = [];
  const runtime = {
    logger: undefined,
    registry: {
      get: () => ({
        metadata: { destructive: false, readOnly: false, sideEffectScope: "network" as const },
      }),
    },
    sessionId: "session-1",
    sessionStore: {
      pruneUsage: async () => {},
      recordModelUsage: async () => {},
      upsertToolUsage: async (record: ToolUsageRecord) => {
        writes.push(record);
      },
      upsertTurnUsage: async () => {},
    },
  };
  return { runtime, writes };
}

const resultOf = (output: unknown) =>
  ({
    completedAt: new Date(2_000),
    durationMs: 10,
    output,
    startedAt: new Date(1_000),
    success: true,
    toolCallId: "call-1",
    toolName: "generate_image",
  }) as never;

const trace = { traceId: "trace-1", turnId: "turn-1" } as never;

test("工具报了成本与用量：一起落库，且单位与能力原样保留", async () => {
  const { runtime, writes } = harness();

  await recordToolUsageFromResult(
    runtime as never,
    resultOf({
      cost: { amount: 0.08 },
      usage: { capability: "image", quantity: 2, unit: "image" },
    }),
    trace,
  );

  assert.equal(writes.length, 1);
  assert.equal(writes[0]?.costAmount, 0.08);
  assert.equal(writes[0]?.usageCapability, "image");
  assert.equal(writes[0]?.usageQuantity, 2);
  assert.equal(writes[0]?.usageUnit, "image");
});

test("成本未知（{unknown:true}）：不写 0，字段整项缺席", async () => {
  const { runtime, writes } = harness();

  await recordToolUsageFromResult(runtime as never, resultOf({ cost: { unknown: true } }), trace);

  const record = writes[0] as Record<string, unknown>;
  assert.equal(Object.hasOwn(record, "costAmount"), false, "未知不能写成 0");
  assert.equal(Object.hasOwn(record, "usageQuantity"), false);
});

test("成本真的是 0：照写 0（免费额度是结论，不是未知）", async () => {
  const { runtime, writes } = harness();

  await recordToolUsageFromResult(runtime as never, resultOf({ cost: { amount: 0 } }), trace);

  assert.equal(writes[0]?.costAmount, 0);
});

test("用量形状不对（单位缺失）：当作没有用量，不猜也不抛", async () => {
  const { runtime, writes } = harness();

  await recordToolUsageFromResult(
    runtime as never,
    resultOf({ cost: { amount: 1 }, usage: { capability: "image", quantity: 2 } }),
    trace,
  );

  const record = writes[0] as Record<string, unknown>;
  assert.equal(record["costAmount"], 1, "成本照写");
  assert.equal(Object.hasOwn(record, "usageUnit"), false, "没有合法单位就不记用量");
});

test("失败的工具调用：即便结果里带着成本也不记账（失败不该产生费用记录）", async () => {
  const { runtime, writes } = harness();

  await recordToolUsageFromResult(
    runtime as never,
    {
      ...(resultOf({
        cost: { amount: 9 },
        usage: { capability: "image", quantity: 1, unit: "image" },
      }) as object),
      success: false,
    } as never,
    trace,
  );

  assert.equal(writes[0]?.status, "error");
  assert.equal(Object.hasOwn(writes[0] as object, "costAmount"), false);
});
