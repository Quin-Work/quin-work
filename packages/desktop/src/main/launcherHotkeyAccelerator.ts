import { toElectronAccelerator } from "@quin/shared";

/** 键盘钩子 helper 支持的单键 token（与 desktopHotkeyBackend 的 VK/键码映射表一致）。 */
const HELPER_SINGLE_KEY_TOKENS: ReadonlySet<string> = new Set([
  "AltRight",
  "AltLeft",
  ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`),
]);

/**
 * 快捷键内核绑定串 → 传给热键仲裁器 / 平台后端的注册加速键。
 * - 单 token 仅放行键盘钩子 helper 已知键（AltRight/AltLeft/F1..F12，支持 down/up 两相与吞键），
 *   其它单键（如 Delete/Home/Space）返回 null，避免把裸系统键注册成全局热键；
 * - 组合键走 Electron 加速键转换（globalShortcut 单击触发；helper 只支持单键 token）；
 * - 空串或无法映射返回 null，调用方按不可用上报。
 */
export function toLauncherHotkeyAccelerator(binding: string): string | null {
  const trimmed = binding.trim();
  if (trimmed.length === 0) {
    return null;
  }
  if (!trimmed.includes("+")) {
    return HELPER_SINGLE_KEY_TOKENS.has(trimmed) ? trimmed : null;
  }
  return toElectronAccelerator(trimmed);
}
