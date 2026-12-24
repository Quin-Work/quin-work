import {
  buildSpeakerNameGuessPrompt,
  parseSpeakerNameGuessOutput,
  type MeetingRecord,
  type MeetingSegment,
  type MeetingSpeaker,
  type ModelSelection,
  type ParsedSpeakerNameGuess,
} from "@quin/shared";

/**
 * LLM 猜名调用入参（与 `quinAgentService.generateWorkspaceText` 的形状对齐）。
 * `querySource` 在共享类型里是 string，这里收窄为会议相关的两个来源值。
 */
export interface SpeakerNameGuessGenerateRequest {
  workspacePath: string;
  workspaceIdentity?: string;
  selection: ModelSelection;
  prompt: string;
  querySource: "meeting_summary" | "meeting_speaker_guess";
  maxOutputTokens: number;
}

export interface SpeakerNameGuessInput {
  meeting: MeetingRecord;
  segments: readonly MeetingSegment[];
  speakers: readonly MeetingSpeaker[];
  workspacePath?: string;
  workspaceIdentity?: string;
  selection: ModelSelection;
  generateText: (request: SpeakerNameGuessGenerateRequest) => Promise<{ text: string }>;
}

/**
 * 从会议转写文本让当前主模型猜远端说话人姓名（只发文本，不涉及音频）。
 *
 * - 没有可用 workspace 目标时直接返回空数组，不触发模型调用；
 * - 提示词与输出解析全部复用 shared 的纯函数，模型返回围栏 JSON 也能容错解析。
 */
export async function runSpeakerNameGuess(
  input: SpeakerNameGuessInput,
): Promise<ParsedSpeakerNameGuess[]> {
  const workspacePath = input.workspacePath?.trim();
  if (!workspacePath) return [];
  const prompt = buildSpeakerNameGuessPrompt({
    segments: input.segments,
    speakers: input.speakers,
  });
  const result = await input.generateText({
    workspacePath,
    ...(input.workspaceIdentity ? { workspaceIdentity: input.workspaceIdentity } : {}),
    selection: input.selection,
    prompt,
    querySource: "meeting_speaker_guess",
    maxOutputTokens: 1_024,
  });
  return parseSpeakerNameGuessOutput(result.text, {
    segments: input.segments,
    speakers: input.speakers,
  });
}
