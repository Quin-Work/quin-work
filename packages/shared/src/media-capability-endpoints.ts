/**
 * 媒体能力（ASR / TTS / OCR）的厂商端点自动拼接。
 *
 * 模型设置里只需给 provider 勾选「语音识别（ASR）/ 语音合成（TTS）/ OCR」并填好
 * Base URL 与 API Key：真正的请求地址由这里按 Base URL 的厂商与形态补齐，避免用户
 * 手动填一长串完整端点。两类规则：
 * - **DeepSeek ASR**：官方接口是 `POST {base}/v1/tools/asr`（见
 *   https://api-docs.deepseek.com/zh-cn/guides/asr/），不是 OpenAI 兼容的
 *   `/audio/transcriptions`；主机是 `deepseek.com` 或已写到 `/tools/asr` 时走这条。
 * - **OpenAI 兼容**：ASR = `/audio/transcriptions`、TTS = `/audio/speech`、
 *   OCR = `/chat/completions`（远程视觉模型复用对话补全接口）。
 *
 * 用户填的 Base URL 可能带版本段（`…/v1`、`…/api/v3`）也可能只到源站（`https://api.openai.com`），
 * 三种写法都落到同一个端点：已经带版本段就只补后缀，没有就补 `/v1` 再补后缀。
 * 已经写全完整端点时保持原样（幂等），不会拼出 `/v1/tools/asr/audio/transcriptions`。
 */

export type VendorMediaCapability = "stt" | "tts" | "ocr";

const VERSION_SEGMENT = /\/v\d+[a-z0-9]*$/i;

const OPENAI_COMPATIBLE_SUFFIX: Readonly<Record<VendorMediaCapability, string>> = {
  stt: "/audio/transcriptions",
  tts: "/audio/speech",
  ocr: "/chat/completions",
};

/** Base URL 是否指向 DeepSeek 官方（含 `api.deepseek.com` 及其子域）。 */
export function isDeepSeekBaseUrl(baseUrl: string): boolean {
  const trimmed = baseUrl.trim();
  if (trimmed.length === 0) return false;
  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    return host === "deepseek.com" || host.endsWith(".deepseek.com");
  } catch {
    // 不是完整 URL 时退化为字符串判断（测试或手填的片段）。
    return /(?:^|[/.])deepseek\.com(?:[/:]|$)/i.test(trimmed);
  }
}

/** 该 Base URL 是否应按 DeepSeek 官方 ASR 协议（`/v1/tools/asr`，仅 file 字段）请求。 */
export function isDeepSeekAsrBaseUrl(baseUrl: string): boolean {
  const trimmed = baseUrl.trim().toLowerCase();
  return trimmed.endsWith("/tools/asr") || isDeepSeekBaseUrl(baseUrl);
}

function appendVersionedPath(clean: string, suffix: string): string {
  if (clean.length === 0) return suffix;
  if (VERSION_SEGMENT.test(clean)) return `${clean}${suffix}`;
  return `${clean}/v1${suffix}`;
}

/**
 * Base URL + 媒体能力 → 实际请求端点。
 *
 * 空字符串返回相对路径后缀（与既有 `buildAudioTranscriptionsUrl("")` 的口径一致）；
 * 不认识的能力不会出现在这里，调用方按枚举传值。
 */
export function resolveVendorMediaEndpoint(
  baseUrl: string,
  capability: VendorMediaCapability,
): string {
  const clean = baseUrl.trim().replace(/\/+$/u, "");
  if (capability === "stt" && isDeepSeekAsrBaseUrl(clean)) {
    if (clean.toLowerCase().endsWith("/tools/asr")) return clean;
    // DeepSeek 的模型 provider 可能填的是对话协议地址（如 `…/anthropic`）：
    // ASR 官方端点固定在源站 `/v1/tools/asr`，不能把 `/anthropic` 拼进去。
    try {
      const url = new URL(clean);
      const path = url.pathname.replace(/\/+$/u, "");
      if (VERSION_SEGMENT.test(path)) return `${url.origin}${path}/tools/asr`;
      return `${url.origin}/v1/tools/asr`;
    } catch {
      // 非完整 URL（测试片段）退回路径拼接。
    }
    if (VERSION_SEGMENT.test(clean)) return `${clean}/tools/asr`;
    return `${clean}/v1/tools/asr`;
  }
  const suffix = OPENAI_COMPATIBLE_SUFFIX[capability];
  if (clean.length === 0) return suffix;
  if (clean.toLowerCase().endsWith(suffix)) return clean;
  return appendVersionedPath(clean, suffix);
}
