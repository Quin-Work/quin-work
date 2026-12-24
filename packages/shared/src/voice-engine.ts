/**
 * 本地语音引擎（sherpa-onnx + SenseVoice）的跨进程契约。
 *
 * 引擎与模型都在运行时按需下载（不随安装包）；渲染层只通过平台端口触发下载、
 * 查询状态与调用识别，不直接接触文件系统与原生模块。
 */

export const VOICE_ENGINE_MODELS = ["sensevoice", "whisper-base", "whisper-small"] as const;
export type VoiceEngineModel = (typeof VOICE_ENGINE_MODELS)[number];

export interface VoiceEngineStatusPayload {
  ready: boolean;
  /** 声纹模型（CAM++）是否就绪；与 ASR 的 `ready` 相互独立。 */
  speakerReady: boolean;
  engineVersion: string;
  model: VoiceEngineModel;
  /** 引擎根目录；设置页展示，便于高级用户排查。 */
  rootDir: string;
  /** 已占用字节数（引擎 + 模型）。 */
  sizeBytes: number;
  /** 最近一次下载实际使用的源（官方或镜像）。 */
  source?: string;
}

export interface VoiceEngineProgressPayload {
  phase: "engine" | "model" | "vad" | "speaker";
  receivedBytes: number;
  totalBytes: number;
  /** 当前尝试的下载源。 */
  source: string;
}
