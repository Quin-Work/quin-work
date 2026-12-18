import { randomUUID } from "node:crypto";
import { EnergyVad, type VadSegment } from "./meetingVad.js";
import type {
  MeetingAudioSource,
  MeetingCaptureStatus,
  MeetingSegment,
  MeetingStatus,
} from "@quin/shared";

/**
 * 一场会议的采集会话（main 进程）。
 *
 * 职责只有三件：
 * 1. 两路 16 kHz PCM（local = 麦克风，remote = 系统回放）各自 VAD 分段；
 * 2. 段按到达顺序**串行**送本地识别，识别结果作为字幕片段回调出去；
 * 3. 维护会议状态与时长（暂停期间不推进时间轴）。
 *
 * 不碰 SQLite、不碰 Electron：持久化与 IPC 广播由调用方处理，这个类因此可单测。
 */
export interface MeetingSessionOptions {
  meetingId: string;
  /** 语音识别（本地引擎或远程 ASR；16 kHz 单声道 float32 输入）。 */
  transcribe: (samples: Float32Array, sampleRate: number) => Promise<string>;
  /** 转写通道是否就绪；未就绪时仍可采集（不出字幕），只提示一次。 */
  engineReady: () => Promise<boolean>;
  /** 未就绪提示；缺省为本地语音引擎的引导文案。 */
  notReadyMessage?: string;
  onSegment: (segment: MeetingSegment) => void;
  onError: (message: string) => void;
  now?: () => number;
  idFactory?: () => string;
}

const SOURCES: readonly MeetingAudioSource[] = ["local", "remote"];
/** 该路超过这个时间没有数据，状态里显示为未采到。 */
const AUDIO_ACTIVE_WINDOW_MS = 2_000;

export class MeetingSession {
  private readonly options: MeetingSessionOptions;
  private readonly now: () => number;
  private readonly idFactory: () => string;
  private readonly vads: Record<MeetingAudioSource, EnergyVad> = {
    local: new EnergyVad(),
    remote: new EnergyVad(),
  };
  private readonly lastFeedAtMs: Record<MeetingAudioSource, number> = {
    local: 0,
    remote: 0,
  };
  private recognitionQueue: Promise<void> = Promise.resolve();
  private statusValue: MeetingStatus = "recording";
  private engineMissingReported = false;
  private engineReadyFlag = false;

  constructor(options: MeetingSessionOptions) {
    this.options = options;
    this.now = options.now ?? Date.now;
    this.idFactory = options.idFactory ?? (() => randomUUID());
  }

  get meetingId(): string {
    return this.options.meetingId;
  }

  get status(): MeetingStatus {
    return this.statusValue;
  }

  /** 累计采集时长：取两路中最大的一路（暂停期间不喂入，帧数不增长）。 */
  get durationMs(): number {
    return Math.max(this.vads.local.elapsedMs, this.vads.remote.elapsedMs);
  }

  async setEngineReady(ready: boolean): Promise<void> {
    this.engineReadyFlag = ready;
  }

  snapshot(): MeetingCaptureStatus {
    const now = this.now();
    return {
      meetingId: this.options.meetingId,
      status: this.statusValue,
      engineReady: this.engineReadyFlag,
      localAudioActive: now - this.lastFeedAtMs.local <= AUDIO_ACTIVE_WINDOW_MS,
      remoteAudioActive: now - this.lastFeedAtMs.remote <= AUDIO_ACTIVE_WINDOW_MS,
      durationMs: this.durationMs,
    };
  }

  feed(source: MeetingAudioSource, samples: Float32Array): void {
    if (this.statusValue !== "recording") return;
    if (!SOURCES.includes(source) || samples.length === 0) return;
    this.lastFeedAtMs[source] = this.now();
    const segments = this.vads[source].accept(samples);
    for (const segment of segments) this.enqueueRecognition(source, segment);
  }

  pause(): void {
    if (this.statusValue !== "recording") return;
    this.statusValue = "paused";
  }

  resume(): void {
    if (this.statusValue !== "paused") return;
    this.statusValue = "recording";
  }

  /**
   * 结束采集：把两路仍在进行中的语音段切出来并等识别完成。
   * 返回前 `statusValue` 已经是 `ended`，调用方可以按自己的持久化节奏写状态。
   */
  async end(): Promise<void> {
    if (this.statusValue === "ended") {
      await this.recognitionQueue;
      return;
    }
    this.statusValue = "ended";
    for (const source of SOURCES) {
      for (const segment of this.vads[source].flush()) {
        this.enqueueRecognition(source, segment);
      }
    }
    await this.recognitionQueue;
  }

  private enqueueRecognition(source: MeetingAudioSource, segment: VadSegment): void {
    this.recognitionQueue = this.recognitionQueue
      .then(async () => {
        const ready = await this.options.engineReady().catch(() => false);
        this.engineReadyFlag = ready;
        if (!ready) {
          if (!this.engineMissingReported) {
            this.engineMissingReported = true;
            this.options.onError(
              this.options.notReadyMessage ??
                "本地语音引擎未就绪：会议可以继续录，但不会产出字幕。请到设置 › 语音下载引擎。",
            );
          }
          return;
        }
        const text = (await this.options.transcribe(segment.samples, 16_000)).trim();
        if (text.length === 0) return;
        this.options.onSegment({
          id: this.idFactory(),
          meetingId: this.options.meetingId,
          source,
          startMs: segment.startMs,
          endMs: segment.endMs,
          text,
          createdAtMs: this.now(),
        });
      })
      .catch((error: unknown) => {
        this.options.onError(error instanceof Error ? error.message : String(error));
      });
  }
}
