import assert from "node:assert/strict";
import test from "node:test";
import {
  artifactRowSchema,
  assistantTextRowSchema,
  backgroundResultOriginMetaSchema,
  conversationRowSchema,
  cuaAppIdentitySchema,
  hookExecutionDescriptorSchema,
  hookExecutionProjectionSchema,
  hookInvocationRowSchema,
  reasoningRowSchema,
  rowActionsSchema,
  subagentRowSchema,
  timelineMarkerRowSchema,
  toolCallRowSchema,
  turnHeaderRowSchema,
  turnWorkSegmentSchema,
  userInputRowSchema,
  workflowLaunchMetaSchema,
  workflowNotificationMetaSchema,
  workflowSettingsAmendMetaSchema,
} from "../src/quin-protocol-v4/rows.js";
import {
  backgroundResultOriginMetaSchema as metaBackgroundResultOriginMetaSchema,
  workflowLaunchMetaSchema as metaWorkflowLaunchMetaSchema,
} from "../src/quin-protocol-v4/workflow-row-meta.js";

/**
 * ConversationRow（`packages/shared/src/quin-protocol-v4/rows.ts`）的可观察契约。
 *
 * 这个模块运行时只有 schema，没有函数，所以断言的对象就是「边界校验器」本身：
 * 1. **合法形状必须过**——每个 kind 的最小合法行先立起来，后面的负例才有意义
 *   （否则负例可能因为别的字段缺失而"假通过"）；
 * 2. **越界取值必须被拒**——闭集枚举、上界（4096 字节 args、4096 字符输出预览、
 *   8 条通知清单、128 字符 runId）、必须成对出现的字段（modelChange 的 from 两端）；
 * 3. **形状与输入不一致的地方要钉住**——非 strict 行静默剥离未知字段、trim 改写字符串、
 *    `z.never().optional()` 的显式 undefined 与缺席等价，这些都是消费端能观察到的事实；
 * 4. **宽松点也如实记录**——schema 没约束的地方（rowId 的负数/小数、turnHeader.activeMs
 *    的负值）属于「由 CLI 侧保证」的现状，收紧时这些断言应当一起改。
 *
 * 未被 schema 落实的注释性承诺（例如 toolCall 上 `status=error 时必带 error`）不在这里
 * 断言为契约，只在实现的宽松点里点出来。
 */

const SHA256 = "a".repeat(64);

type Parseable = { safeParse: (input: unknown) => { success: boolean } };

function baseRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { rowId: 1, turnId: "t1", createdAt: 1_760_000_000_000, createdAtSeq: 0, ...overrides };
}

function accepts(schema: Parseable, value: unknown): boolean {
  return schema.safeParse(value).success;
}

function rejects(schema: Parseable, value: unknown, label: string): void {
  assert.equal(accepts(schema, value), false, `${label} 应当被拒绝`);
}

function artifactSample(): Record<string, unknown> {
  return {
    kind: "artifact",
    artifactVersionId: "v1",
    logicalArtifactKey: "k1",
    displayName: "报告",
    artifactType: "pdf",
    mimeType: "application/pdf",
    sizeBytes: 10,
    sha256: SHA256,
    ref: "quin-artifact://session%2F1/tool-result-1",
    state: "current",
  };
}

function outputPreview(length: number): Record<string, unknown> {
  return {
    text: "x".repeat(length),
    fullText: "",
    totalLines: 0,
    totalBytes: 0,
    linesEstimated: false,
  };
}

test("conversationRowSchema 接受九种 kind 的最小合法行", () => {
  const minimalRows: Array<[string, Record<string, unknown>]> = [
    ["turnHeader", { kind: "turnHeader", origin: "userInput", state: "running", startedAt: 1 }],
    ["userInput", { kind: "userInput", text: "hi", origin: "realUser" }],
    ["assistantText", { kind: "assistantText", text: "", state: "complete" }],
    ["reasoning", { kind: "reasoning", text: "", state: "streaming" }],
    [
      "toolCall",
      { kind: "toolCall", toolCallId: "c1", toolName: "Bash", status: "running", inputText: "" },
    ],
    ["artifact", artifactSample()],
    ["subagent", { kind: "subagent", subagentType: "explore", status: "running", summaryText: "" }],
    [
      "hookInvocation",
      {
        kind: "hookInvocation",
        hookInvocationId: "h1",
        hookEventName: "PreToolUse",
        hookCount: 1,
        state: "running",
        startedAt: 1,
        lane: "toolBefore",
        executions: [],
      },
    ],
    ["timelineMarker", { kind: "timelineMarker", marker: { type: "goalSet", objective: "o" } }],
  ];

  for (const [kind, row] of minimalRows) {
    const parsed = conversationRowSchema.parse(baseRow(row));
    assert.equal(parsed.kind, kind, `${kind} 的最小样本应当成形`);
    assert.equal(parsed.rowId, 1);
    assert.equal(parsed.turnId, "t1");
  }
  assert.equal(minimalRows.length, 9, "kind 是九元闭集");
});

test("conversationRowSchema 拒绝未知 kind、缺 kind 与 kind 对不上形状的行", () => {
  const legal = baseRow({ kind: "userInput", text: "hi", origin: "realUser" });
  assert.equal(accepts(conversationRowSchema, legal), true);

  rejects(conversationRowSchema, baseRow({ kind: "nope", text: "hi" }), "未知 kind");
  rejects(conversationRowSchema, baseRow({ text: "hi", origin: "realUser" }), "缺 kind");
  rejects(
    conversationRowSchema,
    baseRow({ kind: "assistantText", state: "complete" }),
    "assistantText 缺 text",
  );
  rejects(
    conversationRowSchema,
    baseRow({ kind: "turnHeader", origin: "userInput", startedAt: 1 }),
    "turnHeader 缺 state",
  );
});

test("行基础字段：createdAt 只接受有限数字，createdAtSeq 与 createdAt 都必填", () => {
  const shaped = { kind: "assistantText", text: "hi", state: "complete" };
  assert.equal(accepts(assistantTextRowSchema, baseRow(shaped)), true);

  rejects(
    assistantTextRowSchema,
    baseRow({ ...shaped, createdAt: Number.NaN }),
    "createdAt 为 NaN",
  );
  rejects(
    assistantTextRowSchema,
    baseRow({ ...shaped, createdAt: Number.POSITIVE_INFINITY }),
    "createdAt 为 Infinity",
  );
  rejects(
    assistantTextRowSchema,
    baseRow({ ...shaped, createdAt: "1760000000000" }),
    "createdAt 为字符串",
  );
  rejects(
    assistantTextRowSchema,
    { rowId: 1, turnId: "t1", createdAt: 1, ...shaped },
    "缺 createdAtSeq",
  );
  rejects(
    assistantTextRowSchema,
    { rowId: 1, turnId: "t1", createdAtSeq: 0, ...shaped },
    "缺 createdAt",
  );
});

test("非 strict 的行静默剥离未知字段，而不是报错", () => {
  const sample = baseRow({ kind: "assistantText", text: "hi", state: "complete" });
  assert.equal(accepts(assistantTextRowSchema, sample), true);

  const parsed = assistantTextRowSchema.parse({
    ...sample,
    bogusTopLevel: 42,
    actions: { canFork: true, bogusNested: 1 },
  });
  assert.equal(Object.hasOwn(parsed, "bogusTopLevel"), false, "顶层未知键被剥离");
  assert.deepEqual(parsed.actions, { canFork: true }, "actions 内的未知键同样被剥离");
  assert.equal(accepts(conversationRowSchema, { ...sample, bogusTopLevel: 42 }), true);
});

test("嵌套的 strict 块拒绝未知键，并收紧紧值域（cua 身份 / hook 投影）", () => {
  assert.equal(accepts(cuaAppIdentitySchema, { pid: 1, name: "Notepad" }), true);
  rejects(cuaAppIdentitySchema, { pid: 1, name: "Notepad", extra: 1 }, "cua 身份上的未知键");
  rejects(cuaAppIdentitySchema, { pid: 0, name: "Notepad" }, "pid 为 0");
  rejects(cuaAppIdentitySchema, { pid: 1.5, name: "Notepad" }, "pid 为小数");
  rejects(cuaAppIdentitySchema, { pid: 1, name: "   " }, "name 只含空白");

  const projection = {
    hookRunId: "r",
    hookIndex: 0,
    didExecute: true,
    state: "completed",
    startedAt: 1,
    displayName: "d",
    sourceKind: "user",
  };
  assert.equal(accepts(hookExecutionProjectionSchema, projection), true);
  rejects(hookExecutionProjectionSchema, { ...projection, extra: 1 }, "hook 投影上的未知键");
  rejects(hookExecutionProjectionSchema, { ...projection, hookIndex: -1 }, "hookIndex 为负");
  rejects(
    hookExecutionProjectionSchema,
    { ...projection, displayName: "   " },
    "displayName 只含空白",
  );
  rejects(
    hookExecutionProjectionSchema,
    { ...projection, durationMs: -1 },
    "durationMs 为负（非负约束）",
  );
});

test("actions 的四个开关只能是字面量 true，editDisposition 是二值闭集", () => {
  assert.equal(accepts(rowActionsSchema, {}), true, "空 actions 合法（缺省即全 false）");
  assert.deepEqual(rowActionsSchema.parse({ canFork: true, editDisposition: "fork" }), {
    canFork: true,
    editDisposition: "fork",
  });

  for (const key of ["canFork", "canEdit", "canRetry", "canRewindFiles"] as const) {
    rejects(rowActionsSchema, { [key]: false }, `${key} 为 false`);
  }
  rejects(rowActionsSchema, { editDisposition: "nope" }, "editDisposition 越界");
});

test("visibility 只认 visible，entityId 与 productTurnId 不接受空串", () => {
  const sample = baseRow({ kind: "assistantText", text: "hi", state: "complete" });
  assert.equal(accepts(assistantTextRowSchema, sample), true);
  assert.equal(
    accepts(assistantTextRowSchema, {
      ...sample,
      entityId: "e1",
      productTurnId: "p1",
      visibility: "visible",
    }),
    true,
  );

  rejects(assistantTextRowSchema, { ...sample, visibility: "hidden" }, "visibility 的其它取值");
  rejects(assistantTextRowSchema, { ...sample, entityId: "" }, "entityId 为空串");
  rejects(assistantTextRowSchema, { ...sample, productTurnId: "" }, "productTurnId 为空串");
});

test("artifact 的 sha256 必须是 64 位小写十六进制，artifactType 与 state 是闭集", () => {
  assert.equal(accepts(artifactRowSchema, baseRow(artifactSample())), true);

  rejects(
    artifactRowSchema,
    baseRow({ ...artifactSample(), sha256: "A".repeat(64) }),
    "sha256 全大写",
  );
  rejects(
    artifactRowSchema,
    baseRow({ ...artifactSample(), sha256: "a".repeat(63) }),
    "sha256 63 位",
  );
  rejects(
    artifactRowSchema,
    baseRow({ ...artifactSample(), sha256: "a".repeat(65) }),
    "sha256 65 位",
  );
  rejects(
    artifactRowSchema,
    baseRow({ ...artifactSample(), sha256: "g".repeat(64) }),
    "sha256 非十六进制字符",
  );

  for (const artifactType of ["pdf", "pptx", "docx", "xlsx", "image", "html", "md", "text"]) {
    assert.equal(
      accepts(artifactRowSchema, baseRow({ ...artifactSample(), artifactType })),
      true,
      `${artifactType} 应当在闭集内`,
    );
  }
  rejects(artifactRowSchema, baseRow({ ...artifactSample(), artifactType: "zip" }), "闭集外的类型");
  rejects(artifactRowSchema, baseRow({ ...artifactSample(), state: "old" }), "state 只认 current");
});

test("artifact 的 sizeBytes 允许 0，拒绝负数与小数；trim 后为空的字符串一律被拒", () => {
  const sample = artifactSample();
  assert.equal(accepts(artifactRowSchema, baseRow(sample)), true);
  assert.equal(
    accepts(artifactRowSchema, baseRow({ ...sample, sizeBytes: 0 })),
    true,
    "空文件合法",
  );

  rejects(artifactRowSchema, baseRow({ ...sample, sizeBytes: -1 }), "sizeBytes 为负");
  rejects(artifactRowSchema, baseRow({ ...sample, sizeBytes: 1.5 }), "sizeBytes 为小数");
  rejects(artifactRowSchema, baseRow({ ...sample, displayName: "" }), "displayName 为空串");
  rejects(artifactRowSchema, baseRow({ ...sample, displayName: "   " }), "displayName 只含空白");
  rejects(artifactRowSchema, baseRow({ ...sample, ref: "   " }), "ref 只含空白");
  rejects(artifactRowSchema, baseRow({ ...sample, mimeType: "   " }), "mimeType 只含空白");

  const parsed = artifactRowSchema.parse(
    baseRow({
      ...sample,
      artifactVersionId: "  v1  ",
      logicalArtifactKey: " k ",
      displayName: " n ",
      ref: " quin-artifact://x ",
    }),
  );
  assert.equal(parsed.artifactVersionId, "v1", "解析结果已被 trim");
  assert.equal(parsed.logicalArtifactKey, "k");
  assert.equal(parsed.displayName, "n");
  assert.equal(parsed.ref, "quin-artifact://x");
});

test("assistantText 有 failed 终态，reasoning 的 state 闭集里没有", () => {
  assert.equal(
    accepts(assistantTextRowSchema, baseRow({ kind: "assistantText", text: "a", state: "failed" })),
    true,
  );
  assert.equal(
    accepts(
      assistantTextRowSchema,
      baseRow({ kind: "assistantText", text: "a", state: "complete" }),
    ),
    true,
  );
  rejects(
    assistantTextRowSchema,
    baseRow({ kind: "assistantText", text: "a", state: "done" }),
    "assistantText 的越界 state",
  );
  rejects(
    assistantTextRowSchema,
    baseRow({ kind: "assistantText", text: "a", state: "complete", assistantResponseId: "" }),
    "assistantResponseId 为空串",
  );
  rejects(
    assistantTextRowSchema,
    baseRow({ kind: "assistantText", text: "a", state: "complete", feedback: "maybe" }),
    "feedback 越界",
  );

  assert.equal(
    accepts(reasoningRowSchema, baseRow({ kind: "reasoning", text: "r", state: "interrupted" })),
    true,
  );
  rejects(
    reasoningRowSchema,
    baseRow({ kind: "reasoning", text: "r", state: "failed" }),
    "reasoning 不支持 failed",
  );
});

test("userInput 的 epilogueStart 只受 int 非负约束，越出 text 长度也放行", () => {
  const sample = baseRow({ kind: "userInput", text: "hello", origin: "realUser" });
  assert.equal(accepts(userInputRowSchema, sample), true);
  assert.equal(
    accepts(userInputRowSchema, { ...sample, epilogueStart: 0 }),
    true,
    "0 表示整条都是尾注",
  );
  assert.equal(accepts(userInputRowSchema, { ...sample, epilogueStart: 5 }), true);
  // 现状：schema 不校验 epilogueStart ≤ text.length（落在文本内由 CLI 保证）。
  assert.equal(accepts(userInputRowSchema, { ...sample, epilogueStart: 999 }), true);

  rejects(userInputRowSchema, { ...sample, epilogueStart: -1 }, "epilogueStart 为负");
  rejects(userInputRowSchema, { ...sample, epilogueStart: 1.5 }, "epilogueStart 为小数");
  rejects(userInputRowSchema, { ...sample, origin: "bot" }, "origin 越界");
  rejects(userInputRowSchema, { ...sample, guided: false }, "guided 只认 true");
  assert.equal(accepts(userInputRowSchema, { ...sample, guided: true }), true);

  const attachment = { ref: "r", fileName: "f.txt", mime: "text/plain", bytes: 3 };
  assert.equal(accepts(userInputRowSchema, { ...sample, attachments: [attachment] }), true);
  rejects(
    userInputRowSchema,
    { ...sample, attachments: [{ ref: "r", fileName: "f.txt", mime: "text/plain" }] },
    "附件缺 bytes",
  );
});

test("toolCall 的 status 是闭集，outputPreview 文本上限恰为 4096 字符", () => {
  const sample = baseRow({
    kind: "toolCall",
    toolCallId: "c1",
    toolName: "Bash",
    status: "running",
    inputText: "",
  });
  assert.equal(accepts(toolCallRowSchema, sample), true);

  for (const status of [
    "inputStreaming",
    "pendingApproval",
    "running",
    "success",
    "error",
    "cancelled",
  ]) {
    assert.equal(accepts(toolCallRowSchema, { ...sample, status }), true, `${status} 应当在闭集内`);
  }
  rejects(toolCallRowSchema, { ...sample, status: "done" }, "闭集外的 status");

  const atLimit = toolCallRowSchema.parse({ ...sample, outputPreview: outputPreview(4096) });
  assert.equal(atLimit.outputPreview?.text.length, 4096, "4096 字符样本本身就是临界值");
  rejects(
    toolCallRowSchema,
    { ...sample, outputPreview: outputPreview(4097) },
    "outputPreview 超出 4096 字符",
  );
  rejects(
    toolCallRowSchema,
    {
      ...sample,
      outputPreview: { text: "", fullText: "", totalLines: 0, totalBytes: 0 },
    },
    "outputPreview 缺 linesEstimated",
  );
  rejects(
    toolCallRowSchema,
    { ...sample, outputPreview: { ...outputPreview(1), extra: 1 } },
    "outputPreview 上的未知键（strict）",
  );
  rejects(
    toolCallRowSchema,
    { ...sample, outputPreview: { ...outputPreview(1), totalLines: 1.5 } },
    "outputPreview 的 totalLines 为小数",
  );

  assert.equal(
    accepts(toolCallRowSchema, {
      ...sample,
      display: { kind: "mcp_tool", serverName: "s", toolName: "t" },
    }),
    true,
  );
  // v3.14.3 起 display 降级不再拒行：解析失败的 display 丢卡片（undefined），行本身仍收。
  const withUnknownKind = toolCallRowSchema.parse({
    ...sample,
    display: { kind: "nope" },
  });
  assert.equal(withUnknownKind.display, undefined, "未知 display kind 应降级为无卡片");
  const withJunk = toolCallRowSchema.parse({
    ...sample,
    display: { kind: "mcp_tool", serverName: "s", toolName: "t", junk: 1 },
  });
  assert.equal(withJunk.display, undefined, "display 上的未知键应降级为无卡片");
});

test("timelineMarker：compact 缺 status 被拒，modelChange 的 from 两端必须同进同出", () => {
  const row = (marker: unknown) => baseRow({ kind: "timelineMarker", marker });

  assert.equal(
    accepts(timelineMarkerRowSchema, row({ type: "compact", origin: "auto", status: "noop" })),
    true,
  );
  assert.equal(
    accepts(
      timelineMarkerRowSchema,
      row({
        type: "modelChange",
        fromProvider: "anthropic",
        fromModel: "claude-3",
        toProvider: "openai",
        toModel: "gpt-5",
        toThought: "high",
      }),
    ),
    true,
  );
  assert.equal(
    accepts(
      timelineMarkerRowSchema,
      row({ type: "modelChange", toProvider: "openai", toModel: "gpt-5", toThought: "high" }),
    ),
    true,
    "显式 ∅→X 边界不带来源",
  );

  rejects(
    timelineMarkerRowSchema,
    row({
      type: "modelChange",
      fromProvider: "anthropic",
      toProvider: "openai",
      toModel: "gpt-5",
      toThought: "high",
    }),
    "只给 fromProvider 的半个来源",
  );
  rejects(
    timelineMarkerRowSchema,
    row({
      type: "modelChange",
      fromModel: "claude-3",
      toProvider: "openai",
      toModel: "gpt-5",
      toThought: "high",
    }),
    "只给 fromModel 的半个来源",
  );
  rejects(timelineMarkerRowSchema, row({ type: "compact", origin: "manual" }), "compact 缺 status");
  rejects(
    timelineMarkerRowSchema,
    row({ type: "compact", origin: "robot", status: "noop" }),
    "compact 的 origin 越界",
  );

  // 两种写法都在 wire 上同形（undefined 值不进 JSON），但对象层不同：显式 undefined 会留下键位。
  const explicit = timelineMarkerRowSchema.parse(
    row({
      type: "modelChange",
      fromProvider: undefined,
      fromModel: undefined,
      toProvider: "openai",
      toModel: "gpt-5",
      toThought: "high",
    }),
  );
  assert.equal(explicit.marker.type, "modelChange");
  if (explicit.marker.type !== "modelChange") {
    assert.fail("显式 ∅→X 边界应当解析成 modelChange");
  }
  assert.deepEqual(
    Object.keys(explicit.marker),
    ["type", "fromProvider", "fromModel", "toProvider", "toModel", "toThought"],
    "显式 undefined 的 from 端保留键位",
  );
  assert.equal(explicit.marker.fromProvider, undefined);
  assert.equal(explicit.marker.fromModel, undefined);

  const omitted = timelineMarkerRowSchema.parse(
    row({ type: "modelChange", toProvider: "openai", toModel: "gpt-5", toThought: "high" }),
  );
  assert.deepEqual(
    Object.keys(omitted.marker),
    ["type", "toProvider", "toModel", "toThought"],
    "缺席则不建键位",
  );
  assert.equal(
    JSON.stringify(explicit.marker),
    JSON.stringify({
      type: "modelChange",
      toProvider: "openai",
      toModel: "gpt-5",
      toThought: "high",
    }),
    "序列化后两种写法同形",
  );
});

test("timelineMarker 的 lane 是闭集，未知 marker.type 整行被拒", () => {
  const row = (marker: unknown, lane?: unknown) =>
    baseRow(
      lane === undefined
        ? { kind: "timelineMarker", marker }
        : { kind: "timelineMarker", lane, marker },
    );

  assert.equal(
    accepts(
      timelineMarkerRowSchema,
      row({ type: "compact", origin: "manual", status: "success" }, "assistantWork"),
    ),
    true,
  );
  assert.equal(
    accepts(timelineMarkerRowSchema, row({ type: "compact", origin: "manual", status: "success" })),
    true,
    "lane 缺省（老 snapshot 兼容）",
  );
  assert.equal(
    accepts(
      timelineMarkerRowSchema,
      row({ type: "goalVerify", iteration: 2, outcome: "notSatisfied" }, "turnTailBoundary"),
    ),
    true,
  );
  assert.equal(
    accepts(
      timelineMarkerRowSchema,
      row({ type: "retryNotice", attempt: 1, reasonCode: "x" }, "turnTailBoundary"),
    ),
    true,
  );
  assert.equal(
    accepts(
      timelineMarkerRowSchema,
      row({ type: "forkNotice", parentSessionId: "p", parentRowId: 3 }),
    ),
    true,
  );
  assert.equal(
    accepts(timelineMarkerRowSchema, row({ type: "checkpointRestored", checkpointId: "c" })),
    true,
  );

  rejects(
    timelineMarkerRowSchema,
    row({ type: "compact", origin: "manual", status: "success" }, "nope"),
    "越界的 lane",
  );
  rejects(timelineMarkerRowSchema, row({ type: "nope" }), "未知 marker.type");
  rejects(timelineMarkerRowSchema, baseRow({ kind: "timelineMarker" }), "缺 marker");
  rejects(
    timelineMarkerRowSchema,
    row({ type: "goalVerify", iteration: 2, outcome: "nope" }),
    "goalVerify 的 outcome 越界",
  );
  rejects(
    timelineMarkerRowSchema,
    row({ type: "forkNotice", parentSessionId: "p" }),
    "forkNotice 缺 parentRowId",
  );
});

test("hookInvocation：hookCount 必须是正整数，executions 允许空数组", () => {
  const sample = baseRow({
    kind: "hookInvocation",
    hookInvocationId: "h1",
    hookEventName: "PreToolUse",
    hookCount: 1,
    state: "running",
    startedAt: 1,
    lane: "toolBefore",
    executions: [],
  });
  assert.equal(accepts(hookInvocationRowSchema, sample), true);

  rejects(hookInvocationRowSchema, { ...sample, hookCount: 0 }, "hookCount 为 0");
  rejects(hookInvocationRowSchema, { ...sample, hookCount: -1 }, "hookCount 为负");
  rejects(hookInvocationRowSchema, { ...sample, hookCount: 1.5 }, "hookCount 为小数");
  rejects(hookInvocationRowSchema, { ...sample, hookInvocationId: "" }, "hookInvocationId 为空串");
  rejects(hookInvocationRowSchema, { ...sample, hookEventName: "Nope" }, "越界的 hookEventName");
  rejects(hookInvocationRowSchema, { ...sample, lane: "nope" }, "越界的 lane");
  rejects(hookInvocationRowSchema, { ...sample, executions: undefined }, "缺 executions");
  rejects(
    hookInvocationRowSchema,
    { ...sample, executions: [{ hookRunId: "r" }] },
    "executions 项不成形",
  );

  assert.equal(
    accepts(hookInvocationRowSchema, { ...sample, hookEventName: "Stop", lane: "toolAfter" }),
    true,
  );
  assert.equal(accepts(hookInvocationRowSchema, { ...sample, anchorToolCallId: "c1" }), true);
});

test("hook 投影是 strict 且来源闭集不含 internal，Hook runtime descriptor 反而接受 internal", () => {
  const projection = {
    hookRunId: "r",
    hookIndex: 0,
    didExecute: true,
    state: "completed",
    startedAt: 1,
    displayName: "d",
    sourceKind: "user",
  };
  assert.equal(accepts(hookExecutionProjectionSchema, projection), true);
  rejects(
    hookExecutionProjectionSchema,
    { ...projection, sourceKind: "internal" },
    "对话投影不得声明 internal 来源",
  );
  assert.equal(
    accepts(hookExecutionProjectionSchema, {
      ...projection,
      state: "failed",
      outcome: "timed_out",
      blockReason: "timeout",
    }),
    true,
  );
  rejects(hookExecutionProjectionSchema, { ...projection, outcome: "closed" }, "outcome 越界");

  const descriptor = {
    clientVisible: true,
    sourceKind: "internal",
    executionType: "process",
    executionMode: "background",
    commandDisplay: "cmd",
    timeoutMs: 1,
  };
  assert.equal(accepts(hookExecutionDescriptorSchema, descriptor), true);
  rejects(
    hookExecutionDescriptorSchema,
    { ...descriptor, clientVisible: false },
    "clientVisible 只认 true",
  );
  rejects(hookExecutionDescriptorSchema, { ...descriptor, timeoutMs: 0 }, "timeoutMs 为 0");
  rejects(hookExecutionDescriptorSchema, { ...descriptor, timeoutMs: 1.5 }, "timeoutMs 为小数");
  rejects(
    hookExecutionDescriptorSchema,
    { ...descriptor, executionMode: "middle" },
    "executionMode 越界",
  );
});

test("workflowLaunchMeta：args 序列化上限 4096 字节，runId 与 toolCallId 上限 128 字符", () => {
  assert.equal(
    accepts(workflowLaunchMetaSchema, { runId: "r".repeat(128), toolCallId: "t".repeat(128) }),
    true,
  );

  const atLimit = { k: "x".repeat(4088) };
  assert.equal(JSON.stringify(atLimit).length, 4096, "基准样本必须正好压在 4096 字节上");
  assert.equal(
    accepts(workflowLaunchMetaSchema, { runId: "r", toolCallId: "t", args: atLimit }),
    true,
  );
  rejects(
    workflowLaunchMetaSchema,
    { runId: "r", toolCallId: "t", args: { k: "x".repeat(4089) } },
    "args 序列化 4097 字节",
  );
  rejects(workflowLaunchMetaSchema, { runId: "r".repeat(129), toolCallId: "t" }, "runId 129 字符");
  rejects(workflowLaunchMetaSchema, { runId: "", toolCallId: "t" }, "runId 为空串");
  rejects(workflowLaunchMetaSchema, { runId: "r", toolCallId: "t", scope: "nope" }, "scope 越界");
  rejects(
    workflowLaunchMetaSchema,
    { runId: "r", toolCallId: "t", description: "d".repeat(501) },
    "description 501 字符",
  );

  assert.equal(
    accepts(workflowSettingsAmendMetaSchema, {
      predecessorRunId: "p",
      maxConcurrency: { from: 13, to: 4 },
      ceiling: 13,
    }),
    true,
  );
  rejects(
    workflowSettingsAmendMetaSchema,
    { predecessorRunId: "p", maxConcurrency: { to: 0 } },
    "maxConcurrency 为 0",
  );
});

test("backgroundResultOriginMeta：workId 与 title 非空，workflow 来源可携带通知载荷", () => {
  assert.equal(
    accepts(backgroundResultOriginMetaSchema, {
      backgroundSource: "bash",
      workId: "w",
      title: "t",
    }),
    true,
  );
  rejects(backgroundResultOriginMetaSchema, { backgroundSource: "bash", workId: "w" }, "缺 title");
  rejects(
    backgroundResultOriginMetaSchema,
    { backgroundSource: "bash", workId: "", title: "t" },
    "workId 为空串",
  );
  rejects(
    backgroundResultOriginMetaSchema,
    { backgroundSource: "nope", workId: "w", title: "t" },
    "backgroundSource 越界",
  );

  const notification = { kind: "terminal", status: "completed", summary: "s" };
  assert.equal(
    accepts(backgroundResultOriginMetaSchema, {
      backgroundSource: "workflow",
      workId: "w",
      title: "t",
      workflowNotification: notification,
    }),
    true,
  );

  const turnHeader = baseRow({
    kind: "turnHeader",
    origin: "backgroundResult",
    state: "completedSuccess",
    startedAt: 1,
  });
  assert.equal(
    accepts(turnHeaderRowSchema, {
      ...turnHeader,
      originMeta: { backgroundSource: "subagent", workId: "w", title: "t" },
    }),
    true,
  );
  rejects(
    turnHeaderRowSchema,
    { ...turnHeader, originMeta: { backgroundSource: "nope", workId: "w", title: "t" } },
    "行上的 backgroundSource 越界",
  );
});

test("workflowNotificationMetaSchema：summary 非空且 ≤500，preview 与 artifacts 上界都是 8", () => {
  assert.equal(
    accepts(workflowNotificationMetaSchema, {
      kind: "terminal",
      status: "completed",
      summary: "s",
    }),
    true,
  );
  assert.equal(
    accepts(workflowNotificationMetaSchema, {
      kind: "terminal",
      status: "completed",
      summary: "s".repeat(500),
    }),
    true,
    "500 字符是上限本身",
  );
  rejects(
    workflowNotificationMetaSchema,
    { kind: "terminal", status: "completed", summary: "s".repeat(501) },
    "summary 501 字符",
  );
  rejects(
    workflowNotificationMetaSchema,
    { kind: "terminal", status: "completed", summary: "" },
    "summary 为空串",
  );
  rejects(
    workflowNotificationMetaSchema,
    { kind: "terminal", status: "completed", summary: "s", resultForm: "xml" },
    "resultForm 越界",
  );

  const preview = (count: number) => Array.from({ length: count }, () => "p");
  assert.equal(
    accepts(workflowNotificationMetaSchema, {
      kind: "terminal",
      status: "completed",
      summary: "s",
      reports: { count: 9, shown: 8, preview: preview(8) },
    }),
    true,
  );
  rejects(
    workflowNotificationMetaSchema,
    {
      kind: "terminal",
      status: "completed",
      summary: "s",
      reports: { count: 9, shown: 9, preview: preview(9) },
    },
    "preview 9 条",
  );
  rejects(
    workflowNotificationMetaSchema,
    { kind: "terminal", status: "completed", summary: "s", reports: { count: 9, shown: 9 } },
    "reports 缺 preview",
  );

  const artifacts = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ id: `a${index}`, kind: "file", version: 1 }));
  assert.equal(
    accepts(workflowNotificationMetaSchema, {
      kind: "terminal",
      status: "completed",
      summary: "s",
      artifacts: artifacts(8),
    }),
    true,
  );
  rejects(
    workflowNotificationMetaSchema,
    { kind: "terminal", status: "completed", summary: "s", artifacts: artifacts(9) },
    "artifacts 9 条",
  );
  rejects(
    workflowNotificationMetaSchema,
    {
      kind: "terminal",
      status: "completed",
      summary: "s",
      artifacts: [{ id: "a", kind: "file", version: 0 }],
    },
    "artifact version 为 0",
  );

  assert.equal(
    accepts(workflowNotificationMetaSchema, {
      kind: "escalation",
      qid: "q",
      actor: "a",
      question: "?",
    }),
    true,
  );
  rejects(
    workflowNotificationMetaSchema,
    { kind: "escalation", qid: "q", actor: "a" },
    "escalation 缺 question",
  );
  assert.equal(accepts(workflowNotificationMetaSchema, { kind: "stall", sinceMs: 0 }), true);
  rejects(workflowNotificationMetaSchema, { kind: "stall", sinceMs: -1 }, "stall 的 sinceMs 为负");
});

test("turnHeader：origin 与 state 是闭集，fileChanges 三个计数缺一不可", () => {
  const sample = baseRow({
    kind: "turnHeader",
    origin: "userInput",
    state: "running",
    startedAt: 1,
  });
  assert.equal(accepts(turnHeaderRowSchema, sample), true);

  for (const origin of [
    "userInput",
    "backgroundResult",
    "goalContinuation",
    "editRerun",
    "workflowLaunch",
  ]) {
    assert.equal(
      accepts(turnHeaderRowSchema, { ...sample, origin }),
      true,
      `${origin} 应当在闭集内`,
    );
  }
  for (const state of ["running", "completedSuccess", "completedInterrupted", "failed"]) {
    assert.equal(accepts(turnHeaderRowSchema, { ...sample, state }), true, `${state} 应当在闭集内`);
  }
  rejects(turnHeaderRowSchema, { ...sample, origin: "robot" }, "闭集外的 origin");
  rejects(turnHeaderRowSchema, { ...sample, state: "idle" }, "闭集外的 state");
  rejects(turnHeaderRowSchema, { ...sample, executionKind: "nope" }, "executionKind 越界");
  rejects(turnHeaderRowSchema, { ...sample, historyRoundCount: -1 }, "historyRoundCount 为负");
  assert.equal(
    accepts(turnHeaderRowSchema, { ...sample, executionKind: "controlOnly", historyRoundCount: 0 }),
    true,
  );

  const fileChanges = { additions: 1, deletions: 2, files: 3 };
  assert.equal(accepts(turnHeaderRowSchema, { ...sample, fileChanges }), true);
  assert.equal(
    accepts(turnHeaderRowSchema, { ...sample, fileChanges: { ...fileChanges, state: "reverted" } }),
    true,
  );
  rejects(
    turnHeaderRowSchema,
    { ...sample, fileChanges: { additions: 1, deletions: 2 } },
    "fileChanges 缺 files",
  );
  rejects(
    turnHeaderRowSchema,
    { ...sample, fileChanges: { ...fileChanges, state: "x" } },
    "fileChanges 的 state 越界",
  );

  assert.equal(
    accepts(turnHeaderRowSchema, {
      ...sample,
      origin: "workflowLaunch",
      workflowLaunch: { runId: "r", toolCallId: "t" },
    }),
    true,
  );
});

test("turnHeader 的 workSegments：段 id 非空、activeMs 不得为负", () => {
  const sample = baseRow({
    kind: "turnHeader",
    origin: "userInput",
    state: "running",
    startedAt: 1,
  });
  assert.equal(accepts(turnHeaderRowSchema, { ...sample, workSegments: [] }), true);
  assert.equal(
    accepts(turnHeaderRowSchema, {
      ...sample,
      workSegments: [{ segmentId: "s1", startedAt: 1, activeMs: 0 }],
    }),
    true,
  );

  assert.equal(
    accepts(turnWorkSegmentSchema, {
      segmentId: "s1",
      triggerEntityId: "e1",
      startedAt: 1,
      endedAt: 2,
    }),
    true,
  );
  rejects(
    turnWorkSegmentSchema,
    { segmentId: "s1", startedAt: 1, activeMs: -1 },
    "段落 activeMs 为负",
  );
  rejects(turnWorkSegmentSchema, { segmentId: "", startedAt: 1 }, "段落 segmentId 为空串");
  rejects(
    turnHeaderRowSchema,
    { ...sample, workSegments: [{ segmentId: "s1", startedAt: 1, activeMs: -1 }] },
    "行上段落 activeMs 为负",
  );
});

test("subagent：status 闭集，backgrounded 只认 true", () => {
  const sample = baseRow({
    kind: "subagent",
    subagentType: "explore",
    status: "running",
    summaryText: "",
  });
  assert.equal(accepts(subagentRowSchema, sample), true);
  assert.equal(
    accepts(subagentRowSchema, { ...sample, status: "success", childSessionId: "child-1" }),
    true,
  );
  assert.equal(accepts(subagentRowSchema, { ...sample, backgrounded: true, workId: "w" }), true);

  rejects(subagentRowSchema, { ...sample, status: "done" }, "越界的 status");
  rejects(subagentRowSchema, { ...sample, backgrounded: false }, "backgrounded 为 false");
  rejects(subagentRowSchema, { ...sample, parentToolCallId: 1 }, "parentToolCallId 为数字");
});

test("schema 层的宽松点：rowId、createdAtSeq 与 turnHeader.activeMs 接受负数与小数", () => {
  // 现状记录：这三处只有类型约束，没有 int / 非负约束；rowId 的单调性与 activeMs 的
  // 权威工时语义由 CLI 侧保证。若将来收紧，这几条断言应当跟着改。
  const sample = baseRow({
    kind: "turnHeader",
    origin: "userInput",
    state: "running",
    startedAt: 1,
  });
  assert.equal(accepts(turnHeaderRowSchema, { ...sample, rowId: -1 }), true);
  assert.equal(accepts(turnHeaderRowSchema, { ...sample, rowId: 1.5 }), true);
  assert.equal(accepts(turnHeaderRowSchema, { ...sample, createdAtSeq: 0.5 }), true);
  assert.equal(accepts(turnHeaderRowSchema, { ...sample, activeMs: -5 }), true);
});

test("空串不是通用非法值：turnId、toolName、subagentType、text 都接受空串", () => {
  // 只有显式写了 min(1) 的字段才拒绝空串（见上文 entityId / assistantResponseId / displayName）。
  const toolCall = baseRow({
    kind: "toolCall",
    toolCallId: "c1",
    toolName: "",
    status: "running",
    inputText: "",
  });
  assert.equal(accepts(toolCallRowSchema, toolCall), true);
  assert.equal(
    accepts(
      toolCallRowSchema,
      baseRow({ kind: "toolCall", toolCallId: "", toolName: "", status: "success", inputText: "" }),
    ),
    true,
  );
  assert.equal(
    accepts(
      assistantTextRowSchema,
      baseRow({ kind: "assistantText", text: "", state: "complete", turnId: "" }),
    ),
    true,
  );
  assert.equal(
    accepts(
      subagentRowSchema,
      baseRow({ kind: "subagent", subagentType: "", status: "success", summaryText: "" }),
    ),
    true,
  );
});

test("rows 再导出的 workflow schema 与 workflow-row-meta 是同一份对象", () => {
  assert.equal(workflowLaunchMetaSchema, metaWorkflowLaunchMetaSchema);
  assert.equal(backgroundResultOriginMetaSchema, metaBackgroundResultOriginMetaSchema);
});
