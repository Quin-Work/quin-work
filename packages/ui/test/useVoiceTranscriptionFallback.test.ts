// @vitest-environment jsdom
// 语音输入的「本地优先、失败回退 Provider」路径（P0 尾巴）：
// 本地引擎未就绪 / 识别为空时都不阻断流程，但必须把原因透出，不能静默降级。
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useVoiceTranscription, type UseVoiceTranscriptionOptions } from "@/v4/composer/useVoiceTranscription.js";

const mocks = vi.hoisted(() => ({
  decodeRecordingToLocalSamples: vi.fn(async () => new Float32Array(1600)),
}));

vi.mock("@/logger.js", () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));
vi.mock("@/v4/composer/voiceLocalSamples.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/v4/composer/voiceLocalSamples.js")>();
  return { ...actual, decodeRecordingToLocalSamples: mocks.decodeRecordingToLocalSamples };
});

class FakeMediaRecorder {
  static isTypeSupported = (): boolean => true;
  state: "inactive" | "recording" = "inactive";
  mimeType = "audio/webm";
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onerror: (() => void) | null = null;
  onstop: (() => void) | null = null;

  start(): void {
    this.state = "recording";
  }

  stop(): void {
    if (this.state === "inactive") return;
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["voice-bytes-"]) });
    this.onstop?.();
  }
}

const streamTrackStop = vi.fn();

beforeEach(() => {
  mocks.decodeRecordingToLocalSamples.mockClear();
  vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      enumerateDevices: async () => [{ kind: "audioinput", deviceId: "mic-1", label: "Mic" }],
      getUserMedia: async () => ({ getTracks: () => [{ stop: streamTrackStop }] }),
    },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  streamTrackStop.mockClear();
});

async function recordOnce(options: UseVoiceTranscriptionOptions): Promise<void> {
  const rendered = renderHook(() => useVoiceTranscription(options));
  act(() => rendered.result.current.start());
  await waitFor(() => expect(rendered.result.current.status).toBe("recording"));
  act(() => rendered.result.current.stop());
}

describe("语音输入本地转写回退", () => {
  it("本地引擎报错时回退 Provider，并把本地原因透出", async () => {
    const onTranscribed = vi.fn();
    const onLocalFallback = vi.fn();
    const transcribeLocal = vi.fn(async () => {
      throw new Error("本地引擎未就绪");
    });
    const transcribe = vi.fn(async () => ({
      result: { type: "transcribeVoice", text: "远程识别文本" },
    }));

    await recordOnce({
      transcribe,
      onTranscribed,
      localTranscription: { enabled: true, model: "sensevoice" },
      transcribeLocal,
      onLocalFallback,
    });

    await waitFor(() => expect(onTranscribed).toHaveBeenCalledWith("远程识别文本"));
    expect(transcribeLocal).toHaveBeenCalledTimes(1);
    expect(onLocalFallback).toHaveBeenCalledWith("本地引擎未就绪");
    expect(transcribe).toHaveBeenCalledTimes(1);
    expect(streamTrackStop).toHaveBeenCalled();
  });

  it("本地只识别出孤立标点时按未识别处理并回退", async () => {
    const onTranscribed = vi.fn();
    const onLocalFallback = vi.fn();
    const transcribeLocal = vi.fn(async () => ({ text: "。" }));
    const transcribe = vi.fn(async () => ({
      result: { type: "transcribeVoice", text: "远程识别文本" },
    }));

    await recordOnce({
      transcribe,
      onTranscribed,
      localTranscription: { enabled: true },
      transcribeLocal,
      onLocalFallback,
    });

    await waitFor(() => expect(onTranscribed).toHaveBeenCalledWith("远程识别文本"));
    expect(onLocalFallback).toHaveBeenCalledWith("本地未识别到语音内容");
  });

  it("本地识别成功时不再请求 Provider", async () => {
    const onTranscribed = vi.fn();
    const transcribe = vi.fn(async () => ({ result: { type: "transcribeVoice", text: "x" } }));
    const transcribeLocal = vi.fn(async () => ({ text: "本地识别文本" }));

    await recordOnce({
      transcribe,
      onTranscribed,
      localTranscription: { enabled: true },
      transcribeLocal,
    });

    await waitFor(() => expect(onTranscribed).toHaveBeenCalledWith("本地识别文本"));
    expect(transcribe).not.toHaveBeenCalled();
  });
});
