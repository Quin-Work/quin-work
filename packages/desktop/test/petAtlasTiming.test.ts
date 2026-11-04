import assert from "node:assert/strict";
import test from "node:test";
import { atlasRowForKey } from "@quin/shared";
import { atlasBackgroundStyle, frameIndexAt } from "../src/renderer/src/desktop-pet/petAtlas.js";

test("按逐帧时长累加定位当前帧", () => {
  const idle = atlasRowForKey("idle");
  assert.equal(frameIndexAt(idle, 0), 0);
  assert.equal(frameIndexAt(idle, 279), 0);
  assert.equal(frameIndexAt(idle, 280), 1);
  assert.equal(frameIndexAt(idle, 390), 2);
  assert.equal(frameIndexAt(idle, 1000), 5);
});

test("循环行动画在总时长后回卷", () => {
  const idle = atlasRowForKey("idle");
  const total = idle.durationsMs.reduce((sum, value) => sum + value, 0);
  assert.equal(frameIndexAt(idle, total), 0);
  assert.equal(frameIndexAt(idle, total + 280), 1);
});

test("非循环行封顶在末帧", () => {
  const wave = atlasRowForKey("waving");
  assert.equal(frameIndexAt(wave, 10_000), wave.frames - 1);
});

test("静态行恒为第 0 帧", () => {
  assert.equal(frameIndexAt(atlasRowForKey("look-000"), 12_345), 0);
});

test("背景定位按单元格像素与缩放换算", () => {
  const style = atlasBackgroundStyle(3, 2, 144);
  const ratio = 144 / 192;
  assert.equal(style.backgroundSize, `${1536 * ratio}px ${2496 * ratio}px`);
  assert.equal(style.backgroundPosition, `-${2 * 192 * ratio}px -${3 * 208 * ratio}px`);
});
