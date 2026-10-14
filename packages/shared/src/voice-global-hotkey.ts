/**
 * 语音输入全局热键（PRD-Luan-Work.md FR-14.14 ③「全局热键」）。
 *
 * 与窗口内快捷键的**唯一区别**是分发位置：窗口内绑定只在应用聚焦时由 renderer 消费，
 * 全局热键由 Electron `globalShortcut` 在**操作系统层面**注册，应用未聚焦时也会被吃掉。
 * 键位知识仍然只有一份——解析与序列化复用 `shortcutCommands.ts`，本模块只在它之上加
 * 一条**只对 OS 级注册成立**的安全规则：
 *
 * 至少要有一个非 Shift 修饰键（CmdOrCtrl / Ctrl / Alt / AltGr）。理由是"按下这个键就是
 * 打字"：裸字母、裸数字、Shift+字母都会产出文字，注册成全局热键等于在**所有应用**里
 * 吞掉这个字符；Shift 单独出现在修饰位也不改变这一点（Shift+a 依然打得出 "A"）。
 * 裸功能键同样被拒——F1–F12 与方向键在仓库的保留键黑名单里（见 ui 的 conflicts.ts），
 * 放行只会让同一条键位在两层策略里得到相反结论。
 *
 * 这里**不判断"某个键是否被系统或别的应用占用"**：那取决于本机当前装了什么、开了什么，
 * 任何离线清单都会误报。事实由 main 在真正注册时拿到——`VoiceGlobalHotkeyRegistration`
 * 里的 `unavailable` 就是它。本模块只回答"这串字符能不能作为全局热键发出去"。
 */

import { parseShortcutBinding, serializeShortcutBinding } from "./shortcutCommands.js";

/** 全局热键键位被拒的原因。界面据此给不同的话，不能合并成一句"键位不合法"。 */
export type VoiceGlobalHotkeyProblem = "invalid-format" | "needs-modifier";

/**
 * accelerator 串长度上限（设置 schema 用）。
 *
 * 比任何合法组合都宽（最长的合法形式 "CmdOrCtrl+Alt+Shift+PageDown" 也只有 30 字符），
 * 只是不让被手改的 setting.json 把一整段文本塞进 IPC。
 */
export const VOICE_GLOBAL_HOTKEY_MAX_LENGTH = 64;

/**
 * 任意输入 → 规范化后的 accelerator。
 *
 * - `none`：没配（空串、纯空白、非字符串）——"没配"不是错误，界面显示"未设置"；
 * - `ok`：可用的规范形式（修饰键顺序、键名大小写都被归一，与快捷键绑定同一套序列化）；
 * - `invalid`：配了但不合法，界面必须说明原因，不能静默当作没配。
 */
export type VoiceGlobalHotkeyAccelerator =
  | { readonly kind: "none" }
  | { readonly kind: "ok"; readonly accelerator: string }
  | { readonly kind: "invalid"; readonly problem: VoiceGlobalHotkeyProblem };

/**
 * 修饰键的大小写别名 → 内核的修饰名。
 *
 * 内核（`shortcutCommands.ts`）对修饰名大小写敏感——那是**录制产物**的纪律：录出来的
 * 只有规范形式，别的一律当脏数据。但这一层读的是 `setting.json`，用户手写的
 * "Ctrl+Shift+V" / "cmdorctrl+shift+v" 都是同一个意图，按脏数据丢掉只会让人以为
 * "设置了没生效"。所以这里先把大小写归一，再交给同一个内核解析——
 * 归一的是**写法**，不是规则：未知修饰名（Meta/Command/Win）依旧拒绝。
 */
const MODIFIER_NAME_BY_LOWER_CASE: ReadonlyMap<string, string> = new Map([
  ["cmdorctrl", "CmdOrCtrl"],
  ["ctrl", "Ctrl"],
  ["alt", "Alt"],
  ["shift", "Shift"],
  ["altgr", "AltGr"],
]);

/** 归一写法：修饰名按别名表还原，单字符键小写化（"Ctrl+P" → "Ctrl+p"），命名键原样。 */
function canonicalizeAcceleratorInput(raw: string): string {
  const tokens = raw.split("+");
  const keyToken = tokens[tokens.length - 1] ?? "";
  const modifiers = tokens
    .slice(0, -1)
    .map((token) => MODIFIER_NAME_BY_LOWER_CASE.get(token.toLowerCase()) ?? token);
  const key = keyToken.length === 1 ? keyToken.toLowerCase() : keyToken;
  return [...modifiers, key].join("+");
}

/** 规范化 + 校验：合法返回规范串（"shift+cmdorctrl+p" → "CmdOrCtrl+Shift+p"）。 */
export function resolveVoiceGlobalHotkeyAccelerator(raw: unknown): VoiceGlobalHotkeyAccelerator {
  if (typeof raw !== "string") {
    return { kind: "none" };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { kind: "none" };
  }
  const parsed = parseShortcutBinding(canonicalizeAcceleratorInput(trimmed));
  if (parsed === null) {
    return { kind: "invalid", problem: "invalid-format" };
  }
  const accelerator = serializeShortcutBinding(parsed);
  if (accelerator === null) {
    return { kind: "invalid", problem: "invalid-format" };
  }
  if (!parsed.cmdOrCtrl && !parsed.ctrl && !parsed.alt && !parsed.altGr) {
    return { kind: "invalid", problem: "needs-modifier" };
  }
  return { kind: "ok", accelerator };
}

/** 设置里与全局热键有关的那两个字段（`voice.globalHotkey*`）。 */
export interface VoiceGlobalHotkeySettings {
  /** 总开关；缺省 / 非 true 一律按关闭处理（N9② 裁决）。 */
  readonly globalHotkeyEnabled?: boolean;
  /** 录制得到的 accelerator 串。 */
  readonly globalHotkey?: string;
}

/** 对 main 的请求：`register: false` = 不要有任何全局热键。 */
export type VoiceGlobalHotkeyRequest =
  | { readonly register: false }
  | { readonly register: true; readonly accelerator: string };

/**
 * 设置 → "该不该向 main 要一个全局热键"。
 *
 * **默认关（N9②）在这里落地**：开关不是严格 `true` 时直接返回 `register: false`，
 * 无论键位配了什么、配置里写了什么脏值。调用方把 `register: false` 翻译成
 * "注销"还是"什么都不做"取决于它自己有没有注册过（见 ui 的 runtime），
 * 但**绝不会**在关闭状态下发出注册请求。
 */
export function resolveVoiceGlobalHotkeyRequest(
  settings: VoiceGlobalHotkeySettings | undefined,
): VoiceGlobalHotkeyRequest {
  if (settings?.globalHotkeyEnabled !== true) {
    return { register: false };
  }
  const resolved = resolveVoiceGlobalHotkeyAccelerator(settings.globalHotkey);
  return resolved.kind === "ok"
    ? { register: true, accelerator: resolved.accelerator }
    : { register: false };
}

/**
 * main 的注册事实。三类失败必须分开，UI 才能给出可操作的话：
 *
 * - `registered`：main 现在确实持有这组键（事件会投递给发起窗口）；
 * - `unavailable`：**被系统或别的应用占用**——键位本身没问题，换一组就行；
 * - `invalid`：键位本身不被接受（跨版本 / 手改配置才会出现）；
 * - `unregistered`：当前没有任何全局热键（含"注销成功"与"从未注册"）。
 */
export type VoiceGlobalHotkeyRegistration =
  | { readonly status: "unregistered" }
  | { readonly status: "registered"; readonly accelerator: string }
  | { readonly status: "invalid"; readonly accelerator: string }
  | { readonly status: "unavailable"; readonly accelerator: string };

/** main → renderer：热键被按下。载荷只描述事实，不做任何语义决定（切换由 renderer 定）。 */
export interface VoiceGlobalHotkeyTriggeredPayload {
  readonly accelerator: string;
}

/** "没有注册任何全局热键"的常量：初值、注销结果与查询结果共用同一个对象。 */
export const VOICE_GLOBAL_HOTKEY_UNREGISTERED: VoiceGlobalHotkeyRegistration = {
  status: "unregistered",
};
