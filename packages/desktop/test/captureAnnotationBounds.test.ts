import assert from "node:assert/strict";
import test from "node:test";
import { normalizeAnnotationPoints } from "../src/renderer/src/capture/annotations.js";

const BOUNDS = { x: 0, y: 0, width: 800, height: 600 };

test("图形标注的起点、终点与笔迹点都钳制到选区边界内", () => {
  const result = normalizeAnnotationPoints(
    {
      id: 1,
      type: "pen",
      color: "#fff",
      width: 3,
      start: { x: -10, y: -5 },
      end: { x: 1200, y: 900 },
      points: [
        { x: -5, y: 1050 },
        { x: 300, y: 200 },
      ],
    },
    BOUNDS,
  );
  assert.equal(result.type, "pen");
  if (result.type === "text" || result.type === "number") return;
  assert.deepEqual(result.start, { x: 0, y: 0 });
  assert.deepEqual(result.end, { x: 800, y: 600 });
  assert.deepEqual(result.points, [
    { x: 0, y: 600 },
    { x: 300, y: 200 },
  ]);
});

test("文字与序号标注的位置钳制到选区边界内，其它字段保持原样", () => {
  const text = normalizeAnnotationPoints(
    { id: 2, type: "text", color: "#fff", x: 900, y: -20, text: "备注", fontSize: 16 },
    BOUNDS,
  );
  assert.deepEqual(text, {
    id: 2,
    type: "text",
    color: "#fff",
    x: 800,
    y: 0,
    text: "备注",
    fontSize: 16,
  });
  const number = normalizeAnnotationPoints(
    { id: 3, type: "number", color: "#fff", x: -1, y: 601, index: 4 },
    BOUNDS,
  );
  assert.deepEqual(number, { id: 3, type: "number", color: "#fff", x: 0, y: 600, index: 4 });
});
