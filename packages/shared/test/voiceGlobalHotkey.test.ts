import assert from "node:assert/strict";
import test from "node:test";
import { appSettingsPatchSchema, appSettingsSchema } from "../src/validationAppSettings.js";
import { normalizeVoiceSettings } from "../src/voice-settings.js";
import {
  VOICE_GLOBAL_HOTKEY_UNREGISTERED,
  resolveVoiceGlobalHotkeyAccelerator,
  resolveVoiceGlobalHotkeyRequest,
} from "../src/voice-global-hotkey.js";

/**
 * 语音输入全局热键的键位规则（PRD-Quin-Work.md FR-14.14 ③）。
 *
 * 这一层是**全仓库唯一**判断「这串字符能不能当全局热键」的地方，所以钉住三件事：
 *   ① 规范形式与快捷键绑定同一套（同一个物理组合不该在两层得到不同字符串）；
 *   ② 非 Shift 修饰键是硬要求——裸字母 / Shift+字母会在所有应用里吞掉文字；
 *   ③ **默认关（N9②）**：开关不是严格 true 时绝不产生注册请求，配了脏键位也一样。
 */

test("规范化：空格与修饰键顺序被归一，键名小写化（与快捷键绑定同一套序列化）", () => {
  assert.deepEqual(resolveVoiceGlobalHotkeyAccelerator("  shift+cmdorctrl+p  "), {
    kind: "ok",
    accelerator: "CmdOrCtrl+Shift+p",
  });
  assert.deepEqual(resolveVoiceGlobalHotkeyAccelerator("alt+ctrl+ArrowUp"), {
    kind: "ok",
    accelerator: "Ctrl+Alt+ArrowUp",
  });
  // 规范化必须与快捷键绑定一致（同一份序列化顺序：CmdOrCtrl → Ctrl → Alt → Shift → AltGr）
  assert.deepEqual(resolveVoiceGlobalHotkeyAccelerator("Shift+AltGr+ctrl+k"), {
    kind: "ok",
    accelerator: "Ctrl+Shift+AltGr+k",
  });
  // 手写的大写 / 混写写法按同一个意图归一（setting.json 里的 "Ctrl+P" 不该被当成脏数据）
  assert.deepEqual(resolveVoiceGlobalHotkeyAccelerator("cTrL+P"), {
    kind: "ok",
    accelerator: "Ctrl+p",
  });
});

test("没配：空串、纯空白、非字符串都算「没配」，不是错误", () => {
  for (const raw of [undefined, "", "   ", null, 42, true, {}, ["CmdOrCtrl+p"]]) {
    assert.deepEqual(
      resolveVoiceGlobalHotkeyAccelerator(raw),
      { kind: "none" },
      `${JSON.stringify(raw)} 应当按「没配」处理`,
    );
  }
});

test("非法格式：未知修饰键、重复修饰键、不在键名白名单里的键一律拒绝", () => {
  const illegal = [
    "CmdOrCtrl+", // 只有修饰键，没有键
    "Meta+k", // Electron 的 Meta 不是本仓库的修饰名
    "Command+k",
    "Ctrl+Ctrl+p", // 同一个修饰键写了两遍
    "CmdOrCtrl+Foo",
    "CmdOrCtrl+PP",
  ];
  for (const raw of illegal) {
    assert.deepEqual(
      resolveVoiceGlobalHotkeyAccelerator(raw),
      { kind: "invalid", problem: "invalid-format" },
      `${raw} 必须按非法格式拒绝`,
    );
  }
});

test("Space 是合法命名键：带主修饰即可注册（与 shortcutCommands 的 NAMED_KEYS 一致）", () => {
  // Linux 启动器默认绑定同为 Space 族（CmdOrCtrl+Shift+Space）；Space 已进入内核命名键白名单，
  // 旧断言「Space 不在白名单」已过期，这里钉住当前实现口径。
  assert.deepEqual(resolveVoiceGlobalHotkeyAccelerator("CmdOrCtrl+Space"), {
    kind: "ok",
    accelerator: "CmdOrCtrl+Space",
  });
});

test("缺修饰键：裸键与 Shift 组合都拒绝——按下这个键就是打字，注册等于在所有应用里吞字符", () => {
  for (const raw of ["a", "5", "F5", "ArrowUp", "Enter", "Shift+a", "Shift+Enter", "Shift+F9"]) {
    assert.deepEqual(
      resolveVoiceGlobalHotkeyAccelerator(raw),
      { kind: "invalid", problem: "needs-modifier" },
      `${raw} 缺非 Shift 修饰键，必须拒绝`,
    );
  }
  // 至少一个 CmdOrCtrl / Ctrl / Alt / AltGr 即可（Shift 可以同时存在）
  assert.equal(resolveVoiceGlobalHotkeyAccelerator("CmdOrCtrl+Shift+v").kind, "ok");
  assert.equal(resolveVoiceGlobalHotkeyAccelerator("Alt+F5").kind, "ok");
});

test("默认关（N9②）：开关不是严格 true 时绝不产生注册请求，脏键位也一样", () => {
  const requests = [
    resolveVoiceGlobalHotkeyRequest(undefined),
    resolveVoiceGlobalHotkeyRequest({}),
    resolveVoiceGlobalHotkeyRequest({ globalHotkeyEnabled: false }),
    // 手改 setting.json 写进来的「真值」：不是 boolean 就不算打开
    resolveVoiceGlobalHotkeyRequest({
      globalHotkeyEnabled: "true" as unknown as boolean,
      globalHotkey: "CmdOrCtrl+Shift+v",
    }),
    // 关了但键位合法：仍然不注册
    resolveVoiceGlobalHotkeyRequest({
      globalHotkeyEnabled: false,
      globalHotkey: "CmdOrCtrl+Shift+v",
    }),
    // 开了但没录键 / 录了不能用的键：不注册（main 不该收到半成品请求）
    resolveVoiceGlobalHotkeyRequest({ globalHotkeyEnabled: true }),
    resolveVoiceGlobalHotkeyRequest({ globalHotkeyEnabled: true, globalHotkey: "  " }),
    resolveVoiceGlobalHotkeyRequest({ globalHotkeyEnabled: true, globalHotkey: "a" }),
    resolveVoiceGlobalHotkeyRequest({ globalHotkeyEnabled: true, globalHotkey: "Shift+v" }),
  ];
  for (const request of requests) {
    assert.deepEqual(request, { register: false });
  }
});

test("打开 + 合法键位：注册请求带规范化后的 accelerator", () => {
  assert.deepEqual(
    resolveVoiceGlobalHotkeyRequest({
      globalHotkeyEnabled: true,
      globalHotkey: "shift+cmdorctrl+v",
    }),
    { register: true, accelerator: "CmdOrCtrl+Shift+v" },
  );
});

test("注册状态初值：unregistered 表示「现在没有任何全局热键」", () => {
  assert.deepEqual(VOICE_GLOBAL_HOTKEY_UNREGISTERED, { status: "unregistered" });
});

test("设置落盘：开关只留 true、键位只留规范形式（手写写法在保存时归一）", () => {
  assert.deepEqual(
    normalizeVoiceSettings({
      globalHotkeyEnabled: true,
      globalHotkey: "shift+cmdorctrl+v",
    }),
    { globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" },
  );
  // 非法键位丢掉但保留开关（用户"要开"的意图不能被一个坏键位抹掉）
  assert.deepEqual(normalizeVoiceSettings({ globalHotkeyEnabled: true, globalHotkey: "Space" }), {
    globalHotkeyEnabled: true,
  });
  // false 与不存等价：缺省就是关，没必要在 setting.json 里留一个 false
  assert.equal(normalizeVoiceSettings({ globalHotkeyEnabled: false }), undefined);
  // 只有键位没有开关：键位本身留着（用户可能先录键再打开），但不会注册
  assert.deepEqual(normalizeVoiceSettings({ globalHotkey: "Alt+Shift+d" }), {
    globalHotkey: "Alt+Shift+d",
  });
});

test("设置读取：合法键位保留，非法键位丢弃但不牵连整个 voice 对象", () => {
  const kept = appSettingsSchema.parse({
    voice: { globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" },
  }).voice;
  assert.equal(kept?.globalHotkeyEnabled, true);
  assert.equal(kept?.globalHotkey, "CmdOrCtrl+Shift+v");

  // 非法键位 / 非法开关各自回落，**不能**让整个 voice 对象（乃至整份设置）校验失败：
  // 那正是本仓库反复踩过的「保存后设置页看起来全丢了」。
  const fallback = appSettingsSchema.parse({
    locale: "en-US",
    voice: { globalHotkeyEnabled: false, globalHotkey: "a", sttLanguage: "zh" },
  });
  assert.equal(fallback.locale, "en-US");
  assert.equal(fallback.voice?.sttLanguage, "zh");
  assert.equal(fallback.voice?.globalHotkey, undefined, "缺修饰键的键位不能留在设置里");
  assert.equal(fallback.voice?.globalHotkeyEnabled, false);

  const garbage = appSettingsSchema.parse({
    voice: { globalHotkeyEnabled: "yes", globalHotkey: 42 },
  }).voice;
  // 认不出的开关值回落 false（= 缺省值）；对"要不要注册"来说 false 与缺省是同一个答案
  assert.equal(garbage?.globalHotkeyEnabled, false);
  assert.equal(garbage?.globalHotkey, undefined);
});

test("设置补丁：两个新字段同样必须能在 patch schema 里存活（否则「存不住」）", () => {
  const patched = appSettingsPatchSchema.parse({
    voice: { globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" },
  }).voice;
  assert.equal(patched?.globalHotkeyEnabled, true);
  assert.equal(patched?.globalHotkey, "CmdOrCtrl+Shift+v");

  // 非法值在 patch 里同样回落，不抛错（抛错会让整次保存失败）
  const rejected = appSettingsPatchSchema.parse({
    voice: { globalHotkeyEnabled: true, globalHotkey: "Space" },
  }).voice;
  assert.equal(rejected?.globalHotkeyEnabled, true);
  assert.equal(rejected?.globalHotkey, undefined);
});
