import assert from "node:assert/strict";
import test from "node:test";
import {
  POPUP_FOLLOW_INTERVAL_MS,
  shouldFollowPopup,
} from "../src/main/desktopPet/desktopPetPopupFollow.js";

test("第一次拖拽 move 立即跟随（基线为 0）", () => {
  assert.equal(POPUP_FOLLOW_INTERVAL_MS, 40);
  assert.equal(shouldFollowPopup(1_000_000, 0), true);
});

test("节流窗口内拒绝重复定位，到达间隔后放行", () => {
  const start = 1_000_000;
  assert.equal(shouldFollowPopup(start, start), false);
  assert.equal(shouldFollowPopup(start + 39, start), false);
  assert.equal(shouldFollowPopup(start + 40, start), true);
  assert.equal(shouldFollowPopup(start + 120, start), true);
});

test("时钟回拨时放行一次并允许调用方重置基线", () => {
  assert.equal(shouldFollowPopup(1_000, 5_000), true);
});

test("可自定义节流窗口", () => {
  assert.equal(shouldFollowPopup(1_030, 1_000, 50), false);
  assert.equal(shouldFollowPopup(1_050, 1_000, 50), true);
});
