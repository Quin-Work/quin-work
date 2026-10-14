import assert from "node:assert/strict";
import test from "node:test";
import type { CanvasArtifactItem } from "../src/app-shell/canvas/canvasArtifactItem.js";
import {
  addCanvasPin,
  canvasDocKindForArtifact,
  canvasPinTargetFromCanvasItem,
  canvasPinTargetFromWorkflowArtifact,
  removeCanvasPin,
  toggleCanvasPin,
  workflowArtifactCanvasItemId,
} from "../src/app-shell/canvas/canvasPinArtifact.js";
import {
  MAX_PINNED_ARTIFACTS,
  pinnedArtifactsStorageKey,
  readPinnedArtifacts,
} from "../src/app-shell/canvas/canvasPinnedArtifacts.js";

/**
 * 从产物侧一键上画布（PRD FR-20.15）。
 *
 * 三条约定的用法都在屏幕上看得见，所以逐条钉住：
 *   ① **切换语义**：未钉住点一次钉上、已钉住再点取消；方向按**清单**判，
 *      再点一次的结果是「这次真的发生了什么」，不是按钮自己以为的状态；
 *   ② **按 scopeKey 分区**：产物侧写哪个分区，画布就读哪个——写错分区会变成
 *      「我钉了但画布上没有」；
 *   ③ **上限如实**：到顶丢**最旧**的那一件，并把被挤掉的那一件（id + 标题）报出来，
 *      调用方据此提示用户，而不是静默当成成功。
 */

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

function target(id: string, title = id) {
  return { docKind: "image" as const, id, title };
}

test("未钉住点一次即钉上；已钉住再点即取消（同一个按钮的两个状态）", () => {
  const storage = memoryStorage();

  assert.equal(
    toggleCanvasPin({ scopeKey: "ws-a", storage, target: target("artifact-1", "周报") }).action,
    "pinned",
  );
  const pinned = readPinnedArtifacts(storage, "ws-a");
  assert.deepEqual(
    pinned.map((item) => item.id),
    ["artifact-1"],
  );
  assert.equal(pinned[0]?.title, "周报", "标题照抄，不丢");

  assert.equal(
    toggleCanvasPin({ scopeKey: "ws-a", storage, target: target("artifact-1", "周报") }).action,
    "unpinned",
  );
  assert.deepEqual(readPinnedArtifacts(storage, "ws-a"), []);
});

test("同一件重复钉只出一条：第二次返回 unchanged，不清空也不重复", () => {
  const storage = memoryStorage();
  const input = { scopeKey: "ws-a", storage, target: target("artifact-1") };

  assert.equal(addCanvasPin(input).action, "pinned");
  const second = addCanvasPin(input);
  assert.equal(second.action, "unchanged");
  assert.equal("evicted" in second, false, "没写成也没什么被挤掉");
  assert.deepEqual(
    readPinnedArtifacts(storage, "ws-a").map((item) => item.id),
    ["artifact-1"],
  );
});

test("取消钉住一件本来就不在清单里的产物：报 unchanged，清单一点也不动", () => {
  const storage = memoryStorage();
  addCanvasPin({ scopeKey: "ws-a", storage, target: target("keep") });

  const result = removeCanvasPin({ id: "missing", scopeKey: "ws-a", storage });
  assert.equal(result.action, "unchanged");
  assert.equal(result.evicted, undefined);
  assert.deepEqual(
    readPinnedArtifacts(storage, "ws-a").map((item) => item.id),
    ["keep"],
  );
});

test("按 scopeKey 分区：A 分区钉下的产物，B 分区读不到，两个键互不影响", () => {
  const storage = memoryStorage();
  assert.equal(
    addCanvasPin({ scopeKey: "ws-a", storage, target: target("artifact-1") }).action,
    "pinned",
  );

  assert.deepEqual(
    readPinnedArtifacts(storage, "ws-a").map((item) => item.id),
    ["artifact-1"],
  );
  assert.deepEqual(readPinnedArtifacts(storage, "ws-b"), []);
  assert.notEqual(pinnedArtifactsStorageKey("ws-a"), pinnedArtifactsStorageKey("ws-b"));

  // 在 B 分区取消钉住不该动到 A 分区。
  assert.equal(
    removeCanvasPin({ id: "artifact-1", scopeKey: "ws-b", storage }).action,
    "unchanged",
  );
  assert.deepEqual(
    readPinnedArtifacts(storage, "ws-a").map((item) => item.id),
    ["artifact-1"],
  );
});

test("到上限时丢最旧的那一件，并把被挤掉的那一件如实报出来（id + 标题）", () => {
  const storage = memoryStorage();
  for (let index = 0; index < MAX_PINNED_ARTIFACTS; index += 1) {
    addCanvasPin({
      scopeKey: "ws-a",
      storage,
      target: target(`old-${index}`, `旧件 ${index}`),
    });
  }

  const result = addCanvasPin({
    scopeKey: "ws-a",
    storage,
    target: target("newest", "新件"),
  });
  assert.equal(result.action, "pinned");
  assert.deepEqual(result.evicted, { id: "old-0", title: "旧件 0" });

  const pinned = readPinnedArtifacts(storage, "ws-a");
  assert.equal(pinned.length, MAX_PINNED_ARTIFACTS, "上限没有被撑破");
  assert.equal(pinned[0]?.id, "newest", "新钉的那一件在最前");
  assert.equal(
    pinned.some((item) => item.id === "old-0"),
    false,
    "被挤掉的那一件确实不在清单里了",
  );
  assert.equal(
    pinned.some((item) => item.id === "old-1"),
    true,
    "只丢最旧的一件，其余照旧",
  );
});

test("产物种类 → 画布节点种类：预置看板按 kind，file 按 content type 分 html / 图片 / 视频", () => {
  assert.equal(canvasDocKindForArtifact({ kind: "markdown" }), "markdown");
  assert.equal(canvasDocKindForArtifact({ kind: "chart" }), "chart");
  assert.equal(canvasDocKindForArtifact({ kind: "board" }), "board");
  assert.equal(
    canvasDocKindForArtifact({ kind: "file", contentType: "text/html; charset=utf-8" }),
    "html",
  );
  assert.equal(canvasDocKindForArtifact({ kind: "file", contentType: "image/png" }), "image");
  assert.equal(canvasDocKindForArtifact({ kind: "file", contentType: "video/mp4" }), "video");
  assert.equal(canvasDocKindForArtifact({ kind: "file", contentType: "application/pdf" }), "file");
  assert.equal(canvasDocKindForArtifact({ kind: "file" }), "file");
});

test("工作流产物的条目 id 与画布条目同口径（run:产物），元信息照抄、缺则不编", () => {
  assert.equal(workflowArtifactCanvasItemId("run-1", "report"), "run-1:report");

  assert.deepEqual(
    canvasPinTargetFromWorkflowArtifact({
      artifact: {
        bytes: 2048,
        contentType: "text/html; charset=utf-8",
        id: "report",
        kind: "file",
        sourcePath: "out/report.html",
        title: " 周报 ",
      },
      kindLabel: "文件",
      runId: "run-1",
      sourceSessionId: "session-1",
    }),
    {
      docKind: "html",
      id: "run-1:report",
      kindLabel: "文件",
      mimeType: "text/html; charset=utf-8",
      path: "out/report.html",
      sizeBytes: 2048,
      sourceSessionId: "session-1",
      title: "周报",
    },
  );

  // 元数据缺席（老 CLI / 冷恢复）：标题兜底到 id，且**不编造**句柄。
  assert.deepEqual(
    canvasPinTargetFromWorkflowArtifact({
      artifact: { id: "table-1", kind: "table" },
      kindLabel: "表格",
      runId: "run-2",
    }),
    { docKind: "table", id: "run-2:table-1", kindLabel: "表格", title: "table-1" },
  );
});

test("画布条目编成可钉记录：句柄照抄；条目已不在清单里时退化成只有标题的文件卡", () => {
  const item: CanvasArtifactItem = {
    height: 280,
    id: "tool-1",
    render: () => null,
    title: "图表",
    width: 380,
    source: {
      docKind: "image",
      kindLabel: "图片",
      mimeType: "image/png",
      sizeBytes: 10,
      sourceSessionId: "session-1",
      uri: "quin-artifact://artifact-1",
    },
  };
  assert.deepEqual(canvasPinTargetFromCanvasItem({ id: "tool-1", item }), {
    docKind: "image",
    id: "tool-1",
    kindLabel: "图片",
    mimeType: "image/png",
    sizeBytes: 10,
    sourceSessionId: "session-1",
    title: "图表",
    uri: "quin-artifact://artifact-1",
  });

  assert.deepEqual(canvasPinTargetFromCanvasItem({ id: "gone-1" }), {
    docKind: "file",
    id: "gone-1",
    kindLabel: "gone-1",
    title: "gone-1",
  });
});
