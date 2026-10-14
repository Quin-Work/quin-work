import assert from "node:assert/strict";
import test from "node:test";
import {
  BoardStore,
  composeDiff,
  invertDiff,
  isDiffEmpty,
  newId,
  type BoardDiff,
  type BoardRecord,
} from "../src/board/engine/store.js";

/**
 * 画板文档模型测试。用例移植自 Quickdraw v0.2.0 的 `store.test.js`（vitest → node:test），
 * 断言语义保持一致，便于与上游对拍。
 */

const shape = (id: string, x = 0): BoardRecord =>
  ({
    id,
    typeName: "shape",
    type: "geo",
    x,
    y: 0,
    rot: 0,
    z: 1,
    props: { geo: "rectangle", w: 10, h: 10, color: "black", size: "m", dash: "draw", fill: "none", font: "draw" },
  }) as unknown as BoardRecord;

test("newId 产生唯一且带前缀的 id", () => {
  const ids = new Set(Array.from({ length: 1000 }, () => newId()));
  assert.equal(ids.size, 1000);
  for (const id of ids) assert.ok(id.startsWith("shape:"));
  assert.ok(newId("asset").startsWith("asset:"));
});

test("put 产生 added diff", () => {
  const store = new BoardStore();
  const events: { diff: BoardDiff; source: string }[] = [];
  store.listen((diff, source) => events.push({ diff, source }));

  store.put(shape("a"));
  assert.equal(events.length, 1);
  assert.equal(events[0]?.source, "user");
  assert.deepEqual(Object.keys(events[0]?.diff.added ?? {}), ["a"]);
  assert.equal(isDiffEmpty(events[0]?.diff), false);
});

test("update 产生 [from, to] 对，且 props 深一层合并", () => {
  const store = new BoardStore();
  store.put(shape("a"));
  const events: BoardDiff[] = [];
  store.listen((diff) => events.push(diff));

  store.update("a", { x: 5, props: { w: 20 } });
  const pair = events[0]?.updated.a;
  assert.ok(pair, "update 应产出 [from, to] 对");
  const [from, to] = pair;
  assert.equal(from?.x, 0);
  assert.equal(to?.x, 5);
  const props = to?.props as { w: number; h: number } | undefined;
  assert.equal(props?.w, 20);
  assert.equal(props?.h, 10, "没动的 props 应该保留");
});

test("remove 带着删除前的记录一起出现在 diff 里", () => {
  const store = new BoardStore();
  store.put(shape("a"));
  const events: BoardDiff[] = [];
  store.listen((diff) => events.push(diff));

  store.remove(["a", "missing"]);
  assert.equal((events[0]?.removed.a as BoardRecord | undefined)?.id, "a");
  assert.equal(store.has("a"), false);
});

test("transact 把多次变更批成一个 diff；嵌套事务共享外层", () => {
  const store = new BoardStore();
  const events: BoardDiff[] = [];
  store.listen((diff) => events.push(diff));

  store.transact(() => {
    store.put(shape("b", 1));
    store.transact(() => {
      store.put(shape("c", 2));
    });
    store.put(shape("d", 3));
  });

  assert.equal(events.length, 1, "一次最外层事务只产出一个 diff");
  assert.deepEqual(Object.keys(events[0]?.added ?? {}).sort(), ["b", "c", "d"]);
});

test("remote diff 不进撤销历史（在空历史上）；本地历史不受远端应用影响", () => {
  const fresh = new BoardStore();
  fresh.applyDiff({ added: {}, removed: {}, updated: { a: [shape("a"), shape("a", 9)] } }, "remote");
  assert.equal(fresh.canUndo, false, "远端 diff 不该把撤销按钮点亮");

  const store = new BoardStore();
  store.put(shape("a"));
  const events: { diff: BoardDiff; source: string }[] = [];
  store.listen((diff, source) => events.push({ diff, source }));
  store.applyDiff({ added: {}, removed: {}, updated: { a: [shape("a"), shape("a", 9)] } }, "remote");
  assert.equal(events.length, 1);
  assert.equal(events[0]?.source, "remote");
  assert.equal(store.canUndo, true, "之前那笔本地撤销历史不该被远端应用清掉");
});

test("beginBatch/endBatch 把一个手势的多次事务并成一次撤销", () => {
  const store = new BoardStore();
  store.put(shape("a"));

  store.beginBatch();
  store.put(shape("b"));
  store.put(shape("c"));
  store.endBatch();

  assert.equal(store.canUndo, true);
  store.undo();
  assert.equal(store.has("b"), false);
  assert.equal(store.has("c"), false);
  assert.equal(store.has("a"), true, "批次之前的内容不受影响");
});

test("undo/redo 往返，且 canUndo/canRedo 状态正确", () => {
  const store = new BoardStore();
  store.put(shape("a"));
  store.put(shape("b", 5));
  assert.equal(store.canUndo, true);

  store.undo();
  assert.equal(store.has("b"), false);
  assert.equal(store.canRedo, true);
  store.redo();
  assert.equal(store.has("b"), true);
  assert.equal(store.canRedo, false);
});

test("invertDiff 交换 added/removed 并翻转 updated 的 [from, to]", () => {
  const diff: BoardDiff = {
    added: { x: shape("x") },
    removed: { y: shape("y") },
    updated: { z: [shape("z", 1), shape("z", 2)] },
  };
  const inverted = invertDiff(diff);
  assert.deepEqual(Object.keys(inverted.added), ["y"]);
  assert.deepEqual(Object.keys(inverted.removed), ["x"]);
  assert.deepEqual(inverted.updated.z[0].x, 2);
  assert.deepEqual(inverted.updated.z[1].x, 1);
});

test("composeDiff 把两段 diff 压成一段等价 diff（加后删 = 无、加后改 = 直接加）", () => {
  const a: BoardDiff = { added: { p: shape("p") }, removed: {}, updated: {} };
  const b: BoardDiff = { added: {}, removed: { p: shape("p") }, updated: {} };
  assert.equal(isDiffEmpty(composeDiff(a, b)), true, "加了又删 = 净效果为零");

  const c: BoardDiff = { added: {}, removed: {}, updated: { p: [shape("p"), shape("p", 5)] } };
  const composed = composeDiff(a, c);
  assert.deepEqual(Object.keys(composed.added), ["p"]);
  assert.equal(composed.added.p?.x, 5, "加完又改 = 一步加到位");
});

test("快照往返：loadSnapshot 换文档并清空历史", () => {
  const store = new BoardStore();
  store.put(shape("a"));
  const snapshot = store.getSnapshot();

  const other = new BoardStore();
  other.put(shape("junk"));
  other.loadSnapshot(snapshot);
  assert.deepEqual(other.ids(), ["a"]);
  assert.equal(other.canUndo, false, "换文档后旧历史必须清空");
});

test("maxZ / minZ 扫描全部记录", () => {
  const store = new BoardStore();
  store.put(shape("a"));
  store.put({ ...shape("b"), z: 7 });
  store.put({ ...shape("c"), z: -3 });
  assert.equal(store.maxZ(), 7);
  assert.equal(store.minZ(), -3);
});
