import assert from "node:assert/strict";
import test from "node:test";
import {
  COMPARE_ZOOM_DEFAULT,
  COMPARE_ZOOM_MAX,
  COMPARE_ZOOM_MIN,
  SIDE_BY_SIDE_GAP,
  SIDE_BY_SIDE_MAX,
  SIDE_BY_SIDE_MAX_HEIGHT,
  clampCompareZoom,
  sideBySidePlacements,
  type SideBySideItem,
} from "../src/board/boardSideBySide.js";

/**
 * 并排对比（FR-20.23）的用例：统一高度、等比宽度、按当前左右顺序排开、对齐顶边，
 * 以及"1 件 / 5 件都不排"这条边界。
 */

function item(id: string, x: number, y: number, w: number, h: number): SideBySideItem {
  return { bounds: { h, w, x, y }, id };
}

test("统一到最小高度：按比例缩宽、对齐顶边、等距排开", () => {
  const placements = sideBySidePlacements([
    item("a", 0, 0, 400, 300),
    item("b", 500, 40, 200, 150),
  ]);
  assert.notEqual(placements, null);
  assert.deepEqual(placements, [
    { h: 150, id: "a", w: 200, x: 0, y: 0 },
    { h: 150, id: "b", w: 200, x: 200 + SIDE_BY_SIDE_GAP, y: 0 },
  ]);
});

test("顺序按当前位置（左→右），与传入顺序无关", () => {
  const placements = sideBySidePlacements([
    item("right", 800, 0, 100, 100),
    item("left", 0, 0, 100, 100),
  ]);
  assert.deepEqual(
    placements?.map((placement) => placement.id),
    ["left", "right"],
  );
});

test("行高封顶：都不高于上限时按最小高度，超过上限按上限", () => {
  const small = sideBySidePlacements([item("a", 0, 0, 100, 100), item("b", 0, 0, 100, 80)]);
  assert.equal(small?.[0]?.h, 80);
  const tall = sideBySidePlacements([item("a", 0, 0, 1000, 900), item("b", 0, 0, 1000, 800)]);
  assert.equal(tall?.[0]?.h, SIDE_BY_SIDE_MAX_HEIGHT);
  assert.equal(tall?.[0]?.w, Math.round(1000 * (SIDE_BY_SIDE_MAX_HEIGHT / 900)));
});

test("只收 2–4 件：1 件与 5 件都返回 null（调用方保持原样）", () => {
  assert.equal(sideBySidePlacements([item("only", 0, 0, 10, 10)]), null);
  const five = Array.from({ length: SIDE_BY_SIDE_MAX + 1 }, (_, index) =>
    item(`c${index}`, index * 100, 0, 10, 10),
  );
  assert.equal(sideBySidePlacements(five), null);
  assert.notEqual(sideBySidePlacements(five.slice(0, SIDE_BY_SIDE_MAX)), null);
});

test("退化的尺寸不排（高度为 0 时返回 null）", () => {
  assert.equal(sideBySidePlacements([item("a", 0, 0, 100, 0), item("b", 0, 0, 100, 0)]), null);
});

test("对比视图缩放：夹在 0.25–4 之间，非有限值回默认", () => {
  assert.equal(clampCompareZoom(COMPARE_ZOOM_DEFAULT), 1);
  assert.equal(clampCompareZoom(0.05), COMPARE_ZOOM_MIN);
  assert.equal(clampCompareZoom(99), COMPARE_ZOOM_MAX);
  assert.equal(clampCompareZoom(Number.NaN), COMPARE_ZOOM_DEFAULT);
  assert.equal(clampCompareZoom(1.25), 1.25);
});
