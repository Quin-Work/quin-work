import assert from "node:assert/strict";
import test from "node:test";
import {
  shouldIncludeInspectElementMenuItem,
  shouldShowDesktopContextMenu,
} from "../src/main/desktopContextMenu.js";

/**
 * 界面右键菜单策略（2026-09 用户要求：生产不出现右键菜单）。
 *
 * 挡的是两类回归：
 *   ① 打包后仍然弹菜单——用户右键就看到一个带英文调试项的菜单；
 *   ② `Inspect Element` 又变成默认项——开发时每次右键都看到它。
 * 这两条只能在真机上观察，所以判定抽成纯函数在这里钉住。
 */

test("生产（isPackaged=true）：任何情况下都不弹右键菜单", () => {
  assert.equal(shouldShowDesktopContextMenu({ isPackaged: true, hasMenuItems: true }), false);
  assert.equal(shouldShowDesktopContextMenu({ isPackaged: true, hasMenuItems: false }), false);
  assert.equal(
    shouldIncludeInspectElementMenuItem({ isPackaged: true, inspectFlag: "1" }),
    false,
    "即使带着调试开关，打包后的构建也不能出现 Inspect Element",
  );
});

test("开发：只有存在菜单项时才弹（避免空菜单）", () => {
  assert.equal(shouldShowDesktopContextMenu({ isPackaged: false, hasMenuItems: true }), true);
  assert.equal(shouldShowDesktopContextMenu({ isPackaged: false, hasMenuItems: false }), false);
});

test("Inspect Element：开发下也只有显式开关才出现", () => {
  assert.equal(
    shouldIncludeInspectElementMenuItem({ isPackaged: false, inspectFlag: undefined }),
    false,
  );
  assert.equal(shouldIncludeInspectElementMenuItem({ isPackaged: false, inspectFlag: "0" }), false);
  assert.equal(shouldIncludeInspectElementMenuItem({ isPackaged: false, inspectFlag: "1" }), true);
});
