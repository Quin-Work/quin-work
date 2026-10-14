import assert from "node:assert/strict";
import test from "node:test";
import {
  MEMORY_SWEEP_INTERVAL_MAX_HOURS,
  normalizeMemorySweepIntervalHoursInput,
} from "../src/lib/memorySweepIntervalInput.js";

/**
 * 记忆巡检间隔输入框的取值归一（FR-18.M3）。
 *
 * 判据是「**界面允许填的数必须能被 schema 接受**」：schema 是
 * `int().min(0).max(720)`，界面若放行 999 或 3.5，用户会得到一次静默失败的保存
 *（点一下没反应），而这类失败在界面上完全看不出来。
 * 所以这里既钉住合法值，也钉住"非法值返回 null（不夹取）"这条更重要的行为。
 */

test("合法值原样通过（含两个边界与 0=关闭）", () => {
  assert.equal(normalizeMemorySweepIntervalHoursInput("0"), 0);
  assert.equal(normalizeMemorySweepIntervalHoursInput("24"), 24);
  assert.equal(
    normalizeMemorySweepIntervalHoursInput(String(MEMORY_SWEEP_INTERVAL_MAX_HOURS)),
    MEMORY_SWEEP_INTERVAL_MAX_HOURS,
  );
  assert.equal(normalizeMemorySweepIntervalHoursInput("  12  "), 12);
});

test("越界与小数一律 null（不静默夹取成用户没输入过的值）", () => {
  assert.equal(normalizeMemorySweepIntervalHoursInput("-1"), null);
  assert.equal(
    normalizeMemorySweepIntervalHoursInput(String(MEMORY_SWEEP_INTERVAL_MAX_HOURS + 1)),
    null,
  );
  assert.equal(normalizeMemorySweepIntervalHoursInput("3.5"), null);
});

test("空串与垃圾输入返回 null（调用方保持原值）", () => {
  for (const raw of ["", "   ", "abc", "1e", "NaN", "Infinity"]) {
    assert.equal(normalizeMemorySweepIntervalHoursInput(raw), null, `${raw} 应为 null`);
  }
});
