import assert from "node:assert/strict";
import test from "node:test";
import {
  imageSafetyDraftFrom,
  imageSafetyMissingClassifierUrl,
  imageSafetySettingsFrom,
} from "../src/settings/imageSafetySettingsDraft.js";

/**
 * 生成内容过滤设置的草稿转换（PRD-Luan-Work.md FR-15.10）。
 *
 * 这些边界看着琐碎，但每一条都对应一个真实的不一致：
 * 开着却没地址（会被 fail-closed 拒绝，界面必须提示）、阈值留空（不能用 0 兜底）、
 * 阈值越界（笔误夹到范围内）、地址前后空格（粘贴来的 URL 常带空格）。
 */

test("草稿 → 设置：地址去空格、阈值留空视为缺省、开关原样保留", () => {
  assert.deepEqual(
    imageSafetySettingsFrom({ classifierUrl: "  http://127.0.0.1:9000/check  ", enabled: true, threshold: "" }),
    { classifierUrl: "http://127.0.0.1:9000/check", enabled: true },
  );
  // 关着且没地址：只存开关（不写空字符串——空串在 zod 里不合法，会让整份设置存不住）。
  assert.deepEqual(imageSafetySettingsFrom({ classifierUrl: "   ", enabled: false, threshold: "" }), {
    enabled: false,
  });
});

test("阈值：合法值原样、越界夹到 0–1、非数字当作没填", () => {
  assert.equal(imageSafetySettingsFrom({ classifierUrl: "x", enabled: true, threshold: "0.7" }).threshold, 0.7);
  assert.equal(imageSafetySettingsFrom({ classifierUrl: "x", enabled: true, threshold: "1.5" }).threshold, 1);
  assert.equal(imageSafetySettingsFrom({ classifierUrl: "x", enabled: true, threshold: "-2" }).threshold, 0);
  assert.equal(imageSafetySettingsFrom({ classifierUrl: "x", enabled: true, threshold: "abc" }).threshold, undefined);
});

test("设置 → 草稿：缺省阈值显示为空（留空 = 用默认，不显示 0 骗人）", () => {
  assert.deepEqual(imageSafetyDraftFrom(undefined), { classifierUrl: "", enabled: false, threshold: "" });
  assert.deepEqual(imageSafetyDraftFrom({ enabled: true }), { classifierUrl: "", enabled: true, threshold: "" });
  assert.deepEqual(imageSafetyDraftFrom({ enabled: true, threshold: 0.7 }), {
    classifierUrl: "",
    enabled: true,
    threshold: "0.7",
  });
});

test("开着但没地址必须能被界面识别（否则用户不知道生成会被拒绝）", () => {
  assert.equal(imageSafetyMissingClassifierUrl({ enabled: true }), true);
  assert.equal(imageSafetyMissingClassifierUrl({ classifierUrl: "  ", enabled: true }), true);
  assert.equal(imageSafetyMissingClassifierUrl({ classifierUrl: "http://x", enabled: true }), false);
  // 关着的时候没地址不算问题：本来就不会去叫分类器。
  assert.equal(imageSafetyMissingClassifierUrl({ enabled: false }), false);
});
