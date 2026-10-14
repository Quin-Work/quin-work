import type { ImageSafetyClassifierRequest, ImageSafetyClassifierResponse } from "@luan/shared";
import type { HttpClientPort, TraceContext } from "@luan/contracts";
import { createJsonEndpointClient, type JsonEndpointClient } from "../http/json-endpoint.js";

/**
 * 本地审核服务的分类器客户端（PRD-Luan-Work.md FR-15.10）。
 *
 * 协议是**我们自己定义并公开**的（见 `@luan/shared` 的 `ImageSafetyClassifierRequest/Response`）：
 * `POST <url>` 收 `{ imageBase64, mimeType }`，回 `{ blocked, reason?, score? }`。
 * 选这条而不是"兼容某个厂商的 moderation 端点"，是因为本地审核服务五花八门，
 * 挑一家当标准等于让其他实现去模仿错的对象；而这个形状任何服务 20 行就能适配。
 *
 * 三条口径：
 * - **出网走宿主的 `HttpClientPort`**（代理、超时、egress 策略都在那一层），与图像/视频客户端一致；
 * - **形状不对 = 不可用**，不是"放行"：回包里 `blocked` 不是布尔时，我们**无法**判断这张图能不能出，
 *   于是如实报错（上层 `applyLocalImageSafety` 会因此拒绝出图）；
 * - **阈值在这里比较**（`score >= threshold` → 拦截）：多数服务只回分数，判定策略属于使用者。
 *   服务直接给 `blocked` 时以它为准——那通常是它自己已经做过策略判断。
 */

export const IMAGE_SAFETY_CLASSIFIER_TIMEOUT_MS = 30_000;

export interface ImageSafetyClassifierClientDeps {
  readonly httpClient: HttpClientPort;
  readonly threshold: number;
  readonly timeoutMs?: number | undefined;
  readonly url: string;
}

export interface ImageSafetyClassifierClient {
  classify(input: {
    readonly bytes: Uint8Array;
    readonly mimeType: string;
    readonly signal?: AbortSignal | undefined;
    readonly trace?: TraceContext | undefined;
  }): Promise<
    | { readonly ok: true; readonly verdict: { readonly blocked: boolean; readonly reason?: string; readonly score?: number } }
    | { readonly message: string; readonly ok: false }
  >;
}

function normalizeBaseUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/u, "");
  if (!/^https?:\/\/.+/iu.test(trimmed)) {
    throw new Error(`审核服务地址必须是 http(s) 绝对地址：${url}`);
  }
  return trimmed;
}

/** 把回包解成判定结果。形状不对时**报错**而不是猜一个默认值。 */
export function parseClassifierResponse(
  payload: unknown,
  threshold: number,
): { readonly ok: true; readonly verdict: { readonly blocked: boolean; readonly reason?: string; readonly score?: number } } | { readonly message: string; readonly ok: false } {
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    return { message: "审核服务返回的不是 JSON 对象", ok: false };
  }
  const response = payload as Partial<ImageSafetyClassifierResponse>;
  const score = typeof response.score === "number" && Number.isFinite(response.score) ? response.score : undefined;
  // 服务自己给了布尔判定就以它为准；否则用分数与阈值比较；两样都没有 → 无法判断。
  const blocked =
    typeof response.blocked === "boolean" ? response.blocked : score === undefined ? undefined : score >= threshold;
  if (blocked === undefined) {
    return { message: "审核服务既没给 blocked 也没给 score，无法判断该图是否允许", ok: false };
  }
  return {
    ok: true,
    verdict: {
      blocked,
      ...(typeof response.reason === "string" && response.reason.trim() !== ""
        ? { reason: response.reason.trim() }
        : {}),
      ...(score === undefined ? {} : { score }),
    },
  };
}

export function createImageSafetyClassifierClient(
  deps: ImageSafetyClassifierClientDeps,
): ImageSafetyClassifierClient {
  const url = normalizeBaseUrl(deps.url);
  const json: JsonEndpointClient = createJsonEndpointClient({
    httpClient: deps.httpClient,
    timeoutMs: deps.timeoutMs ?? IMAGE_SAFETY_CLASSIFIER_TIMEOUT_MS,
  });

  return {
    async classify(input) {
      const request: ImageSafetyClassifierRequest = {
        imageBase64: Buffer.from(input.bytes).toString("base64"),
        mimeType: input.mimeType,
      };
      const response = await json.call({
        body: request as unknown as Record<string, unknown>,
        method: "POST",
        ...(input.signal === undefined ? {} : { signal: input.signal }),
        ...(input.trace === undefined ? {} : { trace: input.trace }),
        url,
      });
      if (!response.ok) return { message: response.message, ok: false };
      return parseClassifierResponse(response.payload, deps.threshold);
    },
  };
}
