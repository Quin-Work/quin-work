import assert from "node:assert/strict";
import test from "node:test";

import {
  sessionsIndexDeltaSchema,
  sessionsIndexSnapshotSchema,
  sessionsIndexTopic,
  parseSessionsIndexTopic,
  sessionSummarySchema,
} from "../src/quin-protocol-v4/sessions-index.js";

/**
 * sessions-index topic（`packages/shared/src/quin-protocol-v4/sessions-index.ts`）的可观察契约。
 *
 * 这个模块运行时只有两类东西：topic key 的构造/解析对偶函数，以及侧栏列表用的 schema 族。
 * 断言的对象因此是「边界校验器」本身：
 * 1. **合法形状先立起来**——最小合法 summary / snapshot / delta 先通过，后面的负例才有意义
 *   （否则负例可能因为别的字段缺失而假通过）；
 * 2. **闭集与上界真的被拒**——phase、pendingInteraction.kind、goalStatus、protocolVersion
 *   字面量、`workflowActivity.runs` 上界 4、pendingInteractionSummary 的非负整数；
 * 3. **消费端能观察到的事实**——非 strict 导致未知字段被静默剥离（而不是报错），
 *   delta 的 removed 分支即使带上 session 也只留 sessionId；
 * 4. **宽松点如实记录**——`timestampSchema` 只是 `z.number()`（负值/小数照收）、
 *   `lastAssistantPreview` 注释里的 ≤120 字符没有被 schema 落实、topic 构造侧不校验 workspaceId
 *   （空串往返不闭合）。收紧这些时，对应断言应一起改。
 */

type Parseable = { safeParse: (input: unknown) => { success: boolean } };

function accepts(schema: Parseable, value: unknown): boolean {
  return schema.safeParse(value).success;
}

function rejects(schema: Parseable, value: unknown, label: string): void {
  assert.equal(accepts(schema, value), false, `${label} 应当被拒绝`);
}

function withoutField(sample: Record<string, unknown>, field: string): Record<string, unknown> {
  const copy = { ...sample };
  delete copy[field];
  return copy;
}

function summarySample(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sessionId: "s1",
    workspaceId: "w1",
    title: "修一下侧栏",
    phase: "running",
    sessionEnded: false,
    hasBackgroundWork: false,
    lastActivityAt: 1_760_000_000_000,
    createdAt: 1_759_000_000_000,
    ...overrides,
  };
}

function snapshotSample(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    protocolVersion: 1,
    workspaceId: "w1",
    logEpoch: "epoch-1",
    sessions: [summarySample()],
    ...overrides,
  };
}

function workflowRunSample(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { runId: "run-1", status: "running", phases: [], agentsWorking: 0, ...overrides };
}

test("sessionsIndexTopic 与 parseSessionsIndexTopic 互为逆运算", () => {
  assert.equal(sessionsIndexTopic("w1"), "sessions-index/w1");
  assert.equal(parseSessionsIndexTopic("sessions-index/w1"), "w1");

  for (const workspaceId of ["w1", "workspace-2", "工作区-一", "a/b"]) {
    const topic = sessionsIndexTopic(workspaceId);
    assert.equal(topic, `sessions-index/${workspaceId}`);
    assert.equal(parseSessionsIndexTopic(topic), workspaceId, `${workspaceId} 应当原样往返`);
  }
});

test("parseSessionsIndexTopic 只认全等前缀且要求 workspaceId 非空", () => {
  assert.equal(parseSessionsIndexTopic(sessionsIndexTopic("w1")), "w1");

  assert.equal(parseSessionsIndexTopic("sessions-index"), null, "缺分隔符");
  assert.equal(parseSessionsIndexTopic("sessions-index/"), null, "空 workspaceId");
  assert.equal(parseSessionsIndexTopic("SESSIONS-INDEX/w1"), null, "前缀大小写不符");
  assert.equal(parseSessionsIndexTopic("workspace-config/w1"), null, "别的 topic");
  assert.equal(parseSessionsIndexTopic(""), null, "空 topic");

  // 记录现状：只剥一次前缀、其余原样当 workspaceId，所以多斜杠不会被拒。
  assert.equal(parseSessionsIndexTopic("sessions-index//"), "/");
  assert.equal(parseSessionsIndexTopic("sessions-index/w1/x"), "w1/x");
});

test("构造侧不校验 workspaceId：空串产出的 topic 解析回 null", () => {
  assert.equal(sessionsIndexTopic(""), "sessions-index/");
  assert.equal(parseSessionsIndexTopic(sessionsIndexTopic("")), null, "空 workspaceId 往返不闭合");

  // 非空串即便含分隔符也能闭合，说明不闭合只发生在空串这一种输入上。
  assert.equal(parseSessionsIndexTopic(sessionsIndexTopic("/")), "/");
});

test("sessionsIndexSnapshotSchema 接受合法快照，protocolVersion 只认字面量 1", () => {
  const parsed = sessionsIndexSnapshotSchema.parse(snapshotSample());
  assert.equal(parsed.protocolVersion, 1);
  assert.equal(parsed.workspaceId, "w1");
  assert.equal(parsed.logEpoch, "epoch-1");
  assert.equal(parsed.sessions.length, 1);

  // conflation 主题的空列表是合法态（列表被清空 / 初始帧）。
  assert.deepEqual(
    sessionsIndexSnapshotSchema.parse(snapshotSample({ sessions: [] })).sessions,
    [],
  );

  rejects(sessionsIndexSnapshotSchema, snapshotSample({ protocolVersion: 2 }), "别的协议版本号");
  rejects(
    sessionsIndexSnapshotSchema,
    snapshotSample({ protocolVersion: "1" }),
    "字符串形式的版本号",
  );
  rejects(
    sessionsIndexSnapshotSchema,
    withoutField(snapshotSample(), "protocolVersion"),
    "缺 protocolVersion",
  );
  rejects(
    sessionsIndexSnapshotSchema,
    withoutField(snapshotSample(), "workspaceId"),
    "缺 workspaceId",
  );
  rejects(sessionsIndexSnapshotSchema, withoutField(snapshotSample(), "logEpoch"), "缺 logEpoch");
  rejects(sessionsIndexSnapshotSchema, snapshotSample({ sessions: {} }), "sessions 不是数组");
  rejects(
    sessionsIndexSnapshotSchema,
    snapshotSample({ sessions: [{ sessionId: "s1" }] }),
    "sessions 内元素非法",
  );
});

test("snapshot 与 summary 都静默剥离未知字段，不报错", () => {
  const snapshotInput = snapshotSample({ sidebarLayout: "compact" });
  assert.equal(accepts(sessionsIndexSnapshotSchema, snapshotInput), true, "未知顶层字段不应报错");
  const parsedSnapshot = sessionsIndexSnapshotSchema.parse(snapshotInput);
  assert.equal("sidebarLayout" in parsedSnapshot, false, "未知顶层字段应当被剥离");

  const summaryInput = summarySample({ unreadCount: 3, sessions: [] });
  assert.equal(accepts(sessionSummarySchema, summaryInput), true, "未知 summary 字段不应报错");
  const parsedSummary = sessionSummarySchema.parse(summaryInput);
  assert.equal("unreadCount" in parsedSummary, false, "未知 summary 字段应当被剥离");
  assert.equal("sessions" in parsedSummary, false, "summary 里混进的 sessions 也应当被剥离");
});

test("sessionSummarySchema 接受最小合法摘要，旧 frame 缺失可选键不阻塞", () => {
  const minimal = summarySample();
  const parsed = sessionSummarySchema.parse(minimal);
  assert.equal(parsed.sessionId, "s1");
  assert.equal(parsed.phase, "running");
  assert.equal(parsed.sessionEnded, false);
  assert.equal(parsed.hasBackgroundWork, false);

  // 旧 frame / 旧持久化摘要：titleSource、pendingInteraction* 等整套可选键缺席。
  const legacy = sessionSummarySchema.parse(minimal);
  assert.equal(legacy.titleSource, undefined);
  assert.equal(legacy.pendingInteraction, undefined);
  assert.equal(legacy.pendingInteractionSummary, undefined);
  assert.equal(legacy.workflowActivity, undefined);
  assert.equal(legacy.goalStatus, undefined);
  assert.equal(legacy.parentSessionId, undefined);

  const full = sessionSummarySchema.parse(
    summarySample({
      parentSessionId: "s0",
      titleSource: "custom",
      lastAssistantPreview: "改好了",
      goalStatus: "paused",
      pendingInteraction: { interactionId: "i1", kind: "permission", toolName: "Bash" },
      pendingInteractionSummary: { permissionCount: 2, userInputCount: 1 },
      workflowActivity: { runs: [workflowRunSample()] },
    }),
  );
  assert.equal(full.parentSessionId, "s0");
  assert.equal(full.titleSource, "custom");
  assert.equal(full.lastAssistantPreview, "改好了");
  assert.equal(full.goalStatus, "paused");
  assert.equal(full.workflowActivity?.runs[0]?.runId, "run-1");
});

test("sessionSummarySchema 的必需字段一个都不能少", () => {
  assert.equal(accepts(sessionSummarySchema, summarySample()), true, "基准样本本身必须合法");

  for (const field of [
    "sessionId",
    "workspaceId",
    "title",
    "phase",
    "sessionEnded",
    "hasBackgroundWork",
    "lastActivityAt",
    "createdAt",
  ]) {
    rejects(sessionSummarySchema, withoutField(summarySample(), field), `缺 ${field}`);
  }

  rejects(sessionSummarySchema, summarySample({ title: 7 }), "title 不是字符串");
  rejects(sessionSummarySchema, summarySample({ titleSource: "manual" }), "titleSource 闭集外的值");
  rejects(sessionSummarySchema, summarySample({ sessionEnded: "false" }), "sessionEnded 不是布尔");
  rejects(
    sessionSummarySchema,
    summarySample({ hasBackgroundWork: 0 }),
    "hasBackgroundWork 不是布尔",
  );
});

test("phase 是六值闭集，六个成员全部可收", () => {
  const phases = [
    "draft",
    "prewarming",
    "running",
    "completedSuccess",
    "completedInterrupted",
    "error",
  ];

  for (const phase of phases) {
    const parsed = sessionSummarySchema.parse(summarySample({ phase }));
    assert.equal(parsed.phase, phase, `${phase} 应当可收`);
  }

  rejects(sessionSummarySchema, summarySample({ phase: "completed" }), "未列入闭集的 phase");
  rejects(sessionSummarySchema, summarySample({ phase: "Draft" }), "大小写不符的 phase");
  rejects(sessionSummarySchema, summarySample({ phase: "" }), "空 phase");
  rejects(sessionSummarySchema, summarySample({ phase: null }), "null phase");
});

test("时间戳字段只被约束为有限 number，负值与小数照收", () => {
  assert.equal(sessionSummarySchema.parse(summarySample({ createdAt: 1.5 })).createdAt, 1.5);
  assert.equal(
    sessionSummarySchema.parse(summarySample({ lastActivityAt: -1 })).lastActivityAt,
    -1,
  );

  rejects(sessionSummarySchema, summarySample({ createdAt: Number.NaN }), "NaN 时间戳");
  rejects(
    sessionSummarySchema,
    summarySample({ createdAt: Number.POSITIVE_INFINITY }),
    "Infinity 时间戳",
  );
  rejects(sessionSummarySchema, summarySample({ createdAt: "1760000000000" }), "字符串时间戳");
  rejects(sessionSummarySchema, summarySample({ createdAt: null }), "null 时间戳");
});

test("pendingInteraction.kind 只收 permission 与 userInput，不含 workspaceHookReview", () => {
  const permission = sessionSummarySchema.parse(
    summarySample({
      pendingInteraction: {
        interactionId: "i1",
        kind: "permission",
        toolName: "Bash",
        autoResolution: { state: "snoozed", startedAt: 1, snoozedAt: 2 },
      },
    }),
  );
  assert.equal(permission.pendingInteraction?.kind, "permission");
  assert.equal(permission.pendingInteraction?.toolName, "Bash");
  assert.equal(permission.pendingInteraction?.autoResolution?.state, "snoozed");

  const userInput = sessionSummarySchema.parse(
    summarySample({
      pendingInteraction: {
        interactionId: "i2",
        kind: "userInput",
        autoResolution: { state: "hiddenGrace", startedAt: 1, visibleAt: 2, deadlineAt: 3 },
      },
    }),
  );
  assert.equal(userInput.pendingInteraction?.kind, "userInput");
  assert.equal(userInput.pendingInteraction?.autoResolution?.state, "hiddenGrace");

  // 侧栏摘要刻意不带 workspaceHookReview（那是 conv 自己的 pendingInteraction 分支）。
  rejects(
    sessionSummarySchema,
    summarySample({ pendingInteraction: { interactionId: "i3", kind: "workspaceHookReview" } }),
    "workspaceHookReview kind",
  );
  rejects(
    sessionSummarySchema,
    summarySample({ pendingInteraction: { interactionId: "i4", kind: "permission", toolName: 7 } }),
    "toolName 不是字符串",
  );
  rejects(
    sessionSummarySchema,
    summarySample({ pendingInteraction: { kind: "permission" } }),
    "缺 interactionId",
  );
  rejects(
    sessionSummarySchema,
    summarySample({
      pendingInteraction: {
        interactionId: "i5",
        kind: "permission",
        autoResolution: { state: "hiddenGrace", startedAt: 1, visibleAt: 2 },
      },
    }),
    "hiddenGrace 缺 deadlineAt",
  );
});

test("pendingInteractionSummary 要求非负整数计数", () => {
  assert.deepEqual(
    sessionSummarySchema.parse(
      summarySample({ pendingInteractionSummary: { permissionCount: 0, userInputCount: 0 } }),
    ).pendingInteractionSummary,
    { permissionCount: 0, userInputCount: 0 },
  );

  rejects(
    sessionSummarySchema,
    summarySample({ pendingInteractionSummary: { permissionCount: -1, userInputCount: 0 } }),
    "负计数",
  );
  rejects(
    sessionSummarySchema,
    summarySample({ pendingInteractionSummary: { permissionCount: 1.5, userInputCount: 0 } }),
    "小数计数",
  );
  rejects(
    sessionSummarySchema,
    summarySample({ pendingInteractionSummary: { permissionCount: "2", userInputCount: 0 } }),
    "字符串计数",
  );
  rejects(
    sessionSummarySchema,
    summarySample({ pendingInteractionSummary: { permissionCount: 1 } }),
    "缺 userInputCount",
  );
});

test("goalStatus 只收 goal 的六个 status", () => {
  for (const status of ["active", "paused", "verifying", "verified", "notSatisfied", "failed"]) {
    assert.equal(
      sessionSummarySchema.parse(summarySample({ goalStatus: status })).goalStatus,
      status,
    );
  }

  rejects(sessionSummarySchema, summarySample({ goalStatus: "done" }), "闭集外的 goalStatus");
  rejects(sessionSummarySchema, summarySample({ goalStatus: "" }), "空 goalStatus");
  rejects(sessionSummarySchema, summarySample({ goalStatus: null }), "null goalStatus");
});

test("workflowActivity 只是 runs 数组，上界 4 条", () => {
  const runIds = (count: number) =>
    Array.from({ length: count }, (_, index) => workflowRunSample({ runId: `run-${index}` }));

  const atLimit = sessionSummarySchema.parse(
    summarySample({ workflowActivity: { runs: runIds(4) } }),
  );
  assert.equal(atLimit.workflowActivity?.runs.length, 4);
  assert.deepEqual(
    atLimit.workflowActivity?.runs.map((run) => run.runId),
    ["run-0", "run-1", "run-2", "run-3"],
    "runs 序即投影给出的顺序，schema 不重排",
  );

  assert.equal(
    sessionSummarySchema.parse(summarySample({ workflowActivity: { runs: [] } })).workflowActivity
      ?.runs.length,
    0,
  );

  rejects(
    sessionSummarySchema,
    summarySample({ workflowActivity: { runs: runIds(5) } }),
    "5 条 run 超上界",
  );
  rejects(
    sessionSummarySchema,
    summarySample({ workflowActivity: {} }),
    "workflowActivity 缺 runs",
  );
  rejects(
    sessionSummarySchema,
    summarySample({
      workflowActivity: { runs: [{ runId: "run-1", status: "running", phases: [] }] },
    }),
    "run 缺 agentsWorking",
  );
  rejects(
    sessionSummarySchema,
    summarySample({ workflowActivity: { runs: [workflowRunSample({ status: "cancelled" })] } }),
    "run status 闭集外的值",
  );
  rejects(
    sessionSummarySchema,
    summarySample({
      workflowActivity: {
        runs: [workflowRunSample({ phases: [{ name: "", status: "running" }] })],
      },
    }),
    "phase 名不能为空",
  );
  const withPhase = sessionSummarySchema.parse(
    summarySample({
      workflowActivity: {
        runs: [
          workflowRunSample({
            phases: [{ name: "计划", status: "running", alongside: [1] }],
            currentPhase: "计划",
          }),
        ],
      },
    }),
  );
  assert.equal(withPhase.workflowActivity?.runs[0]?.phases[0]?.name, "计划");
  assert.deepEqual(withPhase.workflowActivity?.runs[0]?.phases[0]?.alongside, [1]);
});

test("sessionsIndexDeltaSchema 的 upserted 分支要求完整 session", () => {
  const upserted = sessionsIndexDeltaSchema.parse({
    op: "session.upserted",
    session: summarySample(),
  });
  assert.equal(upserted.op, "session.upserted");
  assert.equal(upserted.op === "session.upserted" ? upserted.session.sessionId : null, "s1");

  rejects(
    sessionsIndexDeltaSchema,
    { op: "session.upserted", session: summarySample({ phase: "bogus" }) },
    "session 非法",
  );
  rejects(sessionsIndexDeltaSchema, { op: "session.upserted" }, "缺 session");
  rejects(sessionsIndexDeltaSchema, { op: "session.upserted", sessionId: "s1" }, "只带 sessionId");
});

test("removed 分支只取 sessionId，多余的 session 会被剥离", () => {
  assert.deepEqual(sessionsIndexDeltaSchema.parse({ op: "session.removed", sessionId: "s1" }), {
    op: "session.removed",
    sessionId: "s1",
  });

  // 带上了 session 也不会被当成 upsert：判别键是 op，其余字段照旧剥离。
  assert.deepEqual(
    sessionsIndexDeltaSchema.parse({
      op: "session.removed",
      sessionId: "s1",
      session: summarySample(),
    }),
    { op: "session.removed", sessionId: "s1" },
  );

  rejects(sessionsIndexDeltaSchema, { op: "session.renamed", sessionId: "s1" }, "闭集外的 op");
  rejects(sessionsIndexDeltaSchema, { sessionId: "s1" }, "缺 op");
  rejects(sessionsIndexDeltaSchema, { op: "session.removed" }, "removed 缺 sessionId");
  rejects(
    sessionsIndexDeltaSchema,
    { op: "session.removed", sessionId: 7 },
    "sessionId 不是字符串",
  );
});
