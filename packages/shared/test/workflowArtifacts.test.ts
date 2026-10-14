import assert from "node:assert/strict";
import test from "node:test";
import { PROTOCOL_V4_LIMITS } from "../src/quin-protocol-v4/core.js";
import {
  WORKFLOW_ARTIFACT_LIMITS,
  type WorkflowRunArtifactKind,
  v4ConversationWorkflowRunArtifactDataParamsSchema,
  v4ConversationWorkflowRunArtifactDataResultSchema,
  v4ConversationWorkflowRunArtifactReadParamsSchema,
  v4ConversationWorkflowRunArtifactReadResultSchema,
  v4ConversationWorkflowRunArtifactsParamsSchema,
  v4ConversationWorkflowRunArtifactsResultSchema,
  workflowRunArtifactKindSchema,
  workflowRunArtifactSchema,
  workflowRunArtifactSummarySchema,
  workflowRunArtifactVersionSchema,
} from "../src/quin-protocol-v4/workflow-artifacts.js";

/**
 * 用户面产物（`packages/shared/src/quin-protocol-v4/workflow-artifacts.ts`）的可观察契约。
 *
 * 这个模块几乎没有可执行的逻辑，运行时面就是几个 zod schema——它们是三条只读 query 的线上
 * 闸门、以及状态键 `workflowRuns[].artifacts` 摘要元素的形状。所以断言也按三层来：
 * 1. **形状与范围**：合法基准必须过，越界取值必须被拒；数字一律指向
 *    `WORKFLOW_ARTIFACT_LIMITS`，不在测试里另抄一份（免得两侧各自漂移）；
 * 2. **严格性**：全部对象 strict，且摘要**刻意不带** `versions` / `spec` / `sourcePath` /
 *    `uri`——字节与版本历史不许上高频状态帧这条纪律，只有 negative 才钉得住；
 * 3. **跨字段**：`workflowRunArtifactReadResult` 的 superRefine（base64 解码后的字节数、
 *    `nextOffset` 与 `totalBytes` 的关系）strict 对象查不出来，单独钉。
 *
 * 每个负例都配一份同结构的合法基准，并把「被指责的字段 + 原因」也断言出来
 * （`failureReasons`）：只断 `success === false` 的话，负例完全可能因为别的原因失败而假通过。
 *
 * 边界一律取「临界值合法、越界一格非法」成对出现，因为这里的数字就是契约本身。
 */

type ParseLike = { success: boolean; error?: unknown };
type SchemaProbe = { safeParse: (value: unknown) => ParseLike };

/** 失败时被指责的字段与原因（`<字段路径>:<zod code>`），用来把负例钉死在预期的失败上。 */
function failureReasons(result: ParseLike): string[] {
  if (result.success) return ["<success>"];
  const error = result.error as { issues: { path: PropertyKey[]; code: string }[] };
  return error.issues.map(
    (issue) => `${issue.path.map(String).join(".") || "<root>"}:${issue.code}`,
  );
}

function without(input: Record<string, unknown>, key: string): Record<string, unknown> {
  const copy = { ...input };
  delete copy[key];
  return copy;
}

/** 一个内容产物版本的元数据：字节与 `uri` 在版本层，顶层不带（见文件头注释）。 */
function version(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: 1,
    title: "运行报告",
    description: "本次运行的 markdown 报告",
    contentType: "text/markdown",
    bytes: 2048,
    uri: "quin-artifact://session-1/art_report",
    sourcePath: "reports/run.md",
    publishedAt: 1_700_000_000_000,
    ...overrides,
  };
}

function artifact(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "art_report",
    kind: "file",
    title: "运行报告",
    description: "本次运行的 markdown 报告",
    contentType: "text/markdown",
    sourcePath: "reports/run.md",
    version: 2,
    versions: [version(), version({ version: 2, primary: true })],
    itemCount: 0,
    primary: true,
    ...overrides,
  };
}

function summary(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "art_board",
    kind: "board",
    title: "趋势看板",
    version: 3,
    contentType: "application/json",
    itemCount: 42,
    primary: true,
    ...overrides,
  };
}

function dataParams(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { sessionId: "session-1", runId: "run-1", artifactId: "art_board", ...overrides };
}

/** 看板的一行：`item` 是 report 条目的原值（看板纯函数要按字段路径取数）。 */
function boardItem(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sequence: 12,
    siteId: "report#1",
    ordinal: 3,
    item: { timing: { after: 42 } },
    ...overrides,
  };
}

function readParams(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sessionId: "session-1",
    runId: "run-1",
    artifactId: "art_report",
    version: 2,
    offset: 0,
    limit: 65536,
    ...overrides,
  };
}

function readResult(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    dataBase64: "aGVsbG8=",
    mediaType: "text/markdown",
    totalBytes: 5,
    nextOffset: null,
    ...overrides,
  };
}

test("限额表就是契约：id 64 / title 120 / description 500 / 每 id 16 版 / 一页 500、缺省 200 + 字段取数上界", () => {
  // 上游 v3.15.1 为产物字段取数补了四条上限（页字节、字段条数、路径长度、单值字节），
  // 它们是同一份对外契约的一部分，这里同步断言，避免契约悄悄漂移。
  assert.deepEqual(WORKFLOW_ARTIFACT_LIMITS, {
    maxIdLength: 64,
    maxTitleLength: 120,
    maxDescriptionLength: 500,
    maxVersions: 16,
    maxItemsPerPage: 500,
    defaultItemsPerPage: 200,
    maxPageBytes: PROTOCOL_V4_LIMITS.logicalFrameAssemblyMaxBytes / 4,
    maxFieldsPerRequest: 32,
    maxFieldPathLength: 256,
    maxFieldValueBytes: 4096,
  });
  assert.ok(
    WORKFLOW_ARTIFACT_LIMITS.defaultItemsPerPage < WORKFLOW_ARTIFACT_LIMITS.maxItemsPerPage,
    "缺省页大小必须落在钳制区间内",
  );
  assert.equal(
    PROTOCOL_V4_LIMITS.attachmentChunkMaxBytes,
    512 * 1024,
    "读块上界复用 attachment 常量，不另铸",
  );
  assert.equal(PROTOCOL_V4_LIMITS.attachmentMaxBytes, 20 * 1024 * 1024);
});

test("成员种类是闭集：顺序与取值都是线上词汇，加值是破坏性偏斜", () => {
  assert.equal(
    workflowRunArtifactKindSchema.options.join(","),
    "file,markdown,chart,table,metrics,board",
  );
  for (const kind of workflowRunArtifactKindSchema.options) {
    assert.equal(workflowRunArtifactKindSchema.safeParse(kind).success, true, `${kind} 是闭集成员`);
  }
  for (const kind of ["dashboard", "FILE", "board ", "", "report"]) {
    assert.equal(
      workflowRunArtifactKindSchema.safeParse(kind).success,
      false,
      `${kind} 不在闭集里`,
    );
  }
  // 六个成员都要能真的当产物的 kind 过闸（枚举与载荷一起钉，免得只对得上 options 数组）。
  const kinds: WorkflowRunArtifactKind[] = [
    "file",
    "markdown",
    "chart",
    "table",
    "metrics",
    "board",
  ];
  for (const kind of kinds) {
    assert.equal(
      workflowRunArtifactSchema.safeParse(artifact({ kind })).success,
      true,
      `${kind} 必须能作为产物 kind 过闸`,
    );
  }
});

test("内容产物主路径：两版元数据过闸，顶层镜像最新版，spec 原样透传", () => {
  const parsed = workflowRunArtifactSchema.parse(artifact());
  assert.equal(parsed.versions.length, 2);
  assert.equal(parsed.version, 2);
  assert.equal(parsed.versions[1]?.version, parsed.version, "顶层 version = versions 末项");
  assert.equal(parsed.versions[1]?.primary, true);
  assert.equal(parsed.versions[0]?.uri, "quin-artifact://session-1/art_report");
  assert.equal(parsed.versions[0]?.bytes, 2048);
  assert.equal(parsed.itemCount, 0, "内容产物没有标签 report，itemCount 恒 0");

  const spec = { kind: "line", x: { field: "timing.after", type: "time" } };
  assert.deepEqual(
    workflowRunArtifactSchema.parse(artifact({ spec })).spec,
    spec,
    "spec 是 canonical 值：协议不复述也不改形",
  );

  assert.equal(
    v4ConversationWorkflowRunArtifactsParamsSchema.safeParse({
      sessionId: "session-1",
      runId: "run-1",
    }).success,
    true,
  );
  const listed = v4ConversationWorkflowRunArtifactsResultSchema.parse({
    artifacts: [artifact(), artifact({ id: "art_board", kind: "board", itemCount: 120 })],
  });
  assert.equal(listed.artifacts.length, 2, "清单按首次出现顺序，长度不被 schema 改写");
  assert.equal(
    v4ConversationWorkflowRunArtifactsResultSchema.safeParse({ artifacts: [summary()] }).success,
    false,
    "状态键上的摘要形状不能顶替全量元数据：这条 query 就是「真要看内容」的那一条",
  );
});

test("产物清单查询刻意不带 atSeq / atLogEpoch：多带一个键就整帧被拒", () => {
  const params = { sessionId: "session-1", runId: "run-1" };
  assert.equal(
    v4ConversationWorkflowRunArtifactsParamsSchema.safeParse(params).success,
    true,
    "基准样本必须合法",
  );
  for (const field of ["atSeq", "atLogEpoch", "limit", "afterSequence"]) {
    assert.deepEqual(
      failureReasons(
        v4ConversationWorkflowRunArtifactsParamsSchema.safeParse({ ...params, [field]: 1 }),
      ),
      ["<root>:unrecognized_keys"],
      `${field} 不属于这条无状态只读查询（读的是 journal，没有陈旧可防）`,
    );
  }
  assert.equal(
    v4ConversationWorkflowRunArtifactsParamsSchema.safeParse({ sessionId: "", runId: "run-1" })
      .success,
    false,
    "sessionId 是 min(1)",
  );
});

test("预置看板：spec 可以缺席也可以是任意 JSON，值原样交给 UI 渲染器", () => {
  const board = {
    id: "art_board",
    kind: "board",
    title: "趋势看板",
    version: 1,
    versions: [{ version: 1, publishedAt: 1_700_000_000_000 }],
    itemCount: 120,
  };
  assert.equal(
    workflowRunArtifactSchema.safeParse(board).success,
    true,
    "基准样本（无 spec）必须合法",
  );
  assert.equal(
    workflowRunArtifactSchema.safeParse({ ...board, spec: undefined }).success,
    true,
    "spec 是 optional：显式 undefined 与缺席等价",
  );
  for (const spec of [null, 0, false, "", [1, 2], { series: [{ y: "latency" }] }]) {
    assert.equal(
      workflowRunArtifactSchema.safeParse({ ...board, spec }).success,
      true,
      "spec 形状由 UI 的四个渲染器各自解释，协议不复述",
    );
  }
  // 看板的 itemCount 是刷新信号：摘要上必须存得下，且可以变化。
  assert.equal(workflowRunArtifactSummarySchema.safeParse(summary({ itemCount: 0 })).success, true);
  assert.equal(
    workflowRunArtifactSummarySchema.safeParse(summary({ itemCount: 120 })).success,
    true,
  );
});

test("长度上界：临界值通过，多一个字符整帧红，空串不等于缺席", () => {
  const caps = {
    title: WORKFLOW_ARTIFACT_LIMITS.maxTitleLength,
    description: WORKFLOW_ARTIFACT_LIMITS.maxDescriptionLength,
    contentType: 128,
    sourcePath: 1024,
    uri: 512,
  };
  assert.equal(
    workflowRunArtifactVersionSchema.safeParse(
      version({
        title: "t".repeat(caps.title),
        description: "d".repeat(caps.description),
        contentType: "c".repeat(caps.contentType),
        sourcePath: "s".repeat(caps.sourcePath),
        uri: "u".repeat(caps.uri),
      }),
    ).success,
    true,
    "全部取上界的样本必须合法",
  );
  for (const [field, cap] of Object.entries(caps)) {
    assert.equal(
      workflowRunArtifactVersionSchema.safeParse(version({ [field]: "x".repeat(cap) })).success,
      true,
      `${field} 取上界 ${cap} 必须合法`,
    );
    assert.equal(
      workflowRunArtifactVersionSchema.safeParse(version({ [field]: "x".repeat(cap + 1) })).success,
      false,
      `${field} 超过 ${cap} 必须被拒`,
    );
    assert.equal(
      workflowRunArtifactVersionSchema.safeParse(version({ [field]: "" })).success,
      false,
      `${field} 是 min(1)：空串不是「缺席」`,
    );
  }
  // id 上界在产物与摘要上同值。
  assert.equal(
    workflowRunArtifactSchema.safeParse(
      artifact({ id: "a".repeat(WORKFLOW_ARTIFACT_LIMITS.maxIdLength) }),
    ).success,
    true,
  );
  assert.equal(
    workflowRunArtifactSchema.safeParse(
      artifact({ id: "a".repeat(WORKFLOW_ARTIFACT_LIMITS.maxIdLength + 1) }),
    ).success,
    false,
  );
  assert.equal(
    workflowRunArtifactSummarySchema.safeParse(summary({ title: "t".repeat(121) })).success,
    false,
  );
  assert.equal(workflowRunArtifactSummarySchema.safeParse(summary({ id: "" })).success, false);
});

test("版本号 1..16：0 与 17 在版本、产物、摘要、读字节四处同样被拒", () => {
  assert.equal(workflowRunArtifactVersionSchema.safeParse(version({ version: 16 })).success, true);
  assert.equal(workflowRunArtifactVersionSchema.safeParse(version({ version: 17 })).success, false);
  assert.equal(workflowRunArtifactVersionSchema.safeParse(version({ version: 0 })).success, false);
  assert.equal(
    workflowRunArtifactVersionSchema.safeParse(version({ version: 1.5 })).success,
    false,
  );
  assert.equal(workflowRunArtifactSchema.safeParse(artifact({ version: 17 })).success, false);
  assert.equal(workflowRunArtifactSchema.safeParse(artifact({ version: 0 })).success, false);
  assert.equal(workflowRunArtifactSummarySchema.safeParse(summary({ version: 0 })).success, false);
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(readParams({ version: 17 }))
      .success,
    false,
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(readParams({ version: 1 })).success,
    true,
  );

  // versions 数组长度受同一条界约束：数组里的每一项还得各自合法，所以隔离成两步。
  const filled = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      version: index + 1,
      publishedAt: 1_700_000_000_000,
    }));
  assert.equal(
    workflowRunArtifactSchema.safeParse(artifact({ version: 16, versions: filled(16) })).success,
    true,
    "16 项版本合法",
  );
  assert.equal(
    workflowRunArtifactSchema.safeParse(artifact({ version: 16, versions: filled(17) })).success,
    false,
    "17 项版本被拒（顶层 version 保持合法，隔离出数组那条界）",
  );
  assert.equal(
    workflowRunArtifactSchema.safeParse(artifact({ versions: [] })).success,
    true,
    "空版本数组不是非法形状——「没有版本」是引擎没落完，不是协议错误",
  );
});

test("publishedAt 必填且是安全整数：缺席即红，0 合法", () => {
  assert.equal(
    workflowRunArtifactVersionSchema.safeParse(version({ publishedAt: 0 })).success,
    true,
    "epoch 0 是合法时刻",
  );
  assert.equal(
    workflowRunArtifactVersionSchema.safeParse(version({ publishedAt: Number.MAX_SAFE_INTEGER }))
      .success,
    true,
  );
  assert.deepEqual(
    failureReasons(workflowRunArtifactVersionSchema.safeParse(without(version(), "publishedAt"))),
    ["publishedAt:invalid_type"],
    "版本没有时刻必须在协议边界上就红，而不是让 UI 的版本步进器拿到 undefined 去排序",
  );
  for (const bad of [
    -1,
    1.5,
    2 ** 53,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    "1700000000000",
    null,
  ]) {
    assert.equal(
      workflowRunArtifactVersionSchema.safeParse(version({ publishedAt: bad })).success,
      false,
      `publishedAt=${String(bad)} 不是 epoch 毫秒整数`,
    );
  }
  // bytes 是字节数：0 合法（空文件），非整数与负数不合法。
  assert.equal(workflowRunArtifactVersionSchema.safeParse(version({ bytes: 0 })).success, true);
  assert.equal(workflowRunArtifactVersionSchema.safeParse(version({ bytes: -1 })).success, false);
  assert.equal(workflowRunArtifactVersionSchema.safeParse(version({ bytes: 1.5 })).success, false);
  assert.equal(workflowRunArtifactSchema.safeParse(artifact({ itemCount: -1 })).success, false);
  assert.equal(
    workflowRunArtifactSummarySchema.safeParse(summary({ itemCount: -1 })).success,
    false,
  );
});

test("primary 只认字面量 true：false 与 1 被拒，缺席就是「不是交付物」", () => {
  assert.equal(
    workflowRunArtifactVersionSchema.safeParse(version({ primary: true })).success,
    true,
  );
  assert.equal(workflowRunArtifactSchema.safeParse(artifact({ primary: true })).success, true);
  assert.equal(
    workflowRunArtifactSummarySchema.safeParse(summary({ primary: true })).success,
    true,
  );
  assert.equal(
    workflowRunArtifactVersionSchema.safeParse(without(version(), "primary")).success,
    true,
    "primary 缺席合法：只有 run 的交付物才盖章",
  );
  for (const bad of [false, 1, "true", null]) {
    assert.equal(
      workflowRunArtifactVersionSchema.safeParse(version({ primary: bad })).success,
      false,
      `primary=${String(bad)} 不是字面量 true`,
    );
    assert.equal(
      workflowRunArtifactSummarySchema.safeParse(summary({ primary: bad })).success,
      false,
      `摘要上的 primary=${String(bad)} 同样被拒`,
    );
  }
});

test("状态键上的摘要刻意不带 versions / spec / sourcePath / uri：出现即整帧红", () => {
  assert.deepEqual(
    failureReasons(workflowRunArtifactSummarySchema.safeParse(summary())),
    ["<success>"],
    "基准样本必须合法——否则下面的负例可能是别的原因红的",
  );
  // 这四个字段的「合法」基准已经在 summary() 里，逐个塞进摘要必须报未知键，而不是被忽略。
  const contentOnly: Record<string, unknown> = {
    versions: [version()],
    spec: { kind: "line" },
    sourcePath: "reports/run.md",
    uri: "quin-artifact://session-1/art_report",
  };
  for (const [field, value] of Object.entries(contentOnly)) {
    assert.deepEqual(
      failureReasons(workflowRunArtifactSummarySchema.safeParse(summary({ [field]: value }))),
      ["<root>:unrecognized_keys"],
      `${field} 是「真要看内容就按需拉」的部分，不许上高频状态键`,
    );
  }
  const signalFields: Record<string, unknown> = {
    bytes: 0,
    itemCount: 42,
    title: "趋势看板",
    contentType: "application/json",
  };
  for (const [field, value] of Object.entries(signalFields)) {
    assert.equal(
      workflowRunArtifactSummarySchema.safeParse(summary({ [field]: value })).success,
      true,
      `${field} 是摘要该带上的信号（变了才知道要重新拉）`,
    );
  }
});

test("所有对象都 strict：未知键报 unrecognized_keys，不静默剥离", () => {
  const cases: Array<[string, SchemaProbe, Record<string, unknown>]> = [
    ["version", workflowRunArtifactVersionSchema, version()],
    ["artifact", workflowRunArtifactSchema, artifact()],
    ["summary", workflowRunArtifactSummarySchema, summary()],
    [
      "artifacts params",
      v4ConversationWorkflowRunArtifactsParamsSchema,
      { sessionId: "session-1", runId: "run-1" },
    ],
    [
      "artifacts result",
      v4ConversationWorkflowRunArtifactsResultSchema,
      { artifacts: [artifact()] },
    ],
    ["data params", v4ConversationWorkflowRunArtifactDataParamsSchema, dataParams()],
    [
      "data result",
      v4ConversationWorkflowRunArtifactDataResultSchema,
      { items: [boardItem()], hasMore: false },
    ],
    ["read params", v4ConversationWorkflowRunArtifactReadParamsSchema, readParams()],
    ["read result", v4ConversationWorkflowRunArtifactReadResultSchema, readResult()],
  ];
  for (const [label, schema, sample] of cases) {
    assert.equal(schema.safeParse(sample).success, true, `${label} 的基准样本必须合法`);
    assert.deepEqual(
      failureReasons(schema.safeParse({ ...sample, __probe: 1 })),
      ["<root>:unrecognized_keys"],
      `${label} 必须 strict 报错：剥离会把协议漂移藏起来`,
    );
  }
  // 字节与存储位置只在版本层：产物顶层多带一个就红（内容产物的字节永远走 read 一次一块）。
  for (const field of ["uri", "bytes"]) {
    assert.deepEqual(
      failureReasons(workflowRunArtifactSchema.safeParse(artifact({ [field]: 1 }))),
      ["<root>:unrecognized_keys"],
      `产物顶层没有 ${field} 这个位置`,
    );
  }
});

test("取数面：afterSequence 是严格大于的游标，limit 1..500，缺省由网关补", () => {
  assert.equal(
    v4ConversationWorkflowRunArtifactDataParamsSchema.safeParse(dataParams({ afterSequence: 0 }))
      .success,
    true,
    "0 是合法游标：从头取",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactDataParamsSchema.safeParse(dataParams({ afterSequence: -1 }))
      .success,
    false,
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactDataParamsSchema.safeParse(
      dataParams({ limit: WORKFLOW_ARTIFACT_LIMITS.maxItemsPerPage }),
    ).success,
    true,
    "取上界 500 合法",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactDataParamsSchema.safeParse(
      dataParams({ limit: WORKFLOW_ARTIFACT_LIMITS.maxItemsPerPage + 1 }),
    ).success,
    false,
    "超过 500 被拒",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactDataParamsSchema.safeParse(dataParams({ limit: 0 })).success,
    false,
    "limit 是 positive：0 不等于「全取」",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactDataParamsSchema.safeParse(
      dataParams({ artifactId: "a".repeat(WORKFLOW_ARTIFACT_LIMITS.maxIdLength) }),
    ).success,
    true,
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactDataParamsSchema.safeParse(
      dataParams({ artifactId: "a".repeat(WORKFLOW_ARTIFACT_LIMITS.maxIdLength + 1) }),
    ).success,
    false,
  );

  const parsed = v4ConversationWorkflowRunArtifactDataParamsSchema.parse(dataParams());
  assert.equal(
    "limit" in parsed,
    false,
    "缺省 200 与钳制都在网关侧执行：schema 不得注入默认值（存储层也不得再钳）",
  );
  assert.equal("afterSequence" in parsed, false, "缺省 = 从头取，同样不注入");
});

test("看板一行的 item 键必须显式存在，值任意且原样透传（不做预览序列化）", () => {
  const sample = { items: [boardItem()], hasMore: false };
  assert.equal(
    v4ConversationWorkflowRunArtifactDataResultSchema.safeParse(sample).success,
    true,
    "基准样本必须合法",
  );
  const parsed = v4ConversationWorkflowRunArtifactDataResultSchema.parse({
    items: [boardItem()],
    hasMore: true,
  });
  assert.deepEqual(
    parsed.items[0]?.item,
    { timing: { after: 42 } },
    "item 是原值：ChartSpec.x.field 这类字段路径必须能取到底下的数",
  );
  assert.equal(parsed.hasMore, true);
  assert.equal(parsed.items[0]?.sequence, 12);
  assert.equal(parsed.items[0]?.siteId, "report#1");

  assert.deepEqual(
    failureReasons(
      v4ConversationWorkflowRunArtifactDataResultSchema.safeParse({
        items: [without(boardItem(), "item")],
        hasMore: false,
      }),
    ),
    ["items.0.item:invalid_type"],
    "item 是必填键：缺键不等于「空条目」，只有显式给值得才算存在",
  );
  for (const value of [undefined, null, 0, false, "", []]) {
    assert.equal(
      v4ConversationWorkflowRunArtifactDataResultSchema.safeParse({
        items: [boardItem({ item: value })],
        hasMore: false,
      }).success,
      true,
      `item=${JSON.stringify(value)} 本身不设形状约束`,
    );
  }

  assert.equal(
    v4ConversationWorkflowRunArtifactDataResultSchema.safeParse({ items: [boardItem()] }).success,
    false,
    "hasMore 必填：网关多取一条判定，缺了就没法写「还有下一页」",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactDataResultSchema.safeParse({
      items: [{ ...boardItem(), preview: "截断文本" }],
      hasMore: false,
    }).success,
    false,
    "行内多一个键就红（预览文本正是这条纪律要挡掉的东西）",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactDataResultSchema.safeParse({
      items: [boardItem({ sequence: -1 })],
      hasMore: false,
    }).success,
    false,
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactDataResultSchema.safeParse({
      items: [boardItem({ siteId: "s".repeat(65) })],
      hasMore: false,
    }).success,
    false,
  );
  // 页大小不在 schema 里钳：单条已由 report 上限有界化，条数只由网关的 limit 决定。
  assert.equal(
    v4ConversationWorkflowRunArtifactDataResultSchema.safeParse({
      items: Array.from({ length: 501 }, (_, index) =>
        boardItem({ sequence: index, ordinal: index }),
      ),
      hasMore: true,
    }).success,
    true,
  );
});

test("读字节参数：offset 必填非负，limit 上界就是 attachmentChunkMaxBytes", () => {
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(readParams()).success,
    true,
    "基准样本必须合法",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(readParams({ offset: 0 })).success,
    true,
    "offset 0 = 从第一块开始",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(without(readParams(), "offset"))
      .success,
    false,
    "offset 必填：缺席不等于 0",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(readParams({ offset: -1 })).success,
    false,
  );
  const chunkCap = PROTOCOL_V4_LIMITS.attachmentChunkMaxBytes;
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(readParams({ limit: chunkCap }))
      .success,
    true,
    "请求正好一块合法",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(readParams({ limit: chunkCap + 1 }))
      .success,
    false,
    "host→CLI 每请求 ≤ 1 MiB 的证明靠这条 512 KiB 界，放宽就不是同一份证明",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(readParams({ limit: 0 })).success,
    false,
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadParamsSchema.safeParse(without(readParams(), "limit"))
      .success,
    false,
    "limit 必填：读字节不猜块大小",
  );
});

test("读回块的界线是解码后的字节数，而不是 base64 文本长度", () => {
  const chunkCap = PROTOCOL_V4_LIMITS.attachmentChunkMaxBytes;
  // 满块的 base64 文本 = ceil(524288/3)*4 = 699052 字符，比 512 KiB（524288）还长：
  // 按文本长度限流会把一份合法满块拒掉，所以这里钉的是解码后的字节数。
  const fullChunk = `${"A".repeat(699051)}=`;
  assert.equal(fullChunk.length, 699052);
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ dataBase64: fullChunk, totalBytes: chunkCap, nextOffset: null }),
    ).success,
    true,
    "解码 524288 字节的满块必须合法",
  );
  assert.deepEqual(
    failureReasons(
      v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
        readResult({
          dataBase64: "A".repeat(699052),
          totalBytes: chunkCap + 1,
          nextOffset: null,
        }),
      ),
    ),
    ["dataBase64:too_big"],
    "同长度文本解码成 524289 字节（无填充），多一个字节就整块被拒，且报在 dataBase64 上",
  );

  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ dataBase64: "aGVsbG8=", totalBytes: 5 }),
    ).success,
    true,
    "hello 的 5 字节",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ dataBase64: "", totalBytes: 0 }),
    ).success,
    true,
    "空文件与读到尾：空 base64 解出 0 字节",
  );
  for (const bad of [
    "aGVsbG8",
    "aGVs-bG8=",
    "aG=sbG8=",
    "A===",
    "data:text/plain;base64,aGVsbG8=",
    "=",
  ]) {
    assert.deepEqual(
      failureReasons(
        v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
          readResult({ dataBase64: bad }),
        ),
      ),
      ["dataBase64:custom"],
      `${bad} 不是本协议的 base64（无 data: 前缀、长度 4 的倍数、= 只在末尾）`,
    );
  }
});

test("nextOffset：null 才是读到尾，取值必须落在 (0, totalBytes]；totalBytes 上界 20 MiB", () => {
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ totalBytes: 65536, nextOffset: 65536 }),
    ).success,
    true,
    "本块正好取到尾时 nextOffset 可以等于 totalBytes",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ totalBytes: 65536, nextOffset: 1 }),
    ).success,
    true,
  );
  assert.deepEqual(
    failureReasons(
      v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
        readResult({ totalBytes: 65536, nextOffset: 65537 }),
      ),
    ),
    ["nextOffset:custom"],
    "越过 totalBytes 的游标必须报在 nextOffset 上",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ totalBytes: 5, nextOffset: 0 }),
    ).success,
    false,
    "0 不是「到尾」的哨兵，null 才是",
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(without(readResult(), "nextOffset"))
      .success,
    false,
    "nextOffset 必填：null 与缺席不是一回事",
  );

  const maxBytes = PROTOCOL_V4_LIMITS.attachmentMaxBytes;
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ totalBytes: maxBytes }),
    ).success,
    true,
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ totalBytes: maxBytes + 1 }),
    ).success,
    false,
    "总字节上界 = attachmentMaxBytes",
  );

  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ mediaType: "m".repeat(128) }),
    ).success,
    true,
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(
      readResult({ mediaType: "m".repeat(129) }),
    ).success,
    false,
  );
  assert.equal(
    v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(readResult({ mediaType: "" }))
      .success,
    false,
  );
  // 刻意不像 attachmentRead 那样限死在 image/video/pdf：产物的合法类型是扩展名表加 octet-stream，
  // 限死会让 markdown 与 office 文件整条读不出来。
  for (const mediaType of [
    "text/markdown",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/octet-stream",
  ]) {
    assert.equal(
      v4ConversationWorkflowRunArtifactReadResultSchema.safeParse(readResult({ mediaType }))
        .success,
      true,
      `${mediaType} 必须能读出来`,
    );
  }
});

test("schema 只做形状与范围：跨字段一致性不在闸门里", () => {
  assert.equal(
    workflowRunArtifactSchema.safeParse(
      artifact({ version: 5, versions: [version(), version({ version: 2 })] }),
    ).success,
    true,
    "顶层 version 与 versions 末项不一致仍过闸——「最新版镜像」由 driver 保证，schema 不替你查",
  );
  assert.equal(
    workflowRunArtifactSchema.safeParse(artifact({ versions: [version(), version()] })).success,
    true,
    "重复版号同样不在闸门里",
  );
  assert.equal(
    workflowRunArtifactSchema.safeParse(
      artifact({ kind: "markdown", versions: [{ version: 1, publishedAt: 1_700_000_000_000 }] }),
    ).success,
    true,
    "内容产物缺 bytes / uri 仍合法：uint 与 store 路径是可选字段，两族的差别不由 schema 分开表达",
  );
  assert.equal(
    workflowRunArtifactSchema.safeParse({
      ...artifact({ kind: "chart" }),
      versions: [version({ bytes: 10 })],
    }).success,
    true,
    "预置看板带 bytes 也不被 schema 拦（真正拦它的是发布路径）",
  );
});
