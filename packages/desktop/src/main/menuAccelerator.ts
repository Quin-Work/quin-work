import { isValidShortcutBinding } from "@quin/shared";

/**
 * 菜单 accelerator 解析 —— 桌面主进程的纯函数，不依赖 electron。
 *
 * 单独成模块的原因：标题栏弹出菜单（desktopAppMenu）只需要这一个函数，
 * 若直接从 desktopApplicationMenu 导入，会把它背后的 autoUpdater / 命令处理器
 * 整条链拖进模块图，测试与主进程启动都会被无关依赖牵连。
 */
export interface MenuShortcutOptions {
  /** setting.json 里的快捷键用户覆盖。 */
  shortcutBindings?: Record<string, string[]>;
  /** 快捷键录制态：true 时摘掉 accelerator，避免录制按键直接触发命令。 */
  disableShortcutAccelerators?: boolean;
}

/**
 * 从用户覆盖解析菜单 accelerator：显式空数组 = 抢绑后的「未设置」（无 accelerator）；
 * 覆盖全部非法时回退硬编码默认值（与 renderer 生效表语义一致）。
 * main 进程只需要"命令 → accelerator 字符串"，完整生效表语义在 ui 快捷键内核。
 * 录制态返回 undefined（菜单项不带 accelerator，仍可点击），防止录制按键触发原命令。
 */
export function resolveMenuAccelerator(
  options: MenuShortcutOptions,
  commandId: string,
  fallback: string,
): string | undefined {
  if (options.disableShortcutAccelerators) {
    return undefined;
  }
  // `?.find(isValid) ?? fallback` 会把「显式空数组 = 未设置」和
  // 「全部非法 = 回退默认」压成同一条路径，抢绑后被抢命令的默认 accelerator 复活，
  // 同键双动作且与「被抢命令变未设置」的 UI 承诺矛盾。
  const overrideList = options.shortcutBindings?.[commandId];
  if (overrideList !== undefined) {
    if (overrideList.length === 0) {
      return undefined;
    }
    return overrideList.find((binding) => isValidShortcutBinding(binding)) ?? fallback;
  }
  return fallback;
}
