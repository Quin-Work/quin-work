import { isHttpClientPortError, type HttpClientPort, type TraceContext } from "@luan/contracts";
import {
  buildAudioTranscriptionsUrl,
  buildTranscriptionFormBody,
  readTranscriptionText,
  TRANSCRIPTION_EMPTY_MESSAGE,
} from "@luan/shared/transcription";
import { readEndpointErrorMessage } from "../http/json-endpoint.js";

/**
 * OpenAI 兼容语音转写端点的客户端（PRD-Luan-Work.md FR-14.1 / FR-14.3）。
 *
 * 与另外三个生成客户端的两点差别：
 * 1. **请求体是 multipart/form-data**，不是 JSON——所以要自己拼字节并带上 boundary
 *    （拼见 `@luan/shared/transcription`，那边是纯函数，测试能直接检查发出去的字节）；
 * 2. **回包可能是纯文本**：自托管的 whisper-server 常直接回文字，只认 JSON 会把它当失败。
 *    两种形状都由 `readTranscriptionText` 收口。
 *
 * 失败形态仍是**返回**：401（钥匙不对）、400（格式/参数不对）、过大、网络问题各自带回原因。
 */

const DEFAULT_TIMEOUT_MS = 300_000;
const FILE_FIELD_NAME = "file";
const MULTIPART_CONTENT_TYPE = "multipart/form-data";

export interface TranscriptionClientCallInput {
  baseUrl: string;
  /** 音频字节与文件名；文件名决定 provider 侧的格式判断。 */
  file: { bytes: Uint8Array; fileName: string; mimeType: string };
  /** provider 级自定义头（鉴权头等由装配处补进 provider 配置）。 */
  headers?: Record<string, string> | null | undefined;
  /** 普通表单字段：`model` / `language` / `prompt` / `response_format`。 */
  fields?: Readonly<Record<string, string>>;
  signal?: AbortSignal | undefined;
  timeoutMs?: number;
  trace?: TraceContext | undefined;
}

export type TranscriptionClientResult = { ok: true; text: string } | { message: string; ok: false };

export interface TranscriptionClient {
  transcribe(input: TranscriptionClientCallInput): Promise<TranscriptionClientResult>;
}

export interface TranscriptionClientDeps {
  httpClient: HttpClientPort;
  /** boundary 生成器；缺省用随机值。测试注入固定值以便断言字节。 */
  createBoundary?: () => string;
  timeoutMs?: number;
}

/** 不带引号、不含 `=` 的 boundary：放进 header 与正文都不会需要转义。 */
function defaultBoundary(): string {
  return `----luan${crypto.randomUUID().replaceAll("-", "")}`;
}

export function createTranscriptionClient(deps: TranscriptionClientDeps): TranscriptionClient {
  const createBoundary = deps.createBoundary ?? defaultBoundary;

  return {
    async transcribe(input: TranscriptionClientCallInput): Promise<TranscriptionClientResult> {
      const boundary = createBoundary();
      const body = buildTranscriptionFormBody({
        boundary,
        fields: input.fields ?? {},
        file: input.file,
        fileFieldName: FILE_FIELD_NAME,
      });

      let response;
      try {
        response = await deps.httpClient.request(
          {
            body,
            headers: {
              "content-type": `${MULTIPART_CONTENT_TYPE}; boundary=${boundary}`,
              ...input.headers,
            },
            method: "POST",
            timeoutMs: input.timeoutMs ?? deps.timeoutMs ?? DEFAULT_TIMEOUT_MS,
            url: buildAudioTranscriptionsUrl(input.baseUrl),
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

      const text = new TextDecoder().decode(response.body);
      if (response.status < 200 || response.status >= 300) {
        return { message: readEndpointErrorMessage(text, response.status), ok: false };
      }

      // 先按 JSON 试，再退回纯文本：两种回法都合法。
      let payload: unknown = text;
      try {
        payload = JSON.parse(text) as unknown;
      } catch {
        // 纯文本就是合法的转录结果，保持原样交给下面的解析。
      }
      const transcribed = readTranscriptionText(payload);
      if (transcribed === undefined) {
        return { message: TRANSCRIPTION_EMPTY_MESSAGE, ok: false };
      }
      return { ok: true, text: transcribed };
    },
  };
}
