import assert from "node:assert/strict";
import test from "node:test";
import { boardExportRegion } from "../src/board/boardExport.js";
import { boardListNodes } from "../src/board/boardListNodes.js";
import { BoardStore } from "../src/board/engine/store.js";
import { shapesSortedForRender } from "../src/board/engine/editor/selection.js";
import { otherBounds } from "../src/board/engine/editor/snap.js";
import { isHidden, isVisible } from "../src/board/engine/editor/visibility.js";

/**
 * "从画布移除"（FR-20.33）的用例。
 *
 * 隐藏**不是删除**：记录还在文档里、还能恢复——所以这里钉两件事：
 * ①标记本身怎么判；②"看不见的东西不该被点到、吸到、框到或导出去"这条规则真的在每一处生效。
 */

function storeWith(): BoardStore {
  const store = new BoardStore();
  store.put({
    id: "artifact:visible",
    typeName: "artifact",
    h: 100,
    title: "看得见",
    w: 200,
    x: 0,
    y: 0,
    z: 1,
  });
  store.put({
    hidden: true,
    id: "artifact:hidden",
    typeName: "artifact",
    h: 100,
    title: "收起来了",
    w: 200,
    x: 5000,
    y: 5000,
    z: 2,
  });
  store.put({
    hidden: true,
    id: "shape:hidden",
    typeName: "shape",
    props: { h: 40, w: 40 },
    rot: 0,
    type: "geo",
    x: 0,
    y: 0,
    z: 3,
  });
  return store;
}

test("标记：hidden === true 才算隐藏（其余值一律当可见）", () => {
  assert.equal(isHidden({ id: "a", typeName: "asset", z: 1 }), false);
  assert.equal(isHidden({ hidden: true, id: "a", typeName: "asset", z: 1 }), true);
  assert.equal(isHidden({ hidden: false, id: "a", typeName: "asset", z: 1 }), false);
  assert.equal(isVisible({ hidden: true, id: "a", typeName: "asset", z: 1 }), false);
  assert.equal(isVisible({ id: "a", typeName: "asset", z: 1 }), true);
});

test("渲染顺序：隐藏的形状不出现在绘制列表里（命中与框选共用这一份列表）", () => {
  const store = storeWith();
  assert.deepEqual(
    shapesSortedForRender(store).map((shape) => shape.id),
    [],
  );
  store.update("shape:hidden", { hidden: false });
  assert.deepEqual(
    shapesSortedForRender(store).map((shape) => shape.id),
    ["shape:hidden"],
  );
});

test("吸附候选：不吸到看不见的东西身上", () => {
  const store = storeWith();
  const bounds = otherBounds(store, new Set());
  assert.equal(bounds.length, 1);
  assert.equal(bounds[0]?.x, 0);
});

test("清单导出：隐藏的条目不进清单", () => {
  const store = storeWith();
  const nodes = boardListNodes({ items: [], label: (id) => id, store });
  assert.deepEqual(
    nodes.map((node) => node.id),
    ["artifact:visible"],
  );
});

test("导出区域：隐藏的内容不进导出图，选了也白选", () => {
  const store = storeWith();
  const region = boardExportRegion(store, []);
  // 只有那件看得见的内容参与：x/y 从 0 起，尺寸是 200×100 加边距。
  assert.equal(region?.x, -24);
  assert.equal(region?.y, -24);
  assert.equal(region?.w, 200 + 48);
  assert.equal(region?.h, 100 + 48);

  // 选中里只剩下被收起来的那件 → 没有可导出的东西。
  assert.equal(boardExportRegion(store, ["artifact:hidden"]), null);
});

test("空画布与'全被收起来'都能算出空态（宿主据此给引导）", () => {
  const empty = new BoardStore();
  assert.equal(empty.all().every(isHidden), true);
  const store = storeWith();
  assert.equal(store.all().every(isHidden), false);
  store.update("artifact:visible", { hidden: true });
  assert.equal(store.all().every(isHidden), true);
});
