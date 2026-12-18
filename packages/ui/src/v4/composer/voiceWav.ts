/**
 * DeepSeek ASR 的浏览器侧音频适配：把 MediaRecorder 录出的 WebM/M4A 等
 * 转成官方接口要求的 16 位 PCM WAV（单声道，16 kHz）。
 *
 * 官方文档（api-docs.deepseek.com/zh-cn/guides/asr）只接受 16-bit PCM WAV 或
 * Ogg Opus；Chromium 的 MediaRecorder 默认产出 WebM/Opus，直接上传会被 400 拒绝。
 * 解码沿用本地转写那条 OfflineAudioContext 路径，不引入额外依赖。
 */

import { encodeMonoPcm16Wav, isDeepSeekAsrSupportedExtension } from "@quin/shared";
import {
  buildVoiceCommandPayload,
  type VoiceCommandPayload,
} from "./voiceRecording.js";
import {
  decodeRecordingToLocalSamples,
  LOCAL_TRANSCRIPTION_SAMPLE_RATE,
} from "./voiceLocalSamples.js";

export { encodeMonoPcm16Wav };

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** 把已录音的命令载荷解码并转成 16 kHz 单声道 16-bit WAV 载荷。 */
export async function convertVoicePayloadToWav(
  payload: VoiceCommandPayload,
): Promise<VoiceCommandPayload> {
  const bytes = base64ToBytes(payload.audioBase64);
  const copy = new Uint8Array(new ArrayBuffer(bytes.byteLength));
  copy.set(bytes);
  const samples = await decodeRecordingToLocalSamples(new Blob([copy.buffer]));
  const wav = encodeMonoPcm16Wav(samples, LOCAL_TRANSCRIPTION_SAMPLE_RATE);
  return buildVoiceCommandPayload(wav, "audio/wav");
}

/** DeepSeek ASR 仅接受 WAV / Ogg Opus；其它录音格式（如 WebM）先转成 WAV。 */
export async function prepareVoicePayloadForDeepSeekAsr(
  payload: VoiceCommandPayload,
): Promise<VoiceCommandPayload> {
  if (isDeepSeekAsrSupportedExtension(payload.extension)) return payload;
  return convertVoicePayloadToWav(payload);
}
