import assert from "node:assert/strict";
import test from "node:test";
import {
  looksLikeFilesystemPath,
  readNameTail,
  resolveCanvasDefaultName,
  resolveCanvasDisplayName,
} from "../src/app-shell/canvas/canvasNaming.js";

/**
 * 画布名的推导（FR-20.3 的显示侧修正）。
 *
 * 背景：工作区画布的 scopeKey 是绝对路径，之前直接当名字，界面上下拉里显示 `C:\Users\Aut-Design\.lua…`，
 * 导出文件名被转义成 `C--Users-Aut-Design-.luan-workspace-default-2026-09-23.md`。
 */

test("路径判定：出现分隔符就算（Windows 与 POSIX 都认）", () => {
  assert.equal(looksLikeFilesystemPath("C:\\Users\\me\\.luan\\workspace\\default"), true);
  assert.equal(looksLikeFilesystemPath("/home/me/project"), true);
  assert.equal(looksLikeFilesystemPath("\\\\wsl$\\Ubuntu\\home\\me\\proj"), true);
  assert.equal(looksLikeFilesystemPath("sess_01ABC"), false);
  assert.equal(looksLikeFilesystemPath("01J8XYZQ4K6N7P9R2S5T8V0W3X"), false);
  assert.equal(looksLikeFilesystemPath("我的画布"), false);
});

test("末段：结尾分隔符不影响，盘根仍给盘符", () => {
  assert.equal(readNameTail("C:\\Users\\me\\.luan\\workspace\\default"), "default");
  assert.equal(readNameTail("C:\\Users\\me\\.luan\\workspace\\default\\"), "default");
  assert.equal(readNameTail("/home/me/project"), "project");
  assert.equal(readNameTail("C:\\"), "C:");
  assert.equal(readNameTail("/"), "");
});

test("显示名：路径取末段，非路径原样", () => {
  assert.equal(
    resolveCanvasDisplayName("C:\\Users\\Aut-Design\\.luan\\workspace\\default"),
    "default",
  );
  assert.equal(resolveCanvasDisplayName("/srv/workspaces/proj-x"), "proj-x");
  assert.equal(resolveCanvasDisplayName("sess_01ABC"), "sess_01ABC");
  assert.equal(resolveCanvasDisplayName("  设计稿  "), "设计稿");
});

test("显示名：取不到名字时用兜底，不返回空串", () => {
  assert.equal(resolveCanvasDisplayName(""), "画布");
  assert.equal(resolveCanvasDisplayName("   "), "画布");
  assert.equal(resolveCanvasDisplayName("/", "画布"), "画布");
  assert.equal(resolveCanvasDisplayName("/home/me/..", "画布"), "画布");
});

test("新建画布的默认名与显示名同一条规则", () => {
  const scopeKey = "C:\\Users\\Aut-Design\\.luan\\workspace\\default";
  assert.equal(resolveCanvasDefaultName(scopeKey), resolveCanvasDisplayName(scopeKey));
  assert.equal(resolveCanvasDefaultName(scopeKey), "default");
  assert.equal(resolveCanvasDefaultName("sess_01ABC"), "sess_01ABC");
});
