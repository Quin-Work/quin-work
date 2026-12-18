import { z } from "zod";

import { TRANSCRIPTION_ALLOWED_EXTENSIONS, transcriptionCostSchema } from "../transcription.js";
import { VOICE_REMOTE_ASR_PROTOCOLS } from "../voice-remote-asr.js";

/**
 * `transcribeVoice` 命令 —— 桌面麦克风录音（FR-14「语音输入」）的协议面。
 *
 * 为什么走**命令**而不是新开一条 RPC 方法：转写端口是**每会话**创建的
 * （它要读会话当前模型选择），只有会话作用域那一层才拿得到。命令信封天然带
 * `sessionId`，UI 也已经有 `dispatchCommand`，两侧都不用新增通路。
 *
 * 为什么带 `byteLength`：录音字节要 base64 才能进 JSON 信封，而那条链路上每个请求
 * 都有 1 MiB 的预算。调用方先报字节数，服务端就能在**解码之前**拒绝过大的录音——
 * 解一个 100 MB 的 base64 只为了回一句"太大"是浪费，也是一条可被反复触发的开销。
 * 真实字节数仍以解码结果为准（见 `decodeVoiceAudio`）。
 */

/** 单次录音的字节上限：base64 后约 683 KiB，连同信封与其它字段仍在 1 MiB 预算内。 */
export const VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES = 512 * 1024;

/**
 * 转写被拒的 reason 词表。与 `fault.command.…` 前缀拼成 reasonCode 回 ACK——
 * UI 按词表分流文案，**不用错误文本做流程判断**（与 workflow run 的拒绝同一条约定）。
 *
 * - `invalid_audio`：字节数为 0、声明与实际不符、扩展名不在白名单；
 * - `too_large`：超过 {@link VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES}；
 * - `write_failed`：录音临时文件写不进工作区（权限 / 磁盘）；
 * - `transcribe_failed`：端口侧失败——**包括"没有勾语音转写能力的 provider"**，
 *   那时端口回的是一句给人看的话（选了哪个 provider、该去设置里做什么），原样带上去比压缩成
 *   一个 reason 更有用。
 */
export const VOICE_TRANSCRIPTION_REJECTION_REASONS = [
  "invalid_audio",
  "too_large",
  "write_failed",
  "transcribe_failed",
] as const;
export type VoiceTranscriptionRejectionReason =
  (typeof VOICE_TRANSCRIPTION_REJECTION_REASONS)[number];

/** 拒绝 ACK 的 reasonCode 前缀（`fault.command.voiceTranscriptionRejected.<reason>`）。 */
export const VOICE_TRANSCRIPTION_REJECTED_FAULT_PREFIX =
  "fault.command.voiceTranscriptionRejected." as const;

/**
 * 远程 ASR 载荷（语音设置 › 远程 ASR 的直连配置）。
 *
 * 这是「不让用户为了语音转写先去配置一个完整 provider」的那条路：界面里填的协议、
 * 地址、模型与 Key 随命令带下来，CLI 直接请求对应端点；Key 只活在本次命令里，
 * 不落 setting.json（界面把它存进加密凭据服务）。
 */
export const v4VoiceRemoteAsrPayloadSchema = z
  .object({
    protocol: z.enum(VOICE_REMOTE_ASR_PROTOCOLS).optional(),
    baseUrl: z.string().trim().url(),
    model: z.string().trim().min(1).max(200).optional(),
    apiKey: z.string().trim().min(1).max(4096).optional(),
    language: z.string().trim().min(2).max(16).optional(),
    timeoutSeconds: z.number().int().min(5).max(60).optional(),
  })
  .strict();
export type V4VoiceRemoteAsrPayload = z.infer<typeof v4VoiceRemoteAsrPayloadSchema>;

export const v4TranscribeVoicePayloadSchema = z
  .object({
    /** 录音字节的 base64（不带 data URL 前缀）。 */
    audioBase64: z.string().min(1),
    /** 调用方声明的字节数，用于解码前拒绝。 */
    byteLength: z.number().int().positive().max(VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES),
    /**
     * 容器/编码扩展名。**必填且限定在转写白名单内**：浏览器录出来的是什么格式由
     * `MediaRecorder` 决定，服务端不猜——猜错就是把二进制当音频发给 provider。
     */
    extension: z.enum(TRANSCRIPTION_ALLOWED_EXTENSIONS),
    /** 语言提示（ISO-639-1）。缺省由 provider 自动判断。 */
    language: z.string().trim().min(2).max(16).optional(),
    /** 专有名词提示，帮助识别同音词。 */
    prompt: z.string().trim().max(1_000).optional(),
    /** 指定转写 provider；缺省按能力路由选默认。 */
    providerId: z.string().trim().min(1).optional(),
    /** 远程 ASR 直连配置；存在时优先于 provider 路由。 */
    remote: v4VoiceRemoteAsrPayloadSchema.optional(),
  })
  .strict();
export type V4TranscribeVoicePayload = z.infer<typeof v4TranscribeVoicePayloadSchema>;

export const v4TranscribeVoiceResultSchema = z
  .object({
    type: z.literal("transcribeVoice"),
    text: z.string(),
    providerId: z.string().trim().min(1),
    modelId: z.string().trim().min(1).optional(),
    sourceBytes: z.number().int().nonnegative(),
    cost: transcriptionCostSchema,
  })
  .strict();
export type V4TranscribeVoiceResult = z.infer<typeof v4TranscribeVoiceResultSchema>;
