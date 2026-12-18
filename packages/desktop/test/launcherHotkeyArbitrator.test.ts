import assert from "node:assert/strict";
import test from "node:test";
import { GlobalHotkeyArbitrator, type HotkeyBackend } from "../src/main/launcherHotkeyArbitrator.js";

function createBackend(options?: { reject?: boolean }) {
  const registered = new Map<string, unknown>();
  const calls: string[] = [];
  const backend: HotkeyBackend = {
    register: (accelerator, handlers) => {
      calls.push(`register:${accelerator}`);
      if (options?.reject) return false;
      registered.set(accelerator, handlers);
      return true;
    },
    unregister: (accelerator) => {
      calls.push(`unregister:${accelerator}`);
      registered.delete(accelerator);
    },
  };
  return { backend, registered, calls };
}

test("同一 owner 注册/释放热键，并按大小写无关判定冲突", () => {
  const { backend, registered } = createBackend();
  const arb = new GlobalHotkeyArbitrator(backend);
  const result = arb.register("launcher", "AltRight", { down: () => {} });
  assert.deepEqual(result, { ok: true, accelerator: "AltRight" });
  assert.equal(registered.has("AltRight"), true);
  assert.deepEqual(arb.list(), [{ ownerId: "launcher", accelerator: "AltRight" }]);
  assert.equal(arb.owns("launcher", "altright"), true);

  const conflict = arb.register("screenshot", "altright", { trigger: () => {} });
  assert.equal(conflict.ok, false);
  assert.equal(!conflict.ok && conflict.reason, "conflict");
  assert.equal(registered.size, 1);

  assert.equal(arb.unregister("screenshot", "AltRight"), false);
  assert.equal(arb.unregister("launcher", "AltRight"), true);
  assert.equal(registered.size, 0);
});

test("空 accelerator 视为 invalid，不触达后端", () => {
  const { backend, calls } = createBackend();
  const arb = new GlobalHotkeyArbitrator(backend);
  const result = arb.register("launcher", "   ", { down: () => {} });
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.reason, "invalid");
  assert.deepEqual(calls, []);
});

test("后端注册失败 → unavailable，不占用键位", () => {
  const { backend } = createBackend({ reject: true });
  const arb = new GlobalHotkeyArbitrator(backend);
  const result = arb.register("screenshot", "F1", { trigger: () => {} });
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.reason, "unavailable");
  assert.deepEqual(arb.list(), []);
  // 失败后其他 owner 仍可重试同一键
  const retry = arb.register("other", "F1", { trigger: () => {} });
  assert.equal(retry.ok, false);
});

test("同 owner 重复注册同一键保持幂等（先注销后重注册）", () => {
  const { backend, calls } = createBackend();
  const arb = new GlobalHotkeyArbitrator(backend);
  assert.equal(arb.register("launcher", "AltRight", { down: () => {} }).ok, true);
  assert.equal(arb.register("launcher", "AltRight", { down: () => {} }).ok, true);
  assert.equal(arb.list().length, 1);
  assert.deepEqual(calls, [
    "register:AltRight",
    "unregister:AltRight",
    "register:AltRight",
  ]);
});

test("releaseOwner 只释放该 owner 的热键，dispose 释放全部", () => {
  const { backend, registered } = createBackend();
  const arb = new GlobalHotkeyArbitrator(backend);
  assert.equal(arb.register("launcher", "AltRight", { down: () => {} }).ok, true);
  assert.equal(arb.register("screenshot", "F1", { trigger: () => {} }).ok, true);
  arb.releaseOwner("launcher");
  assert.deepEqual(arb.list(), [{ ownerId: "screenshot", accelerator: "F1" }]);
  assert.equal(registered.has("AltRight"), false);
  assert.equal(registered.has("F1"), true);
  arb.dispose();
  assert.equal(registered.size, 0);
  assert.deepEqual(arb.list(), []);
});
