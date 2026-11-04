import assert from "node:assert/strict";
import test from "node:test";
import {
  PET_VISIBLE_ENVELOPE,
  resolveEnvelopeOffsets,
  resolvePetLayout,
} from "../src/main/desktopPet/desktopPetGeometry.js";
import {
  PET_WALK_FRAME_MS,
  PET_WALK_SPEED_CELL_RATIO,
  computeWalkStep,
  resolveWalkSpeed,
  resolveWalkStepPx,
} from "../src/main/desktopPet/desktopPetWalk.js";

const workArea = { x: 0, y: 0, width: 1920, height: 1040 };
const layout = resolvePetLayout(1040);
// 窗口 x 的合法区间：可见包络左右偏移决定，与 clampWindowPosition 同一语义。
const offsets = resolveEnvelopeOffsets(layout, PET_VISIBLE_ENVELOPE);
const minX = workArea.x - offsets.left;
const maxX = workArea.x + workArea.width - offsets.right;
const boundsAt = (x: number) => ({ x, y: 100, width: layout.windowSize, height: layout.windowSize });

test("速度按 cellWidth × 0.9 自适应，33ms 一拍换算成每帧位移", () => {
  assert.equal(layout.cellWidth, 100);
  assert.equal(PET_WALK_SPEED_CELL_RATIO, 0.9);
  assert.equal(PET_WALK_FRAME_MS, 33);
  assert.equal(resolveWalkSpeed(layout), 90);
  assert.ok(Math.abs(resolveWalkStepPx(layout) - 2.97) < 1e-9);
});

test("向右步进：位置按步长增加，未触边时方向不变", () => {
  const result = computeWalkStep({
    bounds: boundsAt(100),
    workArea,
    layout,
    direction: "right",
    stepPx: 3,
  });
  assert.deepEqual(result, {
    x: 103,
    direction: "right",
    hitBoundary: false,
    blocked: false,
  });
});

test("向左步进：位置按步长减少，未触边时方向不变", () => {
  const result = computeWalkStep({
    bounds: boundsAt(100),
    workArea,
    layout,
    direction: "left",
    stepPx: 3,
  });
  assert.equal(result.x, 97);
  assert.equal(result.direction, "left");
  assert.equal(result.hitBoundary, false);
});

test("贴右缘向右走：钉在边界并反向", () => {
  const result = computeWalkStep({
    bounds: boundsAt(maxX - 1),
    workArea,
    layout,
    direction: "right",
    stepPx: 5,
  });
  assert.equal(result.x, maxX);
  assert.equal(result.direction, "left");
  assert.equal(result.hitBoundary, true);
  // 触边位置仍然保证可见包络贴住工作区右缘。
  assert.equal(Math.round(result.x) + offsets.right, workArea.x + workArea.width);
});

test("贴左缘向左走：返回反向与修正后的位置", () => {
  const result = computeWalkStep({
    bounds: boundsAt(minX),
    workArea,
    layout,
    direction: "left",
    stepPx: 3,
  });
  assert.equal(result.x, minX);
  assert.equal(result.direction, "right");
  assert.equal(result.hitBoundary, true);
});

test("工作区比可见包络还窄：保持静止，不移动也不转向", () => {
  const narrow = { x: 0, y: 0, width: offsets.right - offsets.left, height: 1040 };
  const result = computeWalkStep({
    bounds: boundsAt(10),
    workArea: narrow,
    layout,
    direction: "right",
    stepPx: 3,
  });
  assert.equal(result.blocked, true);
  assert.equal(result.x, 10);
  assert.equal(result.direction, "right");
  assert.equal(result.hitBoundary, false);
});

test("起点越界时先收进合法区间，避免一帧跳跃", () => {
  const result = computeWalkStep({
    bounds: boundsAt(maxX + 500),
    workArea,
    layout,
    direction: "left",
    stepPx: 3,
  });
  assert.equal(result.x, maxX - 3);
  assert.equal(result.direction, "left");
});
