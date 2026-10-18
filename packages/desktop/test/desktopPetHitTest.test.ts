import assert from "node:assert/strict";
import test from "node:test";
import {
  cursorToSourcePoint,
  resolveFrameIndex,
  resolveHitRect,
  shouldIgnoreMouse,
} from "../src/main/desktopPet/desktopPetHitTest.js";

test("循环动画取模，非循环封顶", () => {
  assert.equal(resolveFrameIndex(1000, 48, true), 24);
  assert.equal(resolveFrameIndex(1000, 48, false), 24);
  assert.equal(resolveFrameIndex(5000, 48, true), 120 % 48);
  assert.equal(resolveFrameIndex(5000, 48, false), 47);
  assert.equal(resolveFrameIndex(-10, 48, false), 0);
  assert.equal(resolveFrameIndex(0, 0, true), 0);
  assert.equal(resolveFrameIndex(0, 0, false), 0);
  assert.equal(resolveFrameIndex(-10, 48, true), 0);
});

test("屏幕坐标扣除透明边距后换算为源像素", () => {
  const point = cursorToSourcePoint(
    { x: 1100, y: 800 },
    { x: 1000, y: 700 },
    { petScale: 1, padding: 40 },
  );
  assert.ok(Math.abs(point.x - 60) < 1e-9);
  assert.ok(Math.abs(point.y - 60) < 1e-9);
});

test("celebrate 视觉下移按 petScale 换算回源坐标", () => {
  // 偏移是 14 个源像素，屏幕上是 14 * 2 = 28px，因此源 y = (140 - 0 - 10 - 28) / 2 = 51。
  const point = cursorToSourcePoint(
    { x: 100, y: 140 },
    { x: 0, y: 0 },
    { petScale: 2, padding: 10 },
    14,
  );
  assert.ok(Math.abs(point.x - 45) < 1e-9);
  assert.ok(Math.abs(point.y - 51) < 1e-9);
});

test("命中矩形在越界时回退", () => {
  assert.deepEqual(resolveHitRect([[10, 20, 100, 200]], 3, [24, 20, 224, 236]), [10, 20, 100, 200]);
  assert.deepEqual(resolveHitRect([], 0, [24, 20, 224, 236]), [24, 20, 224, 236]);
  assert.deepEqual(resolveHitRect([[10, 20, 100, 200]], 5, [24, 20, 224, 236]), [10, 20, 100, 200]);
});

const winBounds = { x: 100, y: 100, width: 200, height: 200 };
const layout = { petScale: 1, padding: 0 };
const hitRect: [number, number, number, number] = [10, 10, 100, 100];
const baseMouseParams = {
  winBounds,
  layout,
  hitRect,
  animation: "idle-standing",
  dragging: false,
  stale: false,
};

test("光标落在热区内时不穿透", () => {
  assert.equal(
    shouldIgnoreMouse({ ...baseMouseParams, cursor: { x: 150, y: 150 } }),
    false,
  );
});

test("光标在窗口内但热区外时穿透", () => {
  assert.equal(
    shouldIgnoreMouse({ ...baseMouseParams, cursor: { x: 250, y: 150 } }),
    true,
  );
});

test("拖拽中即使光标在窗口外也不穿透", () => {
  assert.equal(
    shouldIgnoreMouse({
      ...baseMouseParams,
      cursor: { x: 0, y: 0 },
      dragging: true,
    }),
    false,
  );
});

test("帧数据过期时回退静态包络判定", () => {
  const cursor = { x: 110, y: 110 };
  assert.equal(shouldIgnoreMouse({ ...baseMouseParams, cursor }), false);
  assert.equal(shouldIgnoreMouse({ ...baseMouseParams, cursor, stale: true }), true);
});

test("celebrate 动画按视觉下移换算源坐标", () => {
  const params = {
    ...baseMouseParams,
    hitRect: [0, 5, 100, 100] as [number, number, number, number],
    cursor: { x: 110, y: 110 },
  };
  // 源坐标 (10, 10) 命中；celebrate 下移 14 源像素后 y = -4，落在热区外。
  assert.equal(shouldIgnoreMouse(params), false);
  assert.equal(shouldIgnoreMouse({ ...params, animation: "celebrate" }), true);
});

test("光标完全离开窗口时穿透", () => {
  assert.equal(
    shouldIgnoreMouse({ ...baseMouseParams, cursor: { x: 99, y: 150 } }),
    true,
  );
  assert.equal(
    shouldIgnoreMouse({ ...baseMouseParams, cursor: { x: 300, y: 150 } }),
    true,
  );
});
