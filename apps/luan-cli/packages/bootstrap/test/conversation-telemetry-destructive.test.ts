import assert from "node:assert/strict";
import test from "node:test";
import { SessionEventType } from "@luan/contracts";
import { ConversationTelemetryFactNormalizer } from "../src/luan-protocol-v4/conversation-telemetry-facts.js";

/**
 * 破坏性旗标进 telemetry fact（PRD-Luan-Work.md FR-4.7 的审计靠它，P0）。
 *
 * 为什么这条链路要单独钉住：**旗标只在 `ToolCallStarted` 上出现**，
 * 而审计关心的是**终态**（completed / failed）。所以 normalizer 必须把它按
 * (turn, toolCallId) 记下来，并在终态 fact 上带出来——漏掉这一步的表现是
 * "审计一条都没有"，而且不报错。
 *
 * 另外两条：**只在 true 时上送**（false 是默认值，省带宽）；终态之后清掉
 * （同一个 toolCallId 复用时不残留上一次的破坏性身份）。
 */

const SESSION_ID = "session-1";

function event(type: SessionEventType, payload: Record<string, unknown>) {
  return {
    id: `event-${Math.random().toString(36).slice(2)}`,
    payload,
    sequenceNumber: 0,
    sessionId: SESSION_ID,
    timestamp: new Date(1700000000000),
    traceId: "trace-1",
    turnId: "turn-1",
    type,
  } as never;
}

function normalizer() {
  return new ConversationTelemetryFactNormalizer();
}

test("破坏性工具：started 上的旗标会出现在终态 fact 上", () => {
  const facts = normalizer();
  facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallStarted, {
      destructive: true,
      startedAt: new Date(1700000000000),
      toolCallId: "call-1",
      toolName: "Bash",
    }),
  );
  const terminal = facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallResult, {
      duration: 12,
      result: { content: "ok", success: true },
      toolCallId: "call-1",
    }),
  );

  assert.equal(terminal?.kind, "tool.lifecycle");
  assert.equal(terminal?.phase, "completed");
  assert.equal(terminal?.destructive, true);
});

test("非破坏性工具：字段整个缺席（不上送 false，省带宽）", () => {
  const facts = normalizer();
  facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallStarted, {
      readOnly: true,
      startedAt: new Date(1700000000000),
      toolCallId: "call-2",
      toolName: "Read",
    }),
  );
  const terminal = facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallResult, {
      duration: 3,
      result: { content: "ok", success: true },
      toolCallId: "call-2",
    }),
  );

  assert.equal(terminal?.kind, "tool.lifecycle");
  assert.equal(terminal?.phase, "completed");
  assert.equal(terminal?.destructive, undefined);
});

test("失败终态也带旗标（审计要能记下破坏性执行失败）", () => {
  const facts = normalizer();
  facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallStarted, {
      destructive: true,
      startedAt: new Date(1700000000000),
      toolCallId: "call-3",
      toolName: "Write",
    }),
  );
  const terminal = facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallError, {
      error: { message: "disk full", type: "io" },
      toolCallId: "call-3",
    }),
  );

  assert.equal(terminal?.kind, "tool.lifecycle");
  assert.equal(terminal?.phase, "failed");
  assert.equal(terminal?.destructive, true);
});

test("同一个 toolCallId 复用：终态之后不残留上一次的破坏性身份", () => {
  const facts = normalizer();
  facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallStarted, {
      destructive: true,
      startedAt: new Date(1700000000000),
      toolCallId: "call-4",
      toolName: "Bash",
    }),
  );
  facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallResult, {
      duration: 1,
      result: { content: "ok", success: true },
      toolCallId: "call-4",
    }),
  );
  // 第二次同 id：这次不是破坏性工具。
  facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallStarted, {
      startedAt: new Date(1700000000000),
      toolCallId: "call-4",
      toolName: "Read",
    }),
  );
  const terminal = facts.normalize(
    SESSION_ID,
    event(SessionEventType.ToolCallResult, {
      duration: 1,
      result: { content: "ok", success: true },
      toolCallId: "call-4",
    }),
  );

  assert.equal(terminal?.kind, "tool.lifecycle");
  assert.equal(terminal?.phase, "completed");
  assert.equal(terminal?.destructive, undefined);
});
