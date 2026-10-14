import assert from "node:assert/strict";
import test from "node:test";
import { AuditEventClass, AuditOutcome, type AuditEvent } from "../src/audit/events.js";
import { createQuinTaskServiceAdapter } from "../src/agent-runtime/quinTaskServiceAdapter.js";

/**
 * 审批决定的**接线**测试（不只是事件构造）：FR-4.7 的 `permission_grant` 必须在
 * `respondPermission` 真的被 host 接收之后才落一条，被拒的（ACK 不是 accepted/duplicate/noop）
 * 不落。
 *
 * 用最小假件构造 adapter——它需要的那三样（agent service / task index repo / syncer）
 * 在这里都只承担"别抛错"的角色，被测的是审计这件事。
 */

interface Harness {
  events: AuditEvent[];
  service: ReturnType<typeof createQuinTaskServiceAdapter>;
}

function withAdapter(options: { ackStatus?: string } = {}): Harness {
  const events: AuditEvent[] = [];
  const disposable = () => ({ dispose() {} });
  const service = createQuinTaskServiceAdapter({
    appendAudit: async (event) => {
      events.push(event);
    },
    quinAgentService: {
      async sendConversationCommandV4() {
        return { commandId: "c-1", status: options.ackStatus ?? "accepted" };
      },
    } as never,
    taskIndexRepo: { async getTaskMeta() {}, close() {} } as never,
    taskIndexSyncer: {
      onSessionReadyEvent: disposable,
      onSessionTerminalEvent: disposable,
      disposeAll() {},
    } as never,
  });
  return { events, service };
}

test("respondPermission：ACK 之后落一条 permission_grant，决定与选项都在", async () => {
  const { events, service } = withAdapter();

  const accepted = await service.respondPermission({
    optionId: "allowOnce",
    requestId: "req-1",
    response: { decision: "allow" },
    runId: "run-1",
    taskId: "task-1",
    workspacePath: "/workspace",
  });

  assert.equal(accepted, true);
  assert.equal(events.length, 1);
  assert.equal(events[0]?.class, AuditEventClass.PermissionGrant);
  assert.equal(events[0]?.outcome, AuditOutcome.Allowed);
  assert.equal(events[0]?.target, "task-1");
  assert.equal(events[0]?.detail?.decision, "allow");
  assert.equal(events[0]?.detail?.optionId, "allowOnce");
  assert.equal(events[0]?.traceId, "run-1");
});

test("respondPermission：拒绝（deny）记 denied，不是 failed", async () => {
  const { events, service } = withAdapter();

  await service.respondPermission({
    optionId: "denyOnce",
    requestId: "req-2",
    response: { decision: "deny" },
    taskId: "task-2",
    workspacePath: "/workspace",
  });

  assert.equal(events.length, 1);
  assert.equal(events[0]?.outcome, AuditOutcome.Denied);
  assert.equal(events[0]?.detail?.decision, "deny");
});

test("respondPermission：host 拒收时不落审计（没被接收的决定不算数）", async () => {
  const { events, service } = withAdapter({ ackStatus: "rejected" });

  await assert.rejects(() =>
    service.respondPermission({
      optionId: "allowOnce",
      requestId: "req-3",
      response: { decision: "allow" },
      taskId: "task-3",
      workspacePath: "/workspace",
    }),
  );

  assert.equal(events.length, 0, "ACK 不成功就不该留下一条'已授予'的痕迹");
});
