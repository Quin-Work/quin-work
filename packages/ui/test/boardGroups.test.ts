import assert from "node:assert/strict";
import test from "node:test";
import {
  MIN_GROUP_MEMBERS,
  expandSelectionToGroups,
  groupFrames,
  groupIdOf,
  groupMembers,
  hasGroupedSelection,
  nextGroupId,
} from "../src/board/engine/editor/groups.js";
import { BoardStore } from "../src/board/engine/store.js";

/**
 * 分组（FR-20.22）的用例。
 *
 * 组只写在记录自己身上（`groupId`），组框由成员算出来——所以这里钉三件事：
 * ①组号怎么生成（确定性）；②选中一个成员怎么扩到整组；③组框覆盖哪些成员（藏起来的不算）。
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

test("组标记：空串与 undefined 都当没有组", () => {
  assert.equal(groupIdOf({ id: "a", typeName: "asset", z: 1 }), null);
  assert.equal(groupIdOf({ groupId: "", id: "a", typeName: "asset", z: 1 }), null);
  assert.equal(groupIdOf({ groupId: "group:1", id: "a", typeName: "asset", z: 1 }), "group:1");
});

test("新组号：现有最大号 + 1（确定性，不依赖随机数）", () => {
  assert.equal(nextGroupId(new BoardStore()), "group:1");
  assert.equal(nextGroupId(storeWith()), "group:2");
  const store = storeWith();
  store.put({ groupId: "手写的", id: "d", typeName: "asset", z: 4 });
  assert.equal(nextGroupId(store), "group:2");
});

test("组员：按组聚合，藏起来的成员不算", () => {
  const store = storeWith();
  assert.deepEqual([...groupMembers(store).keys()], ["group:1"]);
  assert.deepEqual(groupMembers(store).get("group:1"), ["a", "b"]);
  store.update("b", { hidden: true });
  assert.deepEqual(groupMembers(store).get("group:1"), ["a"]);
});

test("选择扩展：选中一个成员 = 选中整组；没组的选择原样返回", () => {
  const store = storeWith();
  assert.deepEqual(expandSelectionToGroups(store, ["a"]), ["a", "b"]);
  assert.deepEqual(expandSelectionToGroups(store, ["b"]), ["b", "a"]);
  assert.deepEqual(expandSelectionToGroups(store, ["c"]), ["c"]);
  assert.deepEqual(expandSelectionToGroups(store, ["c", "a"]), ["c", "a", "b"]);
  assert.deepEqual(expandSelectionToGroups(store, []), []);
});

test("组框：成员包围盒的并集（含两件相距 300 的成员）", () => {
  const store = storeWith();
  const frames = groupFrames(store);
  assert.equal(frames.length, 1);
  assert.equal(frames[0]?.id, "group:1");
  assert.deepEqual(frames[0]?.bounds, { h: 100, w: 500, x: 0, y: 0 });
});

test("组框：成员全被藏起来时不再画框（看不到东西的地方不该留一个框）", () => {
  const store = storeWith();
  store.update("a", { hidden: true });
  store.update("b", { hidden: true });
  assert.deepEqual(groupFrames(store), []);
});

test("解组入口的可用性：选中里有没有已经成组的记录", () => {
  const store = storeWith();
  assert.equal(hasGroupedSelection(store, ["a"]), true);
  assert.equal(hasGroupedSelection(store, ["c"]), false);
  assert.equal(hasGroupedSelection(store, []), false);
  assert.equal(MIN_GROUP_MEMBERS, 2);
});
