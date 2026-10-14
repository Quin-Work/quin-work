import assert from "node:assert/strict";
import test from "node:test";
import {
  BOARD_ANNOTATION_LIMITS,
  addTag,
  clampNote,
  clampTitle,
  displayTitle,
  normalizeTag,
  readAnnotation,
  removeTag,
} from "../src/board/boardAnnotations.js";
import { derivedTitleOf } from "../src/board/boardListNodes.js";
import { buildBoardNodeListMarkdown } from "../src/board/boardNodeList.js";
import { findBoardMatches, searchableTextOf } from "../src/board/boardSearch.js";
import { BoardStore } from "../src/board/engine/store.js";

/**
 * 记录级注释（FR-20.14：重命名 / 标签 / 备注）的用例。
 *
 * 注释写在记录自己身上（`title` / `tags` / `note`），于是这里要钉两件事：
 * ①清洗规则（长度、条数、`#` 前缀、重复）；②注释**真的被别处用上**——搜索能搜到、清单里带出来、
 * 显示标题优先用户改过的那个。
 */

function storeWith(): BoardStore {
  const store = new BoardStore();
  store.put({
    id: "artifact:a",
    typeName: "artifact",
    h: 100,
    sourceId: "a",
    title: "会议纪要",
    w: 200,
    x: 0,
    y: 0,
    z: 1,
  });
  return store;
}

test("读注释：缺字段、错类型都当空（旧文档照样可读）", () => {
  assert.deepEqual(readAnnotation({ id: "a", typeName: "asset", z: 1 }), {
    note: "",
    tags: [],
    title: "",
  });
  assert.deepEqual(readAnnotation({ id: "a", note: 7, tags: ["x", 3], typeName: "asset", z: 1 }), {
    note: "",
    tags: ["x"],
    title: "",
  });
});

test("标题清洗：去首尾空白 + 截断；空串是合法值（= 用原名）", () => {
  assert.equal(clampTitle("  我的图  "), "我的图");
  assert.equal(clampTitle(""), "");
  assert.equal(clampTitle("x".repeat(500)).length, BOARD_ANNOTATION_LIMITS.maxTitleChars);
});

test("备注清洗：只截断，不去换行（备注可以多行）", () => {
  const long = "行\n".repeat(2000);
  assert.equal(clampNote(long).length, BOARD_ANNOTATION_LIMITS.maxNoteChars);
  assert.equal(clampNote("a\nb"), "a\nb");
});

test("标签清洗：去 # 前缀与空白；空的、重复的、超条数的都不进", () => {
  assert.equal(normalizeTag("  #设计  "), "设计");
  assert.equal(normalizeTag("#"), null);
  assert.equal(normalizeTag("   "), null);
  assert.equal(normalizeTag("x".repeat(100))?.length, BOARD_ANNOTATION_LIMITS.maxTagChars);

  assert.deepEqual(addTag(["设计"], "设计"), ["设计"]);
  assert.deepEqual(addTag(["设计"], "#参考"), ["设计", "参考"]);
  assert.deepEqual(addTag(["设计"], "  "), ["设计"]);
  const full = Array.from({ length: BOARD_ANNOTATION_LIMITS.maxTags }, (_, index) => `t${index}`);
  assert.deepEqual(addTag(full, "再来一个"), full);
  assert.deepEqual(removeTag(["a", "b"], "a"), ["b"]);
});

test("显示标题：用户改过的优先，空串退回派生标题", () => {
  assert.equal(displayTitle({ note: "", tags: [], title: "我改的名字" }, "派生名"), "我改的名字");
  assert.equal(displayTitle({ note: "", tags: [], title: "" }, "派生名"), "派生名");
});

test("派生标题：产物用条目标题、形状用它的字，都没有就用 id", () => {
  const store = storeWith();
  assert.equal(derivedTitleOf(store.get("artifact:a")!, "会议纪要"), "会议纪要");
  assert.equal(derivedTitleOf(store.get("artifact:a")!, undefined), "artifact:a");
  const shape = {
    id: "shape:t",
    props: { text: "第一行\n第二行" },
    rot: 0,
    type: "text",
    typeName: "shape",
    x: 0,
    y: 0,
    z: 1,
  } as never;
  assert.equal(derivedTitleOf(shape as never, undefined), "第一行");
});

test("注释真的被用上：搜索能搜到标签与备注", () => {
  const store = storeWith();
  store.update("artifact:a", { note: "这张留着做对比", tags: ["设计", "参考"] });
  assert.deepEqual(findBoardMatches(store, "对比"), ["artifact:a"]);
  assert.deepEqual(findBoardMatches(store, "设计"), ["artifact:a"]);
  assert.equal(searchableTextOf(store.get("artifact:a")!).includes("会议纪要"), true);
});

test("注释真的被用上：清单里带出改过的名字与标签", () => {
  const markdown = buildBoardNodeListMarkdown({
    exportedAt: "t",
    nodes: [
      {
        bounds: { h: 1, w: 1, x: 0, y: 0 },
        id: "a",
        kindLabel: "图片",
        tags: ["设计", "参考"],
        title: "我改的名字",
      },
    ],
  });
  assert.equal(markdown.includes("- 我改的名字 (图片) #设计 #参考"), true);
});
