import assert from "node:assert/strict";
import test from "node:test";
import { addTagPatch, removeTagPatch, selectionTagSummary } from "../src/board/boardBatchTags.js";
import type { BoardAnnotation } from "../src/board/boardAnnotations.js";
import { BoardStore } from "../src/board/engine/store.js";

/**
 * 批量打标签（FR-20.24）的用例。
 *
 * 三件事：①汇总按覆盖条数排；②批量加只返回**真正变化**的条目（不产生空 diff）；
 * ③批量删只动带着这个标签的条目。
 */

const annotation = (tags: readonly string[]): BoardAnnotation => ({ note: "", tags, title: "" });

function storeWith(): BoardStore {
  const store = new BoardStore();
  store.put({ id: "a", tags: ["参考"], typeName: "artifact", x: 0, y: 0, z: 1 });
  store.put({ id: "b", tags: ["参考", "设计"], typeName: "artifact", x: 0, y: 0, z: 2 });
  store.put({ id: "c", typeName: "artifact", x: 0, y: 0, z: 3 });
  return store;
}

test("汇总：覆盖多的靠前，同数按名字排", () => {
  const summary = selectionTagSummary([
    annotation(["参考", "设计"]),
    annotation(["参考"]),
    annotation([]),
  ]);
  assert.deepEqual(summary, [
    { count: 2, tag: "参考" },
    { count: 1, tag: "设计" },
  ]);
  assert.deepEqual(selectionTagSummary([]), []);
});

test("批量加：只返回真正变化的条目（已有的、不合法的都不进）", () => {
  const store = storeWith();
  const records = [store.get("a")!, store.get("b")!, store.get("c")!];
  assert.deepEqual(addTagPatch(records, "参考"), [{ id: "c", tags: ["参考"] }]);
  assert.deepEqual(addTagPatch(records, "#设计"), [
    { id: "a", tags: ["参考", "设计"] },
    { id: "c", tags: ["设计"] },
  ]);
  assert.deepEqual(addTagPatch(records, "   "), []);
});

test("批量加：上限到了就不再加（清洗规则与单条一致）", () => {
  const store = new BoardStore();
  const full = Array.from({ length: 12 }, (_, index) => `t${index}`);
  store.put({ id: "full", tags: full, typeName: "artifact", x: 0, y: 0, z: 1 });
  assert.deepEqual(addTagPatch([store.get("full")!], "再来一个"), []);
});

test("批量删：只动带着这个标签的条目", () => {
  const store = storeWith();
  const records = [store.get("a")!, store.get("b")!, store.get("c")!];
  assert.deepEqual(removeTagPatch(records, "设计"), [{ id: "b", tags: ["参考"] }]);
  assert.deepEqual(removeTagPatch(records, "不存在的标签"), []);
});
