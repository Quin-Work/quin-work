import assert from "node:assert/strict";
import test from "node:test";
import {
  ALL_KINDS,
  boardKindOptions,
  boardSessionOptions,
  recordsOfKind,
  recordsOfSession,
  shortSessionLabel,
} from "../src/board/boardFilters.js";
import { BoardStore } from "../src/board/engine/store.js";
import type { CanvasArtifactItem } from "../src/app-shell/canvas/canvasArtifactItem.js";

/**
 * 按类型筛选（FR-20.17 / 20.25）的用例。
 *
 * 三件事：①产物按 `docKind`、形状按类型分别归类；②条数与排序（多的靠前）；
 * ③只算看得见的，"全部"不是一个筛选结果。
 */

const label = (id: string): string => `<${id}>`;

const ITEMS: readonly CanvasArtifactItem[] = [
  {
    height: 10,
    id: "img",
    render: () => null,
    source: { docKind: "image", kindLabel: "图片" },
    title: "截图",
    width: 10,
  },
  {
    height: 10,
    id: "doc",
    render: () => null,
    source: { kindLabel: "文件" },
    title: "报告",
    width: 10,
  },
];

function storeWith(): BoardStore {
  const store = new BoardStore();
  store.put({ id: "artifact:img", sourceId: "img", typeName: "artifact", x: 0, y: 0, z: 1 });
  store.put({ id: "artifact:doc", sourceId: "doc", typeName: "artifact", x: 0, y: 0, z: 2 });
  store.put({
    id: "shape:draw1",
    props: { pts: [] },
    rot: 0,
    type: "draw",
    typeName: "shape",
    x: 0,
    y: 0,
    z: 3,
  });
  store.put({
    id: "shape:draw2",
    props: { pts: [] },
    rot: 0,
    type: "draw",
    typeName: "shape",
    x: 0,
    y: 0,
    z: 4,
  });
  store.put({
    hidden: true,
    id: "shape:hidden",
    props: { pts: [] },
    rot: 0,
    type: "draw",
    typeName: "shape",
    x: 0,
    y: 0,
    z: 5,
  });
  return store;
}

test("归类：产物按 docKind、形状按类型；没有 docKind 的当文件", () => {
  const options = boardKindOptions({ items: ITEMS, label, store: storeWith() });
  assert.deepEqual(options, [
    { count: 2, id: "shape:draw", label: "<canvas.board.tool.draw>" },
    { count: 1, id: "kind:file", label: "文件" },
    { count: 1, id: "kind:image", label: "图片" },
  ]);
});

test("只算看得见的：藏起来的形状不进筛选项", () => {
  const options = boardKindOptions({ items: ITEMS, label, store: storeWith() });
  assert.equal(options.find((option) => option.id === "shape:draw")?.count, 2);
});

test("选出某一类：只给这一类、且看得见的记录", () => {
  const store = storeWith();
  assert.deepEqual(recordsOfKind({ items: ITEMS, kindId: "shape:draw", store }), [
    "shape:draw1",
    "shape:draw2",
  ]);
  assert.deepEqual(recordsOfKind({ items: ITEMS, kindId: "kind:image", store }), ["artifact:img"]);
  assert.deepEqual(recordsOfKind({ items: ITEMS, kindId: "kind:video", store }), []);
  assert.deepEqual(recordsOfKind({ items: ITEMS, kindId: ALL_KINDS, store }), []);
});

const SESSION_ITEMS: readonly CanvasArtifactItem[] = [
  {
    height: 10,
    id: "s1",
    render: () => null,
    source: { kindLabel: "图片", sourceSessionId: "session-aaaaaaaa" },
    title: "甲的图",
    width: 10,
  },
  {
    height: 10,
    id: "s2",
    render: () => null,
    source: { kindLabel: "图片", sourceSessionId: "session-aaaaaaaa" },
    title: "甲的图二",
    width: 10,
  },
  {
    height: 10,
    id: "s3",
    render: () => null,
    source: { kindLabel: "文件", sourceSessionId: "session-bbbbbbbb" },
    title: "乙的文件",
    width: 10,
  },
  {
    height: 10,
    id: "s4",
    render: () => null,
    source: { kindLabel: "文件" },
    title: "没有来源",
    width: 10,
  },
];

test("来源会话：按 sourceSessionId 归类，标签只留末尾几位", () => {
  const store = new BoardStore();
  for (const item of SESSION_ITEMS) {
    store.put({
      id: `artifact:${item.id}`,
      sourceId: item.id,
      typeName: "artifact",
      x: 0,
      y: 0,
      z: 1,
    });
  }
  assert.deepEqual(boardSessionOptions({ items: SESSION_ITEMS, store }), [
    { count: 2, id: "session-aaaaaaaa", label: "…aaaaaaaa" },
    { count: 1, id: "session-bbbbbbbb", label: "…bbbbbbbb" },
  ]);
  assert.equal(shortSessionLabel("short"), "short");
});

test("来源会话：选出这一个会话的产物（没有来源的不进任何一批）", () => {
  const store = new BoardStore();
  for (const item of SESSION_ITEMS) {
    store.put({
      id: `artifact:${item.id}`,
      sourceId: item.id,
      typeName: "artifact",
      x: 0,
      y: 0,
      z: 1,
    });
  }
  assert.deepEqual(
    recordsOfSession({ items: SESSION_ITEMS, sessionId: "session-aaaaaaaa", store }),
    ["artifact:s1", "artifact:s2"],
  );
  assert.deepEqual(
    recordsOfSession({ items: SESSION_ITEMS, sessionId: "session-cccccccc", store }),
    [],
  );
});
