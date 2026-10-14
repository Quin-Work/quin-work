import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_STYLES,
  ZOOM_MAX,
  ZOOM_MIN,
  contentBoundsOf,
  fitCameraForContent,
  followCameraForBounds,
  pannedCamera,
  pageToScreen,
  screenToPage,
  viewportPageBounds,
  zoomedCameraAt,
  type BoardCamera,
} from "../src/board/engine/editor/camera.js";
import type { BoardShapeRecord } from "../src/board/engine/shapes/types.js";

/**
 * 相机数学测试。公式移植自 Quickdraw v0.2.0 `editor.js` 的 camera 段；
 * 上游这些公式与 DOM/rAF 纠缠，移植时抽成纯函数——这里逐条钉住。
 */

const camera: BoardCamera = { x: 100, y: 50, z: 2 };

test("screenToPage / pageToScreen 互逆", () => {
  const screen = pageToScreen(camera, 30, 20);
  assert.deepEqual(screen, { x: 260, y: 140 });
  const page = screenToPage(camera, screen.x, screen.y);
  assert.deepEqual(page, { x: 30, y: 20 });
});

test("viewportPageBounds：可见的页面矩形", () => {
  assert.deepEqual(viewportPageBounds(camera, { w: 400, h: 300 }), {
    x: -100,
    y: -50,
    w: 200,
    h: 150,
  });
});

test("pannedCamera：屏幕位移按缩放折算成页面位移", () => {
  const panned = pannedCamera(camera, 40, -30);
  assert.deepEqual(panned, { x: 120, y: 35, z: 2 });
});

test("zoomedCameraAt：锚点下的页面点留在原屏幕位置", () => {
  const anchor = { sx: 300, sy: 200 };
  const before = screenToPage(camera, anchor.sx, anchor.sy);
  const zoomed = zoomedCameraAt(camera, anchor.sx, anchor.sy, 2);
  const after = screenToPage(zoomed, anchor.sx, anchor.sy);
  assert.equal(zoomed.z, 4);
  assert.ok(Math.abs(after.x - before.x) < 1e-9);
  assert.ok(Math.abs(after.y - before.y) < 1e-9);
});

test("zoomedCameraAt：缩放被夹在 [ZOOM_MIN, ZOOM_MAX]", () => {
  const tiny = zoomedCameraAt({ x: 0, y: 0, z: ZOOM_MIN }, 0, 0, 0.01);
  assert.equal(tiny.z, ZOOM_MIN);
  const huge = zoomedCameraAt({ x: 0, y: 0, z: ZOOM_MAX }, 0, 0, 100);
  assert.equal(huge.z, ZOOM_MAX);
});

test("contentBoundsOf：全部形状的并集（页面坐标，含位置）", () => {
  const shape = (id: string, x: number, y: number): BoardShapeRecord =>
    ({
      id,
      typeName: "shape",
      type: "geo",
      x,
      y,
      rot: 0,
      z: 1,
      props: { geo: "rectangle", w: 100, h: 50, color: "black", size: "m", dash: "solid", fill: "none" },
    }) as unknown as BoardShapeRecord;
  const bounds = contentBoundsOf([shape("a", 0, 0), shape("b", 200, 100)]);
  assert.deepEqual(bounds, { x: 0, y: 0, w: 300, h: 150 });
  assert.equal(contentBoundsOf([]), null);
});

test("fitCameraForContent：内容居中、留边、缩放封顶 1:1", () => {
  const bounds = { x: 0, y: 0, w: 100, h: 100 };
  const fit = fitCameraForContent(bounds, { w: 400, h: 400 }, { margin: 0.25 });
  // 内边距 = min(400,400) * 0.25 = 100 → 可用 200×200 → z = 2，但封顶 1:1
  assert.equal(fit?.z, 1);
  assert.equal(fit?.x, 400 / 2 - 50);
  assert.equal(fit?.y, 400 / 2 - 50);
});

test("fitCameraForContent：小内容按可用空间放大但不超过 maxZoom", () => {
  const bounds = { x: 0, y: 0, w: 100, h: 50 };
  const fit = fitCameraForContent(bounds, { w: 400, h: 200 }, { margin: 0.25, maxZoom: 2 });
  // 内边距 = min(400,200) * 0.25 = 50 → 可用 300×100 → z = min(2, 3, 2) = 2
  assert.equal(fit?.z, 2);
  assert.ok(Math.abs(fit.x - (400 / 2 / 2 - 50)) < 1e-9);
  assert.ok(Math.abs(fit.y - (200 / 2 / 2 - 25)) < 1e-9);
});

test("fitCameraForContent：空内容返回 null（没有可适配的东西）", () => {
  assert.equal(fitCameraForContent(null, { w: 400, h: 400 }), null);
  assert.equal(fitCameraForContent({ x: 0, y: 0, w: 0, h: 0 }, { w: 400, h: 400 }), null);
});

test("followCameraForBounds：覆盖式适配（裁切而非加黑边）", () => {
  const bounds = { x: 0, y: 0, w: 100, h: 100 };
  const follow = followCameraForBounds(bounds, { w: 200, h: 100 });
  assert.equal(follow?.z, 2, "取 max(w/bw, h/bh) 保证铺满");
  assert.ok(Math.abs(follow.x - (200 / 2 / 2 - 50)) < 1e-9);
  assert.equal(followCameraForBounds(null, { w: 200, h: 100 }), null);
});

test("默认样式与新形状初值一致", () => {
  assert.deepEqual(DEFAULT_STYLES, {
    color: "blue",
    size: "m",
    dash: "draw",
    fill: "none",
    font: "draw",
  });
});
