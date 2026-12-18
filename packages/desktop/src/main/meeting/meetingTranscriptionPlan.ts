import { encodeMonoPcm16Wav, type AppSettings, type VoiceEngineModel } from "@quin/shared";
import { logger } from "../logger.js";

/**
 * 会议转写通道选择：
 * - 语音设置里「启用本地转写」打开 → 本地引擎；
 * - 否则 → 模型 provider 的「语音识别（ASR）」能力（经主窗 Host 转发，端点按厂商自动补齐）。
 *
 * 模式在会议开始时冻结；每次转写都打日志（不记录音频内容与 Key）。
 */
export interface MeetingTranscriptionPlan {
  transcribe: (samples: Float32Array, sampleRate: number) => Promise<string>;
  checkReady: () => Promise<boolean>;
  notReadyMessage?: string;
}

export interface MeetingRemoteTranscriptionInput {
  audioBase64: string;
  byteLength: number;
  extension: "wav";
  language?: string;
}

export interface MeetingRemoteTranscriptionResult {
  ok: boolean;
  text?: string;
  error?: string;
}

export interface MeetingRemoteTranscriptionReadyResult {
  ready: boolean;
  providerId?: string;
  error?: string;
}

export const MEETING_VOICE_ASR_NOT_CONFIGURED_MESSAGE =
  "语音识别未配置：请在设置 › 模型 为模型勾选「语音识别（ASR）」并填写 Base URL 与 API Key，或在设置 › 语音 开启本地转写。";

export async function createMeetingTranscriptionPlan(options: {
  settings: AppSettings | undefined;
  model: VoiceEngineModel;
  language?: string;
  transcribeLocal: (samples: Float32Array, sampleRate: number) => Promise<string>;
  checkLocalReady: () => Promise<boolean>;
  /** 远程 ASR（provider 能力）转写；缺省时远程模式视为不可用。 */
  transcribeRemote?: (
    input: MeetingRemoteTranscriptionInput,
  ) => Promise<MeetingRemoteTranscriptionResult>;
  /** 远程 ASR 是否就绪（至少有一个可用的 ASR 能力 provider）。 */
  checkRemoteReady?: () => Promise<MeetingRemoteTranscriptionReadyResult>;
}): Promise<MeetingTranscriptionPlan> {
  const localEnabled = options.settings?.voice?.localTranscription?.enabled === true;

  if (localEnabled) {
    logger.info("[meeting] 转写模式", { mode: "local", model: options.model });
    return {
      transcribe: async (samples, sampleRate) => {
        const startedAt = Date.now();
        const text = await options.transcribeLocal(samples, sampleRate);
        logger.info("[meeting] 本地转写完成", {
          model: options.model,
          samples: samples.length,
          durationMs: Date.now() - startedAt,
          chars: text.trim().length,
        });
        return text;
      },
      checkReady: options.checkLocalReady,
    };
  }

  logger.info("[meeting] 转写模式", { mode: "remote-provider" });
  return {
    transcribe: async (samples, sampleRate) => {
      if (!options.transcribeRemote) {
        throw new Error(MEETING_VOICE_ASR_NOT_CONFIGURED_MESSAGE);
      }
      const startedAt = Date.now();
      const wav = encodeMonoPcm16Wav(samples, sampleRate);
      const result = await options.transcribeRemote({
        audioBase64: Buffer.from(wav).toString("base64"),
        byteLength: wav.byteLength,
        extension: "wav",
        ...(options.language ? { language: options.language } : {}),
      });
      if (!result.ok) {
        logger.warn("[meeting] 远程语音识别失败", {
          durationMs: Date.now() - startedAt,
          error: result.error ?? "unknown",
        });
        throw new Error(result.error ?? "语音识别失败");
      }
      const text = (result.text ?? "").trim();
      logger.info("[meeting] 远程语音识别完成", {
        durationMs: Date.now() - startedAt,
        chars: text.length,
      });
      return text;
    },
    checkReady: async () => {
      if (!options.checkRemoteReady) return false;
      try {
        return (await options.checkRemoteReady()).ready;
      } catch {
        return false;
      }
    },
    notReadyMessage: MEETING_VOICE_ASR_NOT_CONFIGURED_MESSAGE,
  };
}
