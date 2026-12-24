import { randomUUID } from "node:crypto";
import { logger } from "../logger.js";
import { EnergyVad, type VadSegment } from "./meetingVad.js";
import { findRecentEcho } from "./meetingEchoGate.js";
import {
  normalizeEmbedding,
  SPEAKER_SHOWN_AFTER,
  SpeakerClusterer,
} from "./meetingSpeakerClusterer.js";
import {
  isSubstantiveSpeechText,
  type MeetingAudioSource,
  type MeetingCaptureStatus,
  type MeetingSegment,
  type MeetingStatus,
} from "@quin/shared";

/**
 * 一场会议的采集会话（main 进程）。
 *
 * 职责只有四件：
 * 1. 两路 16 kHz PCM（local = 麦克风，remote = 系统回放）各自 VAD 分段；
 * 2. 段按到达顺序**串行**送本地识别，识别结果作为字幕片段回调出去；
 * 3. 维护会议状态与时长（共享活跃时钟，暂停期间不推进）；
 * 4. 远端说话人聚类与麦克风回声文本去重。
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
  /** 计算远端片段的声纹嵌入（返回原始向量或 null）；缺省时不做远端说话人聚类。 */
  embedSpeaker?: (samples: Float32Array, sampleRate: number) => Promise<Float32Array | null>;
  /** 首次为某个远端簇建立说话人时的回调；embedding 已做 L2 归一化。返回 named: true 可让该簇立即显示。 */
  onSpeakerCreated?: (input: {
    speakerId: string;
    number: number;
    embedding: Float32Array;
  }) => Promise<{ named?: boolean } | void> | { named?: boolean } | void;
  /** 散簇折叠进主簇时的回调（参数为说话人键）。 */
  onSpeakerFold?: (fromSpeakerId: string, intoSpeakerId: string) => void;
  /** 麦克风回声文本去重开关，默认开启。 */
  echoDedupe?: boolean;
  /** 注入说话人聚类器（测试可改阈值）；缺省新建默认实例。 */
  speakerClusterer?: SpeakerClusterer;
}

const SOURCES: readonly MeetingAudioSource[] = ["local", "remote"];
/** 该路超过这个时间没有数据，状态里显示为未采到。 */
const AUDIO_ACTIVE_WINDOW_MS = 2_000;
/** 最近远端句子保留条数（供麦克风回声去重比对）。 */
const RECENT_REMOTE_LIMIT = 20;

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
  private readonly clusterer: SpeakerClusterer;
  /** 每簇累计的实质句数（达到 SPEAKER_SHOWN_AFTER 才显示说话人编号）。 */
  private readonly speakerSubstantiveCounts = new Map<number, number>();
  /** 已可显示说话人编号的簇集合。 */
  private readonly shownClusters = new Set<number>();
  /** 已触发过 onSpeakerCreated 的簇集合（含被折叠的旧簇占位）。 */
  private readonly speakerCreated = new Set<number>();
  /** 最近发出的远端句子（文本 + 共享活跃时钟起点，用于回声去重）。 */
  private readonly recentRemote: Array<{ text: string; startMs: number }> = [];
  /** 共享活跃时钟：录音中累计的墙钟毫秒（暂停、结束期间不计）。 */
  private activeAccumMs = 0;
  private activeSinceClock: number | null;

  constructor(options: MeetingSessionOptions) {
    this.options = options;
    this.now = options.now ?? Date.now;
    this.idFactory = options.idFactory ?? (() => randomUUID());
    this.activeSinceClock = this.now();
    this.clusterer = options.speakerClusterer ?? new SpeakerClusterer();
  }

  get meetingId(): string {
    return this.options.meetingId;
  }

  get status(): MeetingStatus {
    return this.statusValue;
  }

  /** 累计采集时长：共享活跃时钟毫秒（暂停、结束期间不推进）。 */
  get durationMs(): number {
    return this.activeElapsedMs();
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
    const vad = this.vads[source];
    const segments = vad.accept(samples);
    if (segments.length === 0) return;
    // 该路 VAD 段的时间相对本路音频流起点，换算到共享活跃时钟后再入队
    const shiftMs = this.activeElapsedMs() - vad.elapsedMs;
    for (const segment of segments) this.enqueueRecognition(source, segment, shiftMs);
  }

  pause(): void {
    if (this.statusValue !== "recording") return;
    this.statusValue = "paused";
    this.freezeActiveClock();
  }

  resume(): void {
    if (this.statusValue !== "paused") return;
    this.statusValue = "recording";
    if (this.activeSinceClock === null) this.activeSinceClock = this.now();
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
    this.freezeActiveClock();
    for (const source of SOURCES) {
      const vad = this.vads[source];
      const segments = vad.flush();
      const shiftMs = this.activeElapsedMs() - vad.elapsedMs;
      for (const segment of segments) this.enqueueRecognition(source, segment, shiftMs);
    }
    await this.recognitionQueue;
  }

  /** 共享活跃时钟（毫秒）：从开始/恢复到现在的累计录音时间（暂停不推进）。 */
  private activeElapsedMs(): number {
    return (
      this.activeAccumMs +
      (this.activeSinceClock === null ? 0 : Math.max(0, this.now() - this.activeSinceClock))
    );
  }

  /** 把当前活跃时段累计进 activeAccumMs 并停表（暂停/结束时调用）。 */
  private freezeActiveClock(): void {
    if (this.activeSinceClock === null) return;
    this.activeAccumMs += Math.max(0, this.now() - this.activeSinceClock);
    this.activeSinceClock = null;
  }

  private enqueueRecognition(source: MeetingAudioSource, segment: VadSegment, shiftMs: number): void {
    // 入队时就把本路相对时间换算到共享活跃时钟，避免排队等待影响时间戳
    const startMs = Math.max(0, Math.round(segment.startMs + shiftMs));
    const endMs = Math.max(startMs + 20, Math.round(segment.endMs + shiftMs));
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
        // 麦克风路回声去重：与外放内容高度相似且时间相近的句子直接丢弃
        if (source === "local" && this.options.echoDedupe !== false) {
          if (findRecentEcho(text, this.recentRemote, startMs)) {
            logger.info("[meeting] 丢弃麦克风回声重复句", { startMs, chars: text.length });
            return;
          }
        }
        let speaker: string | undefined;
        if (source === "remote") {
          this.rememberRemote(text, startMs);
          speaker = await this.resolveSpeaker(segment.samples, startMs, endMs, text);
        }
        this.options.onSegment({
          id: this.idFactory(),
          meetingId: this.options.meetingId,
          source,
          startMs,
          endMs,
          text,
          ...(speaker ? { speaker } : {}),
          createdAtMs: this.now(),
        });
      })
      .catch((error: unknown) => {
        this.options.onError(error instanceof Error ? error.message : String(error));
      });
  }

  /** 记录最近发出的远端句子，供麦克风回声去重比对（只保留最近 20 条）。 */
  private rememberRemote(text: string, startMs: number): void {
    this.recentRemote.push({ text, startMs });
    if (this.recentRemote.length > RECENT_REMOTE_LIMIT) this.recentRemote.shift();
  }

  /** 计算远端句子声纹并归簇，返回应展示的说话人键（尚未达到展示门槛时为 undefined）。 */
  private async resolveSpeaker(
    samples: Float32Array,
    startMs: number,
    endMs: number,
    text: string,
  ): Promise<string | undefined> {
    const embed = this.options.embedSpeaker;
    if (!embed) return undefined;
    let embedding: Float32Array | null = null;
    try {
      const raw = await embed(samples, 16_000);
      // 聚类器按单位向量假设计算余弦，必须先 L2 归一化
      embedding = raw ? normalizeEmbedding(raw) : null;
    } catch (error) {
      this.options.onError(error instanceof Error ? error.message : String(error));
      return undefined;
    }
    if (!embedding) return undefined;
    const seconds = Math.max(0, (endMs - startMs) / 1_000);
    const { cluster, folded } = this.clusterer.label(embedding, seconds);
    for (const pair of folded) {
      this.options.onSpeakerFold?.(`remote-${pair.from + 1}`, `remote-${pair.into + 1}`);
      // 被折叠的旧簇不再显示编号
      this.shownClusters.delete(pair.from);
    }
    if (cluster === null) return undefined;
    if (!this.speakerCreated.has(cluster)) {
      this.speakerCreated.add(cluster);
      let result: { named?: boolean } | void | undefined;
      try {
        result = await this.options.onSpeakerCreated?.({
          speakerId: `remote-${cluster + 1}`,
          number: cluster + 1,
          embedding: Float32Array.from(embedding),
        });
      } catch (error) {
        // 建档回调失败不能丢整条字幕：上报错误后按「未命名」继续
        this.options.onError(error instanceof Error ? error.message : String(error));
        result = undefined;
      }
      if (typeof result === "object" && result?.named) this.shownClusters.add(cluster);
    }
    if (isSubstantiveSpeechText(text)) {
      this.speakerSubstantiveCounts.set(
        cluster,
        (this.speakerSubstantiveCounts.get(cluster) ?? 0) + 1,
      );
    }
    if ((this.speakerSubstantiveCounts.get(cluster) ?? 0) >= SPEAKER_SHOWN_AFTER) {
      this.shownClusters.add(cluster);
    }
    return this.shownClusters.has(cluster) ? `remote-${cluster + 1}` : undefined;
  }
}
