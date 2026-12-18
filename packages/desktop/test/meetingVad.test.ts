import { describe, expect, it } from "vitest";
import { EnergyVad } from "../src/main/meeting/meetingVad.js";

const SAMPLE_RATE = 16_000;

function tone(seconds: number, amplitude = 0.3): Float32Array {
  const count = Math.round(seconds * SAMPLE_RATE);
  const out = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    out[index] = amplitude * Math.sin((2 * Math.PI * 440 * index) / SAMPLE_RATE);
  }
  return out;
}

function silence(seconds: number): Float32Array {
  return new Float32Array(Math.round(seconds * SAMPLE_RATE));
}

function concat(...chunks: Float32Array[]): Float32Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Float32Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

describe("会议 VAD 分段", () => {
  it("纯静音不产生片段", () => {
    const vad = new EnergyVad();
    expect(vad.accept(silence(2))).toHaveLength(0);
  });

  it("一段语音在静音后切出，时间戳覆盖语音区间", () => {
    const vad = new EnergyVad();
    const segments = vad.accept(concat(tone(0.8), silence(1)));
    expect(segments).toHaveLength(1);
    expect(segments[0]!.startMs).toBeLessThanOrEqual(60);
    expect(segments[0]!.endMs).toBeGreaterThanOrEqual(760);
    expect(segments[0]!.endMs).toBeLessThanOrEqual(900);
    expect(segments[0]!.samples.length / SAMPLE_RATE).toBeGreaterThan(0.7);
  });

  it("过短的语音（不足 400ms 有效语音）被丢弃", () => {
    const vad = new EnergyVad();
    expect(vad.accept(concat(tone(0.2), silence(1)))).toHaveLength(0);
  });

  it("超长连续语音按 20 秒上限切段", () => {
    const vad = new EnergyVad();
    const segments = vad.accept(tone(45));
    expect(segments.length).toBeGreaterThanOrEqual(2);
    for (const segment of segments) {
      expect(segment.endMs - segment.startMs).toBeLessThanOrEqual(20_100);
    }
  });

  it("flush 把仍在进行中的语音切出来", () => {
    const vad = new EnergyVad();
    expect(vad.accept(tone(0.6))).toHaveLength(0);
    expect(vad.flush()).toHaveLength(1);
  });

  it("跨多次喂入的帧边界保持连续（半帧拆分也成立）", () => {
    const vad = new EnergyVad();
    const audio = concat(tone(0.8), silence(1));
    const first: ReturnType<EnergyVad["accept"]> = [];
    for (let index = 0; index < audio.length; index += 1234) {
      first.push(...vad.accept(audio.subarray(index, index + 1234)));
    }
    expect(first).toHaveLength(1);
  });
});
