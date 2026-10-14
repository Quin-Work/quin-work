import assert from "node:assert/strict";
import test from "node:test";
import {
  conversationTelemetryFactSchema,
  type ConversationTelemetryFact,
} from "@luan/shared/luan-protocol-v4";
import { destructiveToolAuditInputFromFact } from "../src/audit/destructiveToolAuditFact.js";
import { buildDestructiveToolAuditEvent } from "../src/audit/destructiveToolAudit.js";

/**
 * fact → 审计输入的判定（PRD-Luan-Work.md FR-4.7 的 `destructive_tool` 类）。
 *
 * 这一层只做判定：**哪条 fact 算一次需要留痕的破坏性执行**。三条要钉住：
 *   ① 只有终态（completed/failed）算——非终态落审计会把"执行次数"虚增；
 *   ② 只有 `destructive === true` 算——缺省/旧 agent 一律不记（保守，宁缺勿滥）；
 *   ③ 字段映射与线上 schema 对得上（测试走 schema.parse，字段名写错会直接失败）。
 *
 * 判定之外没有测试可以覆盖的部分：真正的写入由 host 装配处接 sink，属集成路径。
 */

const BASE_FACT = {
  eventId: "evt-1",
  eventSeq: 1,
  kind: "tool.lifecycle" as const,
  occurredAt: 1767225600000,
  phase: "completed" as const,
  sessionId: "session-1",
  toolCallId: "call-1",
  toolName: "Bash",
  turnId: "turn-1",
  version: 1 as const,
};

function parseFact(input: Record<string, unknown>): ConversationTelemetryFact {
  return conversationTelemetryFactSchema.parse(input);
}

test("终态 + destructive=true：映射出会话、工具调用、结果与 run", () => {
  const input = destructiveToolAuditInputFromFact(parseFact({ ...BASE_FACT, destructive: true }));
  assert.deepEqual(input, {
    runId: "turn-1",
    status: "completed",
    taskId: "session-1",
    toolCallId: "call-1",
    toolName: "Bash",
  });
});

test("failed 终态映射为 error（不是 cancelled——fact 没有取消这个终态）", () => {
  const input = destructiveToolAuditInputFromFact(
    parseFact({ ...BASE_FACT, destructive: true, phase: "failed" }),
  );
  assert.equal(input?.status, "error");
  assert.equal(buildDestructiveToolAuditEvent(input!).outcome, "failed");
});

test("非终态一律不判：scheduled / started / progress 都不落审计", () => {
  for (const phase of ["scheduled", "started", "progress"] as const) {
    assert.equal(
      destructiveToolAuditInputFromFact(parseFact({ ...BASE_FACT, destructive: true, phase })),
      undefined,
      `${phase} 不应判为一次已完成执行`,
    );
  }
});

test("不带 destructive（旧 agent 或不含该 flag）一律不判", () => {
  const { destructive: _omitted, ...withoutFlag } = { ...BASE_FACT, destructive: undefined };
  assert.equal(destructiveToolAuditInputFromFact(parseFact(withoutFlag)), undefined);
  assert.equal(
    destructiveToolAuditInputFromFact(parseFact({ ...BASE_FACT, destructive: false })),
    undefined,
  );
});

test("别的 fact 种类不判：只有 tool.lifecycle 会带 destructive，非工具 fact 必然被种类判定挡下", () => {
  assert.equal(
    destructiveToolAuditInputFromFact(
      parseFact({
        eventId: "evt-2",
        eventSeq: 2,
        kind: "turn.terminal",
        occurredAt: 1767225600000,
        sessionId: "session-1",
        status: "success",
        turnId: "turn-1",
        version: 1,
      }),
    ),
    undefined,
  );
});

test("缺 toolName / turnId 时仍落这条记录，只是不写这两个字段", () => {
  const { toolName: _name, turnId: _turn, ...rest } = BASE_FACT;
  const input = destructiveToolAuditInputFromFact(parseFact({ ...rest, destructive: true }));
  assert.deepEqual(input, {
    status: "completed",
    taskId: "session-1",
    toolCallId: "call-1",
  });
  const event = buildDestructiveToolAuditEvent(input!);
  assert.deepEqual(event.detail, { toolCallId: "call-1" }, "不编造占位工具名");
  assert.equal(event.traceId, undefined);
});
