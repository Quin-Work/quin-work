// ============================================================
// TranscribeAudio Tool Handler（PRD-Quin-Work.md FR-14.1 / FR-14.3）
// ============================================================

import type { TranscriptionPort } from "@quin/contracts";
import {
  TRANSCRIBE_AUDIO_TOOL_DESCRIPTION,
  TRANSCRIBE_AUDIO_TOOL_LIMITS,
  TRANSCRIBE_AUDIO_TOOL_NAME,
  transcribeAudioInputSchema,
  transcribeAudioOutputSchema,
} from "@quin/shared";
import type { ToolEntry, ToolExecutionContext, ToolHandler } from "../types.js";

/**
 * 语音转写工具。
 *
 * 与其他生成类工具的方向相反：**读工作区里的音频文件 → 上网 → 出文字**。
 * 路径解析与工作区边界判定都在端口里（工具层不做文件 IO）——这样"能读什么"只有一处判据。
 *
 * 端口缺席（未配置任何 STT provider）时返回**业务失败**而不是抛异常。
 */

async function transcribeAudioHandler(
  input: unknown,
  context: Pick<ToolExecutionContext, "abortSignal" | "workingDirectory" | "workspaceRoot"> & {
    transcriptionPort?: TranscriptionPort;
  },
) {
  const parsed = transcribeAudioInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      errorCode: 1,
      message: `Invalid input: ${parsed.error.issues.map((issue: { message: string }) => issue.message).join("; ")}`,
      result: false as const,
    };
  }

  const port = context.transcriptionPort;
  if (!port) {
    return {
      errorCode: 2,
      message:
        "Speech-to-text is not configured. Add a provider in settings and tick its「语音转写」capability.",
      result: false as const,
    };
  }

  const outcome = await port.transcribe({
    path: parsed.data.path,
    workingDirectory: context.workingDirectory,
    workspaceRoot: context.workspaceRoot,
    ...(parsed.data.language === undefined ? {} : { language: parsed.data.language }),
    ...(parsed.data.prompt === undefined ? {} : { prompt: parsed.data.prompt }),
    ...(parsed.data.provider_id === undefined ? {} : { providerId: parsed.data.provider_id }),
    signal: context.abortSignal,
  });
  if (!outcome.ok) {
    return { errorCode: 3, message: outcome.message, result: false as const };
  }

  return {
    cost: outcome.cost,
    transcription: {
      provider_id: outcome.transcription.providerId,
      ...(outcome.transcription.modelId ? { model_id: outcome.transcription.modelId } : {}),
      source_bytes: outcome.transcription.sourceBytes,
      text: outcome.transcription.text,
    },
  };
}

export const transcribeAudioToolEntry: ToolEntry = {
  capability:
    "transcribe a workspace audio file into text via the configured speech-to-text provider",
  metadata: {
    // 上传要花钱、要出网，但只读文件不改工作区；同一文件并发转写没有意义。
    concurrentSafe: false,
    description: TRANSCRIBE_AUDIO_TOOL_DESCRIPTION,
    destructive: false,
    maxOutputBytes: TRANSCRIBE_AUDIO_TOOL_LIMITS.maxOutputBytes,
    name: TRANSCRIBE_AUDIO_TOOL_NAME,
    needsApproval: TRANSCRIBE_AUDIO_TOOL_LIMITS.needsApproval,
    // 读工作区文件 + 把内容发到外部 provider：不是只读操作。
    readOnly: false,
    riskLevel: TRANSCRIBE_AUDIO_TOOL_LIMITS.riskLevel,
    sideEffectScope: TRANSCRIBE_AUDIO_TOOL_LIMITS.sideEffectScope,
    timeoutMs: TRANSCRIBE_AUDIO_TOOL_LIMITS.timeoutMs,
  },
  handler: transcribeAudioHandler as ToolHandler,
  inputSchema: {
    additionalProperties: false,
    properties: {
      language: {
        description: "Optional ISO-639-1 language hint, e.g. zh or en.",
        type: "string",
      },
      path: {
        description: "Audio file path; relative paths resolve against the working directory.",
        type: "string",
      },
      prompt: {
        description: "Optional hint text (names, jargon) to improve recognition.",
        type: "string",
      },
      provider_id: { description: "Optional speech-to-text provider id.", type: "string" },
    },
    required: ["path"],
    type: "object",
  },
  runtimeInputSchema: transcribeAudioInputSchema,
  runtimeOutputSchema: transcribeAudioOutputSchema,
  permission: {
    denyPriority: "beforeAsk",
    needsApproval: TRANSCRIBE_AUDIO_TOOL_LIMITS.needsApproval,
    patternSources: ["toolName", "input"],
    permission: "transcribeAudio.create",
    reason: "Transcription reads a workspace file and uploads it to an external provider",
    riskLevel: TRANSCRIBE_AUDIO_TOOL_LIMITS.riskLevel,
    sideEffectScope: TRANSCRIBE_AUDIO_TOOL_LIMITS.sideEffectScope,
  },
  resultBudget: {
    maxInlineBytes: TRANSCRIBE_AUDIO_TOOL_LIMITS.maxOutputBytes,
    maxModelBytes: TRANSCRIBE_AUDIO_TOOL_LIMITS.maxOutputBytes,
    strategy: "truncate",
  },
  timeout: {
    allowCallOverride: false,
    defaultMs: TRANSCRIBE_AUDIO_TOOL_LIMITS.timeoutMs,
    kind: "timed",
    maxMs: TRANSCRIBE_AUDIO_TOOL_LIMITS.timeoutMs,
  },
  cancellation: {
    cleanup: "none",
    supported: true,
    userVisibleMessage: "Transcription was cancelled",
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
      cost: {
        description:
          "Cost of this transcription, or {unknown:true} when per-minute pricing cannot be applied.",
        type: "object",
      },
      transcription: {
        description: "The transcribed text plus which provider produced it.",
        type: "object",
      },
    },
    required: ["cost", "transcription"],
    type: "object",
  },
};

/** 端口契约在 `@quin/contracts`，这里只做转发，避免同一端口出现两份定义。 */
export type { TranscriptionPort } from "@quin/contracts";
