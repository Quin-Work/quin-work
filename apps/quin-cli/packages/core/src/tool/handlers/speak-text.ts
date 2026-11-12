// ============================================================
// SpeakText Tool Handler（PRD-Quin-Work.md FR-14.5 / FR-14.7）
// ============================================================

import type { SpeechGenerationPort } from "@quin/contracts";
import {
  createMediaUsage,
  SPEAK_TEXT_TOOL_DESCRIPTION,
  SPEAK_TEXT_TOOL_LIMITS,
  SPEAK_TEXT_TOOL_NAME,
  speakTextInputSchema,
  speakTextOutputSchema,
  usagePatch,
} from "@quin/shared";
import type { ToolEntry, ToolExecutionContext, ToolHandler } from "../types.js";

/**
 * 语音合成工具。
 *
 * 与图像/视频同构：校验输入 → 交给端口 → 映射成模型的形状。区别只在回包形态——
 * TTS 回的是原始音频字节，字节在端口背后直接落 artifact，工具层只看到引用
 * （音频比图像更容易一口气吃掉上下文）。
 *
 * 端口缺席（未配置任何 TTS provider）时返回**业务失败**而不是抛异常。
 */

async function speakTextHandler(
  input: unknown,
  context: Pick<ToolExecutionContext, "abortSignal" | "toolCallId"> & {
    speechGenerationPort?: SpeechGenerationPort;
  },
) {
  const parsed = speakTextInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      errorCode: 1,
      message: `Invalid input: ${parsed.error.issues.map((issue: { message: string }) => issue.message).join("; ")}`,
      result: false as const,
    };
  }

  const port = context.speechGenerationPort;
  if (!port) {
    return {
      errorCode: 2,
      message:
        "Text-to-speech is not configured. Add a provider in settings and tick its「语音合成」capability.",
      result: false as const,
    };
  }

  const outcome = await port.synthesize({
    text: parsed.data.text,
    ...(parsed.data.voice === undefined ? {} : { voice: parsed.data.voice }),
    ...(parsed.data.format === undefined ? {} : { format: parsed.data.format }),
    ...(parsed.data.speed === undefined ? {} : { speed: parsed.data.speed }),
    ...(parsed.data.provider_id === undefined ? {} : { providerId: parsed.data.provider_id }),
    signal: context.abortSignal,
    toolCallId: context.toolCallId,
  });
  if (!outcome.ok) {
    return { errorCode: 3, message: outcome.message, result: false as const };
  }

  return {
    audio: {
      artifact_id: outcome.audio.artifactId,
      byte_size: outcome.audio.byteSize,
      chars: outcome.audio.chars,
      mime_type: outcome.audio.mimeType,
      ...(outcome.audio.modelId ? { model_id: outcome.audio.modelId } : {}),
      provider_id: outcome.audio.providerId,
      voice: outcome.audio.voice,
    },
    cost: outcome.cost,
    // 用量（FR-10.12）：按千字符计（与价格表 perThousandChars 同口径）。
    ...usagePatch(createMediaUsage("tts", outcome.audio.chars / 1000)),
  };
}

export const speakTextToolEntry: ToolEntry = {
  capability: "synthesize speech audio from text via the configured text-to-speech provider",
  metadata: {
    // 合成很快，但同一段文字并发合并没有意义；且要花钱。
    concurrentSafe: false,
    description: SPEAK_TEXT_TOOL_DESCRIPTION,
    destructive: false,
    maxOutputBytes: SPEAK_TEXT_TOOL_LIMITS.maxOutputBytes,
    name: SPEAK_TEXT_TOOL_NAME,
    needsApproval: SPEAK_TEXT_TOOL_LIMITS.needsApproval,
    readOnly: false,
    riskLevel: SPEAK_TEXT_TOOL_LIMITS.riskLevel,
    sideEffectScope: SPEAK_TEXT_TOOL_LIMITS.sideEffectScope,
    timeoutMs: SPEAK_TEXT_TOOL_LIMITS.timeoutMs,
  },
  handler: speakTextHandler as ToolHandler,
  inputSchema: {
    additionalProperties: false,
    properties: {
      format: {
        description: "Optional audio format: mp3 (default), opus, aac, flac, wav or pcm.",
        type: "string",
      },
      provider_id: { description: "Optional TTS provider id.", type: "string" },
      speed: {
        description: `Optional speaking rate (${SPEAK_TEXT_TOOL_LIMITS.minSpeed}-${SPEAK_TEXT_TOOL_LIMITS.maxSpeed}).`,
        maximum: SPEAK_TEXT_TOOL_LIMITS.maxSpeed,
        minimum: SPEAK_TEXT_TOOL_LIMITS.minSpeed,
        type: "number",
      },
      text: {
        description: `Text to speak (max ${SPEAK_TEXT_TOOL_LIMITS.maxChars} characters).`,
        type: "string",
      },
      voice: {
        description: "Optional voice name; providers use different voice names.",
        type: "string",
      },
    },
    required: ["text"],
    type: "object",
  },
  runtimeInputSchema: speakTextInputSchema,
  runtimeOutputSchema: speakTextOutputSchema,
  permission: {
    denyPriority: "beforeAsk",
    needsApproval: SPEAK_TEXT_TOOL_LIMITS.needsApproval,
    patternSources: ["toolName", "input"],
    permission: "speakText.create",
    reason: "Speech synthesis calls an external provider and may cost money",
    riskLevel: SPEAK_TEXT_TOOL_LIMITS.riskLevel,
    sideEffectScope: SPEAK_TEXT_TOOL_LIMITS.sideEffectScope,
  },
  resultBudget: {
    maxInlineBytes: SPEAK_TEXT_TOOL_LIMITS.maxOutputBytes,
    maxModelBytes: SPEAK_TEXT_TOOL_LIMITS.maxOutputBytes,
    strategy: "truncate",
  },
  timeout: {
    allowCallOverride: false,
    defaultMs: SPEAK_TEXT_TOOL_LIMITS.timeoutMs,
    kind: "timed",
    maxMs: SPEAK_TEXT_TOOL_LIMITS.timeoutMs,
  },
  cancellation: {
    cleanup: "none",
    supported: true,
    userVisibleMessage: "Speech synthesis was cancelled",
  },
  trace: {
    propagateToAdapters: false,
    recordInput: "summary",
    recordOutput: "summary",
    required: true,
  },
  outputSchema: {
    additionalProperties: false,
    properties: {
      audio: {
        description: "The generated audio artifact (bytes stay in the artifact store).",
        type: "object",
      },
      cost: {
        description: "Cost of this synthesis, or {unknown:true} when no price is configured.",
        type: "object",
      },
    },
    required: ["audio", "cost"],
    type: "object",
  },
};

/** 端口契约在 `@quin/contracts`，这里只做转发，避免同一端口出现两份定义。 */
export type { SpeechGenerationPort } from "@quin/contracts";
