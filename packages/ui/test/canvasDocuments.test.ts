import assert from "node:assert/strict";
import test from "node:test";
import type { CanvasDocument, CanvasDocumentSummary } from "@quin/services";
import {
  activeCanvasStorageKey,
  readActiveCanvasId,
  writeActiveCanvasId,
} from "../src/app-shell/canvas/canvasActiveDocument.js";
import {
  applyCreatedSummary,
  applyDeletedSummary,
  applyRenamedSummary,
  nextCanvasName,
  sortCanvasSummaries,
} from "../src/app-shell/canvas/canvasDocuments.js";

/**
 * 多画布列表的状态变换（PRD-Quin-Work.md FR-20.3）。
 *
 * 这一层解决的是"改完本地要立刻一致"：新建/重命名/删除之后列表必须**马上**对，
 * 而又不能把服务返回的事实丢掉（服务是权威）。顺带把排序规则钉住——
 * 列表顺序在两次渲染间跳动是最容易被当成"有 bug"的那种现象。
 */

const summary = (
  id: string,
  name: string,
  updatedAt: string,
  nodeCount = 0,
): CanvasDocumentSummary => ({
  createdAt: "2026-01-01T00:00:00.000Z",
  id,
  name,
  nodeCount,
  updatedAt,
});

const document = (id: string, name: string, updatedAt: string, nodeCount = 0): CanvasDocument => ({
  createdAt: "2026-01-01T00:00:00.000Z",
  id,
  name,
  nodes: Array.from({ length: nodeCount }, (_, index) => ({
    artifactUri: `quin-artifact://s/${index}`,
    fit: "contain" as const,
    height: 10,
    id: `n${index}`,
    kind: "image" as const,
    width: 10,
    x: 0,
    y: 0,
    zIndex: index,
  })),
  updatedAt,
  version: 1,
  viewport: { x: 0, y: 0, zoom: 1 },
  workspaceId: "ws",
});

test("排序：最近更新的在前；同一时间戳按 id 稳定（否则列表看着在跳）", () => {
  const sorted = sortCanvasSummaries([
    summary("b", "乙", "2026-02-01T00:00:00.000Z"),
    summary("c", "丙", "2026-03-01T00:00:00.000Z"),
    summary("a", "甲", "2026-02-01T00:00:00.000Z"),
  ]);
  assert.deepEqual(
    sorted.map((entry) => entry.id),
    ["c", "a", "b"],
  );
});

test("新建：插入并排到最前；同 id 的旧条目被替换（不出现两条）", () => {
  const created = document("new", "画布 2", "2026-03-05T00:00:00.000Z", 2);
  const merged = applyCreatedSummary(
    [summary("old", "画布", "2026-03-01T00:00:00.000Z"), summary("new", "旧名字", "2026-01-01T00:00:00.000Z")],
    created,
  );
  assert.deepEqual(
    merged.map((entry) => entry.id),
    ["new", "old"],
  );
  assert.equal(merged[0]?.name, "画布 2");
  assert.equal(merged[0]?.nodeCount, 2, "节点数取自服务返回的文档");
});

test("重命名：名字与 updatedAt 都跟着服务走（因此它跳到列表最前）", () => {
  const renamed = applyRenamedSummary(
    [summary("a", "甲", "2026-01-01T00:00:00.000Z"), summary("b", "乙", "2026-03-01T00:00:00.000Z")],
    document("a", "甲（改过）", "2026-04-01T00:00:00.000Z"),
  );
  assert.deepEqual(
    renamed.map((entry) => entry.id),
    ["a", "b"],
  );
  assert.equal(renamed[0]?.name, "甲（改过）");
});

test("删除：只移除那一条；删了当前这张时列表不擅自改成别的", () => {
  const before = [summary("a", "甲", "2026-03-01T00:00:00.000Z"), summary("b", "乙", "2026-02-01T00:00:00.000Z")];
  const after = applyDeletedSummary(before, "a");
  assert.deepEqual(
    after.map((entry) => entry.id),
    ["b"],
  );
  assert.deepEqual(applyDeletedSummary(before, "不存在"), before, "删不存在的 id 时列表原样");
});

test("新画布命名：取最小的未占用序号（删掉中间一张之后再建不会撞名）", () => {
  assert.equal(nextCanvasName([], "画布"), "画布");
  assert.equal(nextCanvasName(["画布"], "画布"), "画布 2");
  // 已有 画布、画布 3 ⇒ 空出来的 2 要补上，而不是继续往后加到 4。
  assert.equal(nextCanvasName(["画布", "画布 3"], "画布"), "画布 2");
  assert.equal(nextCanvasName(["画布", "画布 2"], "画布"), "画布 3");
});

test("记住上次看的画布：按 scopeKey 分区、坏数据当没记住、写入失败不打断", () => {
  const data: Record<string, string> = {};
  const storage = {
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };

  assert.equal(readActiveCanvasId(storage, "sess_1"), undefined, "没记住时返回 undefined（调用方回落到默认那张）");
  writeActiveCanvasId(storage, "sess_1", "canvas-2");
  writeActiveCanvasId(storage, "sess_2", "canvas-9");
  assert.equal(readActiveCanvasId(storage, "sess_1"), "canvas-2");
  assert.equal(readActiveCanvasId(storage, "sess_2"), "canvas-9", "不同 scope 互不覆盖");
  assert.equal(activeCanvasStorageKey("sess_1"), "quin-canvas-active:sess_1");

  // 非法 id（不是白名单字符，例如别的代码写进去的路径）当没记住：传给服务只会被拒，而用户看到的是"打不开"。
  data[activeCanvasStorageKey("sess_3")] = "../escape";
  assert.equal(readActiveCanvasId(storage, "sess_3"), undefined);
  data[activeCanvasStorageKey("sess_4")] = "   ";
  assert.equal(readActiveCanvasId(storage, "sess_4"), undefined);

  // 读/写失败都不能抛：隐私模式与配额满都会让 localStorage 抛错。
  const throwing = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("quota");
    },
  };
  assert.equal(readActiveCanvasId(throwing, "sess_5"), undefined);
  writeActiveCanvasId(throwing, "sess_5", "canvas-x");
  assert.equal(readActiveCanvasId(undefined, "sess_6"), undefined, "没有存储时也照常工作");
});
