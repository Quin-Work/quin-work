import assert from "node:assert/strict";
import test from "node:test";

import * as Y from "yjs";

import { timelineAssignmentId, timelineMarkId } from "@quin/shared";

import { createTimelineAnnotationsSync } from "../src/collab/timelineAnnotations.js";

/**
 * 指派与标记（PRD-Quin-Work.md FR-5.11 的后两个词）。
 *
 * 这两个动作与"批注"不同：**同一个目标上只能有一个**。所以它们的 id 是确定的
 * （`assign:<目标>` / `mark:<目标>`），后写的一方覆盖前一方；取消就是删掉那个键。
 * 这条语义如果靠随机 id，就会变成"张三派给 A、李四派给 B"两条并存——界面无法判断该听谁的。
 */

function connect(left: Y.Doc, right: Y.Doc): () => void {
  const toRight = (update: Uint8Array, origin: unknown) => {
    if (origin !== "remote") Y.applyUpdate(right, update, "remote");
  };
  const toLeft = (update: Uint8Array, origin: unknown) => {
    if (origin !== "remote") Y.applyUpdate(left, update, "remote");
  };
  left.on("update", toRight);
  right.on("update", toLeft);
  Y.applyUpdate(right, Y.encodeStateAsUpdate(left), "remote");
  Y.applyUpdate(left, Y.encodeStateAsUpdate(right), "remote");
  return () => {
    left.off("update", toRight);
    right.off("update", toLeft);
  };
}

const AUTHOR = { authorId: "u1", authorName: "张三", createdAtMs: 1_700_000_000_000 };

test("指派：id 是确定的，改派覆盖前一次（同一目标不会并存两个指派）", () => {
  const leftDoc = new Y.Doc();
  const rightDoc = new Y.Doc();
  const disconnect = connect(leftDoc, rightDoc);
  const left = createTimelineAnnotationsSync({ doc: leftDoc, onChange: () => {} });
  const right = createTimelineAnnotationsSync({ doc: rightDoc, onChange: () => {} });

  left.assign({ ...AUTHOR, assigneeId: "李四", targetId: "row-7" });
  assert.equal(left.list().length, 1);
  assert.equal(left.list()[0]?.id, timelineAssignmentId("row-7"));
  assert.equal(left.list()[0]?.assigneeId, "李四");
  assert.equal(left.list()[0]?.kind, "assign");

  right.assign({ ...AUTHOR, assigneeId: "王五", targetId: "row-7" });
  assert.equal(left.list().length, 1, "改派不该变成两条");
  assert.equal(left.list()[0]?.assigneeId, "王五", "收敛到后写的一方");
  disconnect();
});

test("取消指派是幂等的：删掉那个键，重复取消不报错也不留垃圾", () => {
  const doc = new Y.Doc();
  const sync = createTimelineAnnotationsSync({ doc, onChange: () => {} });

  sync.assign({ ...AUTHOR, assigneeId: "李四", targetId: "row-1" });
  sync.unassign("row-1");
  sync.unassign("row-1");
  assert.deepEqual(sync.list(), []);
});

test("标记：每个目标最多一个，标签由调用方给（界面负责本地化）", () => {
  const doc = new Y.Doc();
  const sync = createTimelineAnnotationsSync({ doc, onChange: () => {} });

  sync.mark({ ...AUTHOR, label: "已标记", targetId: "row-2" });
  assert.equal(sync.list()[0]?.id, timelineMarkId("row-2"));
  assert.equal(sync.list()[0]?.kind, "mark");
  assert.equal(sync.list()[0]?.text, "已标记");

  sync.unmark("row-2");
  assert.deepEqual(sync.list(), []);
});

test("指派、标记、普通批注互不干扰：三个键各归各的", () => {
  const doc = new Y.Doc();
  const sync = createTimelineAnnotationsSync({ doc, onChange: () => {} });
  const targetId = "row-9";

  sync.add({
    ...AUTHOR,
    createdAtMs: AUTHOR.createdAtMs + 1,
    id: "c1",
    targetId,
    text: "这里再看看",
  });
  sync.assign({ ...AUTHOR, assigneeId: "李四", targetId });
  sync.mark({ ...AUTHOR, label: "Marked", targetId });

  assert.deepEqual(
    sync
      .list()
      .map((annotation) => annotation.kind)
      .sort(),
    ["assign", "comment", "mark"],
  );

  // 取消指派不影响另外两条
  sync.unassign(targetId);
  assert.deepEqual(
    sync
      .list()
      .map((annotation) => annotation.kind)
      .sort(),
    ["comment", "mark"],
  );
});
