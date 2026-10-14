import assert from "node:assert/strict";
import test from "node:test";
import {
  SNAP_THRESHOLD_PX,
  otherBounds,
  recordBounds,
  snapMove,
  unionOfBounds,
} from "../src/board/engine/editor/snap.js";
import { BoardStore } from "../src/board/engine/store.js";

/**
 * 拖动吸附（FR-20.20）的用例。
 *
 * 语义与旧画布 `canvasSnap.ts` 相同：每轴最多吸一次（取最近的那条）、阈值由调用方按缩放换算、
 * 网格只在"该轴没吸到条目"时兜底。这里钉的是"位移"与"吸到哪条线"，因为调用方两者都要用
 * （位移写回文档、线画辅助线）。
 */

const box = (x: number, y: number, w: number, h: number) => ({ h, w, x, y });

test("阈值内吸到邻居的左边界，位移补齐到正好贴齐", () => {
  // 移动项宽 100；邻居左边界在 300。当前左边界 296 → 差 4 ≤ 6，补 +4。
  const result = snapMove({
    dx: 296 - 100,
    dy: 0,
    moving: box(100, 0, 100, 50),
    others: [box(300, 0, 100, 50)],
    threshold: SNAP_THRESHOLD_PX,
  });
  assert.equal(result.x, 300 - 100);
  assert.equal(result.guideX, 300);
});

test("超出阈值不动，也不给辅助线", () => {
  const result = snapMove({
    dx: 20,
    dy: 20,
    moving: box(0, 0, 100, 50),
    others: [box(300, 300, 100, 50)],
    threshold: SNAP_THRESHOLD_PX,
  });
  assert.equal(result.x, 20);
  assert.equal(result.y, 20);
  assert.equal(result.guideX, undefined);
  assert.equal(result.guideY, undefined);
});

test("每轴最多吸一次：吸最近的那条线（差 2），而不是先遇到的那条（差 5）", () => {
  // 移动项的三条线是 95 / 145 / 195；候选线里有 197（与 195 差 2）与 100 / 150 / 200（差 5）。
  const result = snapMove({
    dx: 95,
    dy: 0,
    moving: box(0, 0, 100, 50),
    others: [box(100, 0, 100, 50), box(197, 0, 100, 50)],
    threshold: SNAP_THRESHOLD_PX,
  });
  assert.equal(result.guideX, 197);
  assert.equal(result.x, 97);
});

test("网格兜底：没有可吸的条目时才吸网格", () => {
  const result = snapMove({
    dx: 37,
    dy: 37,
    gridSize: 40,
    moving: box(0, 0, 100, 50),
    others: [],
    threshold: SNAP_THRESHOLD_PX,
  });
  assert.equal(result.x, 40);
  assert.equal(result.y, 40);
  assert.equal(result.guideX, 40);
  assert.equal(result.guideY, 40);
});

test("条目吸上了就不再吸网格（否则会把'和旁边对齐'的意图盖掉）", () => {
  const result = snapMove({
    dx: 297,
    dy: 37,
    gridSize: 40,
    moving: box(0, 0, 100, 50),
    others: [box(300, 0, 100, 50)],
    threshold: SNAP_THRESHOLD_PX,
  });
  // x 被邻居吸住（左边界 297 → 300），y 仍走网格（37 → 40）。
  assert.equal(result.guideX, 300);
  assert.equal(result.x, 300);
  assert.equal(result.guideY, 40);
  assert.equal(result.y, 40);
});

test("阈值 0 或没有移动内容：原样返回，不做任何事", () => {
  const options = { dx: 3, dy: 4, moving: box(0, 0, 10, 10), others: [box(4, 0, 10, 10)] };
  assert.deepEqual(snapMove({ ...options, threshold: 0 }), {
    guideX: undefined,
    guideY: undefined,
    x: 3,
    y: 4,
  });
  assert.deepEqual(snapMove({ ...options, moving: null, threshold: 6 }), {
    guideX: undefined,
    guideY: undefined,
    x: 3,
    y: 4,
  });
});

test("并集包围盒：多选拖动时看的是整体", () => {
  assert.deepEqual(unionOfBounds([box(0, 0, 10, 10), box(20, 5, 10, 10)]), {
    h: 15,
    w: 30,
    x: 0,
    y: 0,
  });
  assert.equal(unionOfBounds([]), null);
});

test("记录包围盒：形状走 pageBounds，产物卡片就是它的 x/y/w/h", () => {
  const store = new BoardStore();
  store.put({
    id: "artifact:1",
    typeName: "artifact",
    h: 240,
    w: 320,
    x: 10,
    y: 20,
    z: 1,
  });
  assert.deepEqual(recordBounds(store.get("artifact:1") ?? { id: "", typeName: "asset", z: 0 }), {
    h: 240,
    w: 320,
    x: 10,
    y: 20,
  });
  // 拿不到页面原点的记录（缺 x/y）不进候选：宁可少吸一条，也不要吸到 (0,0)。
  assert.equal(recordBounds({ id: "asset:1", typeName: "asset", z: 0 }), null);
});

test("吸附候选排除自己：拖动中的记录不会吸到自己身上", () => {
  const store = new BoardStore();
  store.put({ id: "artifact:a", typeName: "artifact", h: 10, w: 10, x: 0, y: 0, z: 1 });
  store.put({ id: "artifact:b", typeName: "artifact", h: 10, w: 10, x: 100, y: 0, z: 2 });
  const bounds = otherBounds(store, new Set(["artifact:a"]));
  assert.equal(bounds.length, 1);
  assert.equal(bounds[0]?.x, 100);
});
