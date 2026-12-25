/**
 * 平台键盘钩子 helper 的「内核绑定规范串 → 启动参数」解析（三平台）。
 *
 * 三平台 helper 统一接收内核绑定规范串（`CmdOrCtrl+Shift+p` / `Ctrl+p` / `AltRight`）：
 * - 裸键：只放行 AltRight/AltLeft/F1..F12（其余单键不得被全局吞掉）；
 * - 组合键：修饰键按平台折算 + 主键限字母/数字/F1..F12，三平台都走 helper 的 down/up 两相与
 *   吞键（启动器按住听写依赖这一点，不能退回 Electron globalShortcut）；
 * - 符号键、Space/Enter/方向键等命名键、AltGr 组合、未知平台：返回 null（走 globalShortcut
 *   单击兜底，能力降级为 tap-only）。
 */
import { parseShortcutBinding, toElectronAccelerator, type ParsedShortcutBinding } from "@quin/shared";

/** helper 支持的主键：裸键白名单（AltRight/AltLeft/F1..F12）。 */
const HELPER_SINGLE_KEY_TOKENS: ReadonlySet<string> = new Set([
  "AltRight",
  "AltLeft",
  ...Array.from({ length: 12 }, (_, index) => `F${index + 1}`),
]);

/** 字母 a–z（共 26 个）与数字 0–9，组合键主键的字符集。 */
const HELPER_CHAR_KEYS: readonly string[] = [
  ..."abcdefghijklmnopqrstuvwxyz".split(""),
  ..."0123456789".split(""),
];

/** 把「字符键 → 编码」按与现有映射表一致的字符串格式补进映射表。 */
function extendMapWithCharKeys(
  base: Record<string, string>,
  encode: (key: string) => string | null,
): Record<string, string> {
  const result: Record<string, string> = { ...base };
  for (const key of HELPER_CHAR_KEYS) {
    const value = encode(key);
    if (value !== null) result[key] = value;
  }
  return result;
}

// Windows 虚拟键码：字母 A–Z(0x41..0x5A)、数字 0–9(0x30..0x39)。
const VK_MAP: Record<string, string> = extendMapWithCharKeys(
  {
    AltRight: "0xA5",
    AltLeft: "0xA4",
    F1: "0x70",
    F2: "0x71",
    F3: "0x72",
    F4: "0x73",
    F5: "0x74",
    F6: "0x75",
    F7: "0x76",
    F8: "0x77",
    F9: "0x78",
    F10: "0x79",
    F11: "0x7A",
    F12: "0x7B",
  },
  (key) => {
    const code = key.charCodeAt(0);
    if (code >= 97 && code <= 122) return `0x${(code - 32).toString(16).toUpperCase()}`;
    if (code >= 48 && code <= 57) return `0x${code.toString(16).toUpperCase()}`;
    return null;
  },
);

// macOS 虚拟键码（ANSI 物理键位，与快捷键录制按 event.code 反查物理键的口径一致）。
const MAC_KEYCODE_MAP: Record<string, string> = {
  AltRight: "61",
  AltLeft: "58",
  a: "0",
  s: "1",
  d: "2",
  f: "3",
  h: "4",
  g: "5",
  z: "6",
  x: "7",
  c: "8",
  v: "9",
  b: "11",
  q: "12",
  w: "13",
  e: "14",
  r: "15",
  y: "16",
  t: "17",
  "1": "18",
  "2": "19",
  "3": "20",
  "4": "21",
  "6": "22",
  "5": "23",
  "9": "25",
  "7": "26",
  "8": "28",
  "0": "29",
  o: "31",
  u: "32",
  i: "34",
  p: "35",
  l: "37",
  j: "38",
  k: "40",
  n: "45",
  m: "46",
  F1: "122",
  F2: "120",
  F3: "99",
  F4: "118",
  F5: "96",
  F6: "97",
  F7: "98",
  F8: "100",
  F9: "101",
  F10: "109",
  F11: "103",
  F12: "111",
};

// Linux X11 keysym：字母即 ASCII 小写码、数字即 ASCII 码。
const X11_KEYSYM_MAP: Record<string, string> = extendMapWithCharKeys(
  {
    AltRight: "0xffea",
    AltLeft: "0xffe9",
    F1: "0xffbe",
    F2: "0xffbf",
    F3: "0xffc0",
    F4: "0xffc1",
    F5: "0xffc2",
    F6: "0xffc3",
    F7: "0xffc4",
    F8: "0xffc5",
    F9: "0xffc6",
    F10: "0xffc7",
    F11: "0xffc8",
    F12: "0xffc9",
  },
  (key) => {
    const code = key.charCodeAt(0);
    return code >= 48 && code <= 122 ? `0x${code.toString(16)}` : null;
  },
);

/** 平台对应的主键映射表；不支持的平台返回 null。 */
function helperKeyMapForPlatform(platform: NodeJS.Platform): Record<string, string> | null {
  if (platform === "win32") return VK_MAP;
  if (platform === "darwin") return MAC_KEYCODE_MAP;
  if (platform === "linux") return X11_KEYSYM_MAP;
  return null;
}

/** 主键编码 → helper 命令行参数（三平台 flag 不同）。 */
function helperKeyArgs(platform: NodeJS.Platform, value: string): string[] {
  if (platform === "win32") return ["--vk", value];
  if (platform === "darwin") return ["--keycode", value];
  return ["--keysym", value];
}

/** helper 可识别的修饰键 token（与三平台 helper 的 --modifiers 解析一致）。 */
type HelperModifier = "ctrl" | "alt" | "shift" | "cmd";

/**
 * 内核绑定修饰位 → helper 修饰 token。
 * - CmdOrCtrl 按平台语义折算：macOS 是 cmd，Windows/Linux 是 ctrl；
 * - 显式 Ctrl 在三平台都是 ctrl（Windows/Linux 与 CmdOrCtrl 合并去重）；
 * - AltGr 无法由 helper 的修饰模型表达，返回 null 走 globalShortcut 兜底。
 */
function resolveHelperModifiers(
  parsed: ParsedShortcutBinding,
  platform: NodeJS.Platform,
): HelperModifier[] | null {
  if (parsed.altGr) return null;
  const modifiers: HelperModifier[] = [];
  const push = (modifier: HelperModifier) => {
    if (!modifiers.includes(modifier)) modifiers.push(modifier);
  };
  if (parsed.cmdOrCtrl) push(platform === "darwin" ? "cmd" : "ctrl");
  if (parsed.ctrl) push("ctrl");
  if (parsed.alt) push("alt");
  if (parsed.shift) push("shift");
  return modifiers;
}

/**
 * helper 不可用时，判断这组加速键能否用 Electron globalShortcut 兜底。
 *
 * 入参是内核绑定规范串；Electron globalShortcut 需要 Electron 加速键格式，统一经
 * `toElectronAccelerator` 转换。裸修饰键（AltRight/AltLeft）无法用 Electron 加速键表达
 * （此前映射成 `Alt+Shift` 会直接抛错——只有修饰符、没有主键），返回 null 表示无法兜底，
 * 调用方必须如实上报不可用，不能偷换成别的键位。
 */
export function resolveGlobalShortcutFallbackAccelerator(accelerator: string): string | null {
  const trimmed = accelerator.trim();
  if (!trimmed) return null;
  return toElectronAccelerator(trimmed);
}

/** 内核绑定规范串 → helper 启动参数（不可表达时返回 null → 调用方走 globalShortcut 兜底）。 */
export function resolveHookHelperArgs(
  accelerator: string,
  platform: NodeJS.Platform = process.platform,
): string[] | null {
  const trimmed = accelerator.trim();
  if (!trimmed) return null;
  const parsed = parseShortcutBinding(trimmed);
  if (parsed === null) return null;
  const map = helperKeyMapForPlatform(platform);
  if (map === null) return null;
  const hasModifiers =
    parsed.cmdOrCtrl || parsed.ctrl || parsed.alt || parsed.shift || parsed.altGr;
  if (!hasModifiers) {
    // 吞键模式（参考 Kimi）：右 Alt 不传给前台应用，否则主窗口/其它输入框会收到
    // 这个按键，且按住 Alt 时的系统焦点行为会干扰启动器输入框聚焦。
    if (!HELPER_SINGLE_KEY_TOKENS.has(parsed.key)) return null;
    const value = map[parsed.key];
    return value === undefined ? null : helperKeyArgs(platform, value);
  }
  const modifiers = resolveHelperModifiers(parsed, platform);
  if (modifiers === null || modifiers.length === 0) return null;
  const value = map[parsed.key];
  if (value === undefined) return null;
  return [...helperKeyArgs(platform, value), "--modifiers", modifiers.join(",")];
}
