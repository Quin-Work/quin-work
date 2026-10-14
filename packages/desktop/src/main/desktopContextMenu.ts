/**
 * 界面右键菜单策略。
 *
 * 抽成纯函数只为一件事：**生产的"不弹菜单"必须可测**。它写在 Electron 的
 * `context-menu` 处理器里，而处理器只能在真机上跑；把判定拿出来之后，
 * "打包后一条都不弹""`Inspect Element` 只在显式开关下出现"这两条就能被用例钉住。
 *
 * 策略（2026-09 用户要求）：
 * - **生产（`app.isPackaged`）**：界面右键不弹任何原生菜单——右键就该没有东西，
 *   而不是弹一个带英文调试项的菜单；
 * - **开发**：保留文本编辑菜单（复制/粘贴/全选，方便本地验证文案），
 *   但不默认带 `Inspect Element`，只有 `LUAN_DEV_CONTEXT_MENU_INSPECT=1` 时才出现。
 */
export function shouldShowDesktopContextMenu(input: {
  readonly hasMenuItems: boolean;
  readonly isPackaged: boolean;
}): boolean {
  return !input.isPackaged && input.hasMenuItems;
}

export function shouldIncludeInspectElementMenuItem(input: {
  readonly inspectFlag: string | undefined;
  readonly isPackaged: boolean;
}): boolean {
  return !input.isPackaged && input.inspectFlag === "1";
}
