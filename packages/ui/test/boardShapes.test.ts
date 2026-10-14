import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import type { BoardShapeRecord } from "../src/board/engine/shapes/types.js";
import { localBounds, pageBounds, scaleShape } from "../src/board/engine/shapes/bounds.js";
import { hitShape, marqueeHits } from "../src/board/engine/shapes/hit.js";
import { setBoardTextMeasurer, textLayout } from "../src/board/engine/shapes/textLayout.js";
import type { BoardTextMeasurer } from "../src/board/engine/shapes/textLayout.js";

/**
 * 形状测试。用例移植自 Quickdraw v0.2.0 的 `shapes.test.js`（jsdom → node + 注入式度量器），
 * 断言语义保持一致。
 */

const geo = (
  over: Partial<BoardShapeRecord> = {},
  props: Record<string, unknown> = {},
): BoardShapeRecord =>
  ({
    id: "g1",
    typeName: "shape",
    type: "geo",
    x: 10,
    y: 10,
    rot: 0,
    z: 1,
    props: { geo: "rectangle", w: 100, h: 50, color: "black", size: "m", dash: "solid", fill: "none", font: "draw", ...props },
    ...over,
  }) as unknown as BoardShapeRecord;

const FAKE_MEASURER: BoardTextMeasurer = {
  font: "",
  measureText: (text: string) => ({ width: text.length * 10 }),
};

beforeEach(() => {
  setBoardTextMeasurer(FAKE_MEASURER);
});

test("geo 的 localBounds 是盒子本身；pageBounds 加上位置", () => {
  assert.deepEqual(localBounds(geo()), { x: 0, y: 0, w: 100, h: 50 });
  assert.deepEqual(pageBounds(geo()), { x: 10, y: 10, w: 100, h: 50 });
});

test("旋转会放大轴对齐页面包围盒，中心保持不变", () => {
  const bounds = pageBounds(geo({ rot: Math.PI / 4 }));
  assert.ok(bounds.w > 100);
  assert.ok(bounds.h > 50);
  assert.ok(Math.abs(bounds.x + bounds.w / 2 - 60) < 1e-9);
  assert.ok(Math.abs(bounds.y + bounds.h / 2 - 35) < 1e-9);
});

test("draw 的包围盒覆盖点表加描边余量", () => {
  const draw = {
    id: "d1",
    typeName: "shape",
    type: "draw",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { pts: [0, 0, 0.5, 50, 20, 0.5], size: "m", color: "black", done: true },
  } as unknown as BoardShapeRecord;
  const bounds = localBounds(draw);
  assert.ok(bounds.x < 0);
  assert.ok(bounds.w > 50);
});

test("line 的包围盒含负位移；箭头与弯折会放大", () => {
  const line = {
    id: "l",
    typeName: "shape",
    type: "line",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { dx: -40, dy: 30, size: "m", color: "black" },
  } as unknown as BoardShapeRecord;
  assert.deepEqual(localBounds(line), { x: -40, y: 0, w: 40, h: 30 });
  const arrow = {
    ...line,
    type: "arrow",
    props: { ...line.props, bend: 10 },
  } as unknown as BoardShapeRecord;
  assert.ok(localBounds(arrow).w > 40);
});

test("命中：未填充的 geo 只在边缘附近命中，填充后内部也命中", () => {
  const store = { asset: () => null };
  assert.equal(hitShape(geo(), 10, 10, 4, store), true, "角点");
  assert.equal(hitShape(geo(), 60, 35, 4, store), false, "未填充矩形的中心");
  assert.equal(hitShape(geo({}, { fill: "solid" }), 60, 35, 4, store), true);
});

test("命中：椭圆的空心/实心与边缘", () => {
  const store = { asset: () => null };
  const hollow = geo({}, { geo: "ellipse" });
  assert.equal(hitShape(hollow, 60, 35, 4, store), false);
  assert.equal(hitShape(hollow, 60, 10, 4, store), true);
});

test("命中：线段在容差内命中，远离不命中", () => {
  const store = { asset: () => null };
  const line = {
    id: "l",
    typeName: "shape",
    type: "line",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { dx: 100, dy: 0, size: "m", color: "black", dash: "solid" },
  } as unknown as BoardShapeRecord;
  assert.equal(hitShape(line, 50, 3, 4, store), true);
  assert.equal(hitShape(line, 50, 30, 4, store), false);
});

test("命中：旋转后的 geo 在旋转空间里判定", () => {
  const store = { asset: () => null };
  const rotated = geo({ rot: Math.PI / 2 }, { w: 100, h: 10, fill: "solid" });
  const cx = 10 + 50;
  const cy = 10 + 5;
  assert.equal(hitShape(rotated, cx, cy + 40, 4, store), true);
  assert.equal(hitShape(rotated, cx + 40, cy, 4, store), false);
});

test("框选：实体形状按包围盒重叠选中，线条要真正擦到", () => {
  const note = {
    id: "n",
    typeName: "shape",
    type: "note",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { text: "hi", size: "m", color: "yellow", font: "draw" },
  } as unknown as BoardShapeRecord;
  assert.equal(marqueeHits(note, { x: -5, y: -5, w: 20, h: 20 }), true);

  const line = {
    id: "l",
    typeName: "shape",
    type: "line",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { dx: 100, dy: 100, size: "m", color: "black" },
  } as unknown as BoardShapeRecord;
  assert.equal(marqueeHits(line, { x: 60, y: 5, w: 30, h: 20 }), false);
  assert.equal(marqueeHits(line, { x: 40, y: 30, w: 20, h: 20 }), true);
});

test("scaleShape：geo/图片缩盒子，draw 缩点，文字/便签走 scale，箭头 bend 按几何平均", () => {
  const scaledGeo = scaleShape(geo(), 2, 0.5);
  assert.deepEqual(scaledGeo.props, { ...geo().props, w: 200, h: 25 });

  const img = {
    id: "i",
    typeName: "shape",
    type: "image",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { w: 40, h: 30, assetId: "a", size: "m" },
  } as unknown as BoardShapeRecord;
  assert.deepEqual(scaleShape(img, 0.5, 0.5).props, { w: 20, h: 15, assetId: "a", size: "m" });

  const draw = {
    id: "d",
    typeName: "shape",
    type: "draw",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { pts: [10, 10, 0.5], size: "m" },
  } as unknown as BoardShapeRecord;
  assert.deepEqual(scaleShape(draw, 2, 3).props, { pts: [20, 30, 0.5], size: "m" });

  const text = {
    id: "t",
    typeName: "shape",
    type: "text",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { text: "x", size: "m", scale: 1 },
  } as unknown as BoardShapeRecord;
  assert.ok(Math.abs((scaleShape(text, 2, 2).props as { scale: number }).scale - 2) < 1e-9);
  assert.equal((scaleShape(text, 0.01, 0.01).props as { scale: number }).scale, 0.2);

  const arrow = {
    id: "a",
    typeName: "shape",
    type: "arrow",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { dx: 10, dy: 10, bend: 4, size: "m" },
  } as unknown as BoardShapeRecord;
  const scaledArrow = scaleShape(arrow, 2, 2).props as { dx: number; bend: number };
  assert.equal(scaledArrow.dx, 20);
  assert.ok(Math.abs(scaledArrow.bend - 8) < 1e-9);
});

test("文字排版：固定宽度换行、按 props 身份缓存、空文本与多行", () => {
  // 假度量器按字符数×10 计宽："aaaa bbbb cccc dddd"（19 字符 = 190px）在 120px 里必须换行。
  const fixed = {
    id: "t",
    typeName: "shape",
    type: "text",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { text: "aaaa bbbb cccc dddd", size: "m", autosize: false, w: 120, font: "draw" },
  } as unknown as BoardShapeRecord;
  const wrapped = textLayout(fixed);
  assert.ok(wrapped.lines.length > 1);
  assert.equal(wrapped.w, 120);

  const cached = {
    id: "t",
    typeName: "shape",
    type: "text",
    x: 0,
    y: 0,
    rot: 0,
    z: 1,
    props: { text: "hello", size: "m" },
  } as unknown as BoardShapeRecord;
  assert.equal(textLayout(cached), textLayout(cached), "同一 props 对象应命中缓存");

  const make = (text: string): ReturnType<typeof textLayout> =>
    textLayout({
      id: "t",
      typeName: "shape",
      type: "text",
      x: 0,
      y: 0,
      rot: 0,
      z: 1,
      props: { text, size: "m" },
    } as unknown as BoardShapeRecord);
  assert.equal(make("").lines.length, 1);
  assert.equal(make("a\nb\nc").lines.length, 3);
  assert.ok(make("a\nb\nc").h > make("a").h);
});
