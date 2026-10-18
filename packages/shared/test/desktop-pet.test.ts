import assert from "node:assert/strict";
import test from "node:test";
import {
  PET_TASK_ID_MAX_CHARS,
  PET_TASK_TITLE_MAX_CHARS,
  sanitizePetTask,
} from "../src/desktop-pet.js";

test("合法任务保留字段", () => {
  const task = sanitizePetTask({
    threadId: "session-1",
    title: "修复登录",
    status: "running",
    attentionCount: 2,
  });
  assert.deepEqual(task, {
    threadId: "session-1",
    title: "修复登录",
    status: "running",
    attentionCount: 2,
  });
});

test("超长 threadId/title 被截断而不是整条拒绝", () => {
  const task = sanitizePetTask({
    threadId: "x".repeat(PET_TASK_ID_MAX_CHARS + 10),
    title: "y".repeat(PET_TASK_TITLE_MAX_CHARS + 10),
    status: "completed",
  });
  assert.equal(task?.threadId.length, PET_TASK_ID_MAX_CHARS);
  assert.equal(task?.title.length, PET_TASK_TITLE_MAX_CHARS);
});

test("非法 status 返回 null", () => {
  assert.equal(sanitizePetTask({ threadId: "a", title: "b", status: "paused" }), null);
});

test("interaction 只接受 permission/userInput", () => {
  const task = sanitizePetTask({
    threadId: "a",
    title: "b",
    status: "attention",
    interaction: { kind: "permission", interactionId: "i1", summary: "确认", freeText: false, options: [] },
  });
  assert.equal(task?.interaction?.kind, "permission");
  assert.equal(
    sanitizePetTask({
      threadId: "a",
      title: "b",
      status: "attention",
      interaction: { kind: "unknown" },
    }),
    null,
  );
});
