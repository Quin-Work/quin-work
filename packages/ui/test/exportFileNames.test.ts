import assert from "node:assert/strict";
import test from "node:test";
import { boardImageFileName, boardNodeListFileName } from "../src/board/exportFileNames.js";

/**
 * 导出文件名规则的用例（FR-20.26）。
 *
 * 从旧引擎的 `canvasNodeList` / `canvasImageExport` 搬过来时，那两份用例随实现一起删了，
 * 所以规则本身在这里重新钉一遍——它是**跨引擎一致**的东西，不该因为删代码而失去覆盖。
 */

const DATE = new Date("2026-09-23T00:00:00.000Z");

test("清单：`<画布名>-<日期>.md`", () => {
  assert.equal(boardNodeListFileName("我的画布", DATE), "我的画布-2026-09-23.md");
  assert.equal(boardNodeListFileName("", DATE), "canvas-2026-09-23.md");
  assert.equal(boardNodeListFileName("   ", DATE), "canvas-2026-09-23.md");
});

test("图片：`<画布名>-<日期>.png` / `.svg`", () => {
  assert.equal(boardImageFileName("我的画布", "png", DATE), "我的画布-2026-09-23.png");
  assert.equal(boardImageFileName("我的画布", "svg", DATE), "我的画布-2026-09-23.svg");
});

test("禁止字符与控制字符换成横线，反斜杠也在内", () => {
  const name = `C:${String.fromCharCode(92)}Users${String.fromCharCode(92)}me${String.fromCharCode(10)}图`;
  const file = boardNodeListFileName(name, DATE);
  assert.equal(file.includes(":"), false);
  assert.equal(file.includes(String.fromCharCode(92)), false);
  assert.equal(file.includes(String.fromCharCode(10)), false);
  assert.equal(file.endsWith(".md"), true);
});

test("首尾的点去掉、长度截到 60（Windows 上以点结尾的名字会被截掉）", () => {
  assert.equal(boardNodeListFileName(".我的画布.", DATE), "我的画布-2026-09-23.md");
  const long = boardNodeListFileName("x".repeat(200), DATE);
  assert.equal(long.slice(0, 60).length, 60);
  assert.equal(long.slice(60, 62), "-2");
});
