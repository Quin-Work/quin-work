import assert from "node:assert/strict";
import test from "node:test";
import { quinAssistantMessageInfoSchema, quinMessagePartSchema } from "@quin/shared";

/**
 * 成本字段的"未知"语义（PRD-Quin-Work.md FR-10 / FR-10.12）。
 *
 * 这一层钉住的是一个**容易复发**的错误：用 `cost: 0` 表达"还没算过"。
 * 0 是"这次调用免费"这个结论，缺省才是"我们没算过"这个事实；两者一旦混在一起，
 * 导出、聚合与第三方客户端会把未计算读成免费——不报错，只让账少一块。
 *
 * 三条都要成立：**缺席合法**、**显式 0 合法**、**负数仍然非法**。
 */

const TOKENS = {
  cache: { read: 0, write: 0 },
  input: 10,
  output: 5,
  reasoning: 0,
};

const message = (cost: number | undefined) =>
  quinAssistantMessageInfoSchema.safeParse({
    agent: "quin-agent",
    ...(cost === undefined ? {} : { cost }),
    messageId: "msg-1",
    parentMessageId: "msg-0",
    path: { cwd: "/workspace", root: "/workspace" },
    role: "assistant",
    sessionId: "session-1",
    time: { created: 1_700_000_000_000 },
    tokens: TOKENS,
  });

const stepFinish = (cost: number | undefined) =>
  quinMessagePartSchema.safeParse({
    messageId: "msg-1",
    ...(cost === undefined ? {} : { cost }),
    partId: "part-1",
    reason: "stop",
    sessionId: "session-1",
    tokens: TOKENS,
    type: "step-finish",
  });

test("消息缺省 cost：合法，表示未计算（而不是被拒绝、也不是当成 0）", () => {
  const parsed = message(undefined);
  assert.equal(parsed.success, true, parsed.success ? "" : JSON.stringify(parsed.error.issues));
  assert.equal(
    parsed.success ? Object.hasOwn(parsed.data, "cost") : true,
    false,
    "未计算就不该出现 cost 字段",
  );
});

test("消息 cost: 0：合法，表示真的免费（免费额度、本地模型）", () => {
  const parsed = message(0);
  assert.equal(parsed.success, true, parsed.success ? "" : JSON.stringify(parsed.error.issues));
  assert.equal(parsed.success ? parsed.data.cost : undefined, 0);
});

test("消息 cost 为负：仍然非法（未知不用负数表达）", () => {
  assert.equal(message(-1).success, false);
});

test("step-finish 缺省 cost：合法；显式 0 也合法；负值非法", () => {
  const missing = stepFinish(undefined);
  assert.equal(missing.success, true, missing.success ? "" : JSON.stringify(missing.error.issues));
  assert.equal(stepFinish(0).success, true);
  assert.equal(stepFinish(-0.01).success, false);
});
