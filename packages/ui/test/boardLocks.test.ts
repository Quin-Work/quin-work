import assert from "node:assert/strict";
import test from "node:test";
import { isLocked, movableIds, selectionAllLocked } from "../src/board/engine/editor/locks.js";
import { BoardStore } from "../src/board/engine/store.js";

/**
 * 锁定位置（FR-20.14）的用例。
 *
 * 三件事：①标记怎么判；②**锁定项整个退出排布运算**（既不算基准也不动）；
 * ③"全锁"判定（顶栏据此显示"锁定位置"还是"解锁"）。
 */

function storeWith(): BoardStore {
  const store = new BoardStore();
  store.put({ id: "a", typeName: "artifact", x: 0, y: 0, z: 1 });
  store.put({ id: "b", locked: true, typeName: "artifact", x: 0, y: 0, z: 2 });
  store.put({ locked: false, id: "c", typeName: "artifact", x: 0, y: 0, z: 3 });
  return store;
}

test("标记：locked === true 才算锁上（其余值一律当可动）", () => {
  const store = storeWith();
  assert.equal(isLocked(store.get("a")!), false);
  assert.equal(isLocked(store.get("b")!), true);
  assert.equal(isLocked(store.get("c")!), false);
});

test("可动集合：不存在的与锁定的都排除", () => {
  const store = storeWith();
  assert.deepEqual(movableIds(store, ["a", "b", "c"]), ["a", "c"]);
  assert.deepEqual(movableIds(store, ["b"]), []);
  assert.deepEqual(movableIds(store, ["不存在的"]), []);
  assert.deepEqual(movableIds(store, []), []);
});

test("全锁判定：空选区不算锁，缺记录的也算不上全锁", () => {
  const store = storeWith();
  assert.equal(selectionAllLocked(store, []), false);
  assert.equal(selectionAllLocked(store, ["b"]), true);
  assert.equal(selectionAllLocked(store, ["b", "a"]), false);
  assert.equal(selectionAllLocked(store, ["b", "不存在的"]), false);
});
