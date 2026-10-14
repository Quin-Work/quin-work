import { z } from "zod";

import {
  SPEECH_DEFAULT_FORMAT,
  SPEECH_FORMATS,
  speechSynthesisCostSchema,
} from "../speech-generation.js";

/**
 * 「朗读」（PRD-Quin-Work.md FR-14.8）：把一条回复念出来。
 *
 * 与 `speak_text` **工具**的区别是方向：工具是模型决定"给你生成一段音频产物"，
 * 音频留在会话里；朗读是**用户**点一条消息的按钮，"我现在要听这段"，
 * 音频要立刻回到界面里播放。
 *
 * 两个由此而来的设计决定：
 *
 * 1. **音频要内联回传**。工具路径只回 artifact 引用（音频比图像更容易一口气吃掉上下文），
 *    但朗读的消费方是播放器、不是模型——所以这里把字节 base64 带回来，并且**上限收到
 *    512 KiB**：那条链路每个请求有 1 MiB 预算，超了就整条失败，不如在分段这一层解决。
 * 2. **分段由调用方做**。`READ_ALOUD_MAX_CHARS` 比工具的 4000 小得多，因为一段
 *    1000 字的音频 base64 之后已经接近预算的三分之二。长回复由界面切成多段顺序播放
 *    （`splitTextForSpeech`），而不是让服务端偷偷截断用户的话。
 */

/** 单段朗读的字符上限（约 40–60 秒语音；界面按这个值分段）。 */
export const READ_ALOUD_MAX_CHARS = 1_000;

/** 单段音频的字节上限；base64 后约 683 KiB，连同信封仍在 1 MiB 预算内。 */
export const READ_ALOUD_MAX_AUDIO_BYTES = 512 * 1024;

export const v4SpeakTextPayloadSchema = z
  .object({
    text: z.string().trim().min(1).max(READ_ALOUD_MAX_CHARS),
    /** 音色名；缺省由 provider 决定。各家音色名不同，所以是自由字符串。 */
    voice: z.string().trim().min(1).max(64).optional(),
    /** 输出格式；缺省 mp3。 */
    format: z.enum(SPEECH_FORMATS).optional(),
    /** 语速倍率；缺省由 provider 决定。 */
    speed: z.number().min(0.25).max(4).optional(),
    /** 指定 TTS provider；缺省走能力路由。 */
    providerId: z.string().trim().min(1).optional(),
  })
  .strict();
export type V4SpeakTextPayload = z.infer<typeof v4SpeakTextPayloadSchema>;

export const v4SpeakTextResultSchema = z
  .object({
    type: z.literal("speakText"),
    /** 音频同时留在 artifact store 里（成本与审计都要有据），界面用下面的字节直接播。 */
    artifactId: z.string().trim().min(1),
    audioBase64: z.string().min(1),
    byteSize: z.number().int().nonnegative(),
    mimeType: z.string().trim().min(1),
    voice: z.string().trim().min(1),
    providerId: z.string().trim().min(1),
    modelId: z.string().trim().min(1).optional(),
    /** 实际送进合成的字符数（按千字符计费的依据）。 */
    chars: z.number().int().nonnegative(),
    cost: speechSynthesisCostSchema,
  })
  .strict();
export type V4SpeakTextResult = z.infer<typeof v4SpeakTextResultSchema>;

/**
 * 朗读被拒的 reason 词表（`fault.command.readAloudRejected.<reason>`）。
 *
 * - `text_too_long`：超过 {@link READ_ALOUD_MAX_CHARS}（界面本该先分段，走到这里说明分段失效）；
 * - `audio_too_large`：合成出来的音频超过内联上限——**不截断音频**，宁可拒绝；
 * - `synthesize_failed`：端口侧失败（没勾「语音合成」能力的 provider、端点报错等），
 *   端口那句话原样带上去。
 */
export const READ_ALOUD_REJECTION_REASONS = [
  "text_too_long",
  "audio_too_large",
  "synthesize_failed",
] as const;
export type ReadAloudRejectionReason = (typeof READ_ALOUD_REJECTION_REASONS)[number];

/** 拒绝 ACK 的 reasonCode 前缀。 */
export const READ_ALOUD_REJECTED_FAULT_PREFIX = "fault.command.readAloudRejected." as const;

/** 句末标点（中英）都算自然断点；标点跟着前一句走。 */
const SENTENCE_END_PATTERN = /[。！？!?；;…]/u;

/** 次级断点：长句硬切时优先切在这些位置，避免把词切两半。 */
const SOFT_BREAK_PATTERN = /[，,、：:\s）)】」》]/u;

/**
 * 把回复切成可朗读的段落（≤ `maxChars`）。
 *
 * 三步：先按句末标点切句（标点保留在前一句末尾），再把句子贪心装进段落，
 * 最后对**本身超长的句子**做硬切——硬切优先落在次级断点上，找不到才按字数切。
 *
 * 不变式：`chunks.join("")` 与归一化后的原文逐字相同（不丢字、不重复、不加字）。
 * 这条不变式是这一层唯一真正重要的性质：用户听到的必须是屏幕上那段话。
 */
export function splitTextForSpeech(text: string, maxChars = READ_ALOUD_MAX_CHARS): string[] {
  const limit = Math.max(1, Math.floor(maxChars));
  const normalized = text.replace(/\s+/gu, " ").trim();
  if (normalized.length === 0) return [];

  const sentences = splitIntoSentences(normalized);
  const chunks: string[] = [];
  let current = "";
  for (const sentence of sentences) {
    for (const piece of hardWrap(sentence, limit)) {
      if (current.length === 0) {
        current = piece;
        continue;
      }
      if (current.length + piece.length <= limit) {
        current += piece;
        continue;
      }
      chunks.push(current);
      current = piece;
    }
  }
  if (current.length > 0) {
    chunks.push(current);
  }
  return chunks;
}

/**
 * 按句末标点切句；标点跟在前一句末尾，空句丢掉。
 *
 * **不 trim 每一句**：段落之间原本的空格/换行（已归一成一个空格）必须留在输出里，
 * 否则 `chunks.join("")` 与原文就不等了——而"听到的就是屏幕上那段话"是这一层唯一的硬性质。
 */
function splitIntoSentences(text: string): string[] {
  const sentences: string[] = [];
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    if (!SENTENCE_END_PATTERN.test(text[index] ?? "")) continue;
    const sentence = text.slice(start, index + 1);
    if (sentence.trim().length > 0) sentences.push(sentence);
    start = index + 1;
  }
  const tail = text.slice(start);
  if (tail.trim().length > 0) sentences.push(tail);
  return sentences;
}

/** 单句超过上限时按次级断点（找不到就按字数）切成多段。 */
function hardWrap(sentence: string, limit: number): string[] {
  if (sentence.length <= limit) return [sentence];
  const pieces: string[] = [];
  let rest = sentence;
  while (rest.length > limit) {
    const window = rest.slice(0, limit);
    let cut = -1;
    for (let index = window.length - 1; index > 0; index -= 1) {
      if (SOFT_BREAK_PATTERN.test(window[index] ?? "")) {
        cut = index + 1;
        break;
      }
    }
    if (cut <= 0) {
      cut = limit;
    }
    pieces.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest.length > 0) pieces.push(rest);
  return pieces;
}

/** 默认的合成格式（与工具路径同一口径）。 */
export const READ_ALOUD_DEFAULT_FORMAT = SPEECH_DEFAULT_FORMAT;
