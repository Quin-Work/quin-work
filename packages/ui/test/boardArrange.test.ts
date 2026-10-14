import assert from "node:assert/strict";
import test from "node:test";
import {
  ALIGN_MIN_ITEMS,
  DISTRIBUTE_MIN_ITEMS,
  TIDY_GAP,
  alignMoves,
  distributeMoves,
  tidyMoves,
  type BoardArrangeItem,
} from "../src/board/boardArrange.js";

/**
 * 画板排布（对齐 / 分布 / 整理）的用例。
 *
 * 语义与旧画布相同（基准取选区包围盒、外侧两项不动、按间隙平分、整理按阅读顺序），
 * 但输出是"每项移多少"，所以这里断言的是位移——位移为 0 也照样返回一项，
 * 调用方靠它知道"这一项在集合里、只是不用动"。
 */

function item(id: string, x: number, y: number, w: number, h: number): BoardArrangeItem {
  return { bounds: { h, w, x, y }, id, x, y };
}

test("对齐：少于两项什么都不做", () => {
  assert.deepEqual(alignMoves([item("a", 0, 0, 10, 10)], "left"), []);
  assert.equal(ALIGN_MIN_ITEMS, 2);
});

test("对齐·左：两项都贴到并集包围盒的左边界", () => {
  const items = [item("a", 0, 0, 100, 50), item("b", 40, 80, 60, 30)];
  assert.deepEqual(alignMoves(items, "left"), [
    { dx: 0, dy: 0, id: "a" },
    { dx: -40, dy: 0, id: "b" },
  ]);
});

test("对齐·右 / 水平居中：按并集宽高算位移", () => {
  const items = [item("a", 0, 0, 100, 50), item("b", 40, 80, 60, 30)];
  // 并集宽 = 100（b 的右边界 100），高 = 110。
  assert.deepEqual(alignMoves(items, "right"), [
    { dx: 0, dy: 0, id: "a" },
    { dx: 0, dy: 0, id: "b" },
  ]);
  assert.deepEqual(alignMoves(items, "center-x"), [
    { dx: 0, dy: 0, id: "a" },
    { dx: -20, dy: 0, id: "b" },
  ]);
});

test("对齐·上 / 垂直居中 / 下：只动 y", () => {
  const items = [item("a", 0, 0, 100, 50), item("b", 40, 80, 60, 30)];
  assert.deepEqual(alignMoves(items, "top"), [
    { dx: 0, dy: 0, id: "a" },
    { dx: 0, dy: -80, id: "b" },
  ]);
  assert.deepEqual(alignMoves(items, "center-y"), [
    { dx: 0, dy: 30, id: "a" },
    { dx: 0, dy: -40, id: "b" },
  ]);
  assert.deepEqual(alignMoves(items, "bottom"), [
    { dx: 0, dy: 60, id: "a" },
    { dx: 0, dy: 0, id: "b" },
  ]);
});

test("分布·横向：外侧不动，中间按间隙平分（宽度不一也按间隙）", () => {
  const items = [item("a", 0, 0, 100, 20), item("b", 200, 0, 50, 20), item("c", 300, 0, 100, 20)];
  // 并集 0..400，占用 250，间隙 = (400-250)/2 = 75 ⇒ a 不动、b 到 175、c 到 300。
  assert.deepEqual(distributeMoves(items, "x"), [
    { dx: 0, dy: 0, id: "a" },
    { dx: -25, dy: 0, id: "b" },
    { dx: 0, dy: 0, id: "c" },
  ]);
});

test("分布·纵向：顺序按当前坐标定，与传入顺序无关", () => {
  const items = [
    item("bottom", 0, 300, 20, 100),
    item("top", 0, 0, 20, 100),
    item("mid", 0, 150, 20, 20),
  ];
  const moves = distributeMoves(items, "y");
  // 并集 0..400，占用 220，间隙 = 90 ⇒ top 留在 0、mid 到 190、bottom 留在 300。
  assert.deepEqual(moves, [
    { dx: 0, dy: 0, id: "top" },
    { dx: 0, dy: 40, id: "mid" },
    { dx: 0, dy: 0, id: "bottom" },
  ]);
});

test("分布：少于三项什么都不做（两项之间的等距是恒等式）", () => {
  assert.deepEqual(distributeMoves([item("a", 0, 0, 10, 10), item("b", 99, 0, 10, 10)], "x"), []);
  assert.equal(DISTRIBUTE_MIN_ITEMS, 3);
});

test("整理：按左→右阅读顺序铺开，锚点取包围盒左上角，超出宽度换行", () => {
  const items = [
    item("a", 0, 0, 100, 50),
    item("b", 400, 10, 100, 50),
    item("c", 800, 20, 100, 50),
  ];
  const moves = tidyMoves(items, { rowWidth: 300 });
  assert.deepEqual(moves, [
    { dx: 0, dy: 0, id: "a" },
    // 第二项：与前一项之间留一个 gap（24），并回到行顶。
    { dx: 124 - 400, dy: -10, id: "b" },
    // 第三项：一行放不下 → 换行，y 前进 行高 + gap。
    { dx: -800, dy: 50 + TIDY_GAP - 20, id: "c" },
  ]);
});

test("整理：不动尺寸，也不会把整块内容搬离原来的左上角", () => {
  const items = [item("a", 500, 600, 40, 40), item("b", 700, 600, 40, 40)];
  const moves = tidyMoves(items, { rowWidth: 1000 });
  // 锚点 = (500, 600)：a 留在原地，b 移到 a 右边 24。
  assert.deepEqual(moves, [
    { dx: 0, dy: 0, id: "a" },
    { dx: 500 + 40 + TIDY_GAP - 700, dy: 0, id: "b" },
  ]);
});
