import assert from "node:assert/strict";
import test from "node:test";
import {
  DESKTOP_PET_PERCENT_MAX,
  DESKTOP_PET_PERCENT_MIN,
  DESKTOP_PET_SCALE_DEFAULT,
  DESKTOP_PET_SCALE_MAX,
  DESKTOP_PET_SCALE_MIN,
  desktopPetPercentToScale,
  desktopPetScaleToPercent,
} from "../src/desktopPetScale.js";
import { appSettingsPatchSchema, appSettingsSchema } from "../src/validationAppSettings.js";

test("边界映射：50% ↔ 2/3，75% ↔ 1.0，100% ↔ 4/3", () => {
  assert.equal(DESKTOP_PET_PERCENT_MIN, 50);
  assert.equal(DESKTOP_PET_PERCENT_MAX, 100);
  assert.equal(DESKTOP_PET_SCALE_MIN, 2 / 3);
  assert.equal(DESKTOP_PET_SCALE_MAX, 4 / 3);
  assert.equal(DESKTOP_PET_SCALE_DEFAULT, 1);
  assert.equal(desktopPetPercentToScale(50), 2 / 3);
  assert.equal(desktopPetPercentToScale(75), 1);
  assert.equal(desktopPetPercentToScale(100), 4 / 3);
  assert.equal(desktopPetScaleToPercent(2 / 3), 50);
  assert.equal(desktopPetScaleToPercent(1), 75);
  assert.equal(desktopPetScaleToPercent(4 / 3), 100);
});

test("中间值按 percent / 75 映射，反算取整", () => {
  assert.ok(Math.abs(desktopPetPercentToScale(60) - 0.8) < 1e-9);
  assert.ok(Math.abs(desktopPetPercentToScale(90) - 1.2) < 1e-9);
  assert.equal(desktopPetScaleToPercent(0.8), 60);
  // 1.05 × 75 = 78.75 → 79；1.25 × 75 = 93.75 → 94。
  assert.equal(desktopPetScaleToPercent(1.05), 79);
  assert.equal(desktopPetScaleToPercent(1.25), 94);
});

test("百分比越界钳制，非有限数字回落默认倍率", () => {
  assert.equal(desktopPetPercentToScale(0), 2 / 3);
  assert.equal(desktopPetPercentToScale(49.9), 2 / 3);
  assert.equal(desktopPetPercentToScale(101), 4 / 3);
  assert.equal(desktopPetPercentToScale(Number.NaN), DESKTOP_PET_SCALE_DEFAULT);
  assert.equal(desktopPetPercentToScale(Number.POSITIVE_INFINITY), DESKTOP_PET_SCALE_DEFAULT);
});

test("倍率越界钳制，非有限数字回落到中点百分比", () => {
  assert.equal(desktopPetScaleToPercent(0.5), 50);
  assert.equal(desktopPetScaleToPercent(2), 100);
  assert.equal(desktopPetScaleToPercent(Number.NaN), 75);
  assert.equal(desktopPetScaleToPercent(Number.NEGATIVE_INFINITY), 75);
});

test("设置 schema：默认 1.0，旧值钳制到 2/3~4/3", () => {
  assert.equal(appSettingsSchema.parse({}).desktopPetScale, 1);
  // 旧版本可能保存过 0.55 等小于新下限的倍率，读取时钳制到 2/3。
  assert.equal(appSettingsSchema.parse({ desktopPetScale: 0.55 }).desktopPetScale, 2 / 3);
  assert.equal(appSettingsSchema.parse({ desktopPetScale: 1.25 }).desktopPetScale, 1.25);
  assert.equal(appSettingsSchema.parse({ desktopPetScale: 2 }).desktopPetScale, 4 / 3);
  // 0.8 落在新范围内，应原样保留（旧版把范围映射成 1.0~1.5，曾把它钳到 1）。
  assert.equal(appSettingsPatchSchema.parse({ desktopPetScale: 0.8 }).desktopPetScale, 0.8);
  assert.equal(appSettingsPatchSchema.parse({ desktopPetScale: 0.1 }).desktopPetScale, 2 / 3);
});

test("走动开关 schema：默认允许走动，补丁可选", () => {
  assert.equal(appSettingsSchema.parse({}).desktopPetWalkEnabled, true);
  assert.equal(
    appSettingsSchema.parse({ desktopPetWalkEnabled: false }).desktopPetWalkEnabled,
    false,
  );
  assert.equal(appSettingsPatchSchema.parse({}).desktopPetWalkEnabled, undefined);
  assert.equal(
    appSettingsPatchSchema.parse({ desktopPetWalkEnabled: false }).desktopPetWalkEnabled,
    false,
  );
});
