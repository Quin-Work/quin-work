import assert from "node:assert/strict";
import test from "node:test";
import type { VoiceGlobalHotkeyRegistration } from "@luan/shared";
import {
  createVoiceGlobalHotkeyController,
  type VoiceGlobalHotkeyRegistry,
} from "../src/main/voiceGlobalHotkeyController.js";

/**
 * main 侧全局热键注册表（PRD-Luan-Work.md FR-14.14 ③）。
 *
 * 为什么值得单测：真实行为分两条——「main 只在被要求时注册」与「三类结果如实回报」——
 * 而**真桌面端才能验证**（`globalShortcut` 只能在 Electron 里跑）。把注册器与投递函数
 * 注入进来，这两条以及"换键位 / 幂等 / 窗口销毁 / 触发时窗口已消失"这些边界就能在
 * node:test 里钉住；真机上剩下来要验的只有操作系统层面那一层（另见交付报告）。
 */

interface FakeRegistry extends VoiceGlobalHotkeyRegistry {
  registered: string[];
  unregistered: string[];
  unregisterAllCalls: number;
  fire(accelerator: string): void;
}

function createFakeRegistry(options?: { registerResult?: boolean }): FakeRegistry {
  const handlers = new Map<string, () => void>();
  const registry: FakeRegistry = {
    registered: [],
    unregistered: [],
    unregisterAllCalls: 0,
    register: (accelerator, onTriggered) => {
      if (options?.registerResult === false) {
        return false;
      }
      registry.registered.push(accelerator);
      handlers.set(accelerator, onTriggered);
      return true;
    },
    unregister: (accelerator) => {
      registry.unregistered.push(accelerator);
      handlers.delete(accelerator);
    },
    unregisterAll: () => {
      registry.unregisterAllCalls += 1;
      handlers.clear();
    },
    fire: (accelerator) => {
      const handler = handlers.get(accelerator);
      assert.ok(handler, `${accelerator} 并未注册，触发不该发生`);
      handler();
    },
  };
  return registry;
}

function createController(options?: { registerResult?: boolean; deliverable?: boolean }) {
  const registry = createFakeRegistry(options);
  const delivered: { accelerator: string; webContentsId: number }[] = [];
  const controller = createVoiceGlobalHotkeyController({
    registry,
    deliverTrigger: (webContentsId, accelerator) => {
      if (options?.deliverable === false) return false;
      delivered.push({ accelerator, webContentsId });
      return true;
    },
    logger: { info: () => {}, warn: () => {} },
  });
  return { controller, registry, delivered };
}

test("没有请求就没有注册：main 不读设置，也不自作主张占用系统键位", () => {
  const { controller, registry } = createController();

  assert.deepEqual(controller.current(), { status: "unregistered" });
  assert.deepEqual(registry.registered, []);
  assert.deepEqual(registry.unregistered, []);
});

test("接到请求才注册：回报 registered，触发投递给发起窗口", () => {
  const { controller, registry, delivered } = createController();

  const result: VoiceGlobalHotkeyRegistration = controller.apply("CmdOrCtrl+Shift+v", 7);

  assert.deepEqual(result, { status: "registered", accelerator: "CmdOrCtrl+Shift+v" });
  assert.deepEqual(registry.registered, ["CmdOrCtrl+Shift+v"]);
  registry.fire("CmdOrCtrl+Shift+v");
  assert.deepEqual(delivered, [{ accelerator: "CmdOrCtrl+Shift+v", webContentsId: 7 }]);
});

test("规范化：手写写法（ctrl+shift+V）在 main 侧归一到同一个键位", () => {
  const { controller, registry } = createController();

  controller.apply("ctrl+shift+V", 1);

  assert.deepEqual(registry.registered, ["Ctrl+Shift+v"]);
});

test("被系统或别的应用占用：回报 unavailable，且不留下任何注册", () => {
  const { controller, registry } = createController({ registerResult: false });

  assert.deepEqual(controller.apply("CmdOrCtrl+Alt+F9", 3), {
    status: "unavailable",
    accelerator: "CmdOrCtrl+Alt+F9",
  });
  assert.deepEqual(controller.current(), { status: "unregistered" });
  // 注册失败是环境事实：不重试、不伪造已注册
  assert.deepEqual(registry.registered, []);
});

test("无效键位：回报 invalid，且不拆掉用户已经能用的那组键", () => {
  const { controller, registry } = createController();
  controller.apply("CmdOrCtrl+Shift+v", 3);

  assert.deepEqual(controller.apply("Shift+v", 3), { status: "invalid", accelerator: "Shift+v" });
  assert.deepEqual(controller.apply("Meta+k", 3), { status: "invalid", accelerator: "Meta+k" });

  assert.deepEqual(controller.current(), {
    status: "registered",
    accelerator: "CmdOrCtrl+Shift+v",
  });
  assert.deepEqual(registry.unregistered, [], "无效请求不该注销现有注册");
});

test("单槽位：换键位先放开旧键，否则旧键会继续在系统里吞按键", () => {
  const { controller, registry, delivered } = createController();
  controller.apply("CmdOrCtrl+Shift+v", 1);

  controller.apply("CmdOrCtrl+Alt+d", 1);

  assert.deepEqual(registry.unregistered, ["CmdOrCtrl+Shift+v"]);
  assert.deepEqual(controller.current(), { status: "registered", accelerator: "CmdOrCtrl+Alt+d" });
  registry.fire("CmdOrCtrl+Alt+d");
  assert.deepEqual(delivered, [{ accelerator: "CmdOrCtrl+Alt+d", webContentsId: 1 }]);
});

test("幂等：同一组键重复请求不重复注册，只把持有者换成新的窗口", () => {
  const { controller, registry, delivered } = createController();
  controller.apply("CmdOrCtrl+Shift+v", 1);

  assert.deepEqual(controller.apply("CmdOrCtrl+Shift+v", 2), {
    status: "registered",
    accelerator: "CmdOrCtrl+Shift+v",
  });

  assert.deepEqual(registry.registered, ["CmdOrCtrl+Shift+v"], "不该重复向系统注册");
  registry.fire("CmdOrCtrl+Shift+v");
  assert.deepEqual(delivered, [{ accelerator: "CmdOrCtrl+Shift+v", webContentsId: 2 }]);
});

test("注销：空串与缺省都是注销，回报 unregistered 并把键位还给系统", () => {
  const { controller, registry } = createController();
  controller.apply("CmdOrCtrl+Shift+v", 1);

  assert.deepEqual(controller.apply("", 1), { status: "unregistered" });
  assert.deepEqual(registry.unregistered, ["CmdOrCtrl+Shift+v"]);
  // 没注册过时再注销：仍然是 unregistered，且不再多说一次 unregister
  assert.deepEqual(controller.apply(undefined, 1), { status: "unregistered" });
  assert.deepEqual(registry.unregistered, ["CmdOrCtrl+Shift+v"]);
});

test("窗口销毁：持有者没了就注销，非持有者销毁不影响当前注册", () => {
  const { controller, registry } = createController();
  controller.apply("CmdOrCtrl+Shift+v", 5);

  controller.releaseOwner(99);
  assert.deepEqual(controller.current(), {
    status: "registered",
    accelerator: "CmdOrCtrl+Shift+v",
  });

  controller.releaseOwner(5);
  assert.deepEqual(controller.current(), { status: "unregistered" });
  assert.deepEqual(registry.unregistered, ["CmdOrCtrl+Shift+v"]);
});

test("触发时窗口已投递不了：自动注销，按键不会被吞了却没人接", () => {
  const { controller, registry } = createController({ deliverable: false });
  controller.apply("CmdOrCtrl+Shift+v", 5);

  registry.fire("CmdOrCtrl+Shift+v");

  assert.deepEqual(controller.current(), { status: "unregistered" });
  assert.deepEqual(registry.unregistered, ["CmdOrCtrl+Shift+v"]);
});

test("退出清理：放开持有的键位，并做一次 unregisterAll 兜底", () => {
  const { controller, registry } = createController();
  controller.apply("CmdOrCtrl+Shift+v", 5);

  controller.dispose();

  assert.deepEqual(controller.current(), { status: "unregistered" });
  assert.deepEqual(registry.unregistered, ["CmdOrCtrl+Shift+v"]);
  assert.equal(registry.unregisterAllCalls, 1);
});
