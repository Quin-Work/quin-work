import assert from "node:assert/strict";
import test from "node:test";
import type { AppUsageQueryResult } from "@quin/contracts";
import { buildAppUsageSnapshot } from "../src/quin-protocol/usage-stats-builder.js";

/**
 * 用量快照的构建（PRD-Quin-Work.md FR-10.12）。
 *
 * 这里断言的是**协议层不会把"未知"抹平**：`toolCostAmount` 为 null 时必须原样出现在
 * 快照里（不能变成 0），媒体用量必须逐 (能力, 单位) 带过去（不能合并成一个数），
 * 且"未计算成本"的次数要一起给出——否则界面只能显示"花了 X"，而真实情况是"X 还没算全"。
 */

const SINCE = 1_700_000_000_000;
const UNTIL = SINCE + 86_400_000;

const emptyResult = (overrides: Partial<AppUsageQueryResult> = {}): AppUsageQueryResult => ({
  dayModels: [],
  days: [],
  media: [],
  models: [],
  toolTotals: {
    toolCallCount: 0,
    toolCostAmount: null,
    toolCostUnknownCount: 0,
    toolErrorCount: 0,
  },
  tools: [],
  totals: {
    avgTimeToFirstTokenMs: null,
    cacheCreationTokens: 0,
    cacheReadTokens: 0,
    inputTokens: 0,
    modelErrorCount: 0,
    modelRequestCount: 0,
    outputTokens: 0,
    reasoningTokens: 0,
    totalTokens: 0,
  },
  turnTotals: { avgTurnDurationMs: null, longestSessionMs: 0, totalSessions: 0, totalTurns: 0 },
  ...overrides,
});

const build = (result: AppUsageQueryResult) =>
  buildAppUsageSnapshot(result, {
    generatedAt: UNTIL,
    range: "7d",
    since: SINCE,
    timeZone: "UTC",
    tzOffsetMs: 0,
    until: UNTIL,
  });

test("媒体用量逐 (能力, 单位) 进快照：不在协议层被合并", () => {
  const snapshot = build(
    emptyResult({
      media: [
        {
          callCount: 2,
          capability: "image",
          costAmount: 0.16,
          costUnknownCount: 1,
          quantity: 3,
          unit: "image",
        },
        {
          callCount: 1,
          capability: "video",
          costAmount: null,
          costUnknownCount: 1,
          quantity: 5,
          unit: "second",
        },
      ],
      toolTotals: {
        toolCallCount: 3,
        toolCostAmount: 0.16,
        toolCostUnknownCount: 2,
        toolErrorCount: 0,
      },
    }),
  );

  assert.deepEqual(snapshot.media, [
    {
      callCount: 2,
      capability: "image",
      costAmount: 0.16,
      costUnknownCount: 1,
      quantity: 3,
      unit: "image",
    },
    {
      callCount: 1,
      capability: "video",
      costAmount: null,
      costUnknownCount: 1,
      quantity: 5,
      unit: "second",
    },
  ]);
  assert.equal(snapshot.summary.toolCostAmount, 0.16);
  assert.equal(snapshot.summary.toolCostUnknownCount, 2);
});

test("一次都没算出成本：快照里是 null（不是 0），且未计算次数原样保留", () => {
  const snapshot = build(
    emptyResult({
      toolTotals: {
        toolCallCount: 1,
        toolCostAmount: null,
        toolCostUnknownCount: 1,
        toolErrorCount: 0,
      },
    }),
  );

  assert.equal(snapshot.summary.toolCostAmount, null);
  assert.equal(snapshot.summary.toolCostUnknownCount, 1);
  assert.deepEqual(snapshot.media, []);
});
