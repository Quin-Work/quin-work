import assert from "node:assert/strict";
import test from "node:test";
import {
  hasRecognizableText,
  LOCAL_TRANSCRIPTION_SAMPLE_RATE,
  resampleToLocalRate,
} from "../src/v4/composer/voiceLocalSamples.js";

/**
 * 本地转写的音频预处理（PRD-Quin-Work.md FR-14 本地优先）。
 *
 * 解码本身依赖 OfflineAudioContext（只能在真机上演），能在这里钉住的是**重采样边界**：
 * 16 kHz 不重复采样、48 kHz 缩到三分之一、非法输入不被静默清零。
 */

test("16 kHz 输入原样返回，不做无意义的重采样", () => {
  const samples = new Float32Array([0.1, -0.2, 0.3]);
  assert.equal(resampleToLocalRate(samples, LOCAL_TRANSCRIPTION_SAMPLE_RATE), samples);
});

test("48 kHz → 16 kHz：长度缩到三分之一，常量信号幅度不变", () => {
  const source = new Float32Array(4800).fill(0.25);
  const output = resampleToLocalRate(source, 48_000);
  assert.equal(output.length, 1600);
  for (const value of output) {
    assert.ok(Math.abs(value - 0.25) < 1e-6, `幅度漂移：${value}`);
  }
});

test("非法输入采样率不重采样（宁可原样交给引擎报错，也不静默清成静音）", () => {
  const samples = new Float32Array([0.5]);
  assert.equal(resampleToLocalRate(samples, 0), samples);
});

test("纯标点/空白不算识别到语音（静音录音常被识别成孤立句号）", () => {
  assert.equal(hasRecognizableText("."), false);
  assert.equal(hasRecognizableText("。？！"), false);
  assert.equal(hasRecognizableText("   "), false);
});

test("字母、数字与中文算识别到语音", () => {
  assert.equal(hasRecognizableText("今天下午3点开会"), true);
  assert.equal(hasRecognizableText(" hello "), true);
});
