import assert from "node:assert/strict";
import test from "node:test";
import {
  collapsedGroupIds,
  groupFrames,
  groupIdsOfSelection,
  groupMembers,
} from "../src/board/engine/editor/groups.js";
import { isHidden, isVisible } from "../src/board/engine/editor/visibility.js";
import { BoardStore } from "../src/board/engine/store.js";

/**
 * 折叠分组（FR-20.22 的另一半）的用例。
 *
 * 关键的一条：折叠的成员**看不见但仍算组员**——要能画出"这一格收着几件"的框，
 * 也要能在展开时知道该把谁放出来。只有"从画布移除"才真的退出组。
 */

function storeWith(): BoardStore {
  const store = new BoardStore();
  store.put({
    groupId: "group:1",
    id: "a",
    typeName: "artifact",
    h: 100,
    w: 200,
    x: 0,
    y: 0,
    z: 1,
  });
  store.put({
    groupId: "group:1",
    id: "b",
    typeName: "artifact",
    h: 100,
    w: 200,
    x: 300,
    y: 0,
    z: 2,
  });
  store.put({ id: "c", typeName: "artifact", h: 100, w: 200, x: 600, y: 0, z: 3 });
  return store;
}

function collapse(store: BoardStore, ids: readonly string[]): void {
  for (const id of ids) store.update(id, { groupCollapsed: true });
}

test("折叠：成员算看不见（渲染/命中/导出都按这条走）", () => {
  const store = storeWith();
  assert.equal(isVisible(store.get("a")!), true);
  collapse(store, ["a", "b"]);
  assert.equal(isHidden(store.get("a")!), true);
  assert.equal(isVisible(store.get("a")!), false);
  // 展开后恢复可见。
  store.update("a", { groupCollapsed: false });
  assert.equal(isVisible(store.get("a")!), true);
});

test("折叠：成员仍然算组员（要能画框、能展开）", () => {
  const store = storeWith();
  collapse(store, ["a", "b"]);
  assert.deepEqual(groupMembers(store).get("group:1"), ["a", "b"]);
  assert.deepEqual(collapsedGroupIds(store), ["group:1"]);
});

test("折叠框：带 collapsed 标记与成员数，包围盒仍按成员算", () => {
  const store = storeWith();
  collapse(store, ["a", "b"]);
  const frames = groupFrames(store);
  assert.equal(frames.length, 1);
  assert.equal(frames[0]?.collapsed, true);
  assert.equal(frames[0]?.memberCount, 2);
  assert.deepEqual(frames[0]?.bounds, { h: 100, w: 500, x: 0, y: 0 });
});

test("展开后的组框不再是折叠态（标记跟着成员走）", () => {
  const store = storeWith();
  collapse(store, ["a", "b"]);
  for (const id of ["a", "b"]) store.update(id, { groupCollapsed: false });
  assert.deepEqual(collapsedGroupIds(store), []);
  assert.equal(groupFrames(store)[0]?.collapsed, false);
});

test("选中项落在哪些组里：折叠入口据此决定是否可用", () => {
  const store = storeWith();
  assert.deepEqual(groupIdsOfSelection(store, ["a"]), ["group:1"]);
  assert.deepEqual(groupIdsOfSelection(store, ["c"]), []);
  assert.deepEqual(groupIdsOfSelection(store, ["a", "c"]), ["group:1"]);
});

test("从画布移除的成员退出组，折叠的成员不退出", () => {
  const store = storeWith();
  collapse(store, ["a"]);
  store.update("b", { hidden: true });
  assert.deepEqual(groupMembers(store).get("group:1"), ["a"]);
});
