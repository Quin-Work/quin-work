/**
 * 会议分段的 VAD（语音活动检测）。
 *
 * 首版用**能量 VAD**：20 ms 一帧的 RMS 阈值 + 起音/静音回滞。选它的理由：
 * - Silero VAD 的 onnx 资产已随引擎下载，但 sherpa-onnx-node 的 VAD 绑定在三个平台上
 *   尚未逐一验证；先把「分段 → 识别 → 字幕」链路打通，VAD 实现可替换；
 * - 能量 VAD 是纯函数、跨平台一致、可单测，失败模式（环境噪声触发误段）由
 *   `SPEECH_RMS_THRESHOLD` 与最短段过滤兜住，且不会静默丢语音。
 *
 * 接口只暴露「喂 PCM → 得到完整段」，后续换 Silero 时替换本类即可，
 * `MeetingSession` 不感知实现。
 */

/** 20 ms 一帧 @ 16 kHz。 */
export const VAD_FRAME_SAMPLES = 320;
const VAD_FRAME_MS = 20;
/** 帧 RMS 超过它算语音帧；安静办公室环境约 0.002–0.008。 */
const SPEECH_RMS_THRESHOLD = 0.012;
/** 连续 3 帧（60 ms）语音才起音，过滤键盘/鼠标单击。 */
const SPEECH_ONSET_FRAMES = 3;
/** 连续 25 帧（500 ms）静音才断句。 */
const SILENCE_END_FRAMES = 25;
/** 起音前保留 5 帧（100 ms），避免吃掉首字。 */
const PREROLL_FRAMES = 5;
/** 短于 400 ms 的段不送识别（气音、门窗声）。 */
const MIN_SPEECH_MS = 400;
/** 单段上限 20 秒：超长语音强制切段，避免识别延迟无限增长。 */
const MAX_SEGMENT_MS = 20_000;

export interface VadSegment {
  /** 16 kHz 单声道 float32。 */
  samples: Float32Array;
  /** 相对本路音频流的起止毫秒（按已喂入的帧数计，暂停期间不推进）。 */
  startMs: number;
  endMs: number;
}

function frameRms(frame: readonly number[]): number {
  let sum = 0;
  for (const value of frame) sum += value * value;
  return Math.sqrt(sum / frame.length);
}

function flatten(frames: readonly (readonly number[])[]): Float32Array {
  const total = frames.reduce((sum, frame) => sum + frame.length, 0);
  const out = new Float32Array(total);
  let offset = 0;
  for (const frame of frames) {
    out.set(frame, offset);
    offset += frame.length;
  }
  return out;
}

export class EnergyVad {
  private pending: number[] = [];
  private frameIndex = 0;
  private preroll: number[][] = [];
  private speech: number[][] = [];
  private speechStartFrame = 0;
  private speechRun = 0;
  private silenceRun = 0;
  private inSpeech = false;
  /** 段内真正的语音时长（不含尾部静音）；最短段过滤按它算，而不是段总长。 */
  private speechVoicedMs = 0;

  /** 已处理的音频时长（毫秒）。 */
  get elapsedMs(): number {
    return this.frameIndex * VAD_FRAME_MS;
  }

  /** 非整数帧的余量在 flush 时按原样处理（送识别前补零到整帧）。 */
  accept(samples: Float32Array): VadSegment[] {
    const segments: VadSegment[] = [];
    for (const value of samples) this.pending.push(value);
    while (this.pending.length >= VAD_FRAME_SAMPLES) {
      const frame = this.pending.splice(0, VAD_FRAME_SAMPLES);
      const segment = this.pushFrame(frame);
      if (segment) segments.push(segment);
    }
    return segments;
  }

  /** 结束采集时把仍在进行中的语音段切出来。 */
  flush(): VadSegment[] {
    const segments: VadSegment[] = [];
    if (this.pending.length > 0) {
      const frame = this.pending.splice(0, this.pending.length);
      const segment = this.pushFrame(frame);
      if (segment) segments.push(segment);
    }
    if (this.inSpeech) {
      const segment = this.finishSegment(this.frameIndex);
      if (segment) segments.push(segment);
    }
    this.resetSpeech();
    this.preroll = [];
    return segments;
  }

  reset(): void {
    this.pending = [];
    this.frameIndex = 0;
    this.preroll = [];
    this.resetSpeech();
  }

  private resetSpeech(): void {
    this.speech = [];
    this.speechRun = 0;
    this.silenceRun = 0;
    this.inSpeech = false;
    this.speechVoicedMs = 0;
  }

  private pushFrame(frame: number[]): VadSegment | undefined {
    const frameIndex = this.frameIndex++;
    const isSpeech = frameRms(frame) >= SPEECH_RMS_THRESHOLD;

    if (!this.inSpeech) {
      this.preroll.push(frame);
      if (this.preroll.length > PREROLL_FRAMES) this.preroll.shift();
      this.speechRun = isSpeech ? this.speechRun + 1 : 0;
      if (this.speechRun >= SPEECH_ONSET_FRAMES) {
        this.inSpeech = true;
        this.silenceRun = 0;
        this.speechStartFrame = Math.max(0, frameIndex - (this.preroll.length - 1));
        this.speech = [...this.preroll];
        this.speechVoicedMs = this.speechRun * VAD_FRAME_MS;
        this.preroll = [];
      }
      return undefined;
    }

    this.speech.push(frame);
    if (isSpeech) this.speechVoicedMs += VAD_FRAME_MS;
    this.silenceRun = isSpeech ? 0 : this.silenceRun + 1;
    const tooLong = this.speech.length * VAD_FRAME_MS >= MAX_SEGMENT_MS;
    if (this.silenceRun >= SILENCE_END_FRAMES || tooLong) {
      // 尾部静音已进入 speech：endMs 只算到最后一个语音帧之后，避免字幕时间轴拖长。
      const endFrame = Math.max(this.speechStartFrame + 1, frameIndex + 1 - this.silenceRun);
      return this.finishSegment(endFrame);
    }
    return undefined;
  }

  private finishSegment(endFrame: number): VadSegment | undefined {
    const startFrame = this.speechStartFrame;
    const startMs = startFrame * VAD_FRAME_MS;
    const endMs = Math.max(startMs + VAD_FRAME_MS, endFrame * VAD_FRAME_MS);
    const samples = flatten(this.speech);
    const voicedMs = this.speechVoicedMs;
    this.resetSpeech();
    if (voicedMs < MIN_SPEECH_MS) return undefined;
    return { samples, startMs, endMs };
  }
}
