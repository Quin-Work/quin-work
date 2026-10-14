import assert from "node:assert/strict";
import test from "node:test";
import { findBoardMatches, nextMatchIndex, searchableTextOf } from "../src/board/boardSearch.js";
import { centeredCameraFor, screenToPage } from "../src/board/engine/editor/camera.js";
import { BoardStore } from "../src/board/engine/store.js";

/**
 * 画板搜索（FR-20.25）的用例：可搜文本、命中规则、环形推进，
 * 外加"定位"用的相机公式（`centeredCameraFor`：居中但**不改缩放**）。
 */

function storeWith(): BoardStore {
  const store = new BoardStore();
  store.put({
    id: "artifact:b",
    typeName: "artifact",
    h: 100,
    title: "会议纪要 2026",
    w: 200,
    x: 0,
    y: 0,
    z: 1,
  });
  store.put({
    id: "artifact:a",
    typeName: "artifact",
    h: 100,
    title: "会议纪要草稿",
    w: 200,
    x: 0,
    y: 0,
    z: 2,
  });
  store.put({
    id: "shape:text",
    typeName: "shape",
    props: { text: "Hello Luan" },
    rot: 0,
    type: "text",
    x: 0,
    y: 0,
    z: 3,
  });
  store.put({
    id: "shape:geo",
    typeName: "shape",
    props: { label: "矩形 A", w: 10, h: 10 },
    rot: 0,
    type: "geo",
    x: 0,
    y: 0,
    z: 4,
  });
  return store;
}

test("可搜文本：产物看标题，形状看 text / label，都没有就是空串", () => {
  const store = storeWith();
  assert.equal(searchableTextOf(store.get("artifact:b")!), "会议纪要 2026");
  assert.equal(searchableTextOf(store.get("shape:text")!), "Hello Luan");
  assert.equal(searchableTextOf(store.get("shape:geo")!), "矩形 A");
  assert.equal(searchableTextOf({ id: "asset:x", typeName: "asset", z: 0 }), "");
  assert.equal(searchableTextOf({ id: "artifact:x", typeName: "artifact", z: 0 }), "");
});

test("命中：大小写不敏感、去首尾空白，结果按 id 排序（顺序稳定）", () => {
  const store = storeWith();
  assert.deepEqual(findBoardMatches(store, "会议纪要"), ["artifact:a", "artifact:b"]);
  assert.deepEqual(findBoardMatches(store, "  会议纪要  "), ["artifact:a", "artifact:b"]);
  assert.deepEqual(findBoardMatches(store, "hello luan"), ["shape:text"]);
  assert.deepEqual(findBoardMatches(store, "矩形"), ["shape:geo"]);
  assert.deepEqual(findBoardMatches(store, "不存在的东西"), []);
});

test("空查询不命中任何东西（搜空串不该等于'全部选中'）", () => {
  const store = storeWith();
  assert.deepEqual(findBoardMatches(store, ""), []);
  assert.deepEqual(findBoardMatches(store, "   "), []);
});

test("下一个：环形推进，没命中时恒为 0", () => {
  assert.equal(nextMatchIndex(0, 3), 1);
  assert.equal(nextMatchIndex(2, 3), 0);
  assert.equal(nextMatchIndex(5, 3), 0);
  assert.equal(nextMatchIndex(-1, 3), 1);
  assert.equal(nextMatchIndex(0, 0), 0);
});

test("定位相机：目标中心落在视口中心，且缩放不被改动", () => {
  const view = { w: 800, h: 600 };
  const camera = centeredCameraFor({ h: 50, w: 50, x: 100, y: 200 }, view, 2);
  assert.equal(camera.z, 2);
  const center = screenToPage(camera, view.w / 2, view.h / 2);
  assert.equal(center.x, 125);
  assert.equal(center.y, 225);
});
