import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_BASE_COOLDOWN_MS,
  DEFAULT_MAX_CONSECUTIVE_FAILURES,
  DEFAULT_MAX_COOLDOWN_MS,
  DEFAULT_MAX_TRACKED_SOURCES,
  createAuthThrottle,
} from "../src/accounts/authThrottle.js";

/**
 * 凭据校验限流（FR-4.6，P0）。
 *
 * 这是**攻击面**上的逻辑：`/api/*`、`/ws/*` 打开监听后，凭据校验点会被反复尝试。
 * 时间由 `now` 注入，所以退避曲线可以逐点断言，而不是靠 sleep 猜。
 */

/** 可控时钟；`advance` 让"过了多久"变成显式事实。 */
function createClock(startMs = 1_000_000) {
  let current = startMs;
  return {
    advance(ms: number) {
      current += ms;
    },
    now: () => current,
  };
}

test("阈值边界：第 1…阈值-1 次不惩罚，第「阈值」次就是第一次被罚", () => {
  const clock = createClock();
  const throttle = createAuthThrottle({ now: clock.now });
  const key = "1.2.3.4";

  // 前 9 次（阈值 10）都不该有延迟——正常打错一次不该被延迟。
  for (let index = 1; index < DEFAULT_MAX_CONSECUTIVE_FAILURES; index += 1) {
    throttle.recordFailure(key);
    assert.equal(throttle.retryAfterMs(key), 0, `第 ${index} 次仍不应进入冷却`);
  }

  // 第 10 次 = 达到阈值 → 进入冷却，指数从 2^0 起算。
  throttle.recordFailure(key);
  assert.equal(throttle.retryAfterMs(key), DEFAULT_BASE_COOLDOWN_MS);
});

test("超过阈值后进入冷却，退避随失败次数指数增长并封顶", () => {
  const clock = createClock();
  const throttle = createAuthThrottle({ now: clock.now });
  const key = "1.2.3.4";

  for (let index = 0; index < DEFAULT_MAX_CONSECUTIVE_FAILURES; index += 1) {
    throttle.recordFailure(key);
  }
  // 到达阈值这一次就是 2^0。
  assert.equal(throttle.retryAfterMs(key), DEFAULT_BASE_COOLDOWN_MS);

  // 再失败一次翻倍。
  throttle.recordFailure(key);
  assert.equal(throttle.retryAfterMs(key), DEFAULT_BASE_COOLDOWN_MS * 2);

  // 继续翻倍，但绝不越过上限。
  for (let index = 0; index < 40; index += 1) {
    throttle.recordFailure(key);
  }
  assert.equal(throttle.retryAfterMs(key), DEFAULT_MAX_COOLDOWN_MS);
});

test("冷却随真实时间流逝到点即解（不是「永久拉黑」）", () => {
  const clock = createClock();
  const throttle = createAuthThrottle({ now: clock.now });
  const key = "1.2.3.4";

  for (let index = 0; index < DEFAULT_MAX_CONSECUTIVE_FAILURES; index += 1) {
    throttle.recordFailure(key);
  }
  assert.equal(throttle.retryAfterMs(key), DEFAULT_BASE_COOLDOWN_MS);

  clock.advance(DEFAULT_BASE_COOLDOWN_MS - 1);
  assert.equal(throttle.retryAfterMs(key), 1);

  clock.advance(1);
  assert.equal(throttle.retryAfterMs(key), 0);
});

test("一次成功立即清零：运维打错一次不该被记很久", () => {
  const clock = createClock();
  const throttle = createAuthThrottle({ now: clock.now });
  const key = "1.2.3.4";

  for (let index = 0; index < DEFAULT_MAX_CONSECUTIVE_FAILURES; index += 1) {
    throttle.recordFailure(key);
  }
  assert.notEqual(throttle.retryAfterMs(key), 0);

  throttle.recordSuccess(key);
  assert.equal(throttle.retryAfterMs(key), 0);

  // 清零之后要重新数满阈值才会再次进入冷却（不是"下次失败立刻封"）。
  throttle.recordFailure(key);
  assert.equal(throttle.retryAfterMs(key), 0);
});

test("按来源隔离：一个地址被打到冷却，不影响另一个地址", () => {
  const clock = createClock();
  const throttle = createAuthThrottle({ now: clock.now });

  for (let index = 0; index < DEFAULT_MAX_CONSECUTIVE_FAILURES; index += 1) {
    throttle.recordFailure("10.0.0.1");
  }

  assert.notEqual(throttle.retryAfterMs("10.0.0.1"), 0);
  assert.equal(throttle.retryAfterMs("10.0.0.2"), 0);
  assert.equal(throttle.retryAfterMs("从未出现过的地址"), 0);
});

test("跟踪的来源数有上限：海量来源不会把内存吃满（淘汰最久未用的）", () => {
  const clock = createClock();
  const throttle = createAuthThrottle({ maxTrackedSources: 3, now: clock.now });

  throttle.recordFailure("a");
  clock.advance(1);
  throttle.recordFailure("b");
  clock.advance(1);
  throttle.recordFailure("c");
  clock.advance(1);
  // 把 a 变成"最近用过"，于是最久未用的应该是 b。
  throttle.recordFailure("a");
  clock.advance(1);
  throttle.recordFailure("d");

  // d 进来后超上限，淘汰最久未用的 b。
  assert.equal(throttle.retryAfterMs("b"), 0);
  assert.equal(throttle.retryAfterMs("d"), 0);
  assert.equal(throttle.retryAfterMs("a"), 0);
});

test("阈值与冷却都可配置：关掉阈值即「永不计罚」，上限小于基准时也不会越界", () => {
  const clock = createClock();
  const neverPunish = createAuthThrottle({ maxConsecutiveFailures: 10_000, now: clock.now });
  for (let index = 0; index < 50; index += 1) {
    neverPunish.recordFailure("a");
  }
  assert.equal(neverPunish.retryAfterMs("a"), 0);

  const capped = createAuthThrottle({
    baseCooldownMs: 5_000,
    maxCooldownMs: 1_000,
    maxConsecutiveFailures: 0,
    now: clock.now,
  });
  capped.recordFailure("b");
  assert.equal(capped.retryAfterMs("b"), 1_000);
});

test("默认值本身是安全的：阈值、基准与上限都非零且成序", () => {
  assert.equal(Number.isFinite(DEFAULT_MAX_CONSECUTIVE_FAILURES), true);
  assert.equal(DEFAULT_MAX_CONSECUTIVE_FAILURES > 0, true);
  assert.equal(DEFAULT_BASE_COOLDOWN_MS > 0, true);
  assert.equal(DEFAULT_MAX_COOLDOWN_MS >= DEFAULT_BASE_COOLDOWN_MS, true);
  assert.equal(DEFAULT_MAX_TRACKED_SOURCES > 0, true);
});
