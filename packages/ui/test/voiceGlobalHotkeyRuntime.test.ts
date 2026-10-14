import assert from "node:assert/strict";
import test from "node:test";
import type {
  VoiceGlobalHotkeyRegistration,
  VoiceGlobalHotkeyTriggeredPayload,
} from "@luan/shared";
import {
  VOICE_HOTKEY_REPEAT_WINDOW_MS,
  configureVoiceGlobalHotkeyPort,
  getVoiceGlobalHotkeyState,
  isVoiceHotkeyRepeat,
  resetVoiceGlobalHotkeyRuntime,
  setVoiceGlobalHotkeyCaptureActive,
  subscribeVoiceHotkeyTrigger,
  syncVoiceGlobalHotkey,
  type VoiceGlobalHotkeyPort,
} from "../src/voice/voiceGlobalHotkeyRuntime.js";

/**
 * 全局热键运行态（PRD-Luan-Work.md FR-14.14 ③）。
 *
 * 这个模块是"要不要注册"的唯一写入者，也是**唯一能证明 N9② 默认关落地了**的地方：
 * 用假端口断言"关闭状态下一次 IPC 都没发"，不依赖 Electron、不依赖真机。
 * 另外两条同样只能在这里钉死：
 *   · 注册结果如实透传（被系统占用 ≠ 注册成功，界面不能把失败说成成功）；
 *   · 触发只在"开着且注册成功"时转发给 composer。
 */

interface FakePort extends VoiceGlobalHotkeyPort {
  requests: (string | undefined)[];
  trigger(payload: VoiceGlobalHotkeyTriggeredPayload): void;
  disposeCount: number;
}

function createFakePort(
  responder: (accelerator: string | undefined) => VoiceGlobalHotkeyRegistration = (accelerator) =>
    accelerator === undefined ? { status: "unregistered" } : { status: "registered", accelerator },
): FakePort {
  let handler: ((payload: VoiceGlobalHotkeyTriggeredPayload) => void) | null = null;
  const port: FakePort = {
    requests: [],
    disposeCount: 0,
    setAccelerator: (accelerator) => {
      port.requests.push(accelerator);
      return Promise.resolve(responder(accelerator));
    },
    onTriggered: (next) => {
      handler = next;
      return () => {
        handler = null;
        port.disposeCount += 1;
      };
    },
    trigger: (payload) => handler?.(payload),
  };
  return port;
}

/** 让 microtask 队列排空：注册请求是异步回报的，断言状态前必须等它落地。 */
async function settle(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

test("默认关（N9②）：开关没开时一次 IPC 都不发，连注销都不发", async () => {
  resetVoiceGlobalHotkeyRuntime();
  const port = createFakePort();
  configureVoiceGlobalHotkeyPort(port);

  syncVoiceGlobalHotkey(undefined);
  syncVoiceGlobalHotkey({});
  syncVoiceGlobalHotkey({ globalHotkeyEnabled: false, globalHotkey: "CmdOrCtrl+Shift+v" });
  await settle();

  assert.deepEqual(port.requests, [], "关闭状态下任何注册/注销请求都不该发出去");
  assert.deepEqual(getVoiceGlobalHotkeyState().registration, { status: "unregistered" });
  assert.equal(getVoiceGlobalHotkeyState().enabled, false);
});

test("开着但没录键 / 键位不合法：同样不注册，且把原因如实放进状态", async () => {
  resetVoiceGlobalHotkeyRuntime();
  const port = createFakePort();
  configureVoiceGlobalHotkeyPort(port);

  syncVoiceGlobalHotkey({ globalHotkeyEnabled: true });
  syncVoiceGlobalHotkey({ globalHotkeyEnabled: true, globalHotkey: "Shift+v" });
  await settle();

  assert.deepEqual(port.requests, []);
  const state = getVoiceGlobalHotkeyState();
  assert.equal(state.enabled, true);
  assert.equal(state.accelerator, undefined);
  assert.equal(state.problem, "needs-modifier");
});

test("打开 + 合法键位：发一次规范化后的注册请求，状态以 main 的回报为准", async () => {
  resetVoiceGlobalHotkeyRuntime();
  const port = createFakePort();
  configureVoiceGlobalHotkeyPort(port);

  syncVoiceGlobalHotkey({ globalHotkeyEnabled: true, globalHotkey: "shift+cmdorctrl+v" });
  await settle();

  assert.deepEqual(port.requests, ["CmdOrCtrl+Shift+v"]);
  assert.deepEqual(getVoiceGlobalHotkeyState().registration, {
    status: "registered",
    accelerator: "CmdOrCtrl+Shift+v",
  });
});

test("幂等：同一份设置反复同步（重渲染、设置页开合）不会反复打 IPC", async () => {
  resetVoiceGlobalHotkeyRuntime();
  const port = createFakePort();
  configureVoiceGlobalHotkeyPort(port);
  const settings = { globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" };

  syncVoiceGlobalHotkey(settings);
  await settle();
  syncVoiceGlobalHotkey(settings);
  syncVoiceGlobalHotkey({ ...settings });
  await settle();

  assert.deepEqual(port.requests, ["CmdOrCtrl+Shift+v"]);

  // 关掉要真的注销：目标变了就必须说话
  syncVoiceGlobalHotkey({ globalHotkeyEnabled: false, globalHotkey: "CmdOrCtrl+Shift+v" });
  await settle();
  assert.deepEqual(port.requests, ["CmdOrCtrl+Shift+v", undefined]);
  assert.deepEqual(getVoiceGlobalHotkeyState().registration, { status: "unregistered" });
});

test("被系统或其它应用占用：如实回报 unavailable，绝不伪装成 registered", async () => {
  resetVoiceGlobalHotkeyRuntime();
  const port = createFakePort(() => ({ status: "unavailable", accelerator: "CmdOrCtrl+Shift+v" }));
  configureVoiceGlobalHotkeyPort(port);

  syncVoiceGlobalHotkey({ globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" });
  await settle();

  assert.deepEqual(getVoiceGlobalHotkeyState().registration, {
    status: "unavailable",
    accelerator: "CmdOrCtrl+Shift+v",
  });
});

test("触发只在「开着且注册成功」时转发：占用 / 关闭 / 未注册都不该让 composer 有反应", async () => {
  resetVoiceGlobalHotkeyRuntime();
  const port = createFakePort(() => ({ status: "unavailable", accelerator: "CmdOrCtrl+Shift+v" }));
  configureVoiceGlobalHotkeyPort(port);
  const received: VoiceGlobalHotkeyTriggeredPayload[] = [];
  subscribeVoiceHotkeyTrigger((payload) => received.push(payload));

  syncVoiceGlobalHotkey({ globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" });
  await settle();
  port.trigger({ accelerator: "CmdOrCtrl+Shift+v" });
  assert.deepEqual(received, [], "注册被占用时按键不该有任何反应");

  // 换成能注册成功的那一次
  resetVoiceGlobalHotkeyRuntime();
  const okPort = createFakePort();
  configureVoiceGlobalHotkeyPort(okPort);
  subscribeVoiceHotkeyTrigger((payload) => received.push(payload));
  syncVoiceGlobalHotkey({ globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" });
  await settle();
  okPort.trigger({ accelerator: "CmdOrCtrl+Shift+v" });
  assert.deepEqual(received, [{ accelerator: "CmdOrCtrl+Shift+v" }]);

  // 关掉之后（已注销）再来的事件同样不转发：热键已经不属于这个窗口了
  syncVoiceGlobalHotkey({ globalHotkeyEnabled: false, globalHotkey: "CmdOrCtrl+Shift+v" });
  await settle();
  okPort.trigger({ accelerator: "CmdOrCtrl+Shift+v" });
  assert.equal(received.length, 1);
});

test("按住不放的重复投递只算一次按下（窗口内去重，窗口外照样转发）", () => {
  assert.equal(isVoiceHotkeyRepeat(null, 1_000), false);
  assert.equal(isVoiceHotkeyRepeat(1_000, 1_000), true);
  assert.equal(isVoiceHotkeyRepeat(1_000, 1_000 + VOICE_HOTKEY_REPEAT_WINDOW_MS - 1), true);
  assert.equal(isVoiceHotkeyRepeat(1_000, 1_000 + VOICE_HOTKEY_REPEAT_WINDOW_MS), false);
});

test("录制期间让出键位：先注销，录完按设置要回来（否则重录当前这组键永远录不进去）", async () => {
  resetVoiceGlobalHotkeyRuntime();
  const port = createFakePort();
  configureVoiceGlobalHotkeyPort(port);
  const settings = { globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" };

  syncVoiceGlobalHotkey(settings);
  await settle();
  setVoiceGlobalHotkeyCaptureActive(true);
  await settle();
  assert.deepEqual(port.requests, ["CmdOrCtrl+Shift+v", undefined]);
  assert.deepEqual(getVoiceGlobalHotkeyState().registration, { status: "unregistered" });

  setVoiceGlobalHotkeyCaptureActive(false);
  await settle();
  assert.deepEqual(port.requests, ["CmdOrCtrl+Shift+v", undefined, "CmdOrCtrl+Shift+v"]);
  assert.deepEqual(getVoiceGlobalHotkeyState().registration, {
    status: "registered",
    accelerator: "CmdOrCtrl+Shift+v",
  });
});

test("注册请求失败（IPC 异常）：状态如实回落成未注册，并允许下一次同步重试", async () => {
  resetVoiceGlobalHotkeyRuntime();
  let fail = true;
  const requests: (string | undefined)[] = [];
  const port: VoiceGlobalHotkeyPort = {
    setAccelerator: (accelerator) => {
      requests.push(accelerator);
      if (fail) {
        return Promise.reject(new Error("ipc down"));
      }
      return Promise.resolve(
        accelerator === undefined
          ? { status: "unregistered" }
          : { status: "registered", accelerator },
      );
    },
    onTriggered: () => () => {},
  };
  configureVoiceGlobalHotkeyPort(port);
  const settings = { globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" };

  syncVoiceGlobalHotkey(settings);
  await settle();
  assert.deepEqual(getVoiceGlobalHotkeyState().registration, { status: "unregistered" });
  assert.equal(getVoiceGlobalHotkeyState().requestFailed, true);

  fail = false;
  syncVoiceGlobalHotkey(settings);
  await settle();
  assert.deepEqual(getVoiceGlobalHotkeyState().registration, {
    status: "registered",
    accelerator: "CmdOrCtrl+Shift+v",
  });
  assert.equal(getVoiceGlobalHotkeyState().requestFailed, false);
});

test("没有端口（Web / 手机远控）：能力标记为 false，同步不发任何请求也不崩", async () => {
  resetVoiceGlobalHotkeyRuntime();
  syncVoiceGlobalHotkey({ globalHotkeyEnabled: true, globalHotkey: "CmdOrCtrl+Shift+v" });
  await settle();

  const state = getVoiceGlobalHotkeyState();
  assert.equal(state.capability, false);
  assert.deepEqual(state.registration, { status: "unregistered" });
  assert.equal(state.accelerator, "CmdOrCtrl+Shift+v", "设置本身仍然要如实反映");
});
