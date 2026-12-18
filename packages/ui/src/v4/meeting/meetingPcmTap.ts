import type { MeetingAudioSource } from "@quin/shared";
import {
  LOCAL_TRANSCRIPTION_SAMPLE_RATE,
  resampleToLocalRate,
} from "@/v4/composer/voiceLocalSamples.js";

/**
 * 会议采集的 PCM 抽取（renderer 侧）。
 *
 * 两路音频（麦克风 / 系统回放）各自接一个 `ScriptProcessorNode`，实时重采样到 16 kHz，
 * 按固定块大小经 IPC 送 main 的 VAD。选择 ScriptProcessor 而不是 AudioWorklet：
 * Worklet 需要独立模块与打包路径，而这里只做「取 PCM + 重采样」这一件小事，
 * Chromium/Electron 对 ScriptProcessor 的支持稳定（已弃用但仍可用）。
 *
 * 块大小只影响字幕延迟，不影响 VAD 精度：main 侧按 20 ms 帧重新切。
 */
export const MEETING_PCM_CHUNK_SAMPLES = 4_000;

/** 把新样本接到未满的 carry 上，按块大小切出完整块，返回剩余。 */
export function splitPcmChunks(
  carry: Float32Array,
  samples: Float32Array,
  chunkSamples = MEETING_PCM_CHUNK_SAMPLES,
): { chunks: Float32Array[]; carry: Float32Array } {
  if (samples.length === 0) return { chunks: [], carry };
  const total = carry.length + samples.length;
  const merged = new Float32Array(total);
  merged.set(carry, 0);
  merged.set(samples, carry.length);
  const chunks: Float32Array[] = [];
  let offset = 0;
  while (total - offset >= chunkSamples) {
    chunks.push(merged.slice(offset, offset + chunkSamples));
    offset += chunkSamples;
  }
  return { chunks, carry: merged.slice(offset) };
}

export interface MeetingPcmTapOptions {
  stream: MediaStream;
  source: MeetingAudioSource;
  /** 每块（16 kHz 单声道 float32）回调；调用方负责 IPC。 */
  onChunk: (source: MeetingAudioSource, samples: Float32Array) => void;
  /** 采样率覆盖（测试用）。 */
  createContext?: () => AudioContext;
}

export class MeetingPcmTap {
  private readonly options: MeetingPcmTapOptions;
  private context: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private sink: GainNode | null = null;
  private carry: Float32Array<ArrayBufferLike> = new Float32Array(0);
  private stopped = false;

  constructor(options: MeetingPcmTapOptions) {
    this.options = options;
  }

  start(): void {
    if (this.stopped) return;
    const context = this.options.createContext?.() ?? new AudioContext();
    this.context = context;
    const input = context.createMediaStreamSource(this.options.stream);
    const processor = context.createScriptProcessor(4096, 1, 1);
    const sink = context.createGain();
    // 静音输出：必须连到 destination 才会驱动 onaudioprocess，但不能真的放出声音。
    sink.gain.value = 0;
    processor.onaudioprocess = (event) => {
      if (this.stopped) return;
      const resampled = resampleToLocalRate(
        event.inputBuffer.getChannelData(0),
        context.sampleRate,
      );
      const { chunks, carry } = splitPcmChunks(this.carry, resampled);
      this.carry = carry;
      for (const chunk of chunks) this.options.onChunk(this.options.source, chunk);
    };
    input.connect(processor);
    processor.connect(sink);
    sink.connect(context.destination);
    // 自动播放策略可能让新建上下文处于 suspended。
    if (context.state === "suspended") void context.resume().catch(() => undefined);
    this.processor = processor;
    this.sink = sink;
  }

  /** 当前实际采样率（调试/状态展示用；未启动为 0）。 */
  get sourceSampleRate(): number {
    return this.context?.sampleRate ?? 0;
  }

  stop(): void {
    this.stopped = true;
    if (this.processor) {
      this.processor.onaudioprocess = null;
      this.processor.disconnect();
    }
    this.sink?.disconnect();
    for (const track of this.options.stream.getTracks()) track.stop();
    const context = this.context;
    this.context = null;
    this.processor = null;
    this.sink = null;
    this.carry = new Float32Array(0);
    void context?.close().catch(() => undefined);
  }
}

/** 16 kHz 常量透出，调用方不必再 import 语音输入模块。 */
export const MEETING_AUDIO_SAMPLE_RATE = LOCAL_TRANSCRIPTION_SAMPLE_RATE;
