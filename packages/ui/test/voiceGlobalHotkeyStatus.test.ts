import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveVoiceGlobalHotkeyRecordResult,
  resolveVoiceGlobalHotkeyStatusView,
  type VoiceGlobalHotkeyRecordResult,
  type VoiceGlobalHotkeyStatusView,
} from "../src/voice/voiceGlobalHotkeyStatus.js";
import type { VoiceGlobalHotkeyRuntimeState } from "../src/voice/voiceGlobalHotkeyRuntime.js";

/**
 * 全局热键的状态 → 界面文案键（PRD-Quin-Work.md FR-14.14 ③）。
 *
 * 断言的是**文案键**而不是文案本身：这一层的价值就在于"三类注册结果说三句不同的话"，
 * 而键位与命令名由组件按平台格式化。钉住两件事：
 *   ① `unavailable`（被系统或别的应用占用）与 `invalid`（键位不合法）绝不能落到同一句话；
 *   ② 录制时被应用内命令占用必须点名占用者——OS 级注册会让那条命令从此收不到按键。
 */

const BASE_STATE: VoiceGlobalHotkeyRuntimeState = {
  capability: true,
  enabled: false,
  accelerator: undefined,
  problem: null,
  registration: { status: "unregistered" },
  requestFailed: false,
};

function state(patch: Partial<VoiceGlobalHotkeyRuntimeState>): VoiceGlobalHotkeyRuntimeState {
  return { ...BASE_STATE, ...patch };
}

test("关闭 / 没录键 / 注册成功三种常态各说各的话，且注册成功带上键位", () => {
  const cases: [VoiceGlobalHotkeyRuntimeState, VoiceGlobalHotkeyStatusView][] = [
    [
      state({ enabled: false }),
      { tone: "muted", messageId: "settings.voice.globalHotkey.status.off" },
    ],
    [
      state({ enabled: true }),
      { tone: "warning", messageId: "settings.voice.globalHotkey.status.needKey" },
    ],
    [
      state({
        enabled: true,
        accelerator: "CmdOrCtrl+Shift+v",
        registration: { status: "registered", accelerator: "CmdOrCtrl+Shift+v" },
      }),
      {
        tone: "ok",
        messageId: "settings.voice.globalHotkey.status.registered",
        accelerator: "CmdOrCtrl+Shift+v",
      },
    ],
  ];
  for (const [input, expected] of cases) {
    assert.deepEqual(resolveVoiceGlobalHotkeyStatusView(input), expected);
  }
});

test("三类失败分开：被占用 / 键位不被接受 / 设置里的键位非法，各是独立文案", () => {
  const unavailable = resolveVoiceGlobalHotkeyStatusView(
    state({
      enabled: true,
      accelerator: "CmdOrCtrl+Shift+v",
      registration: { status: "unavailable", accelerator: "CmdOrCtrl+Shift+v" },
    }),
  );
  const invalidKey = resolveVoiceGlobalHotkeyStatusView(
    state({
      enabled: true,
      accelerator: "CmdOrCtrl+Shift+v",
      registration: { status: "invalid", accelerator: "CmdOrCtrl+Shift+v" },
    }),
  );
  const invalidSetting = resolveVoiceGlobalHotkeyStatusView(
    state({ enabled: true, problem: "needs-modifier" }),
  );

  assert.deepEqual(unavailable, {
    tone: "error",
    messageId: "settings.voice.globalHotkey.status.unavailable",
  });
  assert.deepEqual(invalidKey, {
    tone: "error",
    messageId: "settings.voice.globalHotkey.status.invalidKey",
  });
  assert.deepEqual(invalidSetting, {
    tone: "warning",
    messageId: "settings.voice.globalHotkey.status.invalid",
  });
  assert.notEqual(unavailable.messageId, invalidKey.messageId);
});

test("尚未注册与请求失败：前者是「等一步」，后者是「出错了」，语气不同", () => {
  assert.deepEqual(
    resolveVoiceGlobalHotkeyStatusView(state({ enabled: true, accelerator: "CmdOrCtrl+Shift+v" })),
    { tone: "muted", messageId: "settings.voice.globalHotkey.status.unregistered" },
  );
  // 请求失败优先于其它一切：这时候连"该注册什么"都还没送到 main
  assert.deepEqual(
    resolveVoiceGlobalHotkeyStatusView(
      state({
        enabled: true,
        accelerator: "CmdOrCtrl+Shift+v",
        requestFailed: true,
        registration: { status: "unregistered" },
      }),
    ),
    { tone: "error", messageId: "settings.voice.globalHotkey.status.failed" },
  );
});

test("录制结果：合法且没人用的组合被接受（规范化后的形式）", () => {
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("shift+cmdorctrl+v"), {
    kind: "ok",
    accelerator: "CmdOrCtrl+Shift+v",
  });
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("CmdOrCtrl+Alt+d"), {
    kind: "ok",
    accelerator: "CmdOrCtrl+Alt+d",
  });
});

test("录制结果：裸键 / Shift 组合被拒，复用快捷键设置页同一句「至少要一个修饰键」", () => {
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("F5"), {
    kind: "rejected",
    messageId: "settings.shortcuts.invalidNoModifier",
  });
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("Shift+v"), {
    kind: "rejected",
    messageId: "settings.shortcuts.invalidNoModifier",
  });
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("Meta+k"), {
    kind: "rejected",
    messageId: "settings.shortcuts.invalidKey",
  });
});

test("录制结果：系统保留键直接拒（CmdOrCtrl+C 这类编辑原生行为不能拿来当全局热键）", () => {
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("CmdOrCtrl+c"), {
    kind: "rejected",
    messageId: "settings.shortcuts.conflictReserved",
  });
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("CmdOrCtrl+v"), {
    kind: "rejected",
    messageId: "settings.shortcuts.conflictReserved",
  });
});

test("录制结果：应用内命令占用要拒绝并点名占用者（OS 级注册会把那条命令的按键吃掉）", () => {
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("CmdOrCtrl+k"), {
    kind: "rejected",
    messageId: "settings.shortcuts.conflictOccupied",
    commandId: "openCommandCenter",
  });
});

test("占用检测按生效表算：用户改过的绑定同样拦得住，改走之后那组键才放行", () => {
  // composer 作用域的命令同样算冲突——全局热键不分作用域，输入框里也收不到那个按键
  const composerRebound: Record<string, readonly string[]> = {
    composerInsertNewline: ["CmdOrCtrl+Enter"],
  };
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("CmdOrCtrl+Enter", composerRebound), {
    kind: "rejected",
    messageId: "settings.shortcuts.conflictOccupied",
    commandId: "composerInsertNewline",
  });

  // 把占用者改走之后，同样的键就该放行（否则用户永远解不开这个占位）
  const moved: Record<string, readonly string[]> = { openCommandCenter: ["CmdOrCtrl+Alt+p"] };
  assert.deepEqual(resolveVoiceGlobalHotkeyRecordResult("CmdOrCtrl+k", moved), {
    kind: "ok",
    accelerator: "CmdOrCtrl+k",
  });
});

test("录制结果类型收敛：被拒时一定带得出文案键，接受时一定带得出规范化 accelerator", () => {
  const results: VoiceGlobalHotkeyRecordResult[] = [
    resolveVoiceGlobalHotkeyRecordResult("CmdOrCtrl+Shift+v"),
    resolveVoiceGlobalHotkeyRecordResult("F5"),
  ];
  for (const result of results) {
    if (result.kind === "ok") {
      assert.ok(result.accelerator.length > 0);
    } else {
      assert.ok(result.messageId.startsWith("settings."));
    }
  }
});
