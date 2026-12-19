import assert from "node:assert/strict";
import test from "node:test";
import { createLauncherPressController } from "../src/main/launcherPressController.js";

function createHarness(options?: {
  presenting?: boolean | (() => boolean);
  mainFocused?: boolean;
  mini?: boolean;
  picker?: boolean;
}) {
  let presenting = typeof options?.presenting === "boolean" ? options.presenting : false;
  const calls = {
    summon: 0,
    dismiss: 0,
    startDictation: 0,
    stopDictation: 0,
    forwarded: [] as Array<"down" | "up">,
    cleared: 0,
    restoredMini: 0,
  };
  const timers: Array<{ id: number; cb: () => void; ms: number; cleared: boolean }> = [];
  let nextTimerId = 1;
  const controller = createLauncherPressController({
    longPressMs: 400,
    isPresenting: () => presenting,
    isMainWindowFocusedAndUnobscured: () => options?.mainFocused ?? false,
    forwardHotkeyToWork: (type) => calls.forwarded.push(type),
    summon: () => {
      calls.summon += 1;
      presenting = true;
    },
    dismissFromHotkey: () => {
      calls.dismiss += 1;
      presenting = false;
    },
    startDictation: () => {
      calls.startDictation += 1;
    },
    stopDictation: () => {
      calls.stopDictation += 1;
    },
    restoreComposerIfMini: () => {
      if (!options?.mini) return false;
      calls.restoredMini += 1;
      return true;
    },
    isPickerOpen: () => options?.picker ?? false,
    setTimer: (cb, ms) => {
      const id = nextTimerId++;
      timers.push({ id, cb, ms, cleared: false });
      return id;
    },
    clearTimer: (id) => {
      const timer = timers.find((t) => t.id === id);
      if (timer && !timer.cleared) {
        timer.cleared = true;
        calls.cleared += 1;
      }
    },
  });
  const fireTimers = () => {
    for (const timer of Array.from(timers)) {
      if (timer.cleared) continue;
      timer.cleared = true;
      timer.cb();
    }
  };
  return { controller, calls, timers, fireTimers, setPresenting: (v: boolean) => (presenting = v) };
}

test("隐藏态按下立即唤起，松手不收起", () => {
  const h = createHarness();
  h.controller.press();
  assert.equal(h.calls.summon, 1);
  assert.equal(h.controller.snapshot().phase, "pressing");
  assert.equal(h.controller.snapshot().tapAction, "none");
  h.controller.release();
  assert.equal(h.calls.dismiss, 0);
  assert.equal(h.controller.snapshot().phase, "idle");
  assert.equal(h.calls.cleared, 1);
});

test("已打开时按下并在 400ms 内松手 → 收起", () => {
  const h = createHarness({ presenting: true });
  h.controller.press();
  assert.equal(h.controller.snapshot().tapAction, "dismiss");
  h.controller.release();
  assert.equal(h.calls.dismiss, 1);
  assert.equal(h.calls.startDictation, 0);
});

test("已打开时按住 ≥400ms 进入听写，松手只停听写不收起", () => {
  const h = createHarness({ presenting: true });
  h.controller.press();
  h.fireTimers();
  assert.equal(h.calls.startDictation, 1);
  assert.equal(h.controller.snapshot().phase, "dictating");
  h.controller.release();
  assert.equal(h.calls.stopDictation, 1);
  assert.equal(h.calls.dismiss, 0);
});

test("隐藏态长按：先唤起，400ms 后进入听写，松手不收起", () => {
  const h = createHarness();
  h.controller.press();
  assert.equal(h.calls.summon, 1);
  h.fireTimers();
  assert.equal(h.calls.startDictation, 1);
  h.controller.release();
  assert.equal(h.calls.stopDictation, 1);
  assert.equal(h.calls.dismiss, 0);
});

test("mini 态按下恢复编辑态，不收起", () => {
  const h = createHarness({ presenting: true, mini: true });
  h.controller.press();
  assert.equal(h.calls.restoredMini, 1);
  assert.equal(h.controller.snapshot().tapAction, "none");
  h.controller.release();
  assert.equal(h.calls.dismiss, 0);
});

test("主窗聚焦且可见：转发 down/up 给工作区（按住语音输入），不唤起启动器", () => {
  const h = createHarness({ mainFocused: true });
  h.controller.press();
  assert.deepEqual(h.calls.forwarded, ["down"]);
  assert.equal(h.calls.summon, 0);
  assert.equal(h.controller.snapshot().route, "work");
  h.controller.release();
  assert.deepEqual(h.calls.forwarded, ["down", "up"]);
  assert.equal(h.calls.dismiss, 0);
});

test("picker 打开时单击松手不收起", () => {
  const h = createHarness({ presenting: true, picker: true });
  h.controller.press();
  h.controller.release();
  assert.equal(h.calls.dismiss, 0);
});

test("长按触发后再松手不被当成单击；定时器触发前启动器已被收起则不进听写", () => {
  const h = createHarness({ presenting: true });
  h.controller.press();
  h.fireTimers();
  h.controller.release();
  assert.equal(h.calls.dismiss, 0);
  assert.equal(h.calls.startDictation, 1);

  const h2 = createHarness({ presenting: true });
  h2.controller.press();
  h2.setPresenting(false);
  h2.fireTimers();
  assert.equal(h2.calls.startDictation, 0);
  assert.equal(h2.controller.snapshot().phase, "pressing");
});

test("cancelPress 清定时器并停止听写", () => {
  const h = createHarness({ presenting: true });
  h.controller.press();
  h.fireTimers();
  h.controller.cancelPress();
  assert.equal(h.calls.stopDictation, 1);
  assert.equal(h.controller.snapshot().phase, "idle");
});
