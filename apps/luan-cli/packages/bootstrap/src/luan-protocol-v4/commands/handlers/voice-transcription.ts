import {
  VOICE_TRANSCRIPTION_REJECTED_FAULT_PREFIX,
  type CommandEnvelope,
  type CommandPayloadMap,
  type CommandResult,
  type VoiceTranscriptionRejectionReason,
} from "@luan/shared/luan-protocol-v4";
import { requireRecord } from "../record-access.js";
import type { V4CommandCoreHost } from "../types.js";
import { V4CapabilityUnsupportedError } from "./interaction-background.js";

/**
 * transcribeVoice：桌面麦克风录音转文字（FR-14 语音输入）。
 *
 * - 能力缺席（宿主没有装配 `transcribeVoice`）→ 能力不支持错误。
 * - 业务拒绝（`invalid_audio` / `too_large` / `write_failed` / `transcribe_failed`）以
 *   `fault.command.voiceTranscriptionRejected.<reason>` 的 reasonCode 回 ACK，`message`
 *   携带人可读诊断——「没有勾语音转写能力的 provider」这类话由端口给出，压缩成 reason 反而更难修。
 * - 成功以 `{ type: "transcribeVoice", text, … }` 回 ACK.result；**文字不落会话状态**，
 *   由 UI 自己决定放进输入框还是丢弃（转写是输入手段，不是一轮对话）。
 */
class V4VoiceTranscriptionRejectedError extends Error {
  readonly reasonCode: string;
  constructor(reason: VoiceTranscriptionRejectionReason, message?: string) {
    super(message ?? `voice transcription rejected: ${reason}`);
    this.name = "V4VoiceTranscriptionRejectedError";
    this.reasonCode = `${VOICE_TRANSCRIPTION_REJECTED_FAULT_PREFIX}${reason}`;
  }
}

async function transcribeVoice(
  host: V4CommandCoreHost,
  envelope: CommandEnvelope,
): Promise<CommandResult | undefined> {
  const payload = envelope.payload as CommandPayloadMap["transcribeVoice"];
  const record = requireRecord(host, envelope.sessionId);
  if (!host.transcribeVoice) {
    throw new V4CapabilityUnsupportedError("transcribeVoice", record.app.sessionId);
  }
  const result = await host.transcribeVoice(record.app.sessionId, payload);
  if (!result.ok) throw new V4VoiceTranscriptionRejectedError(result.reason, result.message);
  return {
    type: "transcribeVoice",
    cost: result.cost,
    providerId: result.providerId,
    sourceBytes: result.sourceBytes,
    text: result.text,
    ...(result.modelId === undefined ? {} : { modelId: result.modelId }),
  };
}

export const voiceTranscriptionHandlers = { transcribeVoice };
