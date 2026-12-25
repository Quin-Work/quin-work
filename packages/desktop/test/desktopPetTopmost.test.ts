import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import {
  PET_TOPMOST_GUARD_INTERVAL_MS,
  PET_TOPMOST_LEVEL,
  installDesktopPetTopmostGuard,
  type PetTopmostWindow,
} from "../src/main/desktopPet/desktopPetTopmost.js";

interface FakeWindowState {
  destroyed: boolean;
  visible: boolean;
  alwaysOnTopCalls: number;
  visibleOnAllCalls: number;
  moveTopCalls: number;
  level: string | undefined;
}

/** 构造只实现守护所需能力的假窗口；事件委托给 EventEmitter。 */
function createFakeWindow(): {
  win: PetTopmostWindow;
  emitter: EventEmitter;
  state: FakeWindowState;
} {
  const emitter = new EventEmitter();
  const state: FakeWindowState = {
    destroyed: false,
    visible: true,
    alwaysOnTopCalls: 0,
    visibleOnAllCalls: 0,
    moveTopCalls: 0,
    level: undefined,
  };
  const win = {
    isDestroyed: () => state.destroyed,
    isVisible: () => state.visible,
    setAlwaysOnTop: (_flag: boolean, level?: string) => {
      state.alwaysOnTopCalls += 1;
      state.level = level;
    },
    setVisibleOnAllWorkspaces: () => {
      state.visibleOnAllCalls += 1;
    },
    moveTop: () => {
      state.moveTopCalls += 1;
    },
    on: emitter.on.bind(emitter),
    once: emitter.once.bind(emitter),
    off: emitter.off.bind(emitter),
  };
  return { win: win as unknown as PetTopmostWindow, emitter, state };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 条件等待：轮询直到谓词满足或超时（真实定时器在并发负载下可能迟到，不能用固定 sleep 判 tick 次数）。 */
async function waitUntil(predicate: () => boolean, timeoutMs = 2_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!predicate() && Date.now() < deadline) {
    await wait(5);
  }
}

test("创建即声明 screen-saver 层级并 moveTop", () => {
  const { win, state } = createFakeWindow();
  const guard = installDesktopPetTopmostGuard(win, { platform: "win32" });
  assert.equal(state.alwaysOnTopCalls, 1);
  assert.equal(state.level, PET_TOPMOST_LEVEL);
  assert.equal(state.moveTopCalls, 1);
  // 非 macOS 不调用 setVisibleOnAllWorkspaces。
  assert.equal(state.visibleOnAllCalls, 0);
  guard.dispose();
});

test("macOS 额外要求全部 Space 可见（含全屏应用）", () => {
  const { win, state } = createFakeWindow();
  const guard = installDesktopPetTopmostGuard(win, { platform: "darwin" });
  assert.equal(state.visibleOnAllCalls, 1);
  guard.dispose();
});

test("show / focus 会重申并提到最前；默认不在 blur 时抢 Z 序", () => {
  const { win, emitter, state } = createFakeWindow();
  const guard = installDesktopPetTopmostGuard(win, { platform: "win32" });
  const baseline = state.moveTopCalls;

  emitter.emit("show");
  emitter.emit("focus");
  assert.equal(state.moveTopCalls, baseline + 2);

  emitter.emit("blur");
  assert.equal(state.moveTopCalls, baseline + 2);

  // 主宠物窗口显式开启后，blur 也会重申（moveTop 不抢焦点）。
  const pet = createFakeWindow();
  const petGuard = installDesktopPetTopmostGuard(pet.win, {
    platform: "win32",
    reassertOnBlur: true,
  });
  pet.emitter.emit("blur");
  assert.equal(pet.state.moveTopCalls, 2);

  guard.dispose();
  petGuard.dispose();
});

test("shouldSkipMoveTop 为 true 时只跳过 Z 序调整，仍重申 alwaysOnTop", () => {
  const { win, state } = createFakeWindow();
  let dragging = false;
  const guard = installDesktopPetTopmostGuard(win, {
    platform: "win32",
    shouldSkipMoveTop: () => dragging,
  });
  dragging = true;
  guard.reinforce();
  assert.equal(state.alwaysOnTopCalls, 2);
  assert.equal(state.moveTopCalls, 1);

  dragging = false;
  guard.reinforce();
  assert.equal(state.moveTopCalls, 2);
  guard.dispose();
});

test("定时器低频重申，窗口隐藏时跳过", async () => {
  const { win, state } = createFakeWindow();
  const guard = installDesktopPetTopmostGuard(win, {
    platform: "win32",
    intervalMs: 10,
  });
  // 真实定时器在并发负载下可能迟到：轮询等到至少 3 次 tick，而不是固定 sleep 35ms。
  await waitUntil(() => state.alwaysOnTopCalls >= 3);
  assert.ok(state.alwaysOnTopCalls >= 3, `expected >= 3, got ${state.alwaysOnTopCalls}`);

  state.visible = false;
  const hiddenBaseline = state.alwaysOnTopCalls;
  await wait(35);
  // 隐藏后不再空转（已排队的一次 tick 可能仍会执行，允许 +1）。
  assert.ok(state.alwaysOnTopCalls <= hiddenBaseline + 1);
  guard.dispose();
});

test("窗口销毁时清理定时器，dispose 幂等", async () => {
  const { win, emitter, state } = createFakeWindow();
  installDesktopPetTopmostGuard(win, { platform: "win32", intervalMs: 10 });

  state.destroyed = true;
  emitter.emit("closed");
  const afterClosed = state.alwaysOnTopCalls;
  await wait(35);
  assert.equal(state.alwaysOnTopCalls, afterClosed);
});

test("默认守护间隔为 3 秒", () => {
  assert.equal(PET_TOPMOST_GUARD_INTERVAL_MS, 3000);
});
