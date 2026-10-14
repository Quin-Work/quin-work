import assert from "node:assert/strict";
import test from "node:test";
import {
  conversationTelemetryFactSchema,
  type ConversationTelemetryFact,
} from "@quin/shared/quin-protocol-v4";
import {
  buildSandboxDenialAuditEvent,
  recordSandboxDenialAudit,
  sandboxDenialAuditInputFromFact,
} from "../src/audit/sandboxDenialAudit.js";

/**
 * 沙箱拒绝的审计（PRD-Quin-Work.md FR-6.9 的 `sandbox_denial` 类）。
 *
 * 这一类是"档位到底拦住了什么"的唯一长期记录，三条要钉住：
 *   ① 只认**沙箱来源**的拒绝（普通权限拒绝不该冒充沙箱拒绝，那会让"沙箱拦了多少"失真）；
 *   ② 规则号进 detail（判定事实），**工具入参不进**（审计长期留存、供人翻阅）；
 *   ③ 没有 sink 时 no-op、写失败只留痕不抛出。
 *
 * 用例走线上 schema 构造输入：字段名或枚举写错时测试会直接解析失败，而不是"映射静默返回
 * undefined、测试还是绿的"。
 */

const BASE_FACT = {
  eventId: "evt-1",
  eventSeq: 1,
  kind: "permission.lifecycle" as const,
  occurredAt: 1767225600000,
  phase: "denied" as const,
  sessionId: "session-1",
  toolCallId: "call-1",
  toolName: "Write",
  turnId: "turn-1",
  version: 1 as const,
};

function parseFact(input: Record<string, unknown>): ConversationTelemetryFact {
  return conversationTelemetryFactSchema.parse(input);
}

test("沙箱拒绝：映射出会话、工具、调用 id 与规则号", () => {
  const input = sandboxDenialAuditInputFromFact(
    parseFact({
      ...BASE_FACT,
      denialSource: "sandbox",
      ruleId: "rule.sandbox.filesystem-read-only",
    }),
  );
  assert.deepEqual(input, {
    ruleId: "rule.sandbox.filesystem-read-only",
    runId: "turn-1",
    taskId: "session-1",
    toolCallId: "call-1",
    toolName: "Write",
  });
});

test("事件形状：类别是 sandbox_denial、结果是 denied、detail 只有判定事实", () => {
  const event = buildSandboxDenialAuditEvent({
    ruleId: "rule.sandbox.filesystem-read-only",
    taskId: "session-1",
    toolCallId: "call-1",
    toolName: "Write",
  });
  assert.equal(event.class, "sandbox_denial");
  assert.equal(event.outcome, "denied");
  assert.equal(event.target, "session-1");
  assert.deepEqual(event.detail, {
    ruleId: "rule.sandbox.filesystem-read-only",
    toolCallId: "call-1",
    toolName: "Write",
  });
});

test("普通权限拒绝不冒充沙箱拒绝：没有 denialSource 就不落这一类", () => {
  assert.equal(
    sandboxDenialAuditInputFromFact(
      parseFact({ ...BASE_FACT, ruleId: "rule.mode.plan" }),
    ),
    undefined,
  );
});

test("非拒绝阶段不落：requested / resolved 都不算", () => {
  for (const phase of ["requested", "resolved"] as const) {
    assert.equal(
      sandboxDenialAuditInputFromFact(
        parseFact({
          ...BASE_FACT,
          decision: phase === "resolved" ? "deny" : undefined,
          denialSource: "sandbox",
          phase,
          ruleId: "rule.sandbox.filesystem-read-only",
        }),
      ),
      undefined,
      `${phase} 不该产生 sandbox_denial 审计`,
    );
  }
});

test("缺规则号不落：没有规则号这条审计说明不了为什么被拒", () => {
  assert.equal(
    sandboxDenialAuditInputFromFact(parseFact({ ...BASE_FACT, denialSource: "sandbox" })),
    undefined,
  );
});

test("缺工具名仍落记录，只是不写该字段（不编造占位名）", () => {
  const { toolName: _omitted, ...rest } = BASE_FACT;
  const input = sandboxDenialAuditInputFromFact(
    parseFact({ ...rest, denialSource: "sandbox", ruleId: "rule.sandbox.process-denied" }),
  );
  assert.deepEqual(input, {
    ruleId: "rule.sandbox.process-denied",
    runId: "turn-1",
    taskId: "session-1",
    toolCallId: "call-1",
  });
  assert.deepEqual(buildSandboxDenialAuditEvent(input!).detail, {
    ruleId: "rule.sandbox.process-denied",
    toolCallId: "call-1",
  });
});

test("别的 fact 种类不判（只认 permission.lifecycle）", () => {
  assert.equal(
    sandboxDenialAuditInputFromFact(
      parseFact({
        eventId: "evt-2",
        eventSeq: 2,
        kind: "tool.lifecycle",
        occurredAt: 1767225600000,
        phase: "completed",
        sessionId: "session-1",
        toolCallId: "call-1",
        version: 1,
      }),
    ),
    undefined,
  );
});

test("没有 sink 时是 no-op；写失败只留痕不抛出", async () => {
  await recordSandboxDenialAudit(undefined, {
    ruleId: "rule.sandbox.filesystem-read-only",
    taskId: "s",
    toolCallId: "c",
  });

  let failures = 0;
  await recordSandboxDenialAudit(
    async () => {
      throw new Error("disk full");
    },
    { ruleId: "rule.sandbox.filesystem-read-only", taskId: "s", toolCallId: "c" },
    () => {
      failures += 1;
    },
  );
  assert.equal(failures, 1);
});

test("有 sink 时写一条", async () => {
  const written: unknown[] = [];
  await recordSandboxDenialAudit(
    async (event) => {
      written.push(event);
    },
    { ruleId: "rule.sandbox.filesystem-read-only", taskId: "session-1", toolCallId: "call-1" },
  );
  assert.equal(written.length, 1);
});
