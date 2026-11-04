import assert from "node:assert/strict";
import test from "node:test";
import {
  CURSOR_ACTIVITY_DISTANCE_PX,
  IDLE_SLEEP_AFTER_MS,
  IDLE_WALK_AFTER_MS,
  createIdleTracker,
  evaluateIdle,
  isCursorActivity,
  markIdleActivity,
  trackCursorActivity,
} from "../src/main/desktopPet/desktopPetIdle.js";

test("空闲阈值：不足 10 分钟不触发，满 10 分钟请求走动", () => {
  const tracker = createIdleTracker(0);

  const beforeWalk = evaluateIdle(tracker, IDLE_WALK_AFTER_MS - 1);
  assert.equal(beforeWalk.action, null);

  const walk = evaluateIdle(tracker, IDLE_WALK_AFTER_MS);
  assert.equal(walk.action, "walk");
  // 触发后走动基线推进到当前时刻。
  assert.equal(walk.state.walkBaselineAt, IDLE_WALK_AFTER_MS);
  // 睡眠基线不受走动影响，仍按「距上次活动 60 分钟」计算。
  assert.equal(walk.state.sleepBaselineAt, 0);
});

test("触发走动后重置基线：同一段空闲里不会每帧重复触发", () => {
  let tracker = createIdleTracker(0);
  const first = evaluateIdle(tracker, IDLE_WALK_AFTER_MS);
  assert.equal(first.action, "walk");
  tracker = first.state;

  // 触发后 1ms、9 分钟都不会再次请求。
  assert.equal(evaluateIdle(tracker, IDLE_WALK_AFTER_MS + 1).action, null);
  assert.equal(evaluateIdle(tracker, IDLE_WALK_AFTER_MS + 9 * 60_000).action, null);

  // 走动结束后重新计满 10 分钟才再次触发。
  const second = evaluateIdle(tracker, IDLE_WALK_AFTER_MS * 2);
  assert.equal(second.action, "walk");
  assert.equal(second.state.walkBaselineAt, IDLE_WALK_AFTER_MS * 2);
});

test("空闲满 60 分钟优先请求睡眠，且不再走动", () => {
  let tracker = createIdleTracker(0);
  // 每一轮走动都推进基线，模拟用户一直没操作电脑。
  for (let minute = 10; minute < 60; minute += 10) {
    const result = evaluateIdle(tracker, minute * 60_000);
    assert.equal(result.action, "walk");
    tracker = result.state;
  }

  const sleep = evaluateIdle(tracker, IDLE_SLEEP_AFTER_MS);
  assert.equal(sleep.action, "sleep");
  assert.equal(sleep.state.asleep, true);
  assert.equal(sleep.state.walkBaselineAt, IDLE_SLEEP_AFTER_MS);
  assert.equal(sleep.state.sleepBaselineAt, IDLE_SLEEP_AFTER_MS);

  // 已入睡后继续空闲：不重复请求睡眠，也不再请求走动。
  const later = evaluateIdle(sleep.state, IDLE_SLEEP_AFTER_MS + 10 * 60_000);
  assert.equal(later.action, null);
  assert.equal(evaluateIdle(sleep.state, IDLE_SLEEP_AFTER_MS * 2).action, null);
});

test("系统级活动重置全部基线与睡眠标记", () => {
  let tracker = createIdleTracker(0);
  tracker = { ...tracker, asleep: true };
  // 50 分钟时用户动了一下鼠标。
  tracker = markIdleActivity(tracker, IDLE_SLEEP_AFTER_MS - 10 * 60_000);
  assert.equal(tracker.asleep, false);

  assert.equal(evaluateIdle(tracker, IDLE_SLEEP_AFTER_MS - 1).action, null);

  // 活动后满 10 分钟正常走动，而不是沿用旧基线。
  const walk = evaluateIdle(tracker, IDLE_SLEEP_AFTER_MS);
  assert.equal(walk.action, "walk");
});

test("光标位移超过 2px 才算活动", () => {
  assert.equal(CURSOR_ACTIVITY_DISTANCE_PX, 2);
  // 首次采样没有参照点。
  assert.equal(isCursorActivity(null, { x: 100, y: 100 }), false);
  assert.equal(isCursorActivity({ x: 100, y: 100 }, { x: 100, y: 100 }), false);
  // 恰好 2px 不算「超过」。
  assert.equal(isCursorActivity({ x: 100, y: 100 }, { x: 102, y: 100 }), false);
  assert.equal(isCursorActivity({ x: 100, y: 100 }, { x: 98, y: 100 }), false);
  // 2.1px / 对角线 2.83px 算活动。
  assert.equal(isCursorActivity({ x: 100, y: 100 }, { x: 102.1, y: 100 }), true);
  assert.equal(isCursorActivity({ x: 100, y: 100 }, { x: 102, y: 102 }), true);
});

test("慢速移动按累计位移识别：锚点只在超过阈值时前移", () => {
  // 首帧只建立锚点，不算活动。
  const first = trackCursorActivity(null, { x: 100, y: 100 });
  assert.equal(first.active, false);
  assert.deepEqual(first.anchor, { x: 100, y: 100 });

  // 每帧 1px 的慢速移动：单帧不足 2px，但累计到第 3 帧应被识别为活动。
  let anchor = first.anchor;
  let activeCount = 0;
  for (const x of [101, 102, 103]) {
    const tracked = trackCursorActivity(anchor, { x, y: 100 });
    anchor = tracked.anchor;
    if (tracked.active) activeCount += 1;
  }
  assert.equal(activeCount, 1);
  assert.deepEqual(anchor, { x: 103, y: 100 });
});

test("时钟回拨不会误触发空闲动作", () => {
  const tracker = createIdleTracker(1_000_000);
  const result = evaluateIdle(tracker, 0);
  assert.equal(result.action, null);
  assert.equal(result.state, tracker);
});
