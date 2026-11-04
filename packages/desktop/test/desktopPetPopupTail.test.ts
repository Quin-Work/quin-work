import assert from "node:assert/strict";
import test from "node:test";
import {
  NO_POPUP_TAIL,
  POPUP_TAIL_MIN_INSET,
  isSamePopupTail,
  resolvePopupTailPlacement,
} from "../src/main/desktopPet/desktopPetPopupTail.js";

const gap = 8;
const shadow = 8;

test("气泡在宠物右侧时尾巴朝左（side=left）", () => {
  const tail = resolvePopupTailPlacement(
    { x: 100, y: 100, width: 50, height: 100 },
    { x: 158, y: 65, width: 324, height: 169 },
    gap,
    shadow,
  );
  assert.equal(tail.side, "left");
  // 宠物可见区域中心 150，气泡顶部 65 → 偏移 85。
  assert.equal(tail.offset, 85);
});

test("气泡在宠物左侧时尾巴朝右（side=right）", () => {
  const tail = resolvePopupTailPlacement(
    { x: 1700, y: 100, width: 50, height: 100 },
    { x: 1368, y: 65, width: 324, height: 169 },
    gap,
    shadow,
  );
  assert.equal(tail.side, "right");
  assert.equal(tail.offset, 85);
});

test("因空间不足被钳到工作区边缘时不显示尾巴", () => {
  const tail = resolvePopupTailPlacement(
    { x: 20, y: 100, width: 1900, height: 100 },
    { x: 1596, y: 65, width: 324, height: 169 },
    gap,
    shadow,
  );
  assert.deepEqual(tail, NO_POPUP_TAIL);
});

test("尾巴纵向偏移对齐宠物中心，并钳制在卡片上下 16px 内", () => {
  // 宠物中心远高于气泡顶部：钳到最小偏移 = 阴影槽 8 + 留白 16。
  const top = resolvePopupTailPlacement(
    { x: 100, y: 0, width: 50, height: 20 },
    { x: 158, y: 300, width: 324, height: 169 },
    gap,
    shadow,
  );
  assert.equal(top.offset, shadow + POPUP_TAIL_MIN_INSET);

  // 宠物中心远低于气泡底部：钳到最大偏移 = 高度 - 阴影槽 - 留白。
  const bottom = resolvePopupTailPlacement(
    { x: 100, y: 1000, width: 50, height: 20 },
    { x: 158, y: 0, width: 324, height: 169 },
    gap,
    shadow,
  );
  assert.equal(bottom.offset, 169 - shadow - POPUP_TAIL_MIN_INSET);
});

test("卡片过矮导致钳制区间退化时取窗口高度中点", () => {
  const tail = resolvePopupTailPlacement(
    { x: 100, y: 0, width: 50, height: 20 },
    { x: 158, y: 300, width: 324, height: 30 },
    gap,
    shadow,
  );
  assert.equal(tail.side, "left");
  assert.equal(tail.offset, 15);
});

test("恰好贴合边界仍判定为右侧展示", () => {
  const tail = resolvePopupTailPlacement(
    { x: 100, y: 100, width: 50, height: 100 },
    { x: 158, y: 100, width: 324, height: 100 },
    gap,
    shadow,
  );
  assert.equal(tail.side, "left");
});

test("尾巴几何等价比较用于抑制重复广播", () => {
  assert.equal(isSamePopupTail(undefined, NO_POPUP_TAIL), true);
  assert.equal(isSamePopupTail({ side: "left", offset: 40 }, { side: "left", offset: 40 }), true);
  assert.equal(isSamePopupTail({ side: "left", offset: 40 }, { side: "left", offset: 41 }), false);
  assert.equal(isSamePopupTail({ side: "left", offset: 40 }, { side: "right", offset: 40 }), false);
});
