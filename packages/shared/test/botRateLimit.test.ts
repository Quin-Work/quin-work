import assert from "node:assert/strict";
import test from "node:test";
import { admitBotMessage, createBotRateLimitState } from "../src/bot-rate-limit.js";

/**
 * Bot 入站消息的滑动窗口限流（FR-16.7）。
 *
 * 两条刻意的取舍：
 * - 按 (platform, senderId, chatId) 三元组限——同一用户在私聊与群聊是独立上下文；
 * - 被拒的消息**不占配额**（不记时间戳），否则拒绝本身会让窗口越来越难清空。
 */

const BASE = { platform: "telegram", senderId: "u1", chatId: "c1" };

test("窗口内前 N 条放行，第 N+1 条拒绝并给出重试时间", () => {
  const state = createBotRateLimitState();
  for (let i = 0; i < 10; i++) {
    const r = admitBotMessage(state, { ...BASE, now: 1000 + i });
    assert.equal(r.allowed, true, `第 ${i + 1} 条应放行`);
  }
  const r = admitBotMessage(state, { ...BASE, now: 2000 });
  assert.equal(r.allowed, false);
  assert.ok(r.retryAfterMs > 0);
});

test("窗口滑过之后恢复放行", () => {
  const state = createBotRateLimitState();
  for (let i = 0; i < 10; i++) {
    admitBotMessage(state, { ...BASE, now: 1000 + i });
  }
  const r = admitBotMessage(state, { ...BASE, now: 1000 + 60_000 });
  assert.equal(r.allowed, true, "过了窗口就该放行");
});

test("不同三元组互不干扰：私聊限满不影响群聊", () => {
  const state = createBotRateLimitState();
  for (let i = 0; i < 10; i++) {
    admitBotMessage(state, { ...BASE, chatId: "private", now: 1000 });
  }
  const r = admitBotMessage(state, { ...BASE, chatId: "group-a", now: 1001 });
  assert.equal(r.allowed, true, "不同 chatId 是独立窗口");
});

test("跨 chatId 独立窗口：私聊限满不影响群聊", () => {
  const state = createBotRateLimitState();
  for (let i = 0; i < 10; i++) {
    admitBotMessage(state, { ...BASE, chatId: "private", now: 1000 + i });
  }
  const r = admitBotMessage(state, { ...BASE, chatId: "group-a", now: 1001 });
  assert.equal(r.allowed, true, "不同 chatId 是独立窗口");
});
