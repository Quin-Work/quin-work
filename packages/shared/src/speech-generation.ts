import { z } from "zod";

import { mediaUsageSchema } from "./media-usage.js";
import { resolveVendorMediaEndpoint } from "./media-capability-endpoints.js";

/**
 * 语音合成（TTS）的契约与 provider 载荷映射（PRD-Quin-Work.md FR-14.5 / FR-14.7）。
 *
 * 与图像/视频的差别在**回包形态**：`/audio/speech` 回的是**原始音频字节**，不是 JSON。
 * 所以这里没有"解析 data[].b64_json"那一步——字节直接进 artifact，
 * 模型看到的是引用与元数据（音频比图像更容易一口气吃掉上下文）。
 *
 * 契约里 `voice` 刻意不做成枚举：OpenAI 兼容是**形状**兼容，不是音色表兼容
 * （各家音色名完全不同）。把音色写死成六个英文名，用户换成自托管 TTS 后就只能收到
 * "不认识的音色"这种报错，而 provider 其实只是想要它自己的音色名。
 */

/** OpenAI 兼容的语音端点路径。 */
export const AUDIO_SPEECH_PATH = "/audio/speech";

/** 默认输出格式；provider 未指定时的唯一答案。 */
export const SPEECH_DEFAULT_FORMAT = "mp3";

/** 默认音色：OpenAI 家族都有的那个名字。 */
export const SPEECH_DEFAULT_VOICE = "alloy";

/** 格式 → 媒体类型。provider 不回 `content-type` 时按请求的格式推。 */
export const SPEECH_FORMAT_MIME_TYPES: Readonly<Record<string, string>> = {
  aac: "audio/aac",
  flac: "audio/flac",
  mp3: "audio/mpeg",
  opus: "audio/ogg",
  pcm: "audio/pcm",
  wav: "audio/wav",
};

export const SPEECH_FORMATS = ["mp3", "opus", "aac", "flac", "wav", "pcm"] as const;

/** 端点拼接：按 Base URL 的厂商与形态自动补齐 `/audio/speech`（见 media-capability-endpoints）。 */
export function buildAudioSpeechUrl(baseUrl: string): string {
  return resolveVendorMediaEndpoint(baseUrl, "tts");
}

/** 请求格式对应的媒体类型；不认识的格式按 `application/octet-stream` 处理。 */
export function speechMimeTypeFor(format: string, contentType?: string): string {
  const declared = contentType?.split(";")[0]?.trim();
  if (declared && declared.startsWith("audio/")) return declared;
  return SPEECH_FORMAT_MIME_TYPES[format] ?? "application/octet-stream";
}

export interface SpeechBodyInput {
  format: string;
  /** 该 provider 用来合成的模型 id；缺省表示由 provider 自己决定。 */
  modelId?: string | undefined;
  speed?: number | undefined;
  text: string;
  voice: string;
}

/**
 * 请求体：`model` / `input` / `voice` 是 OpenAI 兼容的三件必需，
 * `response_format` 与 `speed` 有才带。
 */
export function buildSpeechBody(input: SpeechBodyInput): Record<string, unknown> {
  return {
    input: input.text,
    response_format: input.format,
    voice: input.voice,
    ...(input.modelId ? { model: input.modelId } : {}),
    ...(input.speed === undefined ? {} : { speed: input.speed }),
  };
}

export const SPEAK_TEXT_TOOL_NAME = "speak_text" as const;

/** 给模型看的说明：写清"这是给人听的音频产物，不是转写"。 */
export const SPEAK_TEXT_TOOL_DESCRIPTION = [
  "Synthesize speech audio from text using the configured text-to-speech provider.",
  "Returns the audio as an artifact that appears in the conversation and can be played;",
  "use it when the user asked for spoken audio, not for reading text aloud automatically.",
].join(" ");

/** 单次合成的字符上限；超出部分由调用方自己分段，工具不偷偷截断用户的话。 */
export const SPEAK_TEXT_MAX_CHARS = 4_000;

/** 单次产物体积上限。 */
export const SPEAK_TEXT_MAX_BYTES = 32 * 1024 * 1024;

/** 语速边界：0.25–4.0 是 OpenAI 兼容端点接受的量级。 */
export const SPEAK_TEXT_MIN_SPEED = 0.25;
export const SPEAK_TEXT_MAX_SPEED = 4;

export const speakTextInputSchema = z
  .object({
    format: z.enum(SPEECH_FORMATS).optional(),
    provider_id: z.string().trim().min(1).optional(),
    speed: z.number().min(SPEAK_TEXT_MIN_SPEED).max(SPEAK_TEXT_MAX_SPEED).optional(),
    text: z.string().trim().min(1).max(SPEAK_TEXT_MAX_CHARS),
    /** 音色名；缺省用 provider 默认（`alloy`）。各家音色名不同，所以是自由字符串。 */
    voice: z.string().trim().min(1).max(64).optional(),
  })
  .strict();
export type SpeakTextInput = z.infer<typeof speakTextInputSchema>;

export const synthesizedAudioSchema = z
  .object({
    artifact_id: z.string().trim().min(1),
    byte_size: z.number().int().nonnegative(),
    chars: z.number().int().nonnegative(),
    mime_type: z.string().trim().min(1),
    model_id: z.string().trim().min(1).optional(),
    provider_id: z.string().trim().min(1),
    voice: z.string().trim().min(1),
  })
  .strict();

/**
 * 一次合成的成本：要么给数，要么**明说未知**（FR-10.12）。
 *
 * 单独导出是因为 GUI 侧的「朗读」命令要报同一个形状：两处各写一份 union
 * 迟早会漂移成"一处有 unknown、另一处没有"。
 */
export const speechSynthesisCostSchema = z.union([
  z.object({ amount: z.number().finite().nonnegative() }).strict(),
  z.object({ unknown: z.literal(true) }).strict(),
]);

export const speakTextOutputSchema = z
  .object({
    audio: synthesizedAudioSchema,
    cost: speechSynthesisCostSchema,
    /** 用量（FR-10.12）：语音合成按千字符（与价格表的 `perThousandChars` 同口径）。 */
    usage: mediaUsageSchema.optional(),
  })
  .strict();
export type SpeakTextOutput = z.infer<typeof speakTextOutputSchema>;

/** 工具声明里用到的边界值；执行器与权限系统读同一份。 */
export const SPEAK_TEXT_TOOL_LIMITS = {
  maxBytes: SPEAK_TEXT_MAX_BYTES,
  maxChars: SPEAK_TEXT_MAX_CHARS,
  /** 输出只有引用与元数据。 */
  maxOutputBytes: 8 * 1024,
  maxSpeed: SPEAK_TEXT_MAX_SPEED,
  minSpeed: SPEAK_TEXT_MIN_SPEED,
  /** 合成要花钱、要出网，同样值得一次审批（与图像/视频一致的口径）。 */
  needsApproval: true,
  /** 合成是"慢但可等"的一次调用：几十秒量级。 */
  riskLevel: "low" as const,
  sideEffectScope: "network" as const,
  timeoutMs: 120_000,
};
