// ============================================================
// 语音输入（FR-14）：把 GUI 录到的音频字节转成文字
// ============================================================
//
// 与 `transcribe_audio` 工具的关系：**同一条转写端口，不同的入口**。工具读工作区里
// 已经存在的文件，这里读的是浏览器刚录出来的字节。差别只有两处，都在本文件里：
//
//   1. 字节要先落盘。端口按路径读文件（这是它的边界设计：能读什么只有一处判据），
//      所以录音先写成工作区里的一个临时文件——**必须落在工作区内**，否则端口会拒。
//   2. 落盘的文件用完就删。用户按下的是一次转写，不是"把这段录音存进仓库"。
//      留着录音会让一次误触变成长期留存的隐私负担；要保存录音的路径是附件。
//
// 失败一律走**业务拒绝**（reason + message），不是抛协议错误：没勾「语音转写」能力、
// 录音格式不对、provider 报错，这些都是用户能自己修的状态。

import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { TranscriptionPort } from "@quin/contracts";
import {
  VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES,
  type V4TranscribeVoicePayload,
  type VoiceTranscriptionRejectionReason,
} from "@quin/shared/quin-protocol-v4";
import { isTranscribableExtension } from "@quin/shared/transcription";

/** 录音落点（相对工作区）。沿用项目级 `.quin/` 约定，用完即删。 */
export const VOICE_RECORDING_DIRECTORY = ".quin/voice";

export type { VoiceTranscriptionRejectionReason };

export interface VoiceTranscriptionRejection {
  ok: false;
  reason: VoiceTranscriptionRejectionReason;
  message?: string;
}

export interface VoiceTranscriptionSuccess {
  ok: true;
  text: string;
  providerId: string;
  modelId?: string;
  sourceBytes: number;
  cost: { amount: number } | { unknown: true };
}

export type VoiceTranscriptionOutcome = VoiceTranscriptionSuccess | VoiceTranscriptionRejection;

/**
 * base64 → 字节，并在解码前按声明的字节数挡一次。
 *
 * 真实长度仍以解码结果为准：`byteLength` 是调用方的声明，声明的意义只是让明显过大的
 * 录音不必被解码一遍（解码 100 MB 的 base64 只为回一句"太大"是可被反复触发的开销）。
 */
export function decodeVoiceAudio(
  payload: Pick<V4TranscribeVoicePayload, "audioBase64" | "byteLength">,
): { ok: true; bytes: Uint8Array } | VoiceTranscriptionRejection {
  if (payload.byteLength > VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES) {
    return { ok: false, message: tooLargeMessage(), reason: "too_large" };
  }
  const bytes = new Uint8Array(Buffer.from(payload.audioBase64, "base64"));
  if (bytes.byteLength === 0) {
    return { ok: false, message: "录音是空的（0 字节）。", reason: "invalid_audio" };
  }
  if (bytes.byteLength > VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES) {
    return { ok: false, message: tooLargeMessage(), reason: "too_large" };
  }
  if (bytes.byteLength !== payload.byteLength) {
    // 声明与实际不符：宁可拒，也不要按错误的长度判断"这次能不能发"。
    return {
      ok: false,
      message: `录音字节数与声明不符（声明 ${payload.byteLength}，实际 ${bytes.byteLength}）。`,
      reason: "invalid_audio",
    };
  }
  return { ok: true, bytes };
}

function tooLargeMessage(): string {
  const limitKb = Math.floor(VOICE_TRANSCRIPTION_MAX_AUDIO_BYTES / 1024);
  return `这段录音太大了（上限 ${limitKb} KB）。请缩短录音后重试。`;
}

export interface TranscribeVoiceRecordingInput extends V4TranscribeVoicePayload {
  /** 工作区根：录音临时文件只能落在它下面。 */
  workspaceRoot: string;
  transcriptionPort?: Pick<TranscriptionPort, "transcribe">;
}

export async function transcribeVoiceRecording(
  input: TranscribeVoiceRecordingInput,
): Promise<VoiceTranscriptionOutcome> {
  const port = input.transcriptionPort;
  if (!port) {
    return {
      ok: false,
      message: "语音转写不可用：当前会话没有装配转写端口。",
      reason: "transcribe_failed",
    };
  }
  if (!isTranscribableExtension(input.extension)) {
    return {
      message: `不支持的音频扩展名：.${input.extension}。`,
      ok: false,
      reason: "invalid_audio",
    };
  }

  const decoded = decodeVoiceAudio(input);
  if (!decoded.ok) return decoded;

  const directory = join(input.workspaceRoot, VOICE_RECORDING_DIRECTORY);
  const path = join(directory, `${randomUUID()}.${input.extension}`);
  try {
    await mkdir(directory, { recursive: true });
    await writeFile(path, decoded.bytes);
  } catch (error) {
    return {
      message: error instanceof Error ? error.message : String(error),
      ok: false,
      reason: "write_failed",
    };
  }

  try {
    const outcome = await port.transcribe({
      path,
      workingDirectory: input.workspaceRoot,
      workspaceRoot: input.workspaceRoot,
      ...(input.language === undefined ? {} : { language: input.language }),
      ...(input.prompt === undefined ? {} : { prompt: input.prompt }),
      ...(input.providerId === undefined ? {} : { providerId: input.providerId }),
      ...(input.remote === undefined ? {} : { remote: input.remote }),
    });
    if (!outcome.ok) {
      return { message: outcome.message, ok: false, reason: "transcribe_failed" };
    }
    return {
      cost: outcome.cost,
      ok: true,
      providerId: outcome.transcription.providerId,
      sourceBytes: outcome.transcription.sourceBytes,
      text: outcome.transcription.text,
      ...(outcome.transcription.modelId ? { modelId: outcome.transcription.modelId } : {}),
    };
  } finally {
    // 用完即删：删不掉也不该把一次成功的转写变成失败，所以只吞掉错误。
    await rm(path, { force: true }).catch(() => undefined);
  }
}
