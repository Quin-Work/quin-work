import assert from "node:assert/strict";
import test from "node:test";
import { toolCallDisplaySchema, toolOutputSchema } from "../src/quin-protocol-v4/toolDisplay.js";
import { v4ConversationWorkflowRunSummarySchema } from "../src/quin-protocol-v4/transport.js";
import { readWorkflowRunStopReason } from "../src/quin-protocol-v4/workflow-runs-lineage.js";
import {
  WORKFLOW_RUN_OBSERVATION_STATUSES,
  WORKFLOW_RUN_STOP_REASONS,
  toolCallEvalWorkflowSnippetDisplaySchema,
  toolCallGetWorkflowRunDisplaySchema,
  toolCallListModelsDisplaySchema,
  toolCallListWorkflowRunsDisplaySchema,
  toolCallResumeWorkflowRunDisplaySchema,
  toolCallSavedWorkflowListDisplaySchema,
} from "../src/quin-protocol-v4/workflow-observation-display.js";

/**
 * 观察类工作流工具卡（`packages/shared/src/quin-protocol-v4/workflow-observation-display.ts`）的
 * 可观察契约。
 *
 * 这个模块没有可执行逻辑，运行时面就是六个 `kind` 的 zod schema 加两份词表常量，但它们卡在一条
 * **strict** 链路上：`toolDisplay.ts` 把这些 schema 当成员收进 `toolCallDisplay` / `toolOutput`，
 * 少一个成员或多一个枚举值，整块 display 会被剥掉、工具卡退化成纯文本。所以这里钉的是
 * 「哪些取值能过、哪些必须被拒」，三层证据缺一不可：
 *
 * 1. **上限与临界值**：32 阶段 / 64 子代理 / 40 日志 / 400 摘要这类数字就是契约本身，
 *    一律「临界值合法 + 越界一格非法」成对断言；
 * 2. **严格性与可选性**：全部对象 strict；情势截面五件（`summary` / `generatedAt` / `phases` /
 *    `subagents` / `health`）必须真的可选——设成必填会让升级后打开的每条历史 transcript
 *    里这张卡整块被剥；
 * 3. **真实消费者**：`toolCallDisplaySchema` / `toolOutputSchema` 的注册、reducer 侧的
 *    `readWorkflowRunStopReason`、run 目录投影的状态词表。词表漂移过一次：引擎多出
 *    `superseded` 时那份 strict schema 把整页 run 目录拒掉。
 *
 * 负例先给出同结构的合法基准，再断言「被指责的字段 + 原因」（`<字段路径>:<zod code>`）：
 * 只断 `success === false` 的话，负例完全可能因为别的原因失败而假通过。
 * 实测的 zod v4 差异（据此写死期望值）：**缺席的必填枚举报 `invalid_value`**，缺席的
 * 字符串/数字/布尔/数组报 `invalid_type`。
 */

type ParseLike = { success: boolean; error?: unknown };
type SchemaProbe = { safeParse: (value: unknown) => ParseLike };

const NOW = 1_700_000_000_000;

/** 失败时被指责的字段与原因，用来把负例钉死在预期的失败上。 */
function failureReasons(result: ParseLike): string[] {
  if (result.success) return ["<success>"];
  const error = result.error as { issues: { path: PropertyKey[]; code: string }[] };
  return error.issues.map(
    (issue) => `${issue.path.map(String).join(".") || "<root>"}:${issue.code}`,
  );
}

function assertPasses(schema: SchemaProbe, value: unknown, label: string): void {
  const result = schema.safeParse(value);
  assert.equal(
    result.success,
    true,
    `${label} 应当通过，实际：${failureReasons(result).join(" | ")}`,
  );
}

function assertRejected(
  schema: SchemaProbe,
  value: unknown,
  label: string,
  expected: string[],
): void {
  const result = schema.safeParse(value);
  assert.equal(result.success, false, `${label} 应当被拒`);
  assert.deepEqual(failureReasons(result), expected, `${label} 的失败原因`);
}

function without(input: Record<string, unknown>, key: string): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...input };
  delete copy[key];
  return copy;
}

function times<T>(count: number, make: () => T): T[] {
  return Array.from({ length: count }, make);
}

function usageCounters(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    spentTokens: 0,
    nodesObserved: 0,
    nodesRunning: 0,
    nodesCompleted: 0,
    nodesFailed: 0,
    ...overrides,
  };
}

function phaseView(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: "阶段一",
    state: "done",
    rounds: 0,
    nodesSettled: 0,
    nodesRunning: 0,
    ...overrides,
  };
}

function subagentView(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    siteId: "site-a",
    ordinal: 0,
    state: "done",
    stepsSettled: 0,
    stepsFailed: 0,
    tokens: 0,
    ...overrides,
  };
}

function healthView(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { consecutiveFailures: 0, cachedSteps: 0, pendingQuestionsKnown: false, ...overrides };
}

function runSummaryRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    runId: "run-1",
    label: "夜间回归",
    labelSource: "name",
    status: "running",
    ownedByThisSession: true,
    createdAt: NOW,
    updatedAt: NOW + 1,
    spentTokens: 8,
    ...overrides,
  };
}

function getRunDisplay(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    kind: "get_workflow_run",
    runId: "run-1",
    label: "夜间回归",
    status: "running",
    usage: usageCounters(),
    actors: [],
    logTail: [],
    ...overrides,
  };
}

function listRunsDisplay(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { kind: "list_workflow_runs", runs: [runSummaryRow()], ...overrides };
}

function evalSnippetDisplay(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    kind: "eval_workflow_snippet",
    ok: true,
    diagnostics: [],
    logs: [],
    response: "",
    durationMs: 0,
    ...overrides,
  };
}

function savedWorkflowRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: "夜间回归",
    scope: "workspace",
    path: ".quin/workflows/night.md",
    argNames: [],
    ...overrides,
  };
}

function savedListDisplay(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { kind: "saved_workflow_list", workflows: [savedWorkflowRow()], ...overrides };
}

function modelRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "quin-fast",
    providerId: "quin",
    modelId: "fast",
    reasoningLevels: [],
    ...overrides,
  };
}

function listModelsDisplay(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { kind: "list_models", models: [modelRow()], ...overrides };
}

function resumeDisplay(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { kind: "resume_workflow_run", runId: "run-1", ...overrides };
}

test("停因词表是五值白名单，reducer 侧读器只认这五个，其余读作缺席", () => {
  assert.deepEqual(
    [...WORKFLOW_RUN_STOP_REASONS],
    ["user", "model", "provider", "interrupted", "superseded"],
  );
  // 每个成员都必须被真实读器原样认下：词表改了而读器没跟上，恢复卡会丢掉停因。
  for (const reason of WORKFLOW_RUN_STOP_REASONS) {
    assert.equal(readWorkflowRunStopReason(reason), reason);
  }
  // 白名单之外（老 CLI 不认识的新词、大小写变体、非字符串）读作缺席，而不是整帧被丢。
  assert.equal(readWorkflowRunStopReason("timeout"), undefined);
  assert.equal(readWorkflowRunStopReason("USER"), undefined);
  assert.equal(readWorkflowRunStopReason(undefined), undefined);
  assert.equal(readWorkflowRunStopReason(1), undefined);
});

test("观察态词表五值，且与 run 目录投影的状态枚举同集", () => {
  assert.deepEqual(
    [...WORKFLOW_RUN_OBSERVATION_STATUSES],
    ["pending", "running", "completed", "errored", "stopped"],
  );
  const projectionOptions = (
    v4ConversationWorkflowRunSummarySchema.shape.status as unknown as { options: readonly string[] }
  ).options;
  assert.deepEqual(
    [...projectionOptions].sort(),
    [...WORKFLOW_RUN_OBSERVATION_STATUSES].sort(),
    "投影与观察面共用一套状态词表：各自抄一份时，多出的枚举值会把整页 run 目录拒掉",
  );
  for (const status of WORKFLOW_RUN_OBSERVATION_STATUSES) {
    assertPasses(
      v4ConversationWorkflowRunSummarySchema,
      { runId: "run-1", status, resumable: false },
      `投影行 status=${status}`,
    );
  }
  assertRejected(
    v4ConversationWorkflowRunSummarySchema,
    { runId: "run-1", status: "paused", resumable: false },
    "投影行 status 非成员",
    ["status:invalid_value"],
  );
});

test("六份卡面 schema 都注册在共享的 toolCallDisplay 上，缺一份整块 display 会被剥掉", () => {
  const samples: { kind: string; schema: SchemaProbe; payload: Record<string, unknown> }[] = [
    {
      kind: "get_workflow_run",
      schema: toolCallGetWorkflowRunDisplaySchema,
      payload: getRunDisplay(),
    },
    {
      kind: "list_workflow_runs",
      schema: toolCallListWorkflowRunsDisplaySchema,
      payload: listRunsDisplay(),
    },
    {
      kind: "eval_workflow_snippet",
      schema: toolCallEvalWorkflowSnippetDisplaySchema,
      payload: evalSnippetDisplay(),
    },
    {
      kind: "saved_workflow_list",
      schema: toolCallSavedWorkflowListDisplaySchema,
      payload: savedListDisplay(),
    },
    { kind: "list_models", schema: toolCallListModelsDisplaySchema, payload: listModelsDisplay() },
    {
      kind: "resume_workflow_run",
      schema: toolCallResumeWorkflowRunDisplaySchema,
      payload: resumeDisplay(),
    },
  ];
  for (const sample of samples) {
    assertPasses(sample.schema, sample.payload, `${sample.kind} 卡基准载荷`);
    assertPasses(toolCallDisplaySchema, sample.payload, `${sample.kind} 卡在 toolCallDisplay`);
    assertPasses(
      toolOutputSchema,
      { text: "文本", display: sample.payload },
      `${sample.kind} 卡在 toolOutput.display`,
    );
  }
  // kind 判别式：把邻居的 kind 贴到本卡上必须判成不匹配，而不是被当成另一份卡收下。
  for (const sample of samples) {
    for (const other of samples) {
      if (other.kind === sample.kind) continue;
      const reasons = failureReasons(sample.schema.safeParse(other.payload));
      assert.ok(
        reasons.includes("kind:invalid_value"),
        `${other.kind} 载荷不该被 ${sample.kind} schema 收下：${reasons.join(" | ")}`,
      );
    }
  }
  // v3.14.3 起 display 是展示载荷：解析失败只丢卡片（降级为 undefined），不拒整条 output/row。
  const strippedCard = toolCallDisplaySchema.safeParse({ ...getRunDisplay(), extra: 1 });
  assert.equal(strippedCard.success, false, "坏卡片本身仍应解析失败");
  const strippedOutput = toolOutputSchema.parse({
    text: "文本",
    display: { ...getRunDisplay(), extra: 1 },
  });
  assert.equal(strippedOutput.display, undefined, "toolOutput.display 上的多余键应降级为无卡片");
});

test("get_workflow_run：情势截面之前持久化的旧载荷仍然通过", () => {
  const legacy = getRunDisplay({
    status: "completed",
    actors: [{ siteId: "site-a", ordinal: 0, name: "子代理" }],
    logTail: [{ sequence: 1, message: "阶段一完成" }],
  });
  // 旧行没有 summary / generatedAt / phases / subagents / health，也没有 logTail[].at。
  assertPasses(toolCallGetWorkflowRunDisplaySchema, legacy, "旧载荷基准");
  // 五个情势成员逐个补上仍然合法：缺席是兼容，在场是常态。
  assertPasses(toolCallGetWorkflowRunDisplaySchema, { ...legacy, summary: "摘要" }, "补 summary");
  assertPasses(
    toolCallGetWorkflowRunDisplaySchema,
    { ...legacy, generatedAt: NOW },
    "补 generatedAt",
  );
  assertPasses(
    toolCallGetWorkflowRunDisplaySchema,
    { ...legacy, phases: [phaseView()] },
    "补 phases",
  );
  assertPasses(
    toolCallGetWorkflowRunDisplaySchema,
    { ...legacy, subagents: [subagentView()] },
    "补 subagents",
  );
  assertPasses(
    toolCallGetWorkflowRunDisplaySchema,
    { ...legacy, health: healthView() },
    "补 health",
  );
});

test("get_workflow_run：情势截面全字段与各上限的临界值恰好合法", () => {
  const payload = getRunDisplay({
    stopReason: "superseded",
    possiblyInterrupted: false,
    summary: "摘".repeat(400),
    generatedAt: NOW,
    usage: usageCounters({ spentTokens: 12_345, nodesObserved: 9, nodesRunning: 1 }),
    phases: times(32, () =>
      phaseView({ name: "阶".repeat(128), state: "unfinished", enteredAt: NOW }),
    ),
    subagents: times(64, () =>
      subagentView({
        name: "子".repeat(128),
        state: "unfinished",
        phaseName: "阶".repeat(128),
        instructionsHead: "指".repeat(240),
        startedAt: NOW,
        turn: 3,
        toolCalls: 7,
        lastTool: { name: "x".repeat(64), target: "t".repeat(120), at: NOW },
        waitCause: "backoff",
        retryAfterMs: 0.5,
        waitSince: NOW,
        parkedOn: "等待槽位",
        lastProgressAt: NOW,
      }),
    ),
    health: healthView({
      lastProgressAt: NOW,
      stalledSince: NOW,
      concurrency: { effective: 0, cap: 1, reason: "r".repeat(240), since: NOW },
      consecutiveFailures: 2,
      cachedSteps: 5,
      leftoverRunning: 1,
      pendingQuestionsKnown: true,
    }),
    actors: times(32, () => ({ siteId: "site-a", ordinal: 0, name: "子代理" })),
    logTail: times(40, () => ({ sequence: 0, message: "m".repeat(1_024), at: NOW })),
    result: "r".repeat(4_000),
    error: { code: "provider_stop", message: "供应商中断" },
    truncated: true,
  });
  assertPasses(toolCallGetWorkflowRunDisplaySchema, payload, "全字段 + 上限临界值");
});

test("get_workflow_run：各上限越界一格即被拒，被指责的字段就是契约字段", () => {
  const schema = toolCallGetWorkflowRunDisplaySchema;
  const cases: { label: string; value: Record<string, unknown>; expected: string[] }[] = [
    {
      label: "摘要 401 字符",
      value: getRunDisplay({ summary: "摘".repeat(401) }),
      expected: ["summary:too_big"],
    },
    {
      label: "阶段 33 个",
      value: getRunDisplay({ phases: times(33, phaseView) }),
      expected: ["phases:too_big"],
    },
    {
      label: "子代理 65 个",
      value: getRunDisplay({ subagents: times(65, subagentView) }),
      expected: ["subagents:too_big"],
    },
    {
      label: "actor 33 个",
      value: getRunDisplay({ actors: times(33, () => ({ siteId: "site-a", ordinal: 0 })) }),
      expected: ["actors:too_big"],
    },
    {
      label: "日志 41 条",
      value: getRunDisplay({ logTail: times(41, () => ({ sequence: 0, message: "m" })) }),
      expected: ["logTail:too_big"],
    },
    {
      label: "日志行 1025 字符",
      value: getRunDisplay({ logTail: [{ sequence: 0, message: "m".repeat(1_025) }] }),
      expected: ["logTail.0.message:too_big"],
    },
    {
      label: "结果 4001 字符",
      value: getRunDisplay({ result: "r".repeat(4_001) }),
      expected: ["result:too_big"],
    },
    {
      label: "阶段名为空串",
      value: getRunDisplay({ phases: [phaseView({ name: "" })] }),
      expected: ["phases.0.name:too_small"],
    },
    {
      label: "阶段名 129 字符",
      value: getRunDisplay({ phases: [phaseView({ name: "阶".repeat(129) })] }),
      expected: ["phases.0.name:too_big"],
    },
    {
      label: "子代理名 129 字符",
      value: getRunDisplay({ subagents: [subagentView({ name: "子".repeat(129) })] }),
      expected: ["subagents.0.name:too_big"],
    },
    {
      label: "子代理阶段名 129 字符",
      value: getRunDisplay({ subagents: [subagentView({ phaseName: "阶".repeat(129) })] }),
      expected: ["subagents.0.phaseName:too_big"],
    },
    {
      label: "指令头 241 字符",
      value: getRunDisplay({ subagents: [subagentView({ instructionsHead: "指".repeat(241) })] }),
      expected: ["subagents.0.instructionsHead:too_big"],
    },
    {
      label: "最后工具名 65 字符",
      value: getRunDisplay({ subagents: [subagentView({ lastTool: { name: "x".repeat(65) } })] }),
      expected: ["subagents.0.lastTool.name:too_big"],
    },
    {
      label: "最后工具目标 121 字符",
      value: getRunDisplay({
        subagents: [subagentView({ lastTool: { name: "x", target: "t".repeat(121) } })],
      }),
      expected: ["subagents.0.lastTool.target:too_big"],
    },
    {
      label: "并发原因 241 字符",
      value: getRunDisplay({
        health: healthView({ concurrency: { effective: 0, cap: 1, reason: "r".repeat(241) } }),
      }),
      expected: ["health.concurrency.reason:too_big"],
    },
  ];
  for (const item of cases) {
    assertRejected(schema, item.value, item.label, item.expected);
  }
});

test("get_workflow_run：枚举之外的取值（含缺席的必填枚举）一律被拒", () => {
  const schema = toolCallGetWorkflowRunDisplaySchema;
  assertRejected(schema, getRunDisplay({ kind: "get_workflow_run_v2" }), "kind 不是本卡", [
    "kind:invalid_value",
  ]);
  assertRejected(schema, getRunDisplay({ status: "paused" }), "状态非词表成员", [
    "status:invalid_value",
  ]);
  assertRejected(schema, getRunDisplay({ stopReason: "timeout" }), "停因非词表成员", [
    "stopReason:invalid_value",
  ]);
  assertRejected(
    schema,
    getRunDisplay({ phases: [phaseView({ state: "skipped" })] }),
    "阶段态非词表成员",
    ["phases.0.state:invalid_value"],
  );
  assertRejected(
    schema,
    getRunDisplay({ subagents: [subagentView({ state: "running" })] }),
    "子代理态取了另一套词表里的值",
    ["subagents.0.state:invalid_value"],
  );
  assertRejected(
    schema,
    getRunDisplay({ subagents: [subagentView({ waitCause: "sleep" })] }),
    "等待原因非词表成员",
    ["subagents.0.waitCause:invalid_value"],
  );
  // 必填枚举缺席报 invalid_value（实测的 zod v4 行为），不是 invalid_type。
  assertRejected(schema, without(getRunDisplay(), "status"), "状态缺席", ["status:invalid_value"]);
  assertRejected(schema, getRunDisplay({ phases: [without(phaseView(), "state")] }), "阶段态缺席", [
    "phases.0.state:invalid_value",
  ]);
  assertRejected(
    schema,
    getRunDisplay({ subagents: [without(subagentView(), "state")] }),
    "子代理态缺席",
    ["subagents.0.state:invalid_value"],
  );
});

test("get_workflow_run：usage 五键全必填、error 形状固定、各层都不许有陌生键", () => {
  const schema = toolCallGetWorkflowRunDisplaySchema;
  assertRejected(
    schema,
    getRunDisplay({ usage: without(usageCounters(), "nodesFailed") }),
    "usage 少一个计数",
    ["usage.nodesFailed:invalid_type"],
  );
  assertRejected(schema, without(getRunDisplay(), "usage"), "usage 缺席", ["usage:invalid_type"]);
  assertRejected(schema, getRunDisplay({ usage: usageCounters({ extra: 1 }) }), "usage 多余键", [
    "usage:unrecognized_keys",
  ]);
  assertRejected(schema, getRunDisplay({ error: { code: "provider_stop" } }), "error 少 message", [
    "error.message:invalid_type",
  ]);
  assertRejected(
    schema,
    getRunDisplay({ error: { code: "provider_stop", message: "中断", extra: 1 } }),
    "error 多余键",
    ["error:unrecognized_keys"],
  );
  assertRejected(schema, getRunDisplay({ extra: 1 }), "顶层多余键", ["<root>:unrecognized_keys"]);
  assertRejected(
    schema,
    getRunDisplay({ logTail: [{ sequence: 0, message: "m", extra: 1 }] }),
    "日志条目多余键",
    ["logTail.0:unrecognized_keys"],
  );
  assertRejected(schema, getRunDisplay({ phases: [phaseView({ extra: 1 })] }), "阶段多余键", [
    "phases.0:unrecognized_keys",
  ]);
  assertRejected(
    schema,
    getRunDisplay({ subagents: [subagentView({ lastTool: { name: "x", extra: 1 } })] }),
    "最后工具多余键",
    ["subagents.0.lastTool:unrecognized_keys"],
  );
  assertRejected(
    schema,
    getRunDisplay({ actors: [{ siteId: "site-a", ordinal: 0, extra: 1 }] }),
    "actor 多余键",
    ["actors.0:unrecognized_keys"],
  );
  assertRejected(schema, getRunDisplay({ health: healthView({ extra: 1 }) }), "健康截面多余键", [
    "health:unrecognized_keys",
  ]);
  assertRejected(
    schema,
    getRunDisplay({ health: healthView({ concurrency: { effective: 0, cap: 1, extra: 1 } }) }),
    "并发块多余键",
    ["health.concurrency:unrecognized_keys"],
  );
  // 必填但在场的字段：runId 不得为空串，布尔字段不接受字符串。
  assertRejected(schema, getRunDisplay({ runId: "" }), "runId 空串", ["runId:too_small"]);
  assertRejected(schema, getRunDisplay({ possiblyInterrupted: "yes" }), "布尔字段收字符串", [
    "possiblyInterrupted:invalid_type",
  ]);
  assertRejected(schema, getRunDisplay({ truncated: "true" }), "truncated 收字符串", [
    "truncated:invalid_type",
  ]);
  assertRejected(
    schema,
    getRunDisplay({ logTail: [{ sequence: 0, message: "m", at: "now" }] }),
    "日志时刻收字符串",
    ["logTail.0.at:invalid_type"],
  );
  assertRejected(schema, null, "非对象输入", ["<root>:invalid_type"]);
});

test("get_workflow_run：健康截面的在场即有效——残留运行至少 1、并发上限至少 1", () => {
  const schema = toolCallGetWorkflowRunDisplaySchema;
  // 基准：健康截面里只有三个必填计数也是合法的。
  assertPasses(schema, getRunDisplay({ health: healthView() }), "最小健康截面");
  assertPasses(
    schema,
    getRunDisplay({
      health: healthView({ leftoverRunning: 1, concurrency: { effective: 0, cap: 1 } }),
    }),
    "残留 1 / 上限 1",
  );
  // 「在场即至少一个」：0 与负数不能用这个字段表达「没有残留」，缺席才是。
  assertRejected(schema, getRunDisplay({ health: healthView({ leftoverRunning: 0 }) }), "残留 0", [
    "health.leftoverRunning:too_small",
  ]);
  assertRejected(
    schema,
    getRunDisplay({ health: healthView({ concurrency: { effective: 0, cap: 0 } }) }),
    "并发上限 0",
    ["health.concurrency.cap:too_small"],
  );
  assertRejected(
    schema,
    getRunDisplay({ health: healthView({ concurrency: { effective: -1, cap: 1 } }) }),
    "有效并发为负",
    ["health.concurrency.effective:too_small"],
  );
  assertRejected(
    schema,
    getRunDisplay({ health: healthView({ consecutiveFailures: -1 }) }),
    "连续失败为负",
    ["health.consecutiveFailures:too_small"],
  );
  assertRejected(
    schema,
    getRunDisplay({ health: healthView({ pendingQuestionsKnown: 0 }) }),
    "待答问题已知标志非布尔",
    ["health.pendingQuestionsKnown:invalid_type"],
  );
});

test("list_workflow_runs：50 行上限与每行的必填字段", () => {
  const schema = toolCallListWorkflowRunsDisplaySchema;
  assertPasses(schema, listRunsDisplay(), "基准一行的列");
  assertPasses(schema, listRunsDisplay({ runs: [] }), "空目录");
  assertPasses(schema, listRunsDisplay({ runs: times(50, runSummaryRow) }), "50 行临界");
  assertPasses(schema, listRunsDisplay({ truncated: true }), "带 truncated");
  // 停因与状态的组合：stopped + superseded 是修订替换的正常形态。
  assertPasses(
    schema,
    listRunsDisplay({
      runs: [
        runSummaryRow({ status: "stopped", stopReason: "superseded", possiblyInterrupted: true }),
      ],
    }),
    "stopped + superseded",
  );
  assertRejected(schema, listRunsDisplay({ runs: times(51, runSummaryRow) }), "51 行越界", [
    "runs:too_big",
  ]);
  assertRejected(schema, without(listRunsDisplay(), "runs"), "runs 缺席", ["runs:invalid_type"]);
  assertRejected(schema, listRunsDisplay({ runs: {} }), "runs 非数组", ["runs:invalid_type"]);
  assertRejected(schema, "list_workflow_runs", "整块非对象", ["<root>:invalid_type"]);
  assertRejected(schema, listRunsDisplay({ runs: [runSummaryRow({ extra: 1 })] }), "行多余键", [
    "runs.0:unrecognized_keys",
  ]);
  assertRejected(
    schema,
    listRunsDisplay({ runs: [without(runSummaryRow(), "ownedByThisSession")] }),
    "行少归属标志",
    ["runs.0.ownedByThisSession:invalid_type"],
  );
  assertRejected(
    schema,
    listRunsDisplay({ runs: [without(runSummaryRow(), "createdAt")] }),
    "行少创建时刻",
    ["runs.0.createdAt:invalid_type"],
  );
  assertRejected(schema, listRunsDisplay({ runs: [runSummaryRow({ label: 1 })] }), "标签非字符串", [
    "runs.0.label:invalid_type",
  ]);
  assertRejected(
    schema,
    listRunsDisplay({ runs: [runSummaryRow({ status: "paused" })] }),
    "行状态非词表成员",
    ["runs.0.status:invalid_value"],
  );
  assertRejected(
    schema,
    listRunsDisplay({ runs: [runSummaryRow({ status: "stopped", stopReason: "cancel" })] }),
    "行停因非词表成员",
    ["runs.0.stopReason:invalid_value"],
  );
  assertRejected(
    schema,
    listRunsDisplay({ runs: [runSummaryRow({ labelSource: "user" })] }),
    "标签来源非词表成员",
    ["runs.0.labelSource:invalid_value"],
  );
});

test("eval_workflow_snippet：诊断 100 条 / 日志 40 条 / 响应 4000 字符的临界与越界", () => {
  const schema = toolCallEvalWorkflowSnippetDisplaySchema;
  assertPasses(schema, evalSnippetDisplay(), "基准：空诊断空日志");
  assertPasses(
    schema,
    evalSnippetDisplay({
      ok: false,
      diagnostics: times(100, () => ({ line: 0, column: 0, code: 0, message: "m".repeat(2_048) })),
      logs: times(40, () => "l".repeat(1_024)),
      response: "r".repeat(4_000),
      truncated: true,
    }),
    "上限临界值",
  );
  assertRejected(
    schema,
    evalSnippetDisplay({
      diagnostics: times(101, () => ({ line: 0, column: 0, code: 0, message: "m" })),
    }),
    "诊断 101 条",
    ["diagnostics:too_big"],
  );
  assertRejected(
    schema,
    evalSnippetDisplay({ diagnostics: [{ line: 0, column: 0, code: 0, message: "" }] }),
    "诊断消息空串",
    ["diagnostics.0.message:too_small"],
  );
  assertRejected(
    schema,
    evalSnippetDisplay({
      diagnostics: [{ line: 0, column: 0, code: 0, message: "m".repeat(2_049) }],
    }),
    "诊断消息 2049 字符",
    ["diagnostics.0.message:too_big"],
  );
  assertRejected(
    schema,
    evalSnippetDisplay({ diagnostics: [{ line: -1, column: 0, code: 0, message: "m" }] }),
    "诊断行号为负",
    ["diagnostics.0.line:too_small"],
  );
  assertRejected(
    schema,
    evalSnippetDisplay({
      diagnostics: [without({ line: 0, column: 0, code: 0, message: "m" }, "code")],
    }),
    "诊断少编码",
    ["diagnostics.0.code:invalid_type"],
  );
  assertRejected(
    schema,
    evalSnippetDisplay({ diagnostics: [{ line: 0, column: 0, code: 0, message: "m", extra: 1 }] }),
    "诊断多余键",
    ["diagnostics.0:unrecognized_keys"],
  );
  assertRejected(schema, evalSnippetDisplay({ logs: times(41, () => "l") }), "日志 41 条", [
    "logs:too_big",
  ]);
  assertRejected(schema, evalSnippetDisplay({ logs: ["l".repeat(1_025)] }), "日志行 1025 字符", [
    "logs.0:too_big",
  ]);
  assertRejected(schema, evalSnippetDisplay({ logs: "x" }), "日志非数组", ["logs:invalid_type"]);
  assertRejected(schema, evalSnippetDisplay({ response: "r".repeat(4_001) }), "响应 4001 字符", [
    "response:too_big",
  ]);
  assertRejected(schema, without(evalSnippetDisplay(), "response"), "响应缺席", [
    "response:invalid_type",
  ]);
  assertRejected(schema, evalSnippetDisplay({ ok: "yes" }), "ok 收字符串", ["ok:invalid_type"]);
  assertRejected(schema, evalSnippetDisplay({ extra: 1 }), "顶层多余键", [
    "<root>:unrecognized_keys",
  ]);
});

test("eval_workflow_snippet：durationMs 必须是整数且非负", () => {
  const schema = toolCallEvalWorkflowSnippetDisplaySchema;
  assertPasses(schema, evalSnippetDisplay({ durationMs: 0 }), "0 毫秒");
  assertPasses(schema, evalSnippetDisplay({ durationMs: 12_345 }), "正毫秒");
  assertRejected(schema, evalSnippetDisplay({ durationMs: -1 }), "负毫秒", [
    "durationMs:too_small",
  ]);
  assertRejected(schema, evalSnippetDisplay({ durationMs: 1.5 }), "小数毫秒", [
    "durationMs:invalid_type",
  ]);
  assertRejected(schema, without(evalSnippetDisplay(), "durationMs"), "毫秒缺席", [
    "durationMs:invalid_type",
  ]);
});

test("saved_workflow_list：invalid 可缺席，每行的 name 与 path 不得为空", () => {
  const schema = toolCallSavedWorkflowListDisplaySchema;
  assertPasses(schema, savedListDisplay(), "基准一行");
  assertPasses(schema, savedListDisplay({ workflows: [] }), "空列表");
  assertPasses(schema, savedListDisplay({ workflows: times(50, savedWorkflowRow) }), "50 行临界");
  assertPasses(
    schema,
    savedListDisplay({
      workflows: [
        savedWorkflowRow({
          description: "d".repeat(2_048),
          whenToUse: "w".repeat(2_048),
          argNames: times(32, () => "arg"),
        }),
      ],
      invalid: [{ path: ".quin/workflows/broken.md", reason: "r".repeat(1_024) }],
      truncated: false,
    }),
    "上限临界值",
  );
  // invalid 是因不存在而缺席的整块：条目里连 reason 都可以缺席（只要 path 在）。
  assertPasses(schema, savedListDisplay({ invalid: [] }), "空的 invalid");
  assertPasses(
    schema,
    savedListDisplay({ invalid: [{ path: ".quin/workflows/broken.md" }] }),
    "invalid 少原因",
  );
  assertRejected(
    schema,
    savedListDisplay({ workflows: times(51, savedWorkflowRow) }),
    "51 行越界",
    ["workflows:too_big"],
  );
  assertRejected(
    schema,
    savedListDisplay({ workflows: [savedWorkflowRow({ name: "" })] }),
    "名字空串",
    ["workflows.0.name:too_small"],
  );
  assertRejected(
    schema,
    savedListDisplay({ workflows: [savedWorkflowRow({ path: "" })] }),
    "路径空串",
    ["workflows.0.path:too_small"],
  );
  assertRejected(
    schema,
    savedListDisplay({ workflows: [savedWorkflowRow({ argNames: times(33, () => "arg") })] }),
    "参数名 33 个",
    ["workflows.0.argNames:too_big"],
  );
  assertRejected(
    schema,
    savedListDisplay({ workflows: [savedWorkflowRow({ description: "d".repeat(2_049) })] }),
    "描述 2049 字符",
    ["workflows.0.description:too_big"],
  );
  assertRejected(
    schema,
    savedListDisplay({ workflows: [savedWorkflowRow({ whenToUse: "w".repeat(2_049) })] }),
    "适用场景 2049 字符",
    ["workflows.0.whenToUse:too_big"],
  );
  assertRejected(
    schema,
    savedListDisplay({ workflows: [without(savedWorkflowRow(), "scope")] }),
    "行少 scope",
    ["workflows.0.scope:invalid_type"],
  );
  assertRejected(
    schema,
    savedListDisplay({ workflows: [{ name: "n", scope: "s", path: "p" }] }),
    "行少参数名数组",
    ["workflows.0.argNames:invalid_type"],
  );
  assertRejected(
    schema,
    savedListDisplay({ workflows: [savedWorkflowRow({ extra: 1 })] }),
    "行多余键",
    ["workflows.0:unrecognized_keys"],
  );
  assertRejected(schema, savedListDisplay({ invalid: [{ path: "" }] }), "invalid 路径空串", [
    "invalid.0.path:too_small",
  ]);
  assertRejected(
    schema,
    savedListDisplay({ invalid: [{ path: "p", reason: "r".repeat(1_025) }] }),
    "invalid 原因 1025 字符",
    ["invalid.0.reason:too_big"],
  );
  assertRejected(
    schema,
    savedListDisplay({ invalid: [{ path: "p", extra: 1 }] }),
    "invalid 条目多余键",
    ["invalid.0:unrecognized_keys"],
  );
  assertRejected(schema, savedListDisplay({ workflows: {} }), "workflows 非数组", [
    "workflows:invalid_type",
  ]);
});

test("list_models：100 行上限，id / providerId / modelId 三者都不得为空串", () => {
  const schema = toolCallListModelsDisplaySchema;
  assertPasses(schema, listModelsDisplay(), "基准一行");
  assertPasses(schema, listModelsDisplay({ models: [] }), "空目录");
  assertPasses(schema, listModelsDisplay({ current: "quin-fast" }), "带当前模型");
  assertPasses(
    schema,
    listModelsDisplay({
      models: times(100, () =>
        modelRow({
          providerLabel: "p".repeat(2_048),
          reasoningLevels: ["low", "high"],
          defaultReasoningLevel: "high",
          contextWindow: 200_000,
          disabledReason: "d".repeat(2_048),
        }),
      ),
      truncated: true,
    }),
    "100 行 + 上限临界值",
  );
  assertRejected(schema, listModelsDisplay({ models: times(101, modelRow) }), "101 行越界", [
    "models:too_big",
  ]);
  assertRejected(schema, listModelsDisplay({ models: [modelRow({ id: "" })] }), "id 空串", [
    "models.0.id:too_small",
  ]);
  assertRejected(
    schema,
    listModelsDisplay({ models: [modelRow({ providerId: "" })] }),
    "供应商 id 空串",
    ["models.0.providerId:too_small"],
  );
  assertRejected(
    schema,
    listModelsDisplay({ models: [modelRow({ modelId: "" })] }),
    "模型 id 空串",
    ["models.0.modelId:too_small"],
  );
  assertRejected(
    schema,
    listModelsDisplay({ models: [without(modelRow(), "reasoningLevels")] }),
    "行少推理档数组",
    ["models.0.reasoningLevels:invalid_type"],
  );
  assertRejected(
    schema,
    listModelsDisplay({ models: [modelRow({ reasoningLevels: [1] })] }),
    "推理档非字符串",
    ["models.0.reasoningLevels.0:invalid_type"],
  );
  assertRejected(
    schema,
    listModelsDisplay({ models: [modelRow({ disabledReason: "d".repeat(2_049) })] }),
    "停用原因 2049 字符",
    ["models.0.disabledReason:too_big"],
  );
  assertRejected(
    schema,
    listModelsDisplay({ models: [modelRow({ providerLabel: "p".repeat(2_049) })] }),
    "供应商标名 2049 字符",
    ["models.0.providerLabel:too_big"],
  );
  assertRejected(schema, listModelsDisplay({ models: [modelRow({ extra: 1 })] }), "行多余键", [
    "models.0:unrecognized_keys",
  ]);
  assertRejected(schema, listModelsDisplay({ extra: 1 }), "顶层多余键", [
    "<root>:unrecognized_keys",
  ]);
  assertRejected(schema, listModelsDisplay({ models: {} }), "models 非数组", [
    "models:invalid_type",
  ]);
});

test("resume_workflow_run：载荷刻意最小，只有 kind 加 runId，多一个键整块被拒", () => {
  const schema = toolCallResumeWorkflowRunDisplaySchema;
  assertPasses(schema, resumeDisplay(), "基准");
  assertPasses(schema, resumeDisplay({ runId: "run-带中文" }), "非 ASCII 的 runId");
  assertRejected(schema, resumeDisplay({ runId: "" }), "runId 空串", ["runId:too_small"]);
  assertRejected(schema, resumeDisplay({ runId: 1 }), "runId 非字符串", ["runId:invalid_type"]);
  assertRejected(schema, without(resumeDisplay(), "runId"), "runId 缺席", ["runId:invalid_type"]);
  assertRejected(schema, resumeDisplay({ extra: 1 }), "多余键", ["<root>:unrecognized_keys"]);
  assertRejected(schema, resumeDisplay({ label: "夜间回归" }), "多带标签", [
    "<root>:unrecognized_keys",
  ]);
  assertRejected(schema, null, "非对象输入", ["<root>:invalid_type"]);
});

test("整数约束并不统一：计数字段有 int 约束，sequence / spentTokens / contextWindow 只是普通 number", () => {
  // 记录下来的是「谁能过、谁不能过」这一可观察差异，不是对宽窄本身的评价：
  // 有 int 约束的一侧要求序列/计数真的是整数。
  assertRejected(
    toolCallGetWorkflowRunDisplaySchema,
    getRunDisplay({ phases: [phaseView({ rounds: 0.5 })] }),
    "阶段轮次小数",
    ["phases.0.rounds:invalid_type"],
  );
  assertRejected(
    toolCallGetWorkflowRunDisplaySchema,
    getRunDisplay({ health: healthView({ cachedSteps: 0.5 }) }),
    "缓存步数小数",
    ["health.cachedSteps:invalid_type"],
  );
  assertRejected(
    toolCallGetWorkflowRunDisplaySchema,
    getRunDisplay({ subagents: [subagentView({ toolCalls: 1.5 })] }),
    "工具调用数小数",
    ["subagents.0.toolCalls:invalid_type"],
  );
  assertRejected(
    toolCallGetWorkflowRunDisplaySchema,
    getRunDisplay({ subagents: [subagentView({ ordinal: -1 })] }),
    "子代理序号为负",
    ["subagents.0.ordinal:too_small"],
  );
  assertRejected(
    toolCallGetWorkflowRunDisplaySchema,
    getRunDisplay({ subagents: [subagentView({ turn: -1 })] }),
    "回合数为负",
    ["subagents.0.turn:too_small"],
  );
  // 无 int 约束的一侧照收：日志序号、actor 序号、行内 token 数、上下文窗口都是普通 number。
  assertPasses(
    toolCallGetWorkflowRunDisplaySchema,
    getRunDisplay({ logTail: [{ sequence: 1.5, message: "m" }] }),
    "日志序号小数",
  );
  assertPasses(
    toolCallGetWorkflowRunDisplaySchema,
    getRunDisplay({ actors: [{ siteId: "site-a", ordinal: 1.5 }] }),
    "actor 序号小数",
  );
  assertPasses(
    toolCallGetWorkflowRunDisplaySchema,
    getRunDisplay({ subagents: [subagentView({ retryAfterMs: 0.5 })] }),
    "退避毫秒小数",
  );
  assertPasses(
    toolCallListWorkflowRunsDisplaySchema,
    listRunsDisplay({ runs: [runSummaryRow({ spentTokens: -1 })] }),
    "行内 token 数为负",
  );
  assertPasses(
    toolCallListModelsDisplaySchema,
    listModelsDisplay({ models: [modelRow({ contextWindow: 1e9 })] }),
    "上下文窗口取大值",
  );
});
