import assert from "node:assert/strict";
import test from "node:test";
import { VIDEO_INPUT_MAX_BYTES } from "../src/quin-media-policy.js";
import {
  DELIVERY_PROFILES,
  PROTOCOL_V4_LIMITS,
  V4_WIRE_PROTOCOL_VERSION,
  conversationRowTargetSchema,
  streamablePathSchema,
  timestampSchema,
} from "../src/quin-protocol-v4/core.js";
import type { DeliveryProfileName, StreamablePath } from "../src/quin-protocol-v4/core.js";
import type { ConversationDelta } from "../src/quin-protocol-v4/delta.js";
import { filterConversationDeltasForProfile } from "../src/quin-protocol-v4/profiles.js";

/**
 * Quin Protocol v4 数据模型底座（`packages/shared/src/quin-protocol-v4/core.ts`）的可观察契约。
 *
 * 这个模块没有逻辑，只有几张 schema 与常量表，所以契约只能从三个方向钉：
 *
 * 1. schema 的**边界**：合法形状必须过，越界、类型不符与未知字段必须被拒。每条负例都先
 *    给出同结构的合法基准，避免负例因为别的原因失败而假通过。
 * 2. profile 表的**分工**：两个 profile 对同一份 delta 流的取舍必须真的不同；表里漏掉某个
 *    可流式路径时，`profiles.ts` 的 `streamPaths[delta.path]` 会读到 undefined 并静默丢内容。
 * 3. 限额表的**自洽**：各组上限之间的覆盖关系不能反（例如 stat 上限低于预览上限，会让
 *    「容量超限」这种本应确定阻断的分类被降级成 deferred）。
 *
 * 两处最容易被"按命名推测"骗到的地方单独钉住：`entityId` 的 trim 会改写 parse 的输出值；
 * zod 4 的 `z.number()` 连 ±Infinity 都拒（不只是 NaN），且不做任何解析或取整。
 */

const rowTarget = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  rowId: 3,
  entityId: "entity-1",
  ...overrides,
});

const rowDelta = (path: StreamablePath): ConversationDelta => ({
  op: "row.delta",
  rowId: 7,
  path,
  append: "chunk",
});

test("wire 版本是协议常量 3（transport 与 wire-codec 都以 literal 校验它）", () => {
  assert.equal(V4_WIRE_PROTOCOL_VERSION, 3);
});

test("row target：display rowId 与稳定实体成对出现即通过，entityId 两端空白被裁掉", () => {
  // 合法基准：rowId 允许为 0（第一行），实体 id 非空。
  assert.deepEqual(conversationRowTargetSchema.parse(rowTarget({ rowId: 0 })), {
    rowId: 0,
    entityId: "entity-1",
  });
  // trim 不是纯校验：裁剪后的值就是输出值，下游拿它去匹配稳定实体。
  assert.equal(
    conversationRowTargetSchema.parse(rowTarget({ entityId: "  entity-1  " })).entityId,
    "entity-1",
  );
  // 输出只含这两个字段（未知键在 strict 下直接报错，见下一条）。
  assert.deepEqual(conversationRowTargetSchema.parse(rowTarget()), {
    rowId: 3,
    entityId: "entity-1",
  });
});

test("row target：越界、类型不符、缺失与未知字段都被拒（同结构合法样本已证通过）", () => {
  assert.equal(conversationRowTargetSchema.safeParse(rowTarget()).success, true);

  // 负例每次只改一个字段：rowId 必须是非负安全整数，不做字符串解析。
  for (const rowId of [-1, 1.5, "3", null, undefined]) {
    assert.equal(
      conversationRowTargetSchema.safeParse(rowTarget({ rowId })).success,
      false,
      `rowId=${String(rowId)}`,
    );
  }
  // entityId 必须裁剪后仍非空：纯空白等价于缺失。
  for (const entityId of ["", "  ", " \t\n ", 1, null, undefined]) {
    assert.equal(
      conversationRowTargetSchema.safeParse(rowTarget({ entityId })).success,
      false,
      `entityId=${JSON.stringify(entityId)}`,
    );
  }
  assert.equal(conversationRowTargetSchema.safeParse({ rowId: 3 }).success, false);

  // strict：未知字段报 unrecognized_keys，而不是静默剥离（成对提交的字段被写错时不能装作没事）。
  const unknownKey = conversationRowTargetSchema.safeParse(rowTarget({ entityKey: "entity-1" }));
  assert.equal(unknownKey.success, false);
  if (!unknownKey.success) {
    assert.equal(unknownKey.error.issues[0]?.code, "unrecognized_keys");
  }
});

test("timestamp：只接受有限数，且原样透传（不取整、不夹取、不解析字符串）", () => {
  for (const value of [0, -1, 1.5, 1_700_000_000_000]) {
    const parsed = timestampSchema.parse(value);
    assert.equal(parsed, value);
    assert.equal(Object.is(parsed, value), true);
  }
  // NaN 与 ±Infinity 都不是可用的 Unix ms；字符串不会被隐式解析成数字。
  for (const value of [
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    "1700000000000",
    1n,
    null,
    undefined,
  ]) {
    assert.equal(timestampSchema.safeParse(value).success, false, String(value));
  }
});

test("streamablePath：只有 4 条文本通道可流式，近似值与带空白写法一律不算", () => {
  assert.deepEqual([...streamablePathSchema.options].sort(), [
    "inputText",
    "output.text",
    "summaryText",
    "text",
  ]);
  for (const path of streamablePathSchema.options) {
    assert.equal(streamablePathSchema.safeParse(path).success, true, path);
  }
  // 枚举按原值严格比对：不裁剪空白，也不接受前缀或下划线变体。
  for (const path of ["output", "output.text.delta", "TEXT", "input_text", "", " text", "text "]) {
    assert.equal(streamablePathSchema.safeParse(path).success, false, JSON.stringify(path));
  }
});

test("delivery profile：只有 continuous 与 replayable，且每个 profile 都覆盖全部可流式路径", () => {
  assert.deepEqual(Object.keys(DELIVERY_PROFILES).sort(), ["continuous", "replayable"]);
  for (const [name, profile] of Object.entries(DELIVERY_PROFILES)) {
    // 漏一个 key，`profiles.ts` 的过滤就会读到 undefined 并静默丢内容。
    assert.deepEqual(
      Object.keys(profile.streamPaths).sort(),
      [...streamablePathSchema.options].sort(),
      name,
    );
    for (const path of streamablePathSchema.options) {
      assert.equal(typeof profile.streamPaths[path], "boolean", `${name}.${path}`);
    }
    assert.equal(typeof profile.desktopOnlyRows, "boolean", name);
    assert.equal(typeof profile.flushWindowMs, "number", name);
    assert.equal(typeof profile.streamOutputCapBytes, "number", name);
    assert.equal(typeof profile.toolProgress, "boolean", name);
  }
});

test("两个 profile 的分工：桌面连续流与移动端回放，五个字段的取值必须真的不同", () => {
  const continuous = DELIVERY_PROFILES.continuous;
  const replayable = DELIVERY_PROFILES.replayable;

  // 桌面独占行只出现在 continuous，移动端回放拿不到。
  assert.equal(continuous.desktopOnlyRows, true);
  assert.equal(replayable.desktopOnlyRows, false);
  // 工具进度与流式输出预算在两侧是相反的取舍。
  assert.equal(continuous.toolProgress, false);
  assert.equal(replayable.toolProgress, true);
  assert.ok(continuous.streamOutputCapBytes > 0);
  assert.equal(replayable.streamOutputCapBytes, 0);
  // 连续流为低延迟用更短的 flush 窗口；回放链路可以攒更久。
  assert.ok(continuous.flushWindowMs < replayable.flushWindowMs);

  assert.deepEqual(
    streamablePathSchema.options.filter((path) => continuous.streamPaths[path]),
    [...streamablePathSchema.options],
  );
  assert.deepEqual(
    streamablePathSchema.options.filter((path) => replayable.streamPaths[path]),
    ["text"],
  );
});

test("profile 开关与通道过滤一致：continuous 全量保留 row.delta，replayable 只保留 text", () => {
  const describeDeltas = (list: readonly ConversationDelta[]): string[] =>
    list.map((delta) => (delta.op === "row.delta" ? delta.path : delta.op));
  const deltas = streamablePathSchema.options.map((path) => rowDelta(path));
  const keptPaths = (name: DeliveryProfileName): string[] =>
    describeDeltas(filterConversationDeltasForProfile(deltas, DELIVERY_PROFILES[name]));

  assert.deepEqual(keptPaths("continuous"), ["text", "inputText", "output.text", "summaryText"]);
  assert.deepEqual(keptPaths("replayable"), ["text"]);
  // 过滤是纯函数：入参序列与顺序都不被改写。
  assert.deepEqual(describeDeltas(deltas), ["text", "inputText", "output.text", "summaryText"]);
});

test("附件预览上限与单次视频输入上限是同一个数（媒体预算与协议 schema 不打架）", () => {
  assert.equal(PROTOCOL_V4_LIMITS.attachmentPreviewMaxBytes, VIDEO_INPUT_MAX_BYTES);
  // 预览按分片切，上限必须能被整数片恰好覆盖。
  assert.equal(
    PROTOCOL_V4_LIMITS.attachmentPreviewMaxChunks * PROTOCOL_V4_LIMITS.attachmentChunkMaxBytes,
    PROTOCOL_V4_LIMITS.attachmentPreviewMaxBytes,
  );
});

test("附件预算自洽：上传分片与暂存区都能覆盖单文件上限，读缓存按预览上限分配", () => {
  const limits = PROTOCOL_V4_LIMITS;
  assert.ok(limits.attachmentChunkMaxBytes > 0);
  assert.ok(
    limits.attachmentUploadMaxChunks * limits.attachmentChunkMaxBytes >= limits.attachmentMaxBytes,
    "上传分片总预算必须装得下一个满额附件",
  );
  assert.ok(
    limits.attachmentUploadMaxStagedBytes >= limits.attachmentMaxBytes,
    "暂存区必须装得下一个满额附件",
  );
  assert.ok(limits.attachmentUploadMaxConcurrent > 0);
  assert.equal(limits.attachmentReadCacheMaxBytes, limits.attachmentPreviewMaxBytes);
});

test("stat 上限远大于预览上限（回归：真实大文件不能被 schema 判非法而静默丢内容）", () => {
  const limits = PROTOCOL_V4_LIMITS;
  assert.ok(
    limits.attachmentStatMaxBytes > limits.attachmentPreviewMaxBytes,
    "stat 只读大小不搬字节，上限必须能表达超过预览上限的真实文件",
  );
  // 至少能表达 2GiB 的文件大小。
  assert.ok(limits.attachmentStatMaxBytes >= 2 ** 31);
});

test("帧与装配上限成层级：单帧小于逻辑帧装配上限，暂存区不小于单个逻辑帧", () => {
  const limits = PROTOCOL_V4_LIMITS;
  assert.ok(limits.maxFrameBytes < limits.logicalFrameAssemblyMaxBytes);
  assert.ok(limits.logicalFrameAssemblyMaxStagedBytes >= limits.logicalFrameAssemblyMaxBytes);
  assert.ok(limits.logicalFrameAssemblyMaxFragments > 1);
  assert.ok(limits.logicalFrameAssemblyMaxConcurrent > 1);
  assert.ok(limits.logicalFrameAssemblyTimeoutMs > 0);
  // 快照尾部窗口要能放进一次 rowsRange 查询。
  assert.ok(limits.snapshotTailWindowRows < limits.rowsRangeMaxLimit);
});
