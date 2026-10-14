import assert from "node:assert/strict";
import test from "node:test";
import { buildBoardSvg } from "../src/board/boardSvgExport.js";
import { setBoardTextMeasurer } from "../src/board/engine/shapes/textLayout.js";
import type { BoardShapeRecord } from "../src/board/engine/shapes/types.js";

/**
 * SVG 导出的用例（FR-20.26）。
 *
 * 这一层是**纯字符串**构造，所以能在 node 里逐条断言：手绘是压感轮廓（多边形）、几何是 polygon、
 * 带弯的连线是二次曲线、卡片是替身卡、文本经过 XML 转义、视框与比例对得上。
 */

// 文字/便签的换行要靠文本度量（node 里没有 canvas，注入确定性假度量器）。
setBoardTextMeasurer({
  font: "10px sans-serif",
  measureText: (text: string) => ({ width: text.length * 8 }),
});

function shape(record: Record<string, unknown>): BoardShapeRecord {
  return { rot: 0, x: 0, y: 0, z: 1, ...record } as unknown as BoardShapeRecord;
}

const BOUNDS = { h: 50, w: 100, x: 0, y: 0 };

test("骨架：尺寸按比例算，内容坐标由视框搬平", () => {
  const svg = buildBoardSvg({ bounds: BOUNDS, cards: [], scale: 2, shapes: [], theme: "light" });
  assert.equal(svg.includes('width="200"'), true);
  assert.equal(svg.includes('height="100"'), true);
  assert.equal(svg.includes('viewBox="0 0 200 100"'), true);
  assert.equal(svg.includes('transform="translate(0 0) scale(2)"'), true);
});

test("手绘：导出的是压感轮廓（填充多边形），不是描边折线", () => {
  const svg = buildBoardSvg({
    bounds: BOUNDS,
    cards: [],
    scale: 1,
    shapes: [
      shape({
        id: "s1",
        props: {
          color: "black",
          dash: "draw",
          pts: [0, 0, 0.5, 10, 5, 0.5, 20, 12, 0.5],
          size: "m",
        },
        type: "draw",
        typeName: "shape",
      }),
    ],
    theme: "light",
  });
  assert.equal(svg.includes("<polygon"), true);
  assert.equal(svg.includes('fill="#1d1d1d"'), true);
});

test("几何：polygon + 居中标签；文字：每行一个 tspan", () => {
  const svg = buildBoardSvg({
    bounds: BOUNDS,
    cards: [],
    scale: 1,
    shapes: [
      shape({
        id: "g1",
        props: {
          color: "black",
          dash: "solid",
          geo: "rectangle",
          h: 40,
          size: "s",
          text: "标 <签>",
          w: 60,
        },
        type: "geo",
        typeName: "shape",
      }),
      shape({
        id: "t1",
        props: { color: "blue", font: "draw", size: "m", text: "第一行\n第二行" },
        type: "text",
        typeName: "shape",
        x: 10,
        y: 20,
      }),
    ],
    theme: "light",
  });
  assert.equal(svg.includes('points="0,0 60,0 60,40 0,40"'), true);
  assert.equal(svg.includes("标 &lt;签&gt;"), true);
  assert.equal(svg.includes("<tspan"), true);
  assert.equal(svg.includes("第一行"), true);
  assert.equal(svg.includes('transform="translate(10 20)"'), true);
});

test("连线：直的用 line，带弯的用二次曲线", () => {
  const straight = buildBoardSvg({
    bounds: BOUNDS,
    cards: [],
    scale: 1,
    shapes: [
      shape({
        id: "l1",
        props: { color: "black", dash: "solid", dx: 30, dy: 40, size: "m" },
        type: "line",
        typeName: "shape",
      }),
    ],
    theme: "light",
  });
  assert.equal(straight.includes("<line"), true);
  assert.equal(straight.includes('x2="30"'), true);

  const bent = buildBoardSvg({
    bounds: BOUNDS,
    cards: [],
    scale: 1,
    shapes: [
      shape({
        id: "a1",
        props: { bend: 10, color: "black", dash: "solid", dx: 30, dy: 0, size: "m" },
        type: "arrow",
        typeName: "shape",
      }),
    ],
    theme: "light",
  });
  assert.equal(bent.includes(" Q "), true);
});

test("虚线：dashed / dotted 各写一份 stroke-dasharray，draw 不写", () => {
  const svg = buildBoardSvg({
    bounds: BOUNDS,
    cards: [],
    scale: 1,
    shapes: [
      shape({
        id: "l1",
        props: { color: "black", dash: "dashed", dx: 10, dy: 0, size: "m" },
        type: "line",
        typeName: "shape",
      }),
      shape({
        id: "l2",
        props: { color: "black", dash: "dotted", dx: 10, dy: 0, size: "m" },
        type: "line",
        typeName: "shape",
      }),
    ],
    theme: "light",
  });
  assert.equal(svg.includes('stroke-dasharray="12 8"'), true);
  assert.equal(svg.includes('stroke-dasharray="0.4 8"'), true);
});

test("产物替身卡：矩形 + 标题 + 种类，标题里的 XML 特殊字符被转义", () => {
  const svg = buildBoardSvg({
    bounds: BOUNDS,
    cards: [
      {
        bounds: { h: 240, w: 320, x: 0, y: 0 },
        id: "artifact:a",
        kindLabel: "HTML",
        title: 'a<b & "c"',
      },
    ],
    scale: 1,
    shapes: [],
    theme: "light",
  });
  assert.equal(svg.includes('width="320"'), true);
  assert.equal(svg.includes("a&lt;b &amp; &quot;c&quot;"), true);
  assert.equal(svg.includes(">HTML<"), true);
});

test("深色主题用深色纸面（同一份内容两套配色）", () => {
  const light = buildBoardSvg({ bounds: BOUNDS, cards: [], scale: 1, shapes: [], theme: "light" });
  const dark = buildBoardSvg({ bounds: BOUNDS, cards: [], scale: 1, shapes: [], theme: "dark" });
  assert.notEqual(light.split("\n")[1], dark.split("\n")[1]);
});
