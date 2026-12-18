#!/usr/bin/env node
/**
 * 生成 Quin Work 启动器/截图/录屏的原创提示音（纯合成，无任何第三方素材）。
 * 输出 16-bit PCM 单声道 44.1kHz WAV 到 packages/ui/src/assets/sounds/。
 * 任何修改后重新运行：node scripts/generate-launcher-sounds.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const SAMPLE_RATE = 44100;
const OUT_DIR = resolve("packages/ui/src/assets/sounds");

function writeWav(name, samples) {
  const dataLength = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataLength);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataLength, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataLength, 40);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(resolve(OUT_DIR, name), buffer);
}

function envelope(t, duration, attack = 0.008, release = 0.12) {
  if (t < 0) return 0;
  if (t > duration) return 0;
  const attackGain = Math.min(1, t / attack);
  const releaseStart = Math.max(0, duration - release);
  const releaseGain = t <= releaseStart ? 1 : Math.max(0, (duration - t) / release);
  return attackGain * releaseGain;
}

function tone({ frequency, start, duration, gain = 0.28, harmonics = [1] }) {
  const total = Math.ceil(SAMPLE_RATE * (0.05 + duration));
  const out = new Float32Array(total);
  const startIndex = Math.floor(start * SAMPLE_RATE);
  const count = Math.floor(duration * SAMPLE_RATE);
  for (let i = 0; i < count; i += 1) {
    const t = i / SAMPLE_RATE;
    let sample = 0;
    harmonics.forEach((amp, index) => {
      sample += amp * Math.sin(2 * Math.PI * frequency * (index + 1) * t);
    });
    out[startIndex + i] += sample * gain * envelope(t, duration, 0.006, Math.min(0.16, duration * 0.6));
  }
  return out;
}

function mix(...tracks) {
  const length = Math.max(...tracks.map((t) => t.length));
  const out = new Float32Array(length);
  for (const track of tracks) {
    for (let i = 0; i < track.length; i += 1) out[i] += track[i];
  }
  return out;
}

function noiseBurst({ start, duration, gain = 0.18, seed = 7 }) {
  const out = new Float32Array(Math.ceil(SAMPLE_RATE * (0.05 + duration)));
  const startIndex = Math.floor(start * SAMPLE_RATE);
  const count = Math.floor(duration * SAMPLE_RATE);
  let state = seed;
  let filtered = 0;
  for (let i = 0; i < count; i += 1) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const white = (state / 0xffffffff) * 2 - 1;
    filtered = filtered * 0.55 + white * 0.45;
    const t = i / SAMPLE_RATE;
    out[startIndex + i] = filtered * gain * envelope(t, duration, 0.002, duration * 0.5);
  }
  return out;
}

// 任务完成：两个上行音符（C6 → E6），柔和正弦泛音
writeWav(
  "task-complete.wav",
  mix(
    tone({ frequency: 1046.5, start: 0, duration: 0.16, gain: 0.22, harmonics: [1, 0.25, 0.08] }),
    tone({ frequency: 1318.5, start: 0.13, duration: 0.3, gain: 0.24, harmonics: [1, 0.22, 0.06] }),
  ),
);

// 复制成功：轻快单音
writeWav(
  "copy-success.wav",
  tone({ frequency: 1567.98, start: 0, duration: 0.11, gain: 0.2, harmonics: [1, 0.18] }),
);

// 截图快门：两个极短噪声脉冲
writeWav(
  "screenshot-shutter.wav",
  mix(
    noiseBurst({ start: 0, duration: 0.035, gain: 0.16, seed: 11 }),
    noiseBurst({ start: 0.055, duration: 0.045, gain: 0.12, seed: 23 }),
  ),
);

// 启动器唤起：低音轻 pop
writeWav(
  "launcher-summon.wav",
  tone({ frequency: 587.33, start: 0, duration: 0.12, gain: 0.16, harmonics: [1, 0.35] }),
);

// 听写开始 / 结束：一上一下的双音
writeWav(
  "dictation-start.wav",
  mix(
    tone({ frequency: 880, start: 0, duration: 0.09, gain: 0.14 }),
    tone({ frequency: 1174.66, start: 0.07, duration: 0.12, gain: 0.14 }),
  ),
);
writeWav(
  "dictation-stop.wav",
  mix(
    tone({ frequency: 1174.66, start: 0, duration: 0.09, gain: 0.12 }),
    tone({ frequency: 880, start: 0.07, duration: 0.12, gain: 0.12 }),
  ),
);

// 录屏开始 / 停止
writeWav(
  "recording-start.wav",
  mix(
    tone({ frequency: 783.99, start: 0, duration: 0.08, gain: 0.16 }),
    tone({ frequency: 987.77, start: 0.08, duration: 0.14, gain: 0.16 }),
  ),
);
writeWav(
  "recording-stop.wav",
  mix(
    tone({ frequency: 987.77, start: 0, duration: 0.08, gain: 0.14 }),
    tone({ frequency: 783.99, start: 0.08, duration: 0.16, gain: 0.14 }),
  ),
);

console.log("generated launcher sounds in", OUT_DIR);
