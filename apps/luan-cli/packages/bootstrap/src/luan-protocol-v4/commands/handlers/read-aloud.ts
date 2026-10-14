import {
  READ_ALOUD_REJECTED_FAULT_PREFIX,
  type CommandEnvelope,
  type CommandPayloadMap,
  type CommandResult,
  type ReadAloudRejectionReason,
} from "@luan/shared/luan-protocol-v4";
import { requireRecord } from "../record-access.js";
import type { V4CommandCoreHost } from "../types.js";
import { V4CapabilityUnsupportedError } from "./interaction-background.js";

/**
 * speakText：把一条回复念出来（FR-14.8 朗读）。
 *
 * - 能力缺席（宿主没有装配 `speakText`）→ 能力不支持错误；
 * - 业务拒绝（`text_too_long` / `audio_too_large` / `synthesize_failed`）以
 *   `fault.command.readAloudRejected.<reason>` 的 reasonCode 回 ACK，`message` 携带可展示的话
 *   （端口侧"没勾语音合成能力"的原话就走这条）；
 * - 成功以 `{ type: "speakText", audioBase64, … }` 回 ACK.result——音频内联，界面直接播。
 */
class V4ReadAloudRejectedError extends Error {
  readonly reasonCode: string;
  constructor(reason: ReadAloudRejectionReason, message?: string) {
    super(message ?? `read aloud rejected: ${reason}`);
    this.name = "V4ReadAloudRejectedError";
    this.reasonCode = `${READ_ALOUD_REJECTED_FAULT_PREFIX}${reason}`;
  }
}

async function speakText(
  host: V4CommandCoreHost,
  envelope: CommandEnvelope,
): Promise<CommandResult | undefined> {
  const payload = envelope.payload as CommandPayloadMap["speakText"];
  const record = requireRecord(host, envelope.sessionId);
  if (!host.speakText) {
    throw new V4CapabilityUnsupportedError("speakText", record.app.sessionId);
  }
  const result = await host.speakText(record.app.sessionId, payload);
  if (!result.ok) throw new V4ReadAloudRejectedError(result.reason, result.message);
  return {
    type: "speakText",
    artifactId: result.artifactId,
    audioBase64: result.audioBase64,
    byteSize: result.byteSize,
    chars: result.chars,
    cost: result.cost,
    mimeType: result.mimeType,
    providerId: result.providerId,
    voice: result.voice,
    ...(result.modelId === undefined ? {} : { modelId: result.modelId }),
  };
}

export const readAloudHandlers = { speakText };
