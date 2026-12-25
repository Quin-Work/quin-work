import { parseShortcutBinding, serializeShortcutBinding } from "@quin/shared";

/** 键盘钩子 helper 支持的单键 token（与 desktopHotkeyBackend 的键码映射表一致）。 */
const HELPER_SINGLE_KEY_TOKENS: ReadonlySet<string> = new Set([
  "AltRight",
  "AltLeft",
  ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`),
]);

/**
 * 快捷键内核绑定串 → 传给热键仲裁器 / 平台后端的注册键位。
 *
 * 三平台后端统一接收**内核绑定规范串**（`CmdOrCtrl+Shift+p` / `Ctrl+p` / `AltRight`）：
 * - 原生键盘钩子 helper（macOS CGEventTap / Windows WH_KEYBOARD_LL / Linux XGrabKey）原生解析
 *   该规范串，组合键也能拿到 down/up 两相与吞键（支持按住听写）；
 * - 只有 helper 不可用需要回退 Electron globalShortcut 时，后端才用 `toElectronAccelerator`
 *   转成 Electron 加速键格式（仅单击触发）。
 * - 单 token 仅放行键盘钩子 helper 已知键（AltRight/AltLeft/F1..F12），其它单键（如
 *   Delete/Home/Space）返回 null，避免把裸系统键注册成全局热键；
 * - 组合键必须能被快捷键内核解析（纯 Shift 组合/未命名键会被 parse 拒绝）；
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
  const parsed = parseShortcutBinding(trimmed);
  return parsed === null ? null : serializeShortcutBinding(parsed);
}
