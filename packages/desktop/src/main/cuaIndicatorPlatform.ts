import type { BrowserWindowConstructorOptions } from "electron";

/**
 * Computer Use 动作指示器的**平台差异**（PRD FR-7.10）。
 *
 * 为什么单独一个纯模块：指示器本身（`windowsCuaOperationIndicator.ts`）用的是**跨平台 Electron API**
 * ——悬浮卡片、透明、不接鼠标、内容保护，三平台通用。真正有差异的只有三件事：
 *   1. **窗口层级**（`setAlwaysOnTop` 的 level）：Windows/macOS 认这个参数，Linux 忽略它；
 *   2. **是否出现在全部工作区/全屏之上**（macOS 才有 `visibleOnAllWorkspaces`）；
 *   3. **窗口类型**（macOS 的 `panel` 才不会进 Mission Control、也不抢焦点）。
 * 把这三件事抽成纯函数，就能在**当前这一台机器上**把三平台的取值都测出来——
 * 否则"macOS 那支代码"永远只能靠读代码确认。
 *
 * 命名沿用 `windowsCuaOperationIndicator`（PRD 要求复用），但这一层按 `platform` 参数化。
 */

/** 支持的平台集合：其余平台一律按 Linux 的保守取值处理（并保持可测）。 */
export type CuaIndicatorPlatform = "win32" | "darwin" | "linux";

export interface CuaIndicatorStacking {
  /** `setAlwaysOnTop` 的 level；`undefined` = 用 Electron 默认（Linux 会忽略该参数）。 */
  readonly alwaysOnTopLevel: "floating" | "screen-saver" | undefined;
  /** 是否要求在全部工作区（含全屏应用）之上显示；只有 macOS 认这个开关。 */
  readonly visibleOnAllWorkspaces: boolean;
}

/**
 * 窗口层级策略。
 *
 * - **Windows**：维持既有取值（`screen-saver`）。这不是"越高越好"，而是实际踩出来的：
 *   隐藏过的透明窗口会丢 `WS_EX_TOPMOST`，重新声明层级时必须给一个明确 level，
 *   否则会被某些全屏/置顶窗口压住。
 * - **macOS**：同样用 `screen-saver`（高于全屏应用），并要求 `visibleOnAllWorkspaces`，
 *   否则切到另一个桌面就看不到指示器了。
 * - **Linux**：`setAlwaysOnTop` 只认布尔值（level 被忽略），也没有"全部工作区"的概念，
 *   所以这里不假装有（返回 `undefined` / `false`），由窗口管理器决定实际层级。
 */
export function resolveCuaIndicatorStacking(platform: string): CuaIndicatorStacking {
  if (platform === "darwin") {
    return { alwaysOnTopLevel: "screen-saver", visibleOnAllWorkspaces: true };
  }
  if (platform === "win32") {
    return { alwaysOnTopLevel: "screen-saver", visibleOnAllWorkspaces: false };
  }
  return { alwaysOnTopLevel: undefined, visibleOnAllWorkspaces: false };
}

/**
 * 指示器窗口的构造选项。
 *
 * 三平台共用的部分（透明、无边框、不接鼠标、不抢焦点、内容保护）在调用方另行设置；
 * 这里只负责**必须按平台分叉**的字段，其余用 `common` 传进来，避免把整份选项在这里重写一遍。
 */
export function resolveCuaIndicatorWindowOptions(input: {
  readonly common: BrowserWindowConstructorOptions;
  readonly platform: string;
}): BrowserWindowConstructorOptions {
  const { common, platform } = input;
  if (platform === "darwin") {
    return {
      ...common,
      // `panel` 是 macOS 的 HUD 型窗口：不进 Mission Control、不参与普通窗口循环，
      // 也不会因为 `showInactive` 之外的路径把焦点抢走（跟 `focusable: false` 是两件事）。
      type: "panel",
    };
  }
  return { ...common };
}

/**
 * 这台机器上指示器**该不该真的显示**。
 *
 * 目前只有 Windows 有 Computer Use 后端（macOS 的 AX 与 Linux 的 AT-SPI 仍是 FR-7.2/7.3 的待办），
 * 没有后端就没有动作可指示——所以这里如实返回 false，而不是显示一个永远静止的卡片。
 * 那两个后端落地时，只需要改这一处 + 去掉调用方的 `platform !== "win32"` 判断。
 */
export function supportsCuaOperationIndicator(platform: string): boolean {
  return platform === "win32";
}
