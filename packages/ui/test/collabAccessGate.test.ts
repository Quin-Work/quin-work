import assert from "node:assert/strict";
import test from "node:test";
import { isCollabEnabledForUser } from "../src/collab/collabAccessGate.js";

/**
 * 协作准入闸门（用户裁决 2026-09-24）：**登录了账号才有协同**。
 *
 * 未登录（本地模式）时输入框与时间线都退化为纯本地——这不是"协作连不上"的降级，
 * 而是"这个部署形态下根本没有协同"的完整语义。判据是账号登录态，不是设备 id。
 */

test("登录了账号：协作开启", () => {
  assert.equal(isCollabEnabledForUser({ id: "u1" }), true);
});

test("未登录：协作关闭（本地优先的完整语义）", () => {
  assert.equal(isCollabEnabledForUser(null), false);
  assert.equal(isCollabEnabledForUser(undefined), false);
});
