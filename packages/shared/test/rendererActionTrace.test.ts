import assert from "node:assert/strict";
import test from "node:test";
import {
  DISABLED_RENDERER_ACTION_TRACE_CONFIG,
  RENDERER_ACTION_TRACE_MAX_BATCH_SPANS,
  RENDERER_ACTION_TRACE_MAX_SAMPLE_RATIO,
  RENDERER_ACTION_TRACE_SERVICE_NAME,
  rendererActionTraceAttributesSchema,
  rendererActionTraceBatchSchema,
  rendererActionTraceConfigSchema,
  rendererActionTraceResourceSchema,
  rendererActionTraceSpanSchema,
} from "../src/rendererActionTrace.js";

/**
 * 渲染层行为轨迹的**契约 schema**（PRD FR-13.2 ①「事件与协议 zod schema」）。
 *
 * 这些 schema 是**跨进程**（renderer → 采集侧）的运行时校验，而且 `.strict()`：
 * 多一个字段就整条丢弃。所以这里守两件事——
 * ① 合法形状必须过；② 任何**会被静默丢掉**的越界形状（超长标识、越界采样率、负时间、
 * 未知字段）必须被判非法，而不是被"宽容地"接受后在上游写成脏数据。
 */

const validTraceId = "a".repeat(32);
const validSpanId = "b".repeat(16);

function validAttributes() {
  return {
    action: "open_settings",
    // `action_id` 是**必填 uuid**：漏掉它会让所有"应当非法"的用例因为别的原因失败而**假通过**
    //（本文件第一版就踩了这个坑：负例全绿，其实是被缺字段顶掉的）。
    action_id: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
    catalog_group: "settings",
    feature_id: "settings.general",
    operation_kind: "navigation",
    outcome: "completed",
    result_source: "local_commit",
    surface: "settings_page",
    trigger: "button",
  };
}

function validSpan() {
  return {
    attributes: validAttributes(),
    endTimeUnixMs: 2_000,
    name: "ui_action",
    spanId: validSpanId,
    startTimeUnixMs: 1_000,
    status: "ok",
    traceId: validTraceId,
  };
}

test("采样的边界常量本身是自洽的（比例上限是抽样而非全量）", () => {
  assert.equal(RENDERER_ACTION_TRACE_SERVICE_NAME, "quin-desktop-renderer");
  assert.equal(RENDERER_ACTION_TRACE_MAX_SAMPLE_RATIO > 0, true);
  assert.equal(RENDERER_ACTION_TRACE_MAX_SAMPLE_RATIO < 1, true);
  assert.equal(RENDERER_ACTION_TRACE_MAX_BATCH_SPANS > 0, true);
});

test("默认关闭的配置本身必须合法（否则默认值会被自己的 schema 拒掉）", () => {
  assert.equal(
    rendererActionTraceConfigSchema.safeParse(DISABLED_RENDERER_ACTION_TRACE_CONFIG).success,
    true,
  );
});

test("配置：采样率必须落在 [0, 上限]，越界与 NaN 都非法", () => {
  const base = { configVersion: "v1", enabled: true, enabledGroups: [] };
  assert.equal(
    rendererActionTraceConfigSchema.safeParse({ ...base, sampleRatio: 0 }).success,
    true,
  );
  assert.equal(
    rendererActionTraceConfigSchema.safeParse({
      ...base,
      sampleRatio: RENDERER_ACTION_TRACE_MAX_SAMPLE_RATIO,
    }).success,
    true,
  );
  assert.equal(
    rendererActionTraceConfigSchema.safeParse({
      ...base,
      sampleRatio: RENDERER_ACTION_TRACE_MAX_SAMPLE_RATIO + 0.01,
    }).success,
    false,
  );
  assert.equal(
    rendererActionTraceConfigSchema.safeParse({ ...base, sampleRatio: -1 }).success,
    false,
  );
  assert.equal(
    rendererActionTraceConfigSchema.safeParse({ ...base, sampleRatio: Number.NaN }).success,
    false,
  );
});

test("配置是 strict：多一个字段即整条非法（不是被忽略）", () => {
  const parsed = rendererActionTraceConfigSchema.safeParse({
    ...DISABLED_RENDERER_ACTION_TRACE_CONFIG,
    unexpected: 1,
  });
  assert.equal(parsed.success, false);
});

test("标识符有长度与字符集约束：超长/非法字符/空白串都非法", () => {
  const cases = [
    { ...validAttributes(), feature_id: "x".repeat(129) },
    { ...validAttributes(), feature_id: "has space" },
    { ...validAttributes(), feature_id: "中文标识" },
    { ...validAttributes(), feature_id: "" },
  ];
  for (const candidate of cases) {
    assert.equal(
      rendererActionTraceAttributesSchema.safeParse(candidate).success,
      false,
      `${JSON.stringify(candidate.feature_id)} 不该通过`,
    );
  }
});

test("基准样本本身必须合法：否则所有负例都会因为别的原因失败而假通过", () => {
  assert.equal(rendererActionTraceAttributesSchema.safeParse(validAttributes()).success, true);
  assert.equal(rendererActionTraceSpanSchema.safeParse(validSpan()).success, true);
});

test("action_id 是必填 uuid：缺失或非 uuid 都非法", () => {
  const { action_id: _omitted, ...withoutActionId } = validAttributes();
  assert.equal(rendererActionTraceAttributesSchema.safeParse(withoutActionId).success, false);
  assert.equal(
    rendererActionTraceAttributesSchema.safeParse({
      ...validAttributes(),
      action_id: "not-a-uuid",
    }).success,
    false,
  );
});

test("可选字段只在提供时才参与校验：越界的可选枚举同样非法", () => {
  // 标识符类可选字段的上限是 128（正则边界），不是 64——64 是 value_after 那条。
  assert.equal(
    rendererActionTraceAttributesSchema.safeParse({
      ...validAttributes(),
      failure_stage: "x".repeat(128),
    }).success,
    true,
  );
  assert.equal(
    rendererActionTraceAttributesSchema.safeParse({
      ...validAttributes(),
      failure_stage: "x".repeat(129),
    }).success,
    false,
  );
  assert.equal(
    rendererActionTraceAttributesSchema.safeParse({
      ...validAttributes(),
      workspace_kind: "cloud",
    }).success,
    false,
  );
  // 值类字段（value_after）用的是更短的那条上限（64）。
  assert.equal(
    rendererActionTraceAttributesSchema.safeParse({
      ...validAttributes(),
      value_after: "v".repeat(64),
    }).success,
    true,
  );
  assert.equal(
    rendererActionTraceAttributesSchema.safeParse({
      ...validAttributes(),
      value_after: "v".repeat(65),
    }).success,
    false,
  );
});

test("枚举字段只认白名单值（operation_kind 含 destructive，但不在表内的值非法）", () => {
  assert.equal(
    rendererActionTraceAttributesSchema.safeParse({
      ...validAttributes(),
      operation_kind: "destructive",
    }).success,
    true,
  );
  for (const [key, value] of [
    ["operation_kind", "delete"],
    ["trigger", "tap"],
    ["outcome", "done"],
    ["catalog_group", "misc"],
  ] as const) {
    assert.equal(
      rendererActionTraceAttributesSchema.safeParse({ ...validAttributes(), [key]: value }).success,
      false,
      `${key}=${value} 不该通过`,
    );
  }
});

test("span：名字必须是 ui_action，traceId/spanId 必须是固定长度的小写十六进制", () => {
  assert.equal(rendererActionTraceSpanSchema.safeParse(validSpan()).success, true);
  assert.equal(
    rendererActionTraceSpanSchema.safeParse({ ...validSpan(), name: "click" }).success,
    false,
  );
  assert.equal(
    rendererActionTraceSpanSchema.safeParse({ ...validSpan(), traceId: "A".repeat(32) }).success,
    false,
  );
  assert.equal(
    rendererActionTraceSpanSchema.safeParse({ ...validSpan(), spanId: "b".repeat(15) }).success,
    false,
  );
});

test("span：结束早于开始被判非法（跨行校验，不是靠调用方自觉）", () => {
  assert.equal(
    rendererActionTraceSpanSchema.safeParse({ ...validSpan(), startTimeUnixMs: 5_000 }).success,
    false,
  );
  // 相等是允许的：同一毫秒内完成是常见情况。
  assert.equal(
    rendererActionTraceSpanSchema.safeParse({
      ...validSpan(),
      startTimeUnixMs: 5_000,
      endTimeUnixMs: 5_000,
    }).success,
    true,
  );
});

test("resource：serviceName 必须是字面量，环境只认三种", () => {
  const valid = {
    deploymentEnvironment: "production",
    rendererInstanceId: "renderer-1",
    serviceName: RENDERER_ACTION_TRACE_SERVICE_NAME,
    serviceVersion: "1.0.0",
  };
  assert.equal(rendererActionTraceResourceSchema.safeParse(valid).success, true);
  assert.equal(
    rendererActionTraceResourceSchema.safeParse({ ...valid, serviceName: "other" }).success,
    false,
  );
  assert.equal(
    rendererActionTraceResourceSchema.safeParse({ ...valid, deploymentEnvironment: "staging" })
      .success,
    false,
  );
});

function validBatch() {
  return {
    droppedSinceLastFlush: 0,
    rendererInstanceId: "renderer-1",
    resource: {
      deploymentEnvironment: "production",
      rendererInstanceId: "renderer-1",
      serviceName: RENDERER_ACTION_TRACE_SERVICE_NAME,
      serviceVersion: "1.0.0",
    },
    sequence: 0,
    spans: [validSpan()],
    version: 1,
  };
}

test("batch：version 必须是字面量 1，序号与丢弃计数都是非负整数", () => {
  assert.equal(rendererActionTraceBatchSchema.safeParse(validBatch()).success, true);
  assert.equal(
    rendererActionTraceBatchSchema.safeParse({ ...validBatch(), version: 2 }).success,
    false,
  );
  assert.equal(
    rendererActionTraceBatchSchema.safeParse({ ...validBatch(), sequence: -1 }).success,
    false,
  );
  assert.equal(
    rendererActionTraceBatchSchema.safeParse({ ...validBatch(), sequence: 1.5 }).success,
    false,
  );
  assert.equal(
    rendererActionTraceBatchSchema.safeParse({ ...validBatch(), droppedSinceLastFlush: -1 })
      .success,
    false,
  );
});

test("batch：外层 rendererInstanceId 必须与 resource 里的一致（跨字段校验）", () => {
  const mismatched = validBatch();
  mismatched.rendererInstanceId = "renderer-2";
  assert.equal(rendererActionTraceBatchSchema.safeParse(mismatched).success, false);
});

test("batch：spans 条数有上限（一批塞太多不是被截断，而是整批非法）", () => {
  const span = validSpan();
  const tooMany = validBatch();
  tooMany.spans = Array.from({ length: RENDERER_ACTION_TRACE_MAX_BATCH_SPANS + 1 }, () => span);
  assert.equal(rendererActionTraceBatchSchema.safeParse(tooMany).success, false);

  const atLimit = validBatch();
  atLimit.spans = Array.from({ length: RENDERER_ACTION_TRACE_MAX_BATCH_SPANS }, () => span);
  assert.equal(rendererActionTraceBatchSchema.safeParse(atLimit).success, true);
});
