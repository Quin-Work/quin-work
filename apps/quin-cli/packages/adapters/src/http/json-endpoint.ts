// ============================================================
// 通用 JSON 端点客户端：所有"POST 一段 JSON、拿回一段 JSON"的适配都走这里
// ============================================================
// 存在的理由：图像与视频两个端点客户端的差别只在**路径与轮询**，
// 而"出网 → 解 JSON → 把上游错误翻成人话"这套逻辑一模一样。
// 各写一份的漂移形态是"图像能看到上游 401 的原文，视频只回一句 HTTP 401"。

import {
  isHttpClientPortError,
  type HttpClientPort,
  type HttpClientMethod,
  type TraceContext,
} from "@quin/contracts";

const DEFAULT_TIMEOUT_MS = 120_000;
const JSON_CONTENT_TYPE = "application/json";

/** 上游错误体里可能承载信息的字段；按此顺序取第一个非空字符串。 */
const ERROR_MESSAGE_FIELDS = ["error", "message", "msg", "detail"] as const;

export interface JsonEndpointRequest {
  url: string;
  method?: HttpClientMethod;
  /** 有 body 时以 JSON 发出；GET 不带。 */
  body?: Record<string, unknown> | undefined;
  /** provider 级自定义头（例如鉴权头由宿主在装配处补进 provider 配置）。 */
  headers?: Record<string, string> | null | undefined;
  signal?: AbortSignal | undefined;
  timeoutMs?: number;
  trace?: TraceContext | undefined;
}

export type JsonEndpointResult = { ok: true; payload: unknown } | { message: string; ok: false };

export interface JsonEndpointClient {
  call(request: JsonEndpointRequest): Promise<JsonEndpointResult>;
}

/** 把上游错误体翻成一句能显示给用户的话。 */
export function readEndpointErrorMessage(text: string, status: number): string {
  const trimmed = text.trim();
  if (!trimmed) return `HTTP ${status}`;
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    for (const field of ERROR_MESSAGE_FIELDS) {
      const value = parsed[field];
      if (typeof value === "string" && value.trim()) return value.trim();
      // `error` 常是对象：`{ error: { message } }` 是 OpenAI 家族的主流形状。
      if (field === "error" && value && typeof value === "object") {
        const nested = (value as { message?: unknown }).message;
        if (typeof nested === "string" && nested.trim()) return nested.trim();
      }
    }
    return `HTTP ${status}`;
  } catch {
    // 非 JSON 错误体（网关 HTML、纯文本）原样回传：它往往就是唯一线索。
    return trimmed;
  }
}

export function createJsonEndpointClient(deps: {
  httpClient: HttpClientPort;
  timeoutMs?: number;
}): JsonEndpointClient {
  return {
    async call(request: JsonEndpointRequest): Promise<JsonEndpointResult> {
      let response;
      try {
        response = await deps.httpClient.request(
          {
            ...(request.body === undefined
              ? {}
              : { body: new TextEncoder().encode(JSON.stringify(request.body)) }),
            headers:
              request.body === undefined
                ? { ...request.headers }
                : { "content-type": JSON_CONTENT_TYPE, ...request.headers },
            method: request.method ?? "POST",
            timeoutMs: request.timeoutMs ?? deps.timeoutMs ?? DEFAULT_TIMEOUT_MS,
            url: request.url,
            ...(request.trace ? { trace: request.trace } : {}),
          },
          request.signal ? { signal: request.signal } : {},
        );
      } catch (error) {
        // 出网失败（DNS、代理、TLS、超时、取消）：把 code 与原因一起交给用户，
        // 只说"网络错误"会让"该配代理"与"provider 域名写错了"变成同一句话。
        if (isHttpClientPortError(error)) {
          return { message: `${error.code}: ${error.message}`, ok: false };
        }
        return { message: error instanceof Error ? error.message : String(error), ok: false };
      }

      const text = new TextDecoder().decode(response.body);
      if (response.status < 200 || response.status >= 300) {
        return { message: readEndpointErrorMessage(text, response.status), ok: false };
      }

      try {
        return { ok: true, payload: JSON.parse(text) as unknown };
      } catch (error) {
        return {
          message: `上游返回的不是 JSON：${error instanceof Error ? error.message : String(error)}`,
          ok: false,
        };
      }
    },
  };
}
