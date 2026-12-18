import { z } from "zod";

import { mediaUsageSchema } from "./media-usage.js";
import { resolveVendorMediaEndpoint } from "./media-capability-endpoints.js";

/**
 * 语音转写（STT）的契约与 provider 载荷映射（PRD-Quin-Work.md FR-14.1 / FR-14.3）。
 *
 * 与 TTS 的三点差别，每一点都对应一处实现选择：
 * 1. **要读本地文件**：转写的输入是音频文件。文件读取是外部副作用，必须收敛在端口里，
 *    并且**限制在工作区内**——否则"转写"就成了"读任意文件并把它发到网上"。
 * 2. **要发 multipart/form-data**：不是 JSON 请求体，所以要自己拼字节（见
 *    {@link buildTranscriptionFormBody}）。拼错 boundary 的典型症状是 provider 回 400 而看不出原因。
 * 3. **成本按分钟**：而我们**无从得知音频时长**（除非解析具体容器格式）。
 *    所以成本记为"未知"而不是拿文件大小猜一个——猜错的账单比没有账单更糟。
 */

/** OpenAI 兼容的转录端点路径；与 `AUDIO_SPEECH_PATH` 同层，便于对照。 */
export const AUDIO_TRANSCRIPTIONS_PATH = "/audio/transcriptions";

/**
 * 端点拼接：按 Base URL 的厂商与形态自动补齐（OpenAI 兼容 `/audio/transcriptions`，
 * DeepSeek 官方 `/v1/tools/asr`；见 `media-capability-endpoints.ts`）。
 *
 * 幂等：已经写全完整端点时保持原样，不会再拼一次得到必 404 的地址。
 */
export function buildAudioTranscriptionsUrl(baseUrl: string): string {
  return resolveVendorMediaEndpoint(baseUrl, "stt");
}

/**
 * 转录回包的文字。OpenAI 兼容有两种回法：`{ text }` 与纯文本，
 * 两种都认——只认 JSON 会让"自托管 whisper-server 回了纯文本"看起来像失败。
 */
export function readTranscriptionText(payload: unknown): string | undefined {
  if (typeof payload === "string") {
    const trimmed = payload.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  const text = (payload as { text?: unknown } | null | undefined)?.text;
  return typeof text === "string" && text.trim().length > 0 ? text.trim() : undefined;
}

/** 没有识别出文字时的统一文案。 */
export const TRANSCRIPTION_EMPTY_MESSAGE =
  "provider 没有返回任何文字（期望 JSON 的 text 字段或纯文本正文）。";

/** 允许转写的扩展名（小写，不含点）。超出这个名单一律拒绝，不做"猜格式"。 */
export const TRANSCRIPTION_ALLOWED_EXTENSIONS = [
  "aac",
  "flac",
  "m4a",
  "mp3",
  "mp4",
  "mpeg",
  "oga",
  "ogg",
  "opus",
  "wav",
  "webm",
] as const;

/** 扩展名 → 上传时的媒体类型。 */
export const TRANSCRIPTION_MIME_TYPES: Readonly<Record<string, string>> = {
  aac: "audio/aac",
  flac: "audio/flac",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  mp4: "audio/mp4",
  mpeg: "audio/mpeg",
  oga: "audio/ogg",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  wav: "audio/wav",
  webm: "audio/webm",
};

/** 单次上传的体积上限（25 MB 是云端端点普遍接受的量级）。 */
export const TRANSCRIPTION_MAX_BYTES = 25 * 1024 * 1024;

export function transcriptionMimeTypeFor(extension: string): string {
  return TRANSCRIPTION_MIME_TYPES[extension.toLowerCase()] ?? "application/octet-stream";
}

export function isTranscribableExtension(extension: string): boolean {
  return (TRANSCRIPTION_ALLOWED_EXTENSIONS as readonly string[]).includes(extension.toLowerCase());
}

export interface MultipartFilePart {
  bytes: Uint8Array;
  fileName: string;
  mimeType: string;
}

export interface MultipartFormRequest {
  boundary: string;
  /** 文件部件名；OpenAI 兼容端点是 `file`。 */
  fileFieldName: string;
  file: MultipartFilePart;
  /** 其余普通字段（`model` / `language` / `prompt` / `response_format`…）。 */
  fields: Readonly<Record<string, string>>;
}

const CRLF = "\r\n";

/**
 * 拼 multipart/form-data 正文。
 *
 * 手拼而不是用 FormData：`FormData` 在 Node 里要先转 `Request` 再取 `arrayBuffer`，
 * 那条路上任何一层（undici 版本、代理 agent）都可能改变 boundary 与实际字节；
 * 这里把"发出去的字节"变成可断言的纯函数——测试能直接检查 boundary、部件名与文件内容。
 */
export function buildTranscriptionFormBody(request: MultipartFormRequest): Uint8Array {
  const head: string[] = [];
  for (const [name, value] of Object.entries(request.fields)) {
    head.push(`--${request.boundary}`, `Content-Disposition: form-data; name="${name}"`, "", value);
  }
  head.push(
    `--${request.boundary}`,
    `Content-Disposition: form-data; name="${request.fileFieldName}"; filename="${request.file.fileName}"`,
    `Content-Type: ${request.file.mimeType}`,
    // 部件头与正文之间必须是空行（`\r\n\r\n`）：末尾两个空串经 join(CRLF) 后
    // 得到 `Content-Type: …\r\n\r\n`。少这一行时 DeepSeek 等严格解析器会回
    // `incomplete multipart stream`。
    "",
    "",
  );
  const tail = [`--${request.boundary}--`, ""];

  const chunks: Uint8Array[] = [
    new TextEncoder().encode(head.join(CRLF)),
    request.file.bytes,
    new TextEncoder().encode(CRLF + tail.join(CRLF)),
  ];
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export const TRANSCRIBE_AUDIO_TOOL_NAME = "transcribe_audio" as const;

/** 给模型看的说明：写清"输入是工作区里的音频文件"。 */
export const TRANSCRIBE_AUDIO_TOOL_DESCRIPTION = [
  "Transcribe a speech audio file from the workspace into text using the configured speech-to-text provider.",
  "Pass a path to the audio file (relative paths resolve against the working directory);",
  "paths outside the workspace are refused. Use this instead of guessing what a recording says.",
].join(" ");

export const transcribeAudioInputSchema = z
  .object({
    /** 音频文件路径；相对路径按工作目录解析。 */
    path: z.string().trim().min(1),
    /** 语言提示（ISO-639-1，如 `zh`）；缺省由 provider 自动判断。 */
    language: z.string().trim().min(2).max(16).optional(),
    /** 专有名词/上下文提示，帮助识别同音词。 */
    prompt: z.string().trim().max(1_000).optional(),
    provider_id: z.string().trim().min(1).optional(),
  })
  .strict();
export type TranscribeAudioInput = z.infer<typeof transcribeAudioInputSchema>;

export const transcribedAudioSchema = z
  .object({
    /** 转写出的文字。 */
    text: z.string(),
    provider_id: z.string().trim().min(1),
    model_id: z.string().trim().min(1).optional(),
    /** 源文件字节数，便于用户核对转的是哪个文件。 */
    source_bytes: z.number().int().nonnegative(),
  })
  .strict();

/**
 * 一次转录的成本：要么给数，要么**明说未知**（FR-10.12）。
 *
 * 单独导出是因为 GUI 侧入口（`transcribeVoice` 命令）要报同一个形状：
 * 两处各写一份 union 迟早会漂移成"一处有 unknown、另一处没有"。
 */
export const transcriptionCostSchema = z.union([
  z.object({ amount: z.number().finite().nonnegative() }).strict(),
  z.object({ unknown: z.literal(true) }).strict(),
]);

export const transcribeAudioOutputSchema = z
  .object({
    cost: transcriptionCostSchema,
    transcription: transcribedAudioSchema,
    /**
     * 用量（FR-10.12）：语音识别按分钟。**音频时长不在契约里**，
     * 所以这一项目前总是缺席——宁可记"没有用量"，也不拿文件大小猜一个时长。
     */
    usage: mediaUsageSchema.optional(),
  })
  .strict();
export type TranscribeAudioOutput = z.infer<typeof transcribeAudioOutputSchema>;

/** 工具声明里用到的边界值。 */
export const TRANSCRIBE_AUDIO_TOOL_LIMITS = {
  maxBytes: TRANSCRIPTION_MAX_BYTES,
  /** 转写结果可能很长，但仍在"回灌模型"的合理范围内。 */
  maxOutputBytes: 64 * 1024,
  /** 读本地文件 + 上传，值得一次审批（与生成类工具同一口径）。 */
  needsApproval: true,
  riskLevel: "medium" as const,
  sideEffectScope: "network" as const,
  timeoutMs: 300_000,
};

/** Float32 [-1, 1] → 单声道 16-bit PCM WAV（RIFF 头 + 小端 int16）。 */
export function encodeMonoPcm16Wav(samples: Float32Array, sampleRate: number): Uint8Array {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeAscii = (offset: number, text: string): void => {
    for (let index = 0; index < text.length; index += 1) {
      view.setUint8(offset + index, text.charCodeAt(index));
    }
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byteRate
  view.setUint16(32, 2, true); // blockAlign
  view.setUint16(34, 16, true); // bitsPerSample
  writeAscii(36, "data");
  view.setUint32(40, dataBytes, true);
  for (let index = 0; index < samples.length; index += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[index] ?? 0));
    const value = Math.round(clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff);
    view.setInt16(44 + index * 2, value, true);
  }
  return new Uint8Array(buffer);
}
