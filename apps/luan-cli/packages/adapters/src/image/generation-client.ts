import type { HttpClientPort, TraceContext } from "@luan/contracts";
import { buildImagesGenerationsUrl } from "@luan/shared/image-generation";
import { createJsonEndpointClient, type JsonEndpointClient } from "../http/json-endpoint.js";

/**
 * OpenAI 兼容图像端点的客户端（PRD-Luan-Work.md FR-15.1 / FR-15.5）。
 *
 * 只做一件事：把请求体 POST 到 `<baseUrl>/images/generations`，把回包解成 JSON。
 * 选 provider、算成本、产物落盘都不在这里——那些分别是端口装配与上层服务的职责。
 *
 * 出网一律走宿主注入的 `HttpClientPort`（代理、超时、egress 策略、响应体上限都收敛在那一层），
 * 具体请求与错误翻译在 `json-endpoint.ts` 里，与视频端点共用同一份。
 *
 * 失败形态是**返回**而不是抛异常：对调用方来说"上游 401"与"上游返回空图"是同一种东西——
 * 一句能显示给用户看的话。
 */

export interface ImageGenerationClientCallInput {
  baseUrl: string;
  body: Record<string, unknown>;
  /** provider 级自定义头（例如鉴权头由宿主在装配处补进 provider 配置）。 */
  headers?: Record<string, string> | null | undefined;
  signal?: AbortSignal | undefined;
  trace?: TraceContext | undefined;
}

export type ImageGenerationClientResult =
  | { ok: true; payload: unknown }
  | { message: string; ok: false };

export interface ImageGenerationClient {
  call(input: ImageGenerationClientCallInput): Promise<ImageGenerationClientResult>;
}

export interface ImageGenerationClientDeps {
  httpClient: HttpClientPort;
  /** 单次出图等待上限；缺省 120s（与工具声明的 timeoutMs 同量级）。 */
  timeoutMs?: number;
}

export function createImageGenerationClient(
  deps: ImageGenerationClientDeps,
): ImageGenerationClient {
  const endpoint: JsonEndpointClient = createJsonEndpointClient({
    httpClient: deps.httpClient,
    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
  });

  return {
    call(input: ImageGenerationClientCallInput): Promise<ImageGenerationClientResult> {
      return endpoint.call({
        body: input.body,
        headers: input.headers,
        method: "POST",
        signal: input.signal,
        trace: input.trace,
        url: buildImagesGenerationsUrl(input.baseUrl),
      });
    },
  };
}
