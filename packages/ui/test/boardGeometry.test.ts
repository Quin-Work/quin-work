import assert from "node:assert/strict";
import test from "node:test";
import {
  boundsContain,
  boundsExpand,
  boundsIntersect,
  boundsUnion,
  clamp,
  cloudPolygon,
  distToPolyline,
  distToSegSq,
  ellipsePolygon,
  geoPolygon,
  lerp,
  pointInEllipse,
  pointInPolygon,
  ptsBounds,
  rotWith,
  seededRand,
  segIntersectsBounds,
  wobblePolyline,
  type GeoKind,
} from "../src/board/engine/geometry.js";

/**
 * 画板几何测试。用例移植自 Quickdraw v0.2.0 的 `geometry.test.js`，断言语义保持一致。
 */

test("clamp 与 lerp", () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(11, 0, 10), 10);
  assert.equal(lerp(0, 10, 0.5), 5);
});

test("boundsUnion 处理 null 并正确合并", () => {
  const a = { x: 0, y: 0, w: 10, h: 10 };
  const b = { x: 5, y: -5, w: 10, h: 10 };
  assert.equal(boundsUnion(null, a), a);
  assert.equal(boundsUnion(a, null), a);
  assert.deepEqual(boundsUnion(a, b), { x: 0, y: -5, w: 15, h: 15 });
});

test("boundsExpand 对称外扩", () => {
  assert.deepEqual(boundsExpand({ x: 0, y: 0, w: 10, h: 10 }, 2), { x: -2, y: -2, w: 14, h: 14 });
});

test("contain / intersect", () => {
  const b = { x: 0, y: 0, w: 10, h: 10 };
  assert.equal(boundsContain(b, 5, 5), true);
  assert.equal(boundsContain(b, 11, 5), false);
  assert.equal(boundsIntersect(b, { x: 9, y: 9, w: 5, h: 5 }), true);
  assert.equal(boundsIntersect(b, { x: 11, y: 0, w: 5, h: 5 }), false);
});

test("ptsBounds 按 stride 3 取（draw 形状存 x,y,压力）", () => {
  const pts = [0, 0, 0.5, 10, 20, 0.7, -5, 3, 0.2];
  assert.deepEqual(ptsBounds(pts, 3), { x: -5, y: 0, w: 15, h: 20 });
});

test("rotWith 绕中心旋转；零角度是恒等", () => {
  assert.deepEqual(rotWith(5, 0, 0, 0, 0), { x: 5, y: 0 });
  const rotated = rotWith(1, 0, 0, 0, Math.PI / 2);
  assert.ok(Math.abs(rotated.x) < 1e-9);
  assert.ok(Math.abs(rotated.y - 1) < 1e-9);
});

test("distToSegSq 度量点到线段的距离（越界时量到端点）", () => {
  assert.ok(Math.abs(distToSegSq(0, 5, -10, 0, 10, 0) - 25) < 1e-9);
  assert.ok(Math.abs(distToSegSq(13, 4, -10, 0, 10, 0) - 25) < 1e-9);
});

test("distToPolyline 走完所有线段（要求时闭合）", () => {
  const square = [0, 0, 10, 0, 10, 10, 0, 10];
  assert.ok(Math.abs(distToPolyline(5, -3, square) - 3) < 1e-9);
  assert.ok(Math.abs(distToPolyline(5, 12, square, 2, true) - 2) < 1e-9);
});

test("pointInPolygon / pointInEllipse（含退化半径）", () => {
  const triangle = [0, 0, 10, 0, 5, 10];
  assert.equal(pointInPolygon(5, 3, triangle), true);
  assert.equal(pointInPolygon(0, 9, triangle), false);
  assert.equal(pointInEllipse(0, 0, 0, 0, 5, 3), true);
  assert.equal(pointInEllipse(5.1, 0, 0, 0, 5, 3), false);
  assert.equal(pointInEllipse(1, 1, 0, 0, 0, 3), false);
});

test("segIntersectsBounds 命中穿越与内含的线段", () => {
  const rect = { x: 0, y: 0, w: 10, h: 10 };
  assert.equal(segIntersectsBounds(-5, 5, 15, 5, rect), true);
  assert.equal(segIntersectsBounds(2, 2, 8, 8, rect), true);
  assert.equal(segIntersectsBounds(-5, -5, -1, 20, rect), false);
});

test("seededRand 同种子确定、异种子不同、值域 [0,1)", () => {
  const a1 = seededRand("shape:1");
  const a2 = seededRand("shape:1");
  const b = seededRand("shape:2");
  const seqA1 = [a1(), a1(), a1()];
  const seqA2 = [a2(), a2(), a2()];
  const seqB = [b(), b(), b()];
  assert.deepEqual(seqA1, seqA2);
  assert.notDeepEqual(seqA1, seqB);
  for (const value of seqA1) {
    assert.ok(value >= 0 && value < 1);
  }
});

test("wobblePolyline 确定且贴着原多边形", () => {
  const rect = [0, 0, 100, 0, 100, 100, 0, 100];
  const w1 = wobblePolyline(rect, "seed", { step: 20, amp: 2 });
  const w2 = wobblePolyline(rect, "seed", { step: 20, amp: 2 });
  assert.deepEqual(w1, w2);
  assert.ok(w1.length > rect.length);
  for (let index = 0; index < w1.length; index += 2) {
    const x = w1[index] as number;
    assert.ok(x > -5 && x < 105);
  }
});

test("geoPolygon 每种形状的顶点数正确（未知种类退回矩形）", () => {
  assert.equal(geoPolygon("rectangle", 10, 10).length, 8);
  assert.equal(geoPolygon("triangle", 10, 10).length, 6);
  assert.equal(geoPolygon("diamond", 10, 10).length, 8);
  assert.equal(geoPolygon("hexagon", 10, 10).length, 12);
  assert.equal(geoPolygon("star", 10, 10).length, 20);
  assert.equal(geoPolygon("unknown" as GeoKind, 10, 10).length, 8);
});

test("cloudPolygon 闭合且不重复起点，缩放随盒子线性", () => {
  const pts = cloudPolygon(100, 80);
  assert.ok(pts.length > 40);
  assert.equal(pts.length % 2, 0);
  const last = pts.length;
  assert.equal(pts[last - 2] === pts[0] && pts[last - 1] === pts[1], false);
  const big = cloudPolygon(200, 160);
  for (let index = 0; index < pts.length; index += 1) {
    assert.ok(Math.abs((big[index] as number) - (pts[index] as number) * 2) < 1e-6);
  }
});

test("geoPolygon 的 cloud 走 cloudPolygon", () => {
  assert.deepEqual(geoPolygon("cloud", 60, 40), cloudPolygon(60, 40));
});

test("多边形都待在自己的盒子里", () => {
  for (const kind of ["rectangle", "triangle", "diamond", "hexagon", "star", "cloud"] as const) {
    const pts = geoPolygon(kind, 40, 30);
    for (let index = 0; index < pts.length; index += 2) {
      const x = pts[index] as number;
      const y = pts[index + 1] as number;
      assert.ok(x >= 0 && x <= 40 && y >= 0 && y <= 30, `${kind} 越界：(${x}, ${y})`);
    }
  }
});

test("ellipsePolygon 在椭圆上采 n 个点", () => {
  const pts = ellipsePolygon(20, 10, 16);
  assert.equal(pts.length, 32);
  for (let index = 0; index < pts.length; index += 2) {
    const dx = ((pts[index] as number) - 10) / 10;
    const dy = ((pts[index + 1] as number) - 5) / 5;
    assert.ok(Math.abs(dx * dx + dy * dy - 1) < 1e-9);
  }
});
