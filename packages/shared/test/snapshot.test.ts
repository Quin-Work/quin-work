import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_PERMISSION_FEEDBACK_CHARS,
  PERMISSION_FULL_ACCESS_OPTION_ID,
  activeWorkSummarySchema,
  backgroundWorkSummarySchema,
  conversationSnapshotSchema,
  errorAttributionSchema,
  goalStateSchema,
  pendingInteractionSchema,
  permissionRequestPayloadSchema,
  queueItemSchema,
  queueStateSchema,
  sharedContextImportStateSchema,
  workspaceHookAdmissionStateSchema,
} from "../src/quin-protocol-v4/snapshot.js";

/**
 * ConversationSnapshot（`packages/shared/src/quin-protocol-v4/snapshot.ts`）的可观察契约。
 *
 * 这个模块几乎全是 zod schema，所以唯一的运行时证据就是边界校验器本身：一份真实冷快照
 * 必须过，越界取值与跨字段不一致必须被拒，additive 字段必须带 default 才谈得上旧快照兼容。
 * 每条负例前都先给出同结构的合法基准，避免负例因为别的原因失败而假通过。
 *
 * 严格性并不统一：row 结构会剥离未知字段（宽容），errorAttribution 这类 strict 结构会直接
 * 报错。两侧分别钉住，不要把一个结论套到所有结构上。
 */

function without(input: Record<string, unknown>, key: string): Record<string, unknown> {
  const copy = { ...input };
  delete copy[key];
  return copy;
}

function userInputRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    rowId: 1,
    turnId: "turn-1",
    createdAt: 1_700_000_000_000,
    createdAtSeq: 0,
    kind: "userInput",
    text: "看看这个函数",
    origin: "realUser",
    ...overrides,
  };
}

function permissionPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    kind: "permission",
    toolCallId: "tool-1",
    toolName: "Bash",
    summary: "运行 ls",
    detail: null,
    options: [],
    ...overrides,
  };
}

function workspaceHookReviewPayload(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    kind: "workspaceHookReview",
    reviewFlowId: "flow-1",
    generation: 1,
    interactionId: "interaction-hook",
    sessionId: "session-1",
    taskId: "task-1",
    runId: "run-1",
    workspaceIdentity: "workspace-1",
    workspaceLabel: "quin-work",
    bundleDigest: "0".repeat(64),
    createdAt: 1_700_000_000_000,
    deadlineAt: 1_700_000_060_000,
    sourceFiles: [],
    summary: { eventCount: 0, hookCount: 0, pendingCount: 0 },
    items: [],
    warningCode: "workspace_hooks_execute_code",
    ...overrides,
  };
}

function cumulativeTokens(): Record<string, number> {
  return { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
}

function snapshotInput(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    protocolVersion: 1,
    sessionId: "session-1",
    logEpoch: "epoch-1",
    seq: 42,
    revision: 7,
    control: {
      phase: "running",
      sessionEnded: false,
      canStop: true,
      stopState: "stoppable",
      stopTargetKind: "assistant",
      activeWorks: [{ kind: "primaryTurn", startedAt: 1_700_000_000_000 }],
      lastError: null,
      apiRetry: null,
    },
    availability: {
      fork: { allowed: true },
      compact: { allowed: true },
      switchModelConfig: { allowed: true },
      setFollowupMode: { allowed: true },
      queueEdit: { allowed: false, reasonCode: "guard.queueEdit" },
      sendQueuedNow: { allowed: true },
      pauseGoal: { allowed: true },
      resumeGoal: { allowed: true },
    },
    inputRouting: { mode: "startNow" },
    config: {
      provider: "anthropic",
      model: "claude-sonnet-4-5",
      thought: "medium",
      followupMode: "queue",
    },
    usage: { contextWindow: null, cumulative: cumulativeTokens() },
    queue: { items: [], autoDrain: true },
    pendingInteractions: [],
    pendingCommands: [],
    backgroundWorks: [],
    goal: null,
    plan: null,
    rows: { window: [userInputRow()], totalCount: 1, firstRowId: 1 },
    ...overrides,
  };
}

test("真实冷快照通过解析，A 区的 additive 字段就地补齐默认值", () => {
  const result = conversationSnapshotSchema.safeParse(snapshotInput());
  assert.equal(result.success, true, "基准样本必须合法，后面的负例才有意义");
  assert.ok(result.success);

  assert.equal(result.data.protocolVersion, 1);
  assert.deepEqual(result.data.meta, { title: "", titleSource: "default" });
  assert.equal(result.data.modelTransition, null);
  assert.equal(result.data.workspaceHookAdmission, null);
  assert.equal(
    result.data.sharedContextImport,
    undefined,
    "旧快照不带该字段时按普通会话处理，不能凭空造出导入来源",
  );
  assert.equal(result.data.subagents, undefined);
  assert.equal(result.data.workflowRuns, undefined);
  assert.equal(result.data.rows.window.length, 1);
  assert.equal(result.data.rows.window[0]?.kind, "userInput");
  assert.equal(result.data.rows.totalCount, 1);
  assert.equal(result.data.control.activeWorks.length, 1);
});

test("带 default 的 additive 字段缺失可解析，非 additive 字段缺失则整帧被拒", () => {
  for (const field of ["meta", "modelTransition", "workspaceHookAdmission"]) {
    const result = conversationSnapshotSchema.safeParse(without(snapshotInput(), field));
    assert.equal(
      result.success,
      true,
      `${field} 带 default 才谈得上旧快照兼容，缺失不能整帧解析失败`,
    );
    assert.ok(result.success);
    assert.equal(result.data.rows.window.length, 1);
  }

  for (const field of [
    "control",
    "availability",
    "inputRouting",
    "config",
    "usage",
    "queue",
    "pendingInteractions",
    "pendingCommands",
    "backgroundWorks",
    "goal",
    "plan",
    "rows",
    "sessionId",
    "seq",
    "revision",
  ]) {
    assert.equal(
      conversationSnapshotSchema.safeParse(without(snapshotInput(), field)).success,
      false,
      `${field} 是必填字段（nullable 也不等于可缺席），缺失必须被拒`,
    );
  }
});

test("协议水位是字面量 1，别的取值一律被拒", () => {
  assert.equal(
    conversationSnapshotSchema.safeParse(snapshotInput({ protocolVersion: 1 })).success,
    true,
  );
  for (const version of [0, 2, 3, "1", null]) {
    assert.equal(
      conversationSnapshotSchema.safeParse(snapshotInput({ protocolVersion: version })).success,
      false,
      `protocolVersion=${String(version)} 不是 v1 投影快照`,
    );
  }
});

test("空会话是合法边界：没有行、firstRowId 为 null、用量计数为 0", () => {
  const empty = snapshotInput({
    rows: { window: [], totalCount: 0, firstRowId: null },
    usage: {
      contextWindow: { usedTokens: 0, maxTokens: 0, autoCompactThresholdTokens: 0 },
      cumulative: cumulativeTokens(),
    },
  });
  const result = conversationSnapshotSchema.safeParse(empty);
  assert.equal(result.success, true, "会话刚创建、还没轮次时快照必须合法");
  assert.ok(result.success);
  assert.equal(result.data.rows.firstRowId, null);
  assert.equal(result.data.rows.totalCount, 0);
  assert.deepEqual(result.data.rows.window, []);

  assert.equal(
    conversationSnapshotSchema.safeParse(snapshotInput({ rows: { window: [], totalCount: 0 } }))
      .success,
    false,
    "firstRowId 是 nullable 而不是 optional：缺席与显式 null 不是同一件事",
  );

  assert.equal(
    conversationSnapshotSchema.safeParse(
      snapshotInput({
        usage: {
          contextWindow: { usedTokens: 4_000, maxTokens: 200_000 },
          cumulative: cumulativeTokens(),
        },
      }),
    ).success,
    false,
    "contextWindow 存在时 autoCompactThresholdTokens 必须显式给出（可为 null）",
  );
});

test("pendingInteractions 的三条跨字段不变量都被强制", () => {
  const interaction = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
    interactionId: "interaction-1",
    kind: "permission",
    anchorRowId: null,
    createdAt: 1_700_000_000_000,
    payload: permissionPayload(),
    ...overrides,
  });
  assert.equal(pendingInteractionSchema.safeParse(interaction()).success, true, "基准样本必须合法");

  assert.equal(
    pendingInteractionSchema.safeParse(interaction({ kind: "userInput" })).success,
    false,
    "kind 与 payload.kind 不一致必须被拒",
  );

  const hookInteraction = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
    interactionId: "interaction-hook",
    kind: "workspaceHookReview",
    anchorRowId: null,
    createdAt: 1_700_000_000_000,
    payload: workspaceHookReviewPayload(),
    ...overrides,
  });
  assert.equal(
    pendingInteractionSchema.safeParse(hookInteraction()).success,
    true,
    "基准样本必须合法",
  );
  assert.equal(
    pendingInteractionSchema.safeParse(
      hookInteraction({
        autoResolution: {
          state: "hiddenGrace",
          startedAt: 1,
          visibleAt: 2,
          deadlineAt: 3,
        },
      }),
    ).success,
    false,
    "hook 审核不能用 AskUserQuestion 的自动裁决",
  );
  assert.equal(
    pendingInteractionSchema.safeParse(hookInteraction({ interactionId: "interaction-other" }))
      .success,
    false,
    "hook 审核的 interactionId 必须与 payload 里那个不可变身份一致",
  );
});

test("队列条目的 dispatch 被收窄成在途三态，工具禁用项不接受空名", () => {
  const queueItem = (dispatchState: string): Record<string, unknown> => ({
    sourceCommandId: "command-1",
    queueItemId: "queue-item-1",
    clientId: "desktop-1",
    kind: "sendText",
    text: "把测试补上",
    delivery: { requested: "queue", admitted: "queue" },
    order: { admissionSeq: 3 },
    steer: { state: "notRequested" },
    dispatch: { state: dispatchState },
    admittedAt: 1_700_000_000_000,
  });

  for (const state of ["queued", "reserved", "promoting"]) {
    assert.equal(
      queueItemSchema.safeParse(queueItem(state)).success,
      true,
      `${state} 是队列内的在途状态`,
    );
  }
  for (const state of ["admitted", "drained"]) {
    assert.equal(
      queueItemSchema.safeParse(queueItem(state)).success,
      false,
      `${state} 属于 intent 自身的 dispatch 全序，不在队列载荷的收窄集合里`,
    );
  }

  assert.equal(
    queueItemSchema.safeParse({ ...queueItem("queued"), toolDisallowlist: ["Bash"] }).success,
    true,
  );
  assert.equal(
    queueItemSchema.safeParse({ ...queueItem("queued"), toolDisallowlist: [""] }).success,
    false,
    "空工具名不是有意义的禁用项",
  );
});

test("queueState 的自动排空与暂停原因是必填/闭集", () => {
  assert.equal(queueStateSchema.safeParse({ items: [], autoDrain: true }).success, true);
  for (const pauseReason of ["stopped", "manual", "error"]) {
    assert.equal(
      queueStateSchema.safeParse({ items: [], autoDrain: false, pauseReason }).success,
      true,
      `${pauseReason} 是快照允许的暂停原因`,
    );
  }
  assert.equal(
    queueStateSchema.safeParse({ items: [], autoDrain: false, pauseReason: "paused" }).success,
    false,
  );
  assert.equal(
    queueStateSchema.safeParse({ items: [] }).success,
    false,
    "autoDrain 是必填事实，客户端不得自己假设队列是否在跑",
  );
});

test("fullAccessOption 只能是常量同名的 custom 选项", () => {
  assert.equal(PERMISSION_FULL_ACCESS_OPTION_ID, "fullAccess");
  assert.equal(MAX_PERMISSION_FEEDBACK_CHARS, 4_096);

  const payload = (fullAccessOption: unknown): Record<string, unknown> =>
    permissionPayload({ fullAccessOption });

  assert.equal(
    permissionRequestPayloadSchema.safeParse(
      payload({ optionId: PERMISSION_FULL_ACCESS_OPTION_ID, label: "完全放行", kind: "custom" }),
    ).success,
    true,
  );
  assert.equal(
    permissionRequestPayloadSchema.safeParse(
      payload({ optionId: "alwaysAllow", label: "完全放行", kind: "custom" }),
    ).success,
    false,
    "专用能力入口必须带约定的 optionId",
  );
  assert.equal(
    permissionRequestPayloadSchema.safeParse(
      payload({ optionId: PERMISSION_FULL_ACCESS_OPTION_ID, label: "完全放行", kind: "allowOnce" }),
    ).success,
    false,
    "专用能力入口必须是 custom 类选项",
  );

  assert.equal(
    permissionRequestPayloadSchema.safeParse(
      permissionPayload({
        options: [
          { optionId: "allow-once", label: "允许一次", kind: "allowOnce" },
          { optionId: "deny", label: "拒绝", kind: "deny" },
        ],
      }),
    ).success,
    true,
    "普通选项数组不受 fullAccess 的 id 约束",
  );
});

test("errorAttribution 是 strict，statusCode 限定 100..599 的整数，reason 上限 160", () => {
  assert.equal(
    errorAttributionSchema.safeParse({
      source: "provider",
      reason: "上游返回 500",
      statusCode: 500,
      retryable: true,
    }).success,
    true,
    "基准样本必须合法",
  );

  for (const statusCode of [100, 599]) {
    assert.equal(
      errorAttributionSchema.safeParse({ statusCode }).success,
      true,
      `${statusCode} 在 HTTP 状态码区间内`,
    );
  }
  for (const statusCode of [99, 600, 100.5, -1]) {
    assert.equal(
      errorAttributionSchema.safeParse({ statusCode }).success,
      false,
      `${statusCode} 不是合法的 HTTP 状态码`,
    );
  }

  assert.equal(errorAttributionSchema.safeParse({ reason: "a".repeat(160) }).success, true);
  assert.equal(errorAttributionSchema.safeParse({ reason: "a".repeat(161) }).success, false);
  assert.equal(errorAttributionSchema.safeParse({ reason: "" }).success, false);
  assert.equal(
    errorAttributionSchema.safeParse({ reason: "ok", stack: "at foo" }).success,
    false,
    "strict 结构里多一个未知键就整块无效，不会静默剥离",
  );
});

test("row 上的未知字段被剥离而不是报错：宽容只覆盖非 strict 结构", () => {
  const clean = conversationSnapshotSchema.safeParse(snapshotInput());
  assert.equal(clean.success, true, "基准样本必须合法");
  assert.ok(clean.success);
  assert.equal("futureField" in (clean.data.rows.window[0] as object), false);

  const withUnknown = conversationSnapshotSchema.safeParse(
    snapshotInput({
      rows: { window: [userInputRow({ futureField: "x" })], totalCount: 1, firstRowId: 1 },
    }),
  );
  assert.equal(withUnknown.success, true, "row 不是 strict：多带一个旧字段不能整帧渲染失败");
  assert.ok(withUnknown.success);
  assert.equal(
    "futureField" in (withUnknown.data.rows.window[0] as object),
    false,
    "未知字段被剥离，不会透传到 renderer",
  );

  // 未知判别式不再整帧拒收：按「异常行降级」契约落成 unreadable 占位行，
  // 只保留身份字段，正文与 deltas 仍严格校验。
  const downgraded = conversationSnapshotSchema.safeParse(
    snapshotInput({
      rows: { window: [userInputRow({ kind: "futureRowKind" })], totalCount: 1, firstRowId: 1 },
    }),
  );
  assert.equal(downgraded.success, true, "未知 kind 降级为占位行而不是让整帧解析失败");
  assert.ok(downgraded.success);
  assert.equal(downgraded.data.rows.window[0]?.kind, "unreadable");
});

test("goal 顶层 iteration 不设下界，iterations 数组里的 iteration 要求正整数", () => {
  const parsed = goalStateSchema.parse({
    objective: "把契约测出来",
    status: "active",
    iteration: 1,
    verifications: [],
  });
  assert.equal(parsed.targetId, "", "旧快照没有 target 身份时才落到空串");
  assert.equal(parsed.summaryTitle, null);
  assert.equal(parsed.timeUsedSeconds, 0);
  assert.equal(parsed.activeRunStartedAtMs, null);
  assert.deepEqual(parsed.iterations, []);

  assert.equal(
    goalStateSchema.safeParse({ objective: "x", status: "active", iteration: 0, verifications: [] })
      .success,
    true,
    "顶层 iteration 是裸 number：0 与负数都不会被 schema 拦下（与下面的数组元素不对称）",
  );
  assert.equal(
    goalStateSchema.safeParse({
      objective: "x",
      status: "active",
      iteration: -3,
      verifications: [],
    }).success,
    true,
  );
  assert.equal(
    goalStateSchema.safeParse({
      objective: "x",
      status: "active",
      iteration: 1,
      verifications: [],
      iterations: [{ iteration: 0, items: [], updatedAt: 1 }],
    }).success,
    false,
    "iterations 里的 iteration 是 int().positive()，0 被拒",
  );
  assert.equal(
    goalStateSchema.safeParse({
      objective: "x",
      status: "running",
      iteration: 1,
      verifications: [],
    }).success,
    false,
    "goal status 是闭集，running 不属于它",
  );
});

test("activeWorks 与 backgroundWorks 的字段是闭集边界", () => {
  assert.equal(
    activeWorkSummarySchema.safeParse({ kind: "primaryTurn", startedAt: 1 }).success,
    true,
    "foregroundExecutionId 可缺席",
  );
  assert.equal(
    activeWorkSummarySchema.safeParse({
      kind: "primaryTurn",
      foregroundExecutionId: "",
      startedAt: 1,
    }).success,
    false,
    "写了 foregroundExecutionId 就必须非空",
  );
  assert.equal(
    activeWorkSummarySchema.safeParse({ kind: "background", startedAt: 1 }).success,
    false,
  );

  const work: Record<string, unknown> = {
    workId: "work-1",
    title: "跑测试",
    status: "running",
    startedAt: 1,
    anchorRowId: null,
  };
  assert.equal(backgroundWorkSummarySchema.safeParse({ ...work, kind: "workflow" }).success, true);
  assert.equal(backgroundWorkSummarySchema.safeParse({ ...work, kind: "cron" }).success, false);
  assert.equal(
    backgroundWorkSummarySchema.safeParse({ ...work, kind: "bash", status: "resultPending" })
      .success,
    true,
    "resultPending 表示结果在 continuation inbox 等待前台空闲",
  );
  assert.equal(
    backgroundWorkSummarySchema.safeParse({ ...work, kind: "bash", status: "pending" }).success,
    false,
  );
});

test("workspaceHookAdmission 的 pendingCount 只接受非负整数", () => {
  assert.equal(
    workspaceHookAdmissionStateSchema.safeParse({
      pendingCount: 0,
      bundleDigest: "sha256:abc",
      workspaceIdentity: "workspace-1",
    }).success,
    true,
    "pendingCount 为 0 时投影层置 null，但 0 本身仍是合法状态",
  );
  assert.equal(
    workspaceHookAdmissionStateSchema.safeParse({ pendingCount: 3, bundleDigest: "sha256:abc" })
      .success,
    true,
    "workspaceIdentity 是可选的",
  );
  for (const pendingCount of [-1, 1.5, Number.NaN]) {
    assert.equal(
      workspaceHookAdmissionStateSchema.safeParse({ pendingCount, bundleDigest: "sha256:abc" })
        .success,
      false,
      `pendingCount=${String(pendingCount)} 不是待审核条目数`,
    );
  }
});

test("sharedContextImport 同时接受 canonical 分享链接与 legacy 标题形状", () => {
  assert.equal(
    sharedContextImportStateSchema.safeParse({
      contextId: "ctx-1",
      title: "分享会话",
      shareUrl: "https://quin.app/cn/share/a1b2c3",
      status: "pending",
    }).success,
    true,
    "基准样本必须合法",
  );
  assert.equal(
    sharedContextImportStateSchema.safeParse({ title: "分享会话" }).success,
    true,
    "legacy 形状只带 title",
  );

  for (const shareUrl of [
    "https://quin.app/cn/share/a1b2c3?from=app",
    "https://quin.app/cn/share/a1b2c3#frag",
    "https://quin.app/share/a1b2c3",
    "/cn/share/a1b2c3",
  ]) {
    assert.equal(
      sharedContextImportStateSchema.safeParse({
        contextId: "ctx-1",
        title: "分享会话",
        shareUrl,
        status: "pending",
      }).success,
      false,
      `${shareUrl} 不是 canonical 的 /cn/share/<code> 形状`,
    );
  }

  assert.equal(
    sharedContextImportStateSchema.safeParse({
      contextId: "ctx-1",
      title: "分享会话",
      shareUrl: "https://quin.app/cn/share/a1b2c3",
      status: "imported",
    }).success,
    false,
    "status 是闭集",
  );
});
