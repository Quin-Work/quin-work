import assert from "node:assert/strict";
import test from "node:test";
import { SessionEventType } from "@quin/contracts";
import { ConversationActivityFactNormalizer } from "../src/quin-protocol-v4/conversation-activity-facts.js";

/**
 * 沙箱拒绝进会话活动事实（PRD-Quin-Work.md FR-6.9 的审计靠它）。
 *
 * 宿主要判断"这条拒绝要不要写 `sandbox_denial`"，但它**不该去解析 reason 文案**
 * （文案会改、会本地化），所以归一化器必须把两件结构化信息带出来：
 *   - `ruleId`：判定事实（`rule.sandbox.filesystem-read-only`）；
 *   - `denialSource`：分类枚举，由规则号命名空间推导。
 *
 * 串错的形态是"审计里一条沙箱拒绝都没有"，不报错——所以这里逐条钉住：
 * 沙箱规则号 → 带枚举；普通规则号 → **不带**（普通拒绝不该冒充沙箱拒绝，
 * 那会让"沙箱拦了多少"失真）；非拒绝阶段不判。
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

function deniedFact(ruleId?: string) {
  const facts = new ConversationActivityFactNormalizer();
  const fact = facts.normalize(
    SESSION_ID,
    event(SessionEventType.PermissionDenied, {
      toolCallId: "call-1",
      toolName: "Write",
      reason: "Sandbox profile is read-only",
      ...(ruleId ? { ruleId } : {}),
    }),
  );
  assert.ok(fact?.kind === "permission.lifecycle");
  return fact;
}

test("沙箱规则号的拒绝：带上 ruleId 与 denialSource=sandbox", () => {
  const fact = deniedFact("rule.sandbox.filesystem-read-only");
  assert.equal(fact.phase, "denied");
  assert.equal(fact.ruleId, "rule.sandbox.filesystem-read-only");
  assert.equal(fact.denialSource, "sandbox");
});

test("普通规则号的拒绝：带 ruleId 但**不带** denialSource（不冒充沙箱拒绝）", () => {
  const fact = deniedFact("rule.mode.plan");
  assert.equal(fact.phase, "denied");
  assert.equal(fact.ruleId, "rule.mode.plan");
  assert.equal(fact.denialSource, undefined);
});

test("旧 agent 的拒绝（没有 ruleId）：两个字段都不出现，不是空串", () => {
  const fact = deniedFact();
  assert.equal(fact.phase, "denied");
  assert.equal(fact.ruleId, undefined);
  assert.equal(fact.denialSource, undefined);
});

test("非拒绝阶段不带这两个字段：requested 不算沙箱拒绝", () => {
  const facts = new ConversationActivityFactNormalizer();
  const fact = facts.normalize(
    SESSION_ID,
    event(SessionEventType.PermissionRequested, {
      requestId: "req-1",
      toolCallId: "call-1",
      toolName: "Write",
    }),
  );
  assert.ok(fact?.kind === "permission.lifecycle");
  assert.equal(fact.phase, "requested");
  assert.equal(fact.ruleId, undefined);
  assert.equal(fact.denialSource, undefined);
});
