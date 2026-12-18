import { describe, expect, it } from "vitest";
import { MeetingSession } from "../src/main/meeting/meetingSession.js";
import type { MeetingSegment } from "@quin/shared";

const SAMPLE_RATE = 16_000;

function tone(seconds: number): Float32Array {
  const count = Math.round(seconds * SAMPLE_RATE);
  const out = new Float32Array(count);
  for (let index = 0; index < count; index += 1) {
    out[index] = 0.3 * Math.sin((2 * Math.PI * 440 * index) / SAMPLE_RATE);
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

function createSession(overrides: {
  transcribe?: (samples: Float32Array) => Promise<string>;
  engineReady?: () => Promise<boolean>;
}) {
  const segments: MeetingSegment[] = [];
  const errors: string[] = [];
  let sequence = 0;
  const session = new MeetingSession({
    meetingId: "meeting-1",
    transcribe: overrides.transcribe ?? (async () => "今天下午三点开会讨论项目进度"),
    engineReady: overrides.engineReady ?? (async () => true),
    onSegment: (segment) => segments.push(segment),
    onError: (message) => errors.push(message),
    idFactory: () => `segment-${(sequence += 1)}`,
    now: () => 1_000,
  });
  return { session, segments, errors };
}

describe("会议采集会话", () => {
  it("语音段识别后产出带来源与时间戳的字幕片段", async () => {
    const { session, segments, errors } = createSession({});
    await session.setEngineReady(true);
    session.feed("local", concat(tone(0.8), silence(1)));
    await session.end();

    expect(errors).toHaveLength(0);
    expect(segments).toHaveLength(1);
    expect(segments[0]).toMatchObject({
      meetingId: "meeting-1",
      source: "local",
      text: "今天下午三点开会讨论项目进度",
    });
    expect(segments[0]!.endMs).toBeGreaterThan(segments[0]!.startMs);
    expect(session.status).toBe("ended");
  });

  it("引擎未就绪时只提示一次，且不产出字幕", async () => {
    const { session, segments, errors } = createSession({ engineReady: async () => false });
    session.feed("local", concat(tone(0.8), silence(1)));
    session.feed("remote", concat(tone(0.8), silence(1)));
    await session.end();

    expect(segments).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("本地语音引擎未就绪");
  });

  it("暂停期间喂入的音频被忽略，恢复后继续", async () => {
    const { session, segments } = createSession({});
    session.pause();
    session.feed("local", concat(tone(0.8), silence(1)));
    session.resume();
    session.feed("remote", concat(tone(0.8), silence(1)));
    await session.end();

    expect(segments).toHaveLength(1);
    expect(segments[0]!.source).toBe("remote");
  });

  it("结束时把仍在进行中的语音段切出来", async () => {
    const { session, segments } = createSession({});
    session.feed("local", tone(0.6));
    expect(segments).toHaveLength(0);
    await session.end();
    expect(segments).toHaveLength(1);
  });
});
