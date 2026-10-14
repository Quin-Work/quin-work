import assert from "node:assert/strict";
import test from "node:test";
import { boardContextItems } from "../src/board/boardContextItems.js";
import { BoardStore } from "../src/board/engine/store.js";
import type { CanvasArtifactItem } from "../src/app-shell/canvas/canvasArtifactItem.js";

/**
 * 「加入对话上下文」（FR-20.27）的条目归一用例。
 *
 * 三条规则：**只算产物卡片**（形状没有句柄）、**必须有句柄**（工作区路径优先、其次产物 uri）、
 * **标题用用户改过的那个**（引用文本是给人看的，改过的名字才认得出来）。
 */

function storeWith(): BoardStore {
  const store = new BoardStore();
  store.put({
    id: "artifact:a",
    sourceId: "a",
    typeName: "artifact",
    title: "截图",
    x: 0,
    y: 0,
    z: 1,
  });
  store.put({
    id: "artifact:b",
    sourceId: "b",
    typeName: "artifact",
    title: "看板",
    x: 0,
    y: 0,
    z: 2,
  });
  store.put({
    id: "shape:geo",
    props: { h: 10, w: 10 },
    rot: 0,
    type: "geo",
    typeName: "shape",
    x: 0,
    y: 0,
    z: 3,
  });
  return store;
}

const ITEMS: readonly CanvasArtifactItem[] = [
  {
    height: 10,
    id: "a",
    render: () => null,
    source: { kindLabel: "图片", path: "/tmp/a.png", uri: "quin-artifact://a" },
    title: "截图",
    width: 10,
  },
  {
    height: 10,
    id: "b",
    render: () => null,
    source: { kindLabel: "看板" },
    title: "看板",
    width: 10,
  },
];

test("只算有句柄的产物卡片：路径优先，没句柄的与形状都不进", () => {
  const store = storeWith();
  const items = boardContextItems({
    items: ITEMS,
    selection: ["artifact:a", "artifact:b", "shape:geo"],
    store,
  });
  assert.deepEqual(items, [
    { kindLabel: "图片", path: "/tmp/a.png", title: "截图", uri: "quin-artifact://a" },
  ]);
});

test("标题用用户改过的名字（引用文本给人看，改过的才认得出来）", () => {
  const store = storeWith();
  store.update("artifact:a", { title: "这张要对比" });
  const items = boardContextItems({ items: ITEMS, selection: ["artifact:a"], store });
  assert.equal(items[0]?.title, "这张要对比");
});

test("没有句柄就什么都不发（空引用会让 composer 挂一个空附件）", () => {
  const store = storeWith();
  assert.deepEqual(boardContextItems({ items: ITEMS, selection: ["artifact:b"], store }), []);
  assert.deepEqual(boardContextItems({ items: ITEMS, selection: [], store }), []);
});

test("选中的记录找不到对应条目（条目已消失）时静默跳过", () => {
  const store = storeWith();
  store.put({
    id: "artifact:gone",
    sourceId: "gone",
    typeName: "artifact",
    title: "x",
    x: 0,
    y: 0,
    z: 4,
  });
  assert.deepEqual(boardContextItems({ items: ITEMS, selection: ["artifact:gone"], store }), []);
});
