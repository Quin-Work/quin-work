import { describe, expect, it } from "vitest";
import { MeetingSession, type MeetingSessionOptions } from "../src/main/meeting/meetingSession.js";
import type { MeetingAudioSource, MeetingSegment } from "@quin/shared";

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

/** 以 100 ms 小块推进可控时钟并喂入，模拟真实流式采集（活跃时钟与已喂音频同步前进）。 */
function feedInChunks(
  session: MeetingSession,
  source: MeetingAudioSource,
  samples: Float32Array,
  advanceClock: (ms: number) => void,
  chunkSamples = 1_600,
): void {
  for (let offset = 0; offset < samples.length; offset += chunkSamples) {
    const chunk = samples.subarray(offset, Math.min(offset + chunkSamples, samples.length));
    advanceClock((chunk.length / SAMPLE_RATE) * 1_000);
    session.feed(source, chunk);
  }
}

function createSession(overrides: Partial<MeetingSessionOptions> = {}) {
  const segments: MeetingSegment[] = [];
  const errors: string[] = [];
  let sequence = 0;
  const session = new MeetingSession({
    ...overrides,
    meetingId: overrides.meetingId ?? "meeting-1",
    transcribe: overrides.transcribe ?? (async () => "今天下午三点开会讨论项目进度"),
    engineReady: overrides.engineReady ?? (async () => true),
    onSegment: (segment) => {
      segments.push(segment);
      overrides.onSegment?.(segment);
    },
    onError: (message) => {
      errors.push(message);
      overrides.onError?.(message);
    },
    idFactory: overrides.idFactory ?? (() => `segment-${(sequence += 1)}`),
    now: overrides.now ?? (() => 1_000),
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

  it("两路时间轴按共享时钟对齐", async () => {
    let clock = 0;
    const advance = (ms: number) => {
      clock += ms;
    };
    const { session, segments, errors } = createSession({ now: () => clock });
    // 先采 local 1.4 s（0.8 s 语音 + 0.6 s 静音），段从 0 s 起算
    feedInChunks(session, "local", concat(tone(0.8), silence(0.6)), advance);
    // 模拟远端启动延迟 1 s 后才有音频
    clock += 1_000;
    feedInChunks(session, "remote", concat(tone(0.8), silence(0.6)), advance);
    await session.end();

    expect(errors).toHaveLength(0);
    expect(segments).toHaveLength(2);
    const localSegment = segments.find((segment) => segment.source === "local")!;
    const remoteSegment = segments.find((segment) => segment.source === "remote")!;
    expect(localSegment.startMs).toBe(0);
    // local 用掉 1.4 s 再空 1 s，remote 起点应在 2.4 s 附近，而不是又从 0 起算
    expect(remoteSegment.startMs).toBeGreaterThanOrEqual(2_000);
    expect(remoteSegment.startMs).toBeCloseTo(2_400, -2);
    expect(remoteSegment.startMs).not.toBe(localSegment.startMs);
  });

  it("remote 用声纹聚类：同向量两实质句后带 remote-1，不同向量建 remote-2，短句不建簇", async () => {
    let clock = 0;
    const advance = (ms: number) => {
      clock += ms;
    };
    const created: Array<{ speakerId: string; number: number; embedding: Float32Array }> = [];
    // 前两句同一说话人（归一化后 [0.6, 0.8, 0, 0]），中间两句另一说话人，末句是第三人的短句
    const embeddings: Float32Array[] = [
      new Float32Array([3, 4, 0, 0]),
      new Float32Array([3, 4, 0, 0]),
      new Float32Array([0, 0, 1, 0]),
      new Float32Array([0, 0, 1, 0]),
      new Float32Array([0, 0, 0, 1]),
    ];
    let embedIndex = 0;
    const { session, segments, errors } = createSession({
      now: () => clock,
      transcribe: async () => "我们讨论一下项目进度安排",
      embedSpeaker: async () => embeddings[embedIndex++] ?? null,
      onSpeakerCreated: (input) => {
        created.push(input);
      },
    });
    const longSpeech = concat(tone(2.2), silence(0.6));
    const shortSpeech = concat(tone(0.8), silence(0.6));
    feedInChunks(session, "remote", longSpeech, advance); // 簇 0 第 1 句（实质句计数 1）
    feedInChunks(session, "remote", longSpeech, advance); // 簇 0 第 2 句 → 显示
    feedInChunks(session, "remote", longSpeech, advance); // 簇 1 第 1 句
    feedInChunks(session, "remote", longSpeech, advance); // 簇 1 第 2 句 → 显示
    feedInChunks(session, "remote", shortSpeech, advance); // 短句 < 2 s 不建簇
    await session.end();

    expect(errors).toHaveLength(0);
    expect(segments).toHaveLength(5);
    expect(segments[0]).not.toHaveProperty("speaker");
    expect(segments[1]!.speaker).toBe("remote-1");
    expect(segments[2]).not.toHaveProperty("speaker");
    expect(segments[3]!.speaker).toBe("remote-2");
    expect(segments[4]).not.toHaveProperty("speaker");
    expect(created.map((item) => item.speakerId)).toEqual(["remote-1", "remote-2"]);
    expect(created.map((item) => item.number)).toEqual([1, 2]);
    // 传给声纹库的向量必须是归一化后的单位向量
    expect(created[0]!.embedding[0]).toBeCloseTo(0.6, 5);
    expect(created[0]!.embedding[1]).toBeCloseTo(0.8, 5);
  });

  it("onSpeakerCreated 抛错时只上报错误，该段字幕仍会发出", async () => {
    let clock = 0;
    const advance = (ms: number) => {
      clock += ms;
    };
    const { session, segments, errors } = createSession({
      now: () => clock,
      transcribe: async () => "我们讨论一下项目进度安排",
      embedSpeaker: async () => new Float32Array([3, 4, 0, 0]),
      onSpeakerCreated: () => {
        throw new Error("建档失败");
      },
    });
    feedInChunks(session, "remote", concat(tone(2.2), silence(0.6)), advance);
    await session.end();

    expect(errors).toEqual(["建档失败"]);
    expect(segments).toHaveLength(1);
    expect(segments[0]!.text).toBe("我们讨论一下项目进度安排");
  });

  it("回声去重：与最近 remote 文本相似的 local 段被丢弃", async () => {
    let clock = 0;
    const advance = (ms: number) => {
      clock += ms;
    };
    const { session, segments, errors } = createSession({
      now: () => clock,
      transcribe: async () => "今天下午三点开会讨论项目进度",
    });
    feedInChunks(session, "remote", concat(tone(0.8), silence(0.6)), advance);
    feedInChunks(session, "local", concat(tone(0.8), silence(0.6)), advance);
    await session.end();

    expect(errors).toHaveLength(0);
    expect(segments).toHaveLength(1);
    expect(segments[0]!.source).toBe("remote");
  });

  it("echoDedupe 关闭时保留 local 回声句", async () => {
    let clock = 0;
    const advance = (ms: number) => {
      clock += ms;
    };
    const { session, segments } = createSession({
      now: () => clock,
      echoDedupe: false,
      transcribe: async () => "今天下午三点开会讨论项目进度",
    });
    feedInChunks(session, "remote", concat(tone(0.8), silence(0.6)), advance);
    feedInChunks(session, "local", concat(tone(0.8), silence(0.6)), advance);
    await session.end();

    expect(segments).toHaveLength(2);
  });

  it("暂停期间活跃时钟不推进", () => {
    let clock = 0;
    const { session } = createSession({ now: () => clock });
    expect(session.durationMs).toBe(0);
    clock = 1_000;
    expect(session.durationMs).toBe(1_000);
    session.pause();
    clock = 6_000;
    expect(session.durationMs).toBe(1_000);
    expect(session.snapshot().durationMs).toBe(1_000);
    session.resume();
    clock = 6_500;
    expect(session.durationMs).toBe(1_500);
    session.pause();
    clock = 9_000;
    expect(session.durationMs).toBe(1_500);
    session.resume();
    clock = 9_200;
    expect(session.durationMs).toBe(1_700);
  });
});
