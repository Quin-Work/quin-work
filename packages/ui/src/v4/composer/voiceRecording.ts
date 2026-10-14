// 语音输入的浏览器侧纯逻辑（PRD-Quin-Work.md FR-14「语音输入」）。
//
// 单独成文件是为了**可测**：MediaRecorder 与 getUserMedia 只能在真机上看，
// 但"录到什么格式"、"字节怎么变 base64"、"超上限怎么判"这些都是纯函数，
// 能在 node 环境里钉住（`packages/ui/test/voiceRecording.test.ts`）。

import { VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES } from "@quin/shared/quin-protocol-v4";

/** 录音字节上限，与协议侧同一常量——两边各写一份数字迟早会漂移。 */
export const VOICE_MAX_AUDIO_BYTES = VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES;

/** 单段录音的时长上限（秒）。按 Opus 24 kbps 估，5 分钟约 900 KB 会先撞字节上限；
 *  这个数字只是给"用户忘了停"一个终点，真正的门槛是字节数。 */
export const VOICE_MAX_RECORDING_SECONDS = 300;

/** 录制时优先尝试的容器/编码，按 Chromium 支持度从好到差。 */
export const VOICE_RECORDER_MIME_CANDIDATES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
] as const;

const MIME_EXTENSION_MAP: Readonly<Record<string, string>> = {
  "audio/aac": "aac",
  "audio/flac": "flac",
  "audio/m4a": "m4a",
  "audio/mp3": "mp3",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/ogg": "ogg",
  "audio/opus": "opus",
  "audio/wav": "wav",
  "audio/webm": "webm",
  "audio/x-m4a": "m4a",
  "audio/x-wav": "wav",
};

/**
 * 录音的实际容器 → 转写白名单里的扩展名。
 *
 * 必须先剥掉 `;codecs=opus` 这类参数再查表：媒体类型带参数是常态，
 * 拿带参数的字符串去查表会全部落到兜底分支。兜底取 `webm`——Chromium 的
 * MediaRecorder 默认就是它，而这段代码运行的地方正是 Chromium。
 */
export function extensionForRecorderMimeType(mimeType: string): string {
  const base = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  return MIME_EXTENSION_MAP[base] ?? "webm";
}

/** 挑一个当前环境支持的录制格式；都不支持时返回空串，让浏览器用默认值。 */
export function pickRecorderMimeType(
  isTypeSupported: (mimeType: string) => boolean,
): string | undefined {
  return VOICE_RECORDER_MIME_CANDIDATES.find((candidate) => {
    try {
      return isTypeSupported(candidate);
    } catch {
      // 某些实现会对未知类型抛异常而不是返回 false。
      return false;
    }
  });
}

/** 已录字节是否已超过上限（超过就停止并如实报错，不把大包发上去再被服务端拒）。 */
export function isOverVoiceByteLimit(byteLength: number): boolean {
  return byteLength > VOICE_MAX_AUDIO_BYTES;
}

export function formatVoiceByteLimitKb(): number {
  return Math.floor(VOICE_MAX_AUDIO_BYTES / 1024);
}

/**
 * Uint8Array → base64（分块，避免把整段字节摊进 `String.fromCharCode` 的参数表——
 * 参数数量上限在各引擎不同，一次传几十万会直接抛 RangeError）。
 */
export function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x2000;
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export type VoiceRecordingFailureReason =
  | "unsupported"
  | "permission_denied"
  | "no_device"
  | "no_audio"
  | "too_large"
  | "invalid_audio"
  | "write_failed"
  | "transcribe_failed";

/**
 * 失败原因 → i18n 消息 id。
 *
 * 前三个是**浏览器侧**就能判定的（没有 MediaRecorder / 用户拒绝授权 / 录到 0 字节），
 * 后四个是服务端词表（见 `VOICE_TRANSCRIPTION_REJECTION_REASONS`）。两张表在这里合流，
 * 界面只认消息 id，不认具体来源。
 */
export function voiceFailureMessageId(reason: VoiceRecordingFailureReason): string {
  switch (reason) {
    case "unsupported":
      return "chat.composer.voice.error.unsupported";
    case "permission_denied":
      return "chat.composer.voice.error.permissionDenied";
    case "no_device":      return "chat.composer.voice.error.noDevice";    case "no_audio":
      return "chat.composer.voice.error.noAudio";
    case "too_large":
      return "chat.composer.voice.error.tooLarge";
    case "invalid_audio":
      return "chat.composer.voice.error.invalidAudio";
    case "write_failed":
      return "chat.composer.voice.error.writeFailed";
    case "transcribe_failed":
      return "chat.composer.voice.error.transcribeFailed";
  }
}

/** 服务端 reasonCode（`fault.command.voiceTranscriptionRejected.<reason>`）→ 失败原因。 */
export function voiceFailureReasonFromReasonCode(reasonCode: string): VoiceRecordingFailureReason {
  const reason = reasonCode.split(".").pop();
  switch (reason) {
    case "too_large":
      return "too_large";
    case "invalid_audio":
      return "invalid_audio";
    case "write_failed":
      return "write_failed";
    default:
      return "transcribe_failed";
  }
}

/**
 * 录到的 Blob → 转写命令的载荷。
 *
 * `byteLength` 是**声明**：服务端用它做解码前的拒绝判据，真实长度仍以解码结果为准，
 * 两者不符会被服务端按 `invalid_audio` 拒——所以这里必须传真实字节数，不能估。
 */
export interface VoiceCommandPayload {
  audioBase64: string;
  byteLength: number;
  extension: string;
}

export function buildVoiceCommandPayload(bytes: Uint8Array, mimeType: string): VoiceCommandPayload {
  return {
    audioBase64: bytesToBase64(bytes),
    byteLength: bytes.byteLength,
    extension: extensionForRecorderMimeType(mimeType),
  };
}
