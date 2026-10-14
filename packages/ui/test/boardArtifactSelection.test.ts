import assert from "node:assert/strict";
import test from "node:test";
import { artifactDragTargets, isArtifactSelected } from "../src/board/boardArtifactSelection.js";

/**
 * 产物卡片的选择语义测试。
 *
 * 这套规则与引擎内部形状的选择保持一致（点未选中项 → 只选它；点已选中项 → 保持整组；
 * Shift 点 → 加入/移出），但卡片是 DOM，走不到引擎的指针处理，所以规则单独钉在这里。
 */

test("点未选中的卡片：只选它（拖动它自己）", () => {
  assert.deepEqual(artifactDragTargets({ additive: false, clickedId: "b", selection: ["a"] }), [
    "b",
  ]);
  assert.deepEqual(artifactDragTargets({ additive: false, clickedId: "b", selection: [] }), ["b"]);
});

test("点已选中的卡片（不按 Shift）：保持整组，于是能拖动一整组", () => {
  assert.deepEqual(
    artifactDragTargets({ additive: false, clickedId: "a", selection: ["a", "b", "c"] }),
    ["a", "b", "c"],
  );
});

test("Shift 点未选中项：加入选择", () => {
  assert.deepEqual(artifactDragTargets({ additive: true, clickedId: "c", selection: ["a", "b"] }), [
    "a",
    "b",
    "c",
  ]);
  assert.deepEqual(artifactDragTargets({ additive: true, clickedId: "a", selection: [] }), ["a"]);
});

test("Shift 点已选中项：移出选择；一个不剩就是没有可拖的东西", () => {
  assert.deepEqual(artifactDragTargets({ additive: true, clickedId: "a", selection: ["a", "b"] }), [
    "b",
  ]);
  assert.deepEqual(artifactDragTargets({ additive: true, clickedId: "a", selection: ["a"] }), []);
});

test("选中态判断：在集合里就是选中", () => {
  assert.equal(isArtifactSelected("a", ["a", "b"]), true);
  assert.equal(isArtifactSelected("c", ["a", "b"]), false);
  assert.equal(isArtifactSelected("a", []), false);
});
