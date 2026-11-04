import assert from "node:assert/strict";
import test from "node:test";
import {
  HIT_TEST_INTERVAL_MS,
  PET_FALLBACK_HIT_RECT,
  cursorToSourcePoint,
  resolveFrameIndex,
  resolveHitRect,
  shouldIgnoreMouse,
  type HitRect,
} from "../src/main/desktopPet/desktopPetHitTest.js";
import {
  PET_VISIBLE_ENVELOPE,
  clampWindowPosition,
  expandHitRect,
  resolvePetLayout,
  resolveRowWindowShape,
  resolveWindowShape,
  unionRowHitRect,
  type RowHitboxTable,
} from "../src/main/desktopPet/desktopPetGeometry.js";

test("裸机热区判定与常量", () => {
  // 轮询必须控制在一帧（≈16ms）以内：50ms 时鼠标刚落上宠物就右键会被穿透到桌面。
  assert.equal(HIT_TEST_INTERVAL_MS, 16);
  assert.ok(HIT_TEST_INTERVAL_MS <= 20);
});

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
    { petScale: 1, padding: 40, cellOffsetX: 0 },
  );
  assert.ok(Math.abs(point.x - 60) < 1e-9);
  assert.ok(Math.abs(point.y - 60) < 1e-9);
});

test("光标换算扣除单元格水平偏移", () => {
  const point = cursorToSourcePoint(
    { x: 1100, y: 800 },
    { x: 1000, y: 700 },
    { petScale: 1, padding: 40, cellOffsetX: 20 },
  );
  assert.equal(point.x, 40);
  assert.equal(point.y, 60);
});

test("缩放与单元格偏移同时参与换算", () => {
  // x = (1100 - 1000 - 20 - 10) / 2 = 35；y = (800 - 700 - 20) / 2 = 40。
  const point = cursorToSourcePoint(
    { x: 1100, y: 800 },
    { x: 1000, y: 700 },
    { petScale: 2, padding: 20, cellOffsetX: 10 },
  );
  assert.equal(point.x, 35);
  assert.equal(point.y, 40);
});

test("兜底包络覆盖宠物可见范围", () => {
  assert.deepEqual(PET_FALLBACK_HIT_RECT, [16, 8, 176, 194]);
});

test("命中矩形在越界时回退", () => {
  assert.deepEqual(resolveHitRect([[10, 20, 100, 200]], 3, PET_FALLBACK_HIT_RECT), [10, 20, 100, 200]);
  assert.deepEqual(resolveHitRect([], 0, PET_FALLBACK_HIT_RECT), [16, 8, 176, 194]);
  assert.deepEqual(resolveHitRect([[10, 20, 100, 200]], 5, PET_FALLBACK_HIT_RECT), [10, 20, 100, 200]);
});

const winBounds = { x: 100, y: 100, width: 200, height: 200 };
const layout = { petScale: 1, padding: 0, cellOffsetX: 0 };
const hitRect: [number, number, number, number] = [10, 10, 100, 100];
const baseMouseParams = {
  winBounds,
  layout,
  hitRect,
  dragging: false,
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

test("单元格水平偏移参与热区判定", () => {
  const offsetLayout = { petScale: 1, padding: 0, cellOffsetX: 20 };
  // 光标 (130,110) 扣除 20px 居中偏移后源 x = 10，命中热区。
  assert.equal(
    shouldIgnoreMouse({ ...baseMouseParams, layout: offsetLayout, cursor: { x: 130, y: 110 } }),
    false,
  );
  // 光标 (110,110) 扣除后源 x = -10，落在热区外。
  assert.equal(
    shouldIgnoreMouse({ ...baseMouseParams, layout: offsetLayout, cursor: { x: 110, y: 110 } }),
    true,
  );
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

test("缩放重排后同一屏幕坐标仍落在热区内（232→309）", () => {
  // 实机参数：2560×1440 工作区 1392，默认倍率窗口 232，4/3 倍率窗口 309。
  const before = resolvePetLayout(1392, 1);
  const after = resolvePetLayout(1392, 4 / 3);
  assert.equal(before.windowSize, 232);
  assert.equal(after.windowSize, 309);
  assert.equal(after.petSize, 193);
  assert.equal(after.cellWidth, 178);
  assert.equal(after.padding, 58);
  assert.equal(after.cellOffsetX, 8);

  // 重排后窗口原点不变（钳制结果与原位置一致），热区换算必须使用新布局。
  const workArea = { x: 0, y: 0, width: 2560, height: 1392 };
  const winBounds = { x: 1705, y: 910, width: after.windowSize, height: after.windowSize };
  assert.deepEqual(
    clampWindowPosition(winBounds, workArea, after, PET_VISIBLE_ENVELOPE),
    { x: 1705, y: 910 },
  );

  // idle 首帧热区 [35,25,157,189] 外扩 6px 后为 [29,19,163,195]。
  const hitRect: HitRect = [29, 19, 163, 195];
  const cursor = { x: 1860, y: 1075 };
  const source = cursorToSourcePoint(cursor, winBounds, after);
  assert.ok(source.x >= 29 && source.x < 163, `源 x=${source.x}`);
  assert.ok(source.y >= 19 && source.y < 195, `源 y=${source.y}`);
  assert.equal(
    shouldIgnoreMouse({ cursor, winBounds, layout: after, hitRect, dragging: false }),
    false,
  );

  // 窗口形状与热区判定必须同源：setShape 的矩形要覆盖同一屏幕点，
  // 否则系统层会在进入 JS 之前就把点击裁成穿透。
  const shape = resolveWindowShape(after, PET_VISIBLE_ENVELOPE)[0];
  assert.ok(shape);
  const relX = cursor.x - winBounds.x;
  const relY = cursor.y - winBounds.y;
  assert.ok(relX >= shape.x && relX < shape.x + shape.width);
  assert.ok(relY >= shape.y && relY < shape.y + shape.height);
});

// ---- 按行裁剪窗口形状 ----

const shapeTable: RowHitboxTable = {
  cellWidth: 192,
  cellHeight: 208,
  cells: {
    "0-0": [35, 25, 157, 189],
    "0-1": [39, 25, 152, 189],
    "0-2": [30, 25, 160, 189],
    "4-0": [38, 33, 154, 189],
  },
};

test("热区外扩并钳制在单元格范围内", () => {
  assert.deepEqual(expandHitRect([35, 25, 157, 189], 192, 208, 6), [29, 19, 163, 195]);
  // 贴边热区外扩后不得越过单元格边界。
  assert.deepEqual(expandHitRect([2, 3, 190, 205], 192, 208, 6), [0, 0, 192, 208]);
});

test("同一行所有帧热区取并集，外扩后再合并", () => {
  // 行 0 三帧并集 [30,25,160,189]；外扩 6px 后 [24,19,166,195]。
  assert.deepEqual(unionRowHitRect(shapeTable, 0, 6), [24, 19, 166, 195]);
  // 行 4 只有一帧；外扩后不越界。
  assert.deepEqual(unionRowHitRect(shapeTable, 4, 6), [32, 27, 160, 195]);
  // 该行无数据 / 行号非法 → null，由调用方回退静态包络。
  assert.equal(unionRowHitRect(shapeTable, 9, 6), null);
  assert.equal(unionRowHitRect(shapeTable, -1, 6), null);
  assert.equal(unionRowHitRect(shapeTable, 1.5, 6), null);
});

test("按行裁剪区域严格覆盖外扩后的可点击区域", () => {
  // 多个缩放档位验证取整方向：floor/ceil 不能让形状比可点击区域更小。
  for (const factor of [2 / 3, 1, 4 / 3]) {
    const layout = resolvePetLayout(1392, factor);
    const union = unionRowHitRect(shapeTable, 0, 6);
    assert.ok(union);
    const [shape] = resolveRowWindowShape(shapeTable, 0, layout, 6);
    assert.ok(shape);
    const left = layout.padding + layout.cellOffsetX + union[0] * layout.petScale;
    const top = layout.padding + union[1] * layout.petScale;
    const right = layout.padding + layout.cellOffsetX + union[2] * layout.petScale;
    const bottom = layout.padding + union[3] * layout.petScale;
    // 形状包含可点击区域（含边界），不出现「点得到却被系统裁掉」的窄带。
    assert.ok(shape.x <= left, `缩放 ${factor} 左侧 ${shape.x} > ${left}`);
    assert.ok(shape.y <= top, `缩放 ${factor} 顶部 ${shape.y} > ${top}`);
    assert.ok(shape.x + shape.width >= right, `缩放 ${factor} 右侧被裁`);
    assert.ok(shape.y + shape.height >= bottom, `缩放 ${factor} 底部被裁`);
    // 也不应无意义放大：最多比可点击区域大 2px（floor/ceil 各 0.5px 取整余量）。
    assert.ok(shape.x + shape.width - right <= 2);
    assert.ok(shape.y + shape.height - bottom <= 2);
  }
});

test("热区表缺失或该行无数据时回退静态包络", () => {
  const layout = resolvePetLayout(1080);
  assert.deepEqual(resolveRowWindowShape(null, 0, layout, 6), resolveWindowShape(layout));
  assert.deepEqual(
    resolveRowWindowShape(shapeTable, 9, layout, 6),
    resolveWindowShape(layout),
  );
});

test("按行裁剪与静态包络可区分：sleeping / review 等行包络不同", () => {
  const layout = resolvePetLayout(1040);
  // 行 4（jumping 类高包络）的裁剪区域不应等于静态包络。
  const rowShape = resolveRowWindowShape(shapeTable, 4, layout, 6)[0];
  const staticShape = resolveWindowShape(layout)[0];
  assert.ok(rowShape && staticShape);
  assert.notDeepEqual(rowShape, staticShape);
});
