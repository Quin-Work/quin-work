import assert from "node:assert/strict";
import test from "node:test";
import {
  PET_DND_DURATION_MS,
  isPetDndActive,
  togglePetDnd,
} from "../src/main/desktopPet/desktopPetDnd.js";

test("未开启勿扰时 isPetDndActive 为 false", () => {
  assert.equal(isPetDndActive(0, 1_000), false);
});

test("切换勿扰：从当前时间顺延一小时", () => {
  const now = 10_000;
  const until = togglePetDnd(0, now);
  assert.equal(until, now + PET_DND_DURATION_MS);
  assert.equal(isPetDndActive(until, now), true);
});

test("勿扰生效期间再次切换提前结束", () => {
  const now = 10_000;
  const until = togglePetDnd(0, now);
  assert.equal(togglePetDnd(until, now + 1_000), 0);
});

test("勿扰到期后自动失效，再次切换重新开始一小时", () => {
  const startedAt = 10_000;
  const until = togglePetDnd(0, startedAt);
  // 恰好到期：边界按「不再生效」处理。
  assert.equal(isPetDndActive(until, until), false);
  const restarted = togglePetDnd(until, until + 1);
  assert.equal(restarted, until + 1 + PET_DND_DURATION_MS);
});
