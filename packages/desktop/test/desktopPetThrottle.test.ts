import assert from "node:assert/strict";
import test from "node:test";
import {
  createTrailingThrottle,
  type TrailingThrottleTimers,
} from "../src/main/desktopPet/desktopPetThrottle.js";

/** 可控定时器：不依赖真实时间，测试里手动触发待执行回调。 */
function createFakeTimers() {
  let nextId = 1;
  const callbacks = new Map<number, () => void>();
  const timers: TrailingThrottleTimers = {
    set(callback) {
      const id = nextId++;
      callbacks.set(id, callback);
      return id;
    },
    clear(handle) {
      callbacks.delete(handle as number);
    },
  };
  return {
    timers,
    runAll() {
      const pending = [...callbacks.values()];
      callbacks.clear();
      for (const callback of pending) callback();
    },
    size() {
      return callbacks.size;
    },
  };
}

test("尾随节流：连续调用只执行最后一次", () => {
  const calls: number[] = [];
  const fake = createFakeTimers();
  const throttle = createTrailingThrottle<number>(120, (value) => calls.push(value), fake.timers);

  throttle.schedule(1);
  throttle.schedule(1.2);
  throttle.schedule(1.5);

  // 计时器未触发前不应执行任何回调，且只保留一个待执行定时器。
  assert.deepEqual(calls, []);
  assert.equal(fake.size(), 1);

  fake.runAll();
  assert.deepEqual(calls, [1.5]);
  assert.equal(fake.size(), 0);
});

test("cancel 丢弃待执行回调并返回尚未应用的值", () => {
  const calls: number[] = [];
  const fake = createFakeTimers();
  const throttle = createTrailingThrottle<number>(120, (value) => calls.push(value), fake.timers);

  throttle.schedule(1.3);
  assert.equal(throttle.cancel(), 1.3);
  assert.equal(fake.size(), 0);
  fake.runAll();
  assert.deepEqual(calls, []);

  // 没有待执行值时返回 null。
  assert.equal(throttle.cancel(), null);
});
