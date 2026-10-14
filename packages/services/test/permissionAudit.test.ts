import assert from "node:assert/strict";
import test from "node:test";
import { AuditEventClass, AuditOutcome, type AuditEvent } from "../src/audit/events.js";
import {
  buildPermissionAuditEvent,
  outcomeForPermissionDecision,
  recordPermissionAudit,
} from "../src/audit/permissionAudit.js";

/**
 * 工具审批的审计事件（FR-4.7 的 `permission_grant` 类）。
 *
 * 这类事件要能回答两个问题：**谁放行了什么**（决定与选项）与**哪次运行**（trace）。
 * 它**不**记录调用方给的自由文本（`response.reason` / `modifiedInput`）——净化器只按
 * 键名过滤，挡不住值里的路径或用户内容，而审计文件是长期留存的。
 */

test("allow 记一条 permission_grant/allowed 事件，带上选项与 trace", () => {
  const event = buildPermissionAuditEvent({
    decision: "allow",
    optionId: "allowOnce",
    runId: "run-1",
    taskId: "task-1",
  });

  assert.equal(event.class, AuditEventClass.PermissionGrant);
  assert.equal(event.outcome, AuditOutcome.Allowed);
  assert.equal(event.target, "task-1");
  assert.equal(event.detail?.decision, "allow");
  assert.equal(event.detail?.optionId, "allowOnce");
  assert.equal(event.traceId, "run-1");
});

test("决定到结果的映射：deny 是拒绝，modify/escalate 都是放行", () => {
  assert.equal(outcomeForPermissionDecision("deny"), AuditOutcome.Denied);
  assert.equal(outcomeForPermissionDecision("allow"), AuditOutcome.Allowed);
  // 换了形态的放行仍然是放行：`modify` 带修改后的输入执行、`escalate` 提到更大范围。
  assert.equal(outcomeForPermissionDecision("modify"), AuditOutcome.Allowed);
  assert.equal(outcomeForPermissionDecision("escalate"), AuditOutcome.Allowed);
});

test("调用方的自由文本不进审计（reason / modifiedInput 一律丢弃）", () => {
  const event = buildPermissionAuditEvent({
    decision: "deny",
    optionId: "denyOnce",
    taskId: "task-1",
  });

  assert.deepEqual(Object.keys(event.detail ?? {}).sort(), ["decision", "optionId"]);
});

test("recordPermissionAudit：未注入 sink 时是 no-op，注入了就写一条", async () => {
  const written: AuditEvent[] = [];
  await recordPermissionAudit(undefined, {
    decision: "allow",
    optionId: "allowOnce",
    taskId: "task-1",
  });
  assert.equal(written.length, 0);

  await recordPermissionAudit(
    async (event) => {
      written.push(event);
    },
    { decision: "allow", optionId: "allowOnce", taskId: "task-1" },
  );
  assert.equal(written.length, 1);
  assert.equal(written[0]?.class, AuditEventClass.PermissionGrant);
});

test("审计写入失败不能让审批本身失败，但必须交到观察点", async () => {
  const failures: unknown[] = [];
  await recordPermissionAudit(
    () => Promise.reject(new Error("audit sink down")),
    { decision: "deny", optionId: "denyOnce", taskId: "task-1" },
    (error) => failures.push(error),
  );

  assert.equal(failures.length, 1);
  assert.match((failures[0] as Error).message, /audit sink down/);
});
