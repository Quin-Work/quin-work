import assert from "node:assert/strict";
import test from "node:test";

import * as Y from "yjs";

import { createTimelineAnnotationsSync } from "../src/collab/timelineAnnotations.js";

/**
 * 批注与协作文档的合流（PRD-Luan-Work.md FR-5.11）。
 *
 * 手法与仓库里既有的协作用例一致：**两个裸 `Y.Doc` 对拉 update**，不经过 socket——
 * 传输层（增量、晚到者全量、持久化）在 `@luan/collab` 的用例里已经覆盖，这里只验"批注怎么合"。
 */

function connect(left: Y.Doc, right: Y.Doc): () => void {
  const syncLeft = (update: Uint8Array, origin: unknown) => {
    if (origin !== "remote") Y.applyUpdate(right, update, "remote");
  };
  const syncRight = (update: Uint8Array, origin: unknown) => {
    if (origin !== "remote") Y.applyUpdate(left, update, "remote");
  };
  left.on("update", syncLeft);
  right.on("update", syncRight);
  // 首次对齐
  Y.applyUpdate(right, Y.encodeStateAsUpdate(left), "remote");
  Y.applyUpdate(left, Y.encodeStateAsUpdate(right), "remote");
  return () => {
    left.off("update", syncLeft);
    right.off("update", syncRight);
  };
}

function draftOf(overrides: { id: string; targetId?: string; text?: string; author?: string }) {
  return {
    authorId: overrides.author ?? "u1",
    authorName: overrides.author ?? "张三",
    createdAtMs: 1_700_000_000_000,
    id: overrides.id,
    targetId: overrides.targetId ?? "row-1",
    text: overrides.text ?? "这里为什么改成 2 次重试？",
  };
}

test("两条不同批注并发写入：两边都保留（按 id 各自合并，不互相覆盖）", () => {
  const leftDoc = new Y.Doc();
  const rightDoc = new Y.Doc();
  const disconnect = connect(leftDoc, rightDoc);
  const left = createTimelineAnnotationsSync({ doc: leftDoc, onChange: () => {} });
  const right = createTimelineAnnotationsSync({ doc: rightDoc, onChange: () => {} });

  left.add(draftOf({ author: "u1", id: "a1" }));
  right.add(draftOf({ author: "u2", id: "a2", targetId: "row-2" }));

  assert.deepEqual(
    left
      .list()
      .map((item) => item.id)
      .sort(),
    ["a1", "a2"],
  );
  assert.deepEqual(
    right
      .list()
      .map((item) => item.id)
      .sort(),
    ["a1", "a2"],
  );
  disconnect();
});

test("标记已处理会同步过去；取消标记后字段被删掉（不留 resolved:false）", () => {
  const leftDoc = new Y.Doc();
  const rightDoc = new Y.Doc();
  const disconnect = connect(leftDoc, rightDoc);
  const left = createTimelineAnnotationsSync({ doc: leftDoc, onChange: () => {} });
  const right = createTimelineAnnotationsSync({ doc: rightDoc, onChange: () => {} });

  left.add(draftOf({ id: "a1" }));
  left.setResolved("a1", true);
  assert.equal(right.list()[0]?.resolved, true, "标记要同步到对端");

  right.setResolved("a1", false);
  assert.equal(left.list()[0]?.resolved, undefined);
  assert.equal("resolved" in (left.list()[0] ?? {}), false);
  disconnect();
});

test("删除在对端也生效；同一 id 重复添加以先到的为准", () => {
  const leftDoc = new Y.Doc();
  const rightDoc = new Y.Doc();
  const disconnect = connect(leftDoc, rightDoc);
  const left = createTimelineAnnotationsSync({ doc: leftDoc, onChange: () => {} });
  const right = createTimelineAnnotationsSync({ doc: rightDoc, onChange: () => {} });

  left.add(draftOf({ id: "a1", text: "先写的" }));
  const second = left.add(draftOf({ id: "a1", text: "后写的" }));
  assert.equal(second.text, "先写的", "返回的是已在文档里的那一条");
  assert.equal(left.list().length, 1);

  right.remove("a1");
  assert.deepEqual(left.list(), []);
  disconnect();
});

test("变更通知：本地写与远端写都会触发 onChange，destroy 之后不再触发", () => {
  const leftDoc = new Y.Doc();
  const rightDoc = new Y.Doc();
  const disconnect = connect(leftDoc, rightDoc);
  let leftCalls = 0;
  const left = createTimelineAnnotationsSync({
    doc: leftDoc,
    onChange: () => {
      leftCalls += 1;
    },
  });
  const right = createTimelineAnnotationsSync({ doc: rightDoc, onChange: () => {} });

  left.add(draftOf({ id: "a1" }));
  const afterLocal = leftCalls;
  assert.ok(afterLocal >= 1, "本地写要触发");

  right.add(draftOf({ id: "a2" }));
  assert.ok(leftCalls > afterLocal, "远端写也要触发（否则界面不会刷新）");

  left.destroy();
  const before = leftCalls;
  right.add(draftOf({ id: "a3" }));
  assert.equal(leftCalls, before, "destroy 之后不再回调");
  disconnect();
});

test("脏数据：文档里出现畸形记录时不进列表，也不抛错（多人共写 + 落盘过的文档里真会有）", () => {
  const doc = new Y.Doc();
  const sync = createTimelineAnnotationsSync({ doc, onChange: () => {} });
  const map = doc.getMap<unknown>("annotations");
  map.set("good", draftOf({ id: "good" }));
  map.set("broken-type", { id: "broken-type", text: 42 });
  map.set("not-object", "字符串");

  assert.deepEqual(
    sync.list().map((item) => item.id),
    ["good"],
  );
  // 标记一条不存在的批注：只留日志，不抛错、不造出一条空记录。
  sync.setResolved("missing", true);
  assert.equal(sync.list().length, 1);
});
