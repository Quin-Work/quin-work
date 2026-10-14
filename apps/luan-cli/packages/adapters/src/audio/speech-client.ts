import { isHttpClientPortError, type HttpClientPort, type TraceContext } from "@luan/contracts";
import { buildAudioSpeechUrl, speechMimeTypeFor } from "@luan/shared/speech-generation";
import { readEndpointErrorMessage } from "../http/json-endpoint.js";

/**
 * OpenAI 兼容语音合成端点的客户端（PRD-Luan-Work.md FR-14.7）。
 *
 * 与图像/视频客户端的关键差别：**回包是原始音频字节，不是 JSON**。
 * 所以这里不复用 `json-endpoint.ts`：那层的职责是"解 JSON"，
 * 而音频必须原样带走——把 mp3 当 JSON 解析只会得到一句"上游返回的不是 JSON"。
 *
 * 失败形态仍是**返回**而不是抛异常：401（钥匙不对）与 200 但 0 字节（provider 坏了）
 * 都要各自说清楚，用户才知道该改什么。
 */

const DEFAULT_TIMEOUT_MS = 120_000;
const JSON_CONTENT_TYPE = "application/json";

export interface SpeechSynthesisClientCallInput {
  baseUrl: string;
  body: Record<string, unknown>;
  /** 请求的输出格式：provider 不回 `content-type` 时用它推媒体类型。 */
  format: string;
  headers?: Record<string, string> | null | undefined;
  signal?: AbortSignal | undefined;
  timeoutMs?: number;
  trace?: TraceContext | undefined;
}

export type SpeechSynthesisClientResult =
  | { bytes: Uint8Array; mimeType: string; ok: true }
  | { message: string; ok: false };

export interface SpeechSynthesisClient {
  synthesize(input: SpeechSynthesisClientCallInput): Promise<SpeechSynthesisClientResult>;
}

export interface SpeechSynthesisClientDeps {
  httpClient: HttpClientPort;
  timeoutMs?: number;
}

/** `content-type` 的键大小写不固定（Node 归一成小写，网关不一定），统一按小写找。 */
function readContentType(headers: Record<string, string>): string | undefined {
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === "content-type") return value;
  }
  return undefined;
}

export function createSpeechSynthesisClient(
  deps: SpeechSynthesisClientDeps,
): SpeechSynthesisClient {
  return {
    async synthesize(input: SpeechSynthesisClientCallInput): Promise<SpeechSynthesisClientResult> {
      let response;
      try {
        response = await deps.httpClient.request(
          {
            body: new TextEncoder().encode(JSON.stringify(input.body)),
            headers: { "content-type": JSON_CONTENT_TYPE, ...input.headers },
            method: "POST",
            timeoutMs: input.timeoutMs ?? deps.timeoutMs ?? DEFAULT_TIMEOUT_MS,
            url: buildAudioSpeechUrl(input.baseUrl),
            ...(input.trace ? { trace: input.trace } : {}),
          },
          input.signal ? { signal: input.signal } : {},
        );
      } catch (error) {
        if (isHttpClientPortError(error)) {
          return { message: `${error.code}: ${error.message}`, ok: false };
        }
        return { message: error instanceof Error ? error.message : String(error), ok: false };
      }

      if (response.status < 200 || response.status >= 300) {
        // 错误体是 JSON（或纯文本），用与 JSON 端点同一套翻译逻辑。
        return {
          message: readEndpointErrorMessage(
            new TextDecoder().decode(response.body),
            response.status,
          ),
          ok: false,
        };
      }
      if (response.body.byteLength === 0) {
        return { message: "provider 返回了 0 字节的音频。", ok: false };
      }

      return {
        bytes: response.body,
        mimeType: speechMimeTypeFor(input.format, readContentType(response.headers)),
        ok: true,
      };
    },
  };
}
