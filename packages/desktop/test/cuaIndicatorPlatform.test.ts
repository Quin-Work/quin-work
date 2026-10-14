import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveCuaIndicatorStacking,
  resolveCuaIndicatorWindowOptions,
  supportsCuaOperationIndicator,
} from "../src/main/cuaIndicatorPlatform.js";

/**
 * Computer Use 动作指示器的平台差异（PRD FR-7.10）。
 *
 * 为什么值得单独测：`windowsCuaOperationIndicator` 用的是跨平台 Electron API，
 * 真正分叉的只有层级、跨工作区、窗口类型这三件事——而 macOS/Linux 的分支在**本机跑不到**，
 * 不把它们抽成纯函数测出来，就只能靠读代码相信它们是对的。
 */

test("窗口层级：Windows/macOS 给明确 level，Linux 不假装有（它忽略这个参数）", () => {
  assert.deepEqual(resolveCuaIndicatorStacking("win32"), {
    alwaysOnTopLevel: "screen-saver",
    visibleOnAllWorkspaces: false,
  });
  assert.deepEqual(resolveCuaIndicatorStacking("darwin"), {
    alwaysOnTopLevel: "screen-saver",
    visibleOnAllWorkspaces: true,
  });
  assert.deepEqual(resolveCuaIndicatorStacking("linux"), {
    alwaysOnTopLevel: undefined,
    visibleOnAllWorkspaces: false,
  });
  // 不认识的平台按最保守的一档处理：别在不了解的窗口管理器上声明做不到的事。
  assert.deepEqual(resolveCuaIndicatorStacking("freebsd"), resolveCuaIndicatorStacking("linux"));
});

test("窗口类型：只有 macOS 用 panel（不进 Mission Control、不抢焦点）", () => {
  const common = { alwaysOnTop: true, focusable: false, frame: false, transparent: true };
  assert.deepEqual(resolveCuaIndicatorWindowOptions({ common, platform: "darwin" }), {
    ...common,
    type: "panel",
  });
  for (const platform of ["win32", "linux"]) {
    assert.deepEqual(
      resolveCuaIndicatorWindowOptions({ common, platform }),
      common,
      `${platform} 不该被加上 macOS 专属字段`,
    );
  }
});

test("显示与否：当前只有 Windows 有 Computer Use 后端，其它平台如实不显示", () => {
  assert.equal(supportsCuaOperationIndicator("win32"), true);
  assert.equal(
    supportsCuaOperationIndicator("darwin"),
    false,
    "macOS 的 AX 后端（FR-7.2）还没落地：显示一个永远静止的卡片比不显示更糟",
  );
  assert.equal(supportsCuaOperationIndicator("linux"), false);
});
