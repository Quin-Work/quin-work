import assert from "node:assert/strict";
import test from "node:test";
import {
  BOARD_CARD_FALLBACK,
  LARGE_BOARD_CARDS,
  artifactCardBounds,
  artifactCardMarginRatio,
  cardsInViewport,
} from "../src/board/boardCulling.js";
import type { BoardRecord } from "../src/board/engine/store.js";

/**
 * 卡片视口裁剪（FR-20.36）的用例。
 *
 * 三件事：①包围盒与兜底尺寸；②视口外的卡片被裁掉、视口内与"边距内"的留着；
 * ③盘口大时边距收窄（大画布优先保流畅）。
 */

function card(id: string, x: number, y: number, w = 320, h = 240): BoardRecord {
  return { h, id, typeName: "artifact", w, x, y, z: 1 };
}

const VIEWPORT = { h: 600, w: 800, x: 0, y: 0 };

test("包围盒：坐标齐全就用记录的尺寸；缺尺寸回落到兜底值", () => {
  assert.deepEqual(artifactCardBounds(card("a", 10, 20, 100, 50)), { h: 50, w: 100, x: 10, y: 20 });
  assert.deepEqual(artifactCardBounds({ id: "b", typeName: "artifact", x: 0, y: 0, z: 1 }), {
    h: BOARD_CARD_FALLBACK.h,
    w: BOARD_CARD_FALLBACK.w,
    x: 0,
    y: 0,
  });
  assert.equal(artifactCardBounds({ id: "c", typeName: "artifact", z: 1 }), null);
});

test("裁剪：视口内的留着，远处的不挂", () => {
  const records = [card("inside", 0, 0), card("far", 9000, 9000)];
  const kept = cardsInViewport(records, VIEWPORT).map((record) => record.id);
  assert.deepEqual(kept, ["inside"]);
});

test("裁剪：边距留一屏——刚好在视野外的卡片也先挂着（平移时不该忽然出现）", () => {
  // 视口宽 800 ⇒ 边距 800：x = 1400 的卡片（宽 320）落在 [0, 1600] 内，仍然挂。
  const records = [card("next-screen", 1400, 0)];
  assert.deepEqual(
    cardsInViewport(records, VIEWPORT).map((record) => record.id),
    ["next-screen"],
  );
});

test("盘口大时边距收窄到 0.25 屏", () => {
  assert.equal(artifactCardMarginRatio(LARGE_BOARD_CARDS - 1), 1);
  assert.equal(artifactCardMarginRatio(LARGE_BOARD_CARDS), 0.25);

  const many = Array.from({ length: LARGE_BOARD_CARDS }, (_, index) => card(`c${index}`, 0, 0));
  const near = [...many, card("just-outside", 1200, 0)];
  // 0.25 × 800 = 200 ⇒ 视野右边界 800 + 200 = 1000 < 1200，被裁掉。
  assert.equal(
    cardsInViewport(near, VIEWPORT).some((record) => record.id === "just-outside"),
    false,
  );
});

test("拿不到坐标的卡片照旧保留（宁多挂一张，也别凭空少一张）", () => {
  const records = [{ id: "no-xy", typeName: "artifact", z: 1 } as BoardRecord];
  assert.deepEqual(
    cardsInViewport(records, VIEWPORT).map((record) => record.id),
    ["no-xy"],
  );
});
