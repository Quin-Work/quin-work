import assert from "node:assert/strict";
import test from "node:test";
import { COLLABORATION_TAG } from "lexical";
import { resolveEditorChangeMirrorMode } from "../src/collab/editorChangeMirroring.js";

/**
 * 编辑器变更的镜像时机（PRD FR-5.10 / D8）。
 *
 * 两条都要守住，缺一条都会出事：
 * - **远端更新推迟一拍**：否则同步 setState 与协同绑定回灌在同一批次互相触发（真机 max update depth）；
 * - **但不能跳过**：`textRef`（提交与自动保存读它）靠这条 onChange 保持新鲜，
 *   跳过就变成"协作者打的字我提交时丢了"——比卡死更隐蔽的正确性 bug。
 */

test("远端协同更新：推迟一拍镜像（切断同步环路）", () => {
  assert.equal(resolveEditorChangeMirrorMode({ tags: new Set([COLLABORATION_TAG]) }), "deferred");
});

test("本地输入与程序化改写：同步镜像（用户的字要立刻进草稿状态）", () => {
  assert.equal(resolveEditorChangeMirrorMode({ tags: new Set() }), "sync");
  assert.equal(
    resolveEditorChangeMirrorMode({ tags: new Set(["quin-programmatic-update"]) }),
    "sync",
  );
});

test("带其它标签的远端更新仍然推迟（标签集合里只要含协同标签就成立）", () => {
  assert.equal(
    resolveEditorChangeMirrorMode({ tags: new Set(["history-merge", COLLABORATION_TAG]) }),
    "deferred",
  );
});
