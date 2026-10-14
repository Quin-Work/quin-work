import assert from "node:assert/strict";
import test from "node:test";

import {
  annotationsForTarget,
  collectTimelineAnnotations,
  countAllOpenAnnotations,
  countOpenAnnotations,
  createTimelineAnnotation,
  normalizeTimelineAnnotation,
  withResolved,
} from "../src/collab/timeline-annotations.js";

/**
 * 时间线批注的模型（PRD-Quin-Work.md FR-5.11）。
 *
 * 这一层是纯函数，但守住的是两件要紧的事：
 * ① **对端数据不可信**——CRDT 文档是多人共写、还会落盘的，畸形记录必须被丢掉而不是把列表带崩；
 * ② 展示顺序稳定（按创建时间），否则两个人同时看，列表顺序会跳。
 */

const BASE = {
  authorId: "u1",
  authorName: "张三",
  createdAtMs: 1_700_000_000_000,
  id: "a1",
  targetId: "row-3",
  text: "这里为什么改成 2 次重试？",
};

test("normalize：合法记录原样收下，缺字段/类型不对的一律丢掉", () => {
  const annotation = normalizeTimelineAnnotation(BASE);
  assert.deepEqual(annotation, { ...BASE, kind: "comment" });

  for (const broken of [
    null,
    undefined,
    "不是对象",
    { ...BASE, id: "" },
    { ...BASE, targetId: "" },
    { ...BASE, text: 42 },
    { ...BASE, authorId: "" },
    { ...BASE, authorName: undefined },
    { ...BASE, createdAtMs: "1700000000000" },
    { ...BASE, createdAtMs: Number.NaN },
  ]) {
    assert.equal(normalizeTimelineAnnotation(broken), null, `应当丢掉：${JSON.stringify(broken)}`);
  }
});

test("normalize：kind 认不出就当 comment；resolved/assigneeId 只在真给出时才有", () => {
  assert.equal(normalizeTimelineAnnotation({ ...BASE, kind: "乱写" })?.kind, "comment");
  assert.equal(normalizeTimelineAnnotation({ ...BASE, kind: "assign" })?.kind, "assign");
  assert.equal(normalizeTimelineAnnotation({ ...BASE, resolved: false })?.resolved, undefined);
  assert.equal(normalizeTimelineAnnotation({ ...BASE, resolved: true })?.resolved, true);
  assert.equal(normalizeTimelineAnnotation({ ...BASE, assigneeId: "" })?.assigneeId, undefined);
  assert.equal(normalizeTimelineAnnotation({ ...BASE, assigneeId: "u2" })?.assigneeId, "u2");
});

test("collect：丢掉畸形记录、按创建时间排序（两人同看顺序一致）", () => {
  const collected = collectTimelineAnnotations([
    { ...BASE, createdAtMs: 3, id: "c" },
    null,
    { ...BASE, createdAtMs: 1, id: "a" },
    { ...BASE, createdAtMs: 2, id: "b" },
    { 这不是: "批注" },
  ]);
  assert.deepEqual(
    collected.map((annotation) => annotation.id),
    ["a", "b", "c"],
  );
});

test("目标过滤与未处理计数：角标只数未处理的那几条", () => {
  const list = [
    createTimelineAnnotation({ ...BASE, id: "a1", targetId: "row-3" }),
    withResolved(
      createTimelineAnnotation({
        ...BASE,
        id: "a2",
        targetId: "row-3",
        createdAtMs: 1_700_000_001_000,
      }),
      true,
    ),
    createTimelineAnnotation({
      ...BASE,
      id: "a3",
      targetId: "row-9",
      createdAtMs: 1_700_000_002_000,
    }),
  ];

  assert.equal(annotationsForTarget(list, "row-3").length, 2);
  assert.equal(countOpenAnnotations(list, "row-3"), 1, "已处理的不该计入角标");
  assert.equal(countOpenAnnotations(list, "row-none"), 0);
  assert.equal(countAllOpenAnnotations(list), 2);
});

test("标记已处理是纯函数：不改原对象，取消处理时把字段删掉（不留 resolved:false）", () => {
  const original = createTimelineAnnotation(BASE);
  const resolved = withResolved(original, true);
  assert.equal(original.resolved, undefined, "原对象不该被改");
  assert.equal(resolved.resolved, true);

  const back = withResolved(resolved, false);
  assert.equal(back.resolved, undefined);
  assert.equal("resolved" in back, false);
});
