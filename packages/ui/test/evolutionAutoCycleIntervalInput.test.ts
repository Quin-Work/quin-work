import assert from "node:assert/strict";
import test from "node:test";
import {
  EVOLUTION_AUTO_CYCLE_INTERVAL_MAX_HOURS,
  EVOLUTION_AUTO_CYCLE_INTERVAL_MIN_HOURS,
  normalizeEvolutionAutoCycleIntervalHoursInput,
} from "../src/lib/evolutionAutoCycleIntervalInput.js";

/**
 * 自动进化周期输入框（PRD FR-18.E9 / E11）。
 *
 * 存在的理由只有一条：**界面允许填的数必须能被 schema 接受**（`int().min(0).max(720)`）。
 * 越界或不整数一律返回 null（调用方保持原值），不做静默夹取——用户得看到自己填的数被拒。
 */

test("合法值原样通过（含 0 = 关闭）", () => {
  assert.equal(normalizeEvolutionAutoCycleIntervalHoursInput("168"), 168);
  assert.equal(normalizeEvolutionAutoCycleIntervalHoursInput(" 24 "), 24);
  assert.equal(normalizeEvolutionAutoCycleIntervalHoursInput("0"), 0, "0 是合法值：关闭自动进化");
  assert.equal(
    normalizeEvolutionAutoCycleIntervalHoursInput(String(EVOLUTION_AUTO_CYCLE_INTERVAL_MAX_HOURS)),
    EVOLUTION_AUTO_CYCLE_INTERVAL_MAX_HOURS,
  );
});

test("越界/非整数/空串：返回 null（不静默夹取，也不把空串当成 0）", () => {
  assert.equal(normalizeEvolutionAutoCycleIntervalHoursInput(""), null);
  assert.equal(normalizeEvolutionAutoCycleIntervalHoursInput("   "), null);
  assert.equal(normalizeEvolutionAutoCycleIntervalHoursInput("3.5"), null);
  assert.equal(normalizeEvolutionAutoCycleIntervalHoursInput("abc"), null);
  assert.equal(normalizeEvolutionAutoCycleIntervalHoursInput("-1"), null);
  assert.equal(
    normalizeEvolutionAutoCycleIntervalHoursInput(
      String(EVOLUTION_AUTO_CYCLE_INTERVAL_MAX_HOURS + 1),
    ),
    null,
  );
});

test("边界常量与 schema 同源（改了 schema 忘了改这里，用户就会遇到静默失败）", () => {
  assert.equal(EVOLUTION_AUTO_CYCLE_INTERVAL_MIN_HOURS, 0);
  assert.equal(EVOLUTION_AUTO_CYCLE_INTERVAL_MAX_HOURS, 720);
});
