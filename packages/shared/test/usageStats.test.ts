import assert from "node:assert/strict";
import test from "node:test";
import type { AppUsageSnapshot } from "../src/usage-stats.js";
import {
  APP_USAGE_RANGES,
  ESTIMATED_TOKEN_CHAR_DIVISOR,
  MCP_USAGE_QUOTA_LIMIT_TYPE,
  appUsageHeatmapCellSchema,
  appUsageSnapshotSchema,
} from "../src/usage-stats.js";

/**
 * App Usage 快照的跨进程契约（`appUsageSnapshotSchema` 同时是 quin-protocol 与 v4 的
 * `usageStats` 结果 schema，见 quin-protocol/index.ts:1624 与 quin-protocol-v4/transport.ts:749）。
 *
 * 这个模块自己几乎没有逻辑，它承重的地方在于**形状即协议**：host 聚合出的对象必须原样过这一关，
 * 否则渲染侧拿到的是解析失败或残值。所以这里钉的不是字段清单本身，而是几条边界口径：
 *   ① 空数据状态必须合法（全新用户没有一天数据，也要能返回快照，而不是抛错）；
 *   ② `null` 与「缺省」不是一回事——`null` 是"这次没算出来"，缺字段是协议破损，必须拒；
 *   ③ 热力图 level 只有 0–4 一档口径，越界即拒；
 *   ④ 成本"未计算（null）"与"免费（0）"必须分别原样穿过解析层。
 *
 * 负例都配了同结构的正例：先确认基准对象能过，再断言只改一处的变体不过，避免因其它原因"假通过"。
 */

const DAY_CELL = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  date: "2026-09-01",
  level: 2,
  totalTokens: 700,
  turnCount: 5,
  toolCallCount: 3,
  ...overrides,
});

const SUMMARY = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  totalTokens: 1234,
  inputTokens: 900,
  outputTokens: 334,
  reasoningTokens: 120,
  cacheCreationTokens: 40,
  cacheReadTokens: 500,
  cacheHitRate: 0.36,
  totalSessions: 3,
  totalTurns: 18,
  toolCallCount: 12,
  toolErrorRate: 0.08,
  modelErrorRate: 0.02,
  avgTimeToFirstTokenMs: 620,
  avgTurnDurationMs: 4200,
  activeDays: 4,
  currentStreakDays: 2,
  longestSessionMs: 5_400_000,
  longestStreakDays: 4,
  peakDayTokens: 700,
  favoriteModel: { modelId: "kimi-k2", totalTokens: 900, share: 0.73 },
  toolCostAmount: null,
  toolCostUnknownCount: 5,
  ...overrides,
});

/** 一份结构上完全合法的 App Usage 快照；负例全部由它改单点得到。 */
const SNAPSHOT = (overrides: Record<string, unknown> = {}): AppUsageSnapshot =>
  ({
    range: "all",
    generatedAt: 1_756_000_000_000,
    timeZone: "Asia/Shanghai",
    source: "agent-db",
    summary: SUMMARY(),
    heatmap: {
      startDate: "2026-09-01",
      endDate: "2026-09-02",
      maxTokens: 700,
      weeks: [{ weekIndex: 0, days: [DAY_CELL(), null] }],
    },
    dailyModelUsage: [{ date: "2026-09-01", models: [{ modelId: "kimi-k2", totalTokens: 700 }] }],
    models: [
      {
        modelId: "kimi-k2",
        totalTokens: 700,
        inputTokens: 500,
        outputTokens: 200,
        requestCount: 5,
        share: 1,
      },
    ],
    tools: [
      { toolName: "search", callCount: 3, errorCount: 1, errorRate: 0.33, avgDurationMs: 1200 },
    ],
    media: [
      {
        capability: "image",
        unit: "image",
        quantity: 3,
        costAmount: 0.16,
        costUnknownCount: 1,
        callCount: 2,
      },
    ],
    ...overrides,
  }) as unknown as AppUsageSnapshot;

const omit = (source: Record<string, unknown>, key: string): Record<string, unknown> => {
  const copy = { ...source };
  delete copy[key];
  return copy;
};

test("基准快照本身合法：完整对象能被协议 schema 接受", () => {
  const parsed = appUsageSnapshotSchema.safeParse(SNAPSHOT());

  assert.equal(parsed.success, true, JSON.stringify(parsed.error?.issues));
  assert.deepEqual(parsed.data, SNAPSHOT());
});

test("模块常量：换算分母与 range 取值就是对外契约", () => {
  // 字符↔估算 token 的换算基准：CLI 侧按 chars / DIVISOR 估 token，monitor 侧按 tokens * DIVISOR 还原字符。
  assert.equal(ESTIMATED_TOKEN_CHAR_DIVISOR, 3);
  assert.equal(Number.isInteger(ESTIMATED_TOKEN_CHAR_DIVISOR), true);
  assert.ok(ESTIMATED_TOKEN_CHAR_DIVISOR > 1);

  // UI 的 range 切换与两处协议入参都引用这个数组，增删即改协议。
  assert.deepEqual([...APP_USAGE_RANGES], ["all", "7d", "30d"]);
});

test("按日模型分项可穿透解析；旧 host 只带 totalTokens 仍合法", () => {
  const detailed = {
    date: "2026-09-01",
    models: [
      {
        modelId: "kimi-k2",
        totalTokens: 700,
        inputTokens: 500,
        outputTokens: 200,
        reasoningTokens: 20,
        cacheReadTokens: 300,
        requestCount: 2,
      },
    ],
  };
  const parsed = appUsageSnapshotSchema.parse(SNAPSHOT({ dailyModelUsage: [detailed] }));
  // zod 默认会剥掉未声明字段；这里必须原样保留，否则今日三项到 UI 就丢了。
  assert.deepEqual(parsed.dailyModelUsage, [detailed]);

  // 旧 host 的按日行只有 modelId + totalTokens：分项全部 optional，不能被判非法。
  const legacy = { date: "2026-09-01", models: [{ modelId: null, totalTokens: 1 }] };
  assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ dailyModelUsage: [legacy] })).success, true);
});

test("range：枚举内三种取值全过，枚举外一律拒", () => {
  for (const range of APP_USAGE_RANGES) {
    assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ range })).success, true, range);
  }

  // 同结构、只改 range 的变体必须失败（CodingPlan 的 today 不能混进 App Usage）。
  for (const range of ["today", "7D", "1d", ""]) {
    assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ range })).success, false, range);
  }
});

test("热力图 level 只有 0–4：0 与 4 过，5 与 -1 拒", () => {
  assert.equal(appUsageHeatmapCellSchema.safeParse(DAY_CELL({ level: 0 })).success, true);
  assert.equal(appUsageHeatmapCellSchema.safeParse(DAY_CELL({ level: 4 })).success, true);

  assert.equal(appUsageHeatmapCellSchema.safeParse(DAY_CELL({ level: 5 })).success, false);
  assert.equal(appUsageHeatmapCellSchema.safeParse(DAY_CELL({ level: -1 })).success, false);
  // 字符串数字不算 level。
  assert.equal(appUsageHeatmapCellSchema.safeParse(DAY_CELL({ level: "3" })).success, false);

  // 越界 level 出现在完整快照里同样要拒（不是快照另抄了一份枚举）。
  const heatmap = {
    startDate: "2026-09-01",
    endDate: "2026-09-02",
    maxTokens: 700,
    weeks: [{ weekIndex: 0, days: [DAY_CELL({ level: 5 })] }],
  };
  assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ heatmap })).success, false);
});

test("空数据状态合法：零值 + 空数组 + null 能组成一张快照", () => {
  const empty = SNAPSHOT({
    summary: SUMMARY({
      totalTokens: 0,
      inputTokens: 0,
      outputTokens: 0,
      reasoningTokens: 0,
      cacheCreationTokens: 0,
      cacheReadTokens: 0,
      cacheHitRate: 0,
      totalSessions: 0,
      totalTurns: 0,
      toolCallCount: 0,
      toolErrorRate: 0,
      modelErrorRate: 0,
      avgTimeToFirstTokenMs: null,
      avgTurnDurationMs: null,
      activeDays: 0,
      currentStreakDays: 0,
      longestSessionMs: 0,
      longestStreakDays: 0,
      peakDayTokens: 0,
      favoriteModel: null,
      toolCostUnknownCount: 0,
    }),
    heatmap: { startDate: null, endDate: null, maxTokens: 0, weeks: [] },
    dailyModelUsage: [],
    models: [],
    tools: [],
    media: [],
  });

  assert.equal(appUsageSnapshotSchema.safeParse(empty).success, true);
});

test("null 与缺省不是一回事：可空字段必须显式写 null", () => {
  const withNulls = SNAPSHOT({
    range: "7d",
    summary: SUMMARY({ avgTimeToFirstTokenMs: null, avgTurnDurationMs: null, favoriteModel: null }),
    heatmap: { startDate: null, endDate: null, maxTokens: 0, weeks: [] },
    tools: [{ toolName: "search", callCount: 0, errorCount: 0, errorRate: 0, avgDurationMs: null }],
  });
  assert.equal(appUsageSnapshotSchema.safeParse(withNulls).success, true);

  // 同一份对象，只是把 null 换成"这个键不存在"，就必须失败。
  const summary = omit(
    SUMMARY({ avgTimeToFirstTokenMs: null, avgTurnDurationMs: null, favoriteModel: null }),
    "avgTimeToFirstTokenMs",
  );
  assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ summary })).success, false);

  const heatmap = omit({ startDate: null, endDate: null, maxTokens: 0, weeks: [] }, "startDate");
  assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ heatmap })).success, false);

  // 显式 undefined 与缺键同解：可空 ≠ 可省。
  assert.equal(
    appUsageSnapshotSchema.safeParse(
      SNAPSHOT({ summary: SUMMARY({ avgTurnDurationMs: undefined }) }),
    ).success,
    false,
  );
});

test("顶层字段一个都不能省：缺任一字段即解析失败", () => {
  for (const key of Object.keys(SNAPSHOT())) {
    assert.equal(
      appUsageSnapshotSchema.safeParse(omit(SNAPSHOT(), key)).success,
      false,
      `缺少 ${key} 仍解析成功，说明该字段变成了可省`,
    );
  }
});

test("未计算 ≠ 免费：toolCostAmount / media.costAmount 的 null 与 0 原样穿过解析", () => {
  const parsed = appUsageSnapshotSchema.parse(
    SNAPSHOT({ summary: SUMMARY({ toolCostAmount: null, toolCostUnknownCount: 3 }) }),
  );
  assert.equal(parsed.summary.toolCostAmount, null);
  assert.equal(parsed.summary.toolCostUnknownCount, 3);

  const zero = appUsageSnapshotSchema.parse(SNAPSHOT({ summary: SUMMARY({ toolCostAmount: 0 }) }));
  assert.equal(zero.summary.toolCostAmount, 0);
  assert.notEqual(zero.summary.toolCostAmount, null);

  const media = appUsageSnapshotSchema.parse(
    SNAPSHOT({
      media: [
        {
          capability: "image",
          unit: "image",
          quantity: 3,
          costAmount: null,
          costUnknownCount: 3,
          callCount: 3,
        },
        {
          capability: "video",
          unit: "second",
          quantity: 5,
          costAmount: 0,
          costUnknownCount: 0,
          callCount: 1,
        },
      ],
    }),
  );
  assert.deepEqual(
    media.media.map((row) => row.costAmount),
    [null, 0],
  );
});

test("媒体行逐 (能力, 单位) 保留：不合并、不改顺序，行内字段缺一不可", () => {
  const rows = [
    {
      capability: "image",
      unit: "image",
      quantity: 2,
      costAmount: 0.08,
      costUnknownCount: 1,
      callCount: 2,
    },
    {
      capability: "image",
      unit: "megapixel",
      quantity: 6,
      costAmount: null,
      costUnknownCount: 3,
      callCount: 3,
    },
  ];
  const parsed = appUsageSnapshotSchema.parse(SNAPSHOT({ media: rows }));
  assert.deepEqual(parsed.media, rows);

  // 同一能力的另一种单位不能被折成一行，缺少 costUnknownCount 的行则不合法。
  const [first] = rows;
  assert.equal(
    appUsageSnapshotSchema.safeParse(SNAPSHOT({ media: [omit(first!, "costUnknownCount")] }))
      .success,
    false,
  );
  assert.equal(
    appUsageSnapshotSchema.safeParse(SNAPSHOT({ media: [omit(first!, "capability")] })).success,
    false,
  );
  assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ media: [] })).success, true);
});

test("未知模型可以为 null，工具必须有名字", () => {
  const models = [
    {
      modelId: null,
      totalTokens: 700,
      inputTokens: 500,
      outputTokens: 200,
      requestCount: 5,
      share: 1,
    },
  ];
  assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ models })).success, true);
  assert.equal(
    appUsageSnapshotSchema.safeParse(SNAPSHOT({ models: [omit(models[0]!, "modelId")] })).success,
    false,
  );

  assert.equal(
    appUsageSnapshotSchema.safeParse(
      SNAPSHOT({
        tools: [{ toolName: null, callCount: 0, errorCount: 0, errorRate: 0, avgDurationMs: null }],
      }),
    ).success,
    false,
  );
});

test("数值字段不做字符串强制转换，非有限数也不放行", () => {
  assert.equal(
    appUsageSnapshotSchema.safeParse(SNAPSHOT({ summary: SUMMARY({ totalTokens: "1234" }) }))
      .success,
    false,
  );
  assert.equal(
    appUsageSnapshotSchema.safeParse(SNAPSHOT({ generatedAt: "1756000000000" })).success,
    false,
  );
  // JSON 里 1e999 会 parse 成 Infinity，不能让它在快照里冒充一个统计值。
  assert.equal(
    appUsageSnapshotSchema.safeParse(SNAPSHOT({ generatedAt: Infinity })).success,
    false,
  );
  assert.equal(
    appUsageSnapshotSchema.safeParse(SNAPSHOT({ summary: SUMMARY({ cacheHitRate: Number.NaN }) }))
      .success,
    false,
  );
});

test("source 固定 agent-db：别处的用量来源（local / monitor 等）不能冒充 App Usage", () => {
  assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ source: "agent-db" })).success, true);
  for (const source of ["local", "bigmodel-monitor", ""]) {
    assert.equal(appUsageSnapshotSchema.safeParse(SNAPSHOT({ source })).success, false, source);
  }
});

test("额度类型继续从这里再导出，且不与 quota 既有类别撞名", () => {
  // usage-quota.ts 经 usage-stats.ts 单向 re-export，既有 import 路径保持可用。
  assert.equal(MCP_USAGE_QUOTA_LIMIT_TYPE, "MCP_USAGE_LIMIT");
  // 复用 TOKENS_LIMIT / TIME_LIMIT 会让 MCP 汇总额度被现有 findCodingPlanQuotaLimit 误命中。
  assert.notEqual(MCP_USAGE_QUOTA_LIMIT_TYPE, "TOKENS_LIMIT");
  assert.notEqual(MCP_USAGE_QUOTA_LIMIT_TYPE, "TIME_LIMIT");
});
