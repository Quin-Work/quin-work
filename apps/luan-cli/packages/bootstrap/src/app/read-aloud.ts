// ============================================================
// 朗读（FR-14.8）：合成一段语音并把它交给界面播放
// ============================================================
//
// 与 `speak_text` **工具**共用同一个端口，差别在**谁消费音频**：
//   · 工具：模型要的是"这段音频成了产物"，所以只回引用（音频不进上下文）；
//   · 朗读：用户按的是"现在听这段"，所以音频要**内联回到界面**里播。
//
// 由此有两个必须在这里处理的事：
//   1. **合成结果照样落 artifact**（成本与审计要有据），随后按引用读回字节——
//      端口契约只回引用，所以读回是显式的一步，不是"顺手把字节从端口抠出来"；
//   2. **体积上限**：内联音频走的是那条每请求 1 MiB 的链路，超了整条命令就失败。
//      这里在**回传之前**判，超限按 `audio_too_large` 拒——不截断音频（截断的音频播出来
//      是坏的，比明确拒绝更糟），也不再偷偷帮调用方分段（分段是调用方的事，见 shared 的 `splitTextForSpeech`）。

import { randomUUID } from "node:crypto";
import type { SpeechGenerationPort, ToolArtifactStorePort } from "@luan/contracts";
import {
  READ_ALOUD_MAX_AUDIO_BYTES,
  READ_ALOUD_MAX_CHARS,
  type V4SpeakTextPayload,
  type ReadAloudRejectionReason,
} from "@luan/shared/luan-protocol-v4";

export type ReadAloudRejection = {
  ok: false;
  reason: ReadAloudRejectionReason;
  message?: string;
};

export type ReadAloudOutcome =
  | {
      ok: true;
      artifactId: string;
      audioBase64: string;
      byteSize: number;
      mimeType: string;
      voice: string;
      providerId: string;
      modelId?: string;
      chars: number;
      cost: { amount: number } | { unknown: true };
    }
  | ReadAloudRejection;

export interface ReadAloudInput extends V4SpeakTextPayload {
  speechPort?: Pick<SpeechGenerationPort, "synthesize">;
  /** 读回内联字节；缺席时只能回引用——那种情况下朗读不可用（界面没东西可播）。 */
  artifactStore?: Pick<ToolArtifactStorePort, "readToolResultBinaryArtifact">;
  signal?: AbortSignal;
}

export async function readAloudText(input: ReadAloudInput): Promise<ReadAloudOutcome> {
  const speechPort = input.speechPort;
  if (!speechPort) {
    return {
      message: "语音合成不可用：当前会话没有装配合成端口。",
      ok: false,
      reason: "synthesize_failed",
    };
  }
  // 字数上限在信封 schema 里也拦，但那回的是协议错误（"Invalid params"），
  // 界面拿不到一句能显示的话；这里再判一次，回的是可展示的拒绝。
  if ([...input.text].length > READ_ALOUD_MAX_CHARS) {
    return {
      message: `这段有 ${[...input.text].length} 字，超过单段朗读上限 ${READ_ALOUD_MAX_CHARS} 字。请先分段。`,
      ok: false,
      reason: "text_too_long",
    };
  }
  const readBinary = input.artifactStore?.readToolResultBinaryArtifact;
  if (typeof readBinary !== "function") {
    return {
      message: "当前宿主不能按引用读回音频字节，朗读不可用。",
      ok: false,
      reason: "synthesize_failed",
    };
  }

  const outcome = await speechPort.synthesize({
    text: input.text,
    toolCallId: `read-aloud-${randomUUID()}`,
    ...(input.voice === undefined ? {} : { voice: input.voice }),
    ...(input.format === undefined ? {} : { format: input.format }),
    ...(input.speed === undefined ? {} : { speed: input.speed }),
    ...(input.providerId === undefined ? {} : { providerId: input.providerId }),
    ...(input.signal ? { signal: input.signal } : {}),
  });
  if (!outcome.ok) {
    return { message: outcome.message, ok: false, reason: "synthesize_failed" };
  }
  if (outcome.audio.byteSize > READ_ALOUD_MAX_AUDIO_BYTES) {
    return {
      message:
        `这段合成的音频有 ${Math.round(outcome.audio.byteSize / 1024)} KB，超过单段朗读上限 ` +
        `${Math.round(READ_ALOUD_MAX_AUDIO_BYTES / 1024)} KB。请把要听的内容分成更短的几段。`,
      ok: false,
      reason: "audio_too_large",
    };
  }

  // 读回只认端口给的 uri：拿 artifactId 自己拼 uri 会把这层耦合到 store 的命名方案上。
  const artifactUri = outcome.audio.artifactUri;
  if (!artifactUri) {
    return {
      message: "当前的合成端口没有给出产物 uri，无法读回音频字节。",
      ok: false,
      reason: "synthesize_failed",
    };
  }
  let bytes: Uint8Array;
  try {
    const read = await readBinary.call(
      input.artifactStore,
      { uri: artifactUri },
      input.signal ? { signal: input.signal } : {},
    );
    bytes = read.bytes;
  } catch (error) {
    return {
      message: error instanceof Error ? error.message : String(error),
      ok: false,
      reason: "synthesize_failed",
    };
  }

  return {
    artifactId: outcome.audio.artifactId,
    audioBase64: Buffer.from(bytes).toString("base64"),
    byteSize: bytes.byteLength,
    chars: outcome.audio.chars,
    cost: outcome.cost,
    mimeType: outcome.audio.mimeType,
    ok: true,
    providerId: outcome.audio.providerId,
    voice: outcome.audio.voice,
    ...(outcome.audio.modelId ? { modelId: outcome.audio.modelId } : {}),
  };
}
