import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDestructiveToolAuditEvent,
  outcomeForToolStatus,
  recordDestructiveToolAudit,
} from "../src/audit/destructiveToolAudit.js";
import { AuditEventClass, AuditOutcome } from "../src/audit/events.js";

/**
 * destructive 工具执行的审计（PRD-Luan-Work.md FR-4.7 的 `destructive_tool` 类）。
 *
 * 这一类是**事后追责**用的，所以三条要钉住：
 *   ① 结果三态分得开（成功 / 失败 / 用户取消）——把取消记成失败会让"异常率"这种聚合失真；
 *   ② `detail` 里**不放工具入参**（入参常夹带路径、URL、用户内容，而审计是长期留存的）；
 *   ③ 没注入 sink 时是 no-op，写失败只留痕不抛出（审计不该拖垮执行）。
 */

const BASE = {
  status: "completed" as const,
  taskId: "session-1",
  toolCallId: "call-1",
  toolName: "Bash",
};

test("结果映射：成功 / 失败 / 取消三态各归各位", () => {
  assert.equal(outcomeForToolStatus("completed"), AuditOutcome.Succeeded);
  assert.equal(outcomeForToolStatus("error"), AuditOutcome.Failed);
  assert.equal(outcomeForToolStatus("cancelled"), AuditOutcome.Cancelled);
});

test("事件形状：类别是 destructive_tool，目标是会话，detail 只有工具名与调用 id", () => {
  const event = buildDestructiveToolAuditEvent({ ...BASE, sideEffectScope: "system" });

  assert.equal(event.class, AuditEventClass.DestructiveTool);
  assert.equal(event.target, "session-1");
  assert.equal(event.outcome, AuditOutcome.Succeeded);
  assert.deepEqual(event.detail, {
    sideEffectScope: "system",
    toolCallId: "call-1",
    toolName: "Bash",
  });
});

test("detail 里没有入参：命令、路径、URL 都不进审计文件", () => {
  const event = buildDestructiveToolAuditEvent({
    ...BASE,
    sideEffectScope: "workspace",
    // 调用方可能想塞更多；类型上只接受列出的字段，这里断言实际写出的是白名单。
    ...({ input: { command: "rm -rf /" }, path: "/secret" } as object),
  } as never);

  const serialized = JSON.stringify(event.detail);
  assert.equal(serialized.includes("rm -rf"), false);
  assert.equal(serialized.includes("/secret"), false);
  assert.deepEqual(Object.keys(event.detail ?? {}).sort(), [
    "sideEffectScope",
    "toolCallId",
    "toolName",
  ]);
});

test("runId 映射到 traceId；缺省则不写（不造一个假的身份）", () => {
  assert.equal(buildDestructiveToolAuditEvent({ ...BASE, runId: "run-1" }).traceId, "run-1");
  assert.equal(buildDestructiveToolAuditEvent(BASE).traceId, undefined);
});

test("没有 sink 时是 no-op；写失败只留痕不抛出", async () => {
  let failures = 0;
  await recordDestructiveToolAudit(undefined, BASE, () => {
    failures += 1;
  });
  assert.equal(failures, 0, "没有 sink 不该算失败");

  await recordDestructiveToolAudit(
    async () => {
      throw new Error("disk full");
    },
    BASE,
    () => {
      failures += 1;
    },
  );
  assert.equal(failures, 1, "写失败要走 onFailure，而不是把异常抛给调用方");
});

test("有 sink 时写一条，且事件可被审计日志的形状校验接受", async () => {
  const written: unknown[] = [];
  await recordDestructiveToolAudit(async (event) => {
    written.push(event);
  }, BASE);

  assert.equal(written.length, 1);
  const event = written[0] as { class: string; outcome: string };
  assert.equal(event.class, "destructive_tool");
  assert.equal(event.outcome, "succeeded");
});
