/**
 * Web Push 发送器（RFC 8030 的投递请求 + RFC 8292 的 VAPID + RFC 8291 的载荷加密）。
 *
 * 这个模块只做三件事：把订阅字段解码、把载荷加密、按规范拼请求并**把响应分类**。
 * HTTP 通过注入的 `request` 端口完成——这里不 import 任何 HTTP 客户端，
 * 于是"发送决策"完全可以离线单测（本机没有真实推送服务，也不该把测试写死成"必须联网"）。
 *
 * 分类规则（照 RFC 8030 §5 与推送服务的实际行为，逐条给理由）：
 *
 * | 状态 | 分类 | 调用方该做什么 |
 * | --- | --- | --- |
 * | 200/201/202/204 | `ok` | 记成功 |
 * | 404 / 410 | `expired-subscription` | **删掉这条订阅**（RFC 8030 §5.4：410 表示订阅已失效） |
 * | 401 / 403 | `unauthorized` | VAPID 签名或 claims 被拒：检查 aud/exp/密钥，**重试无用** |
 * | 400 | `invalid-request` | 请求本身不合法（例如 VAPID 的 k 与订阅创建时不一致） |
 * | 413 | `payload-too-large` | 正文超过推送服务上限（RFC 8030 §5.4）：把通知缩短，重试无用 |
 * | 429 | `rate-limited` | 按 `Retry-After` 退避后再发 |
 * | 5xx | `server-error` | 可重试（推送服务侧故障） |
 * | 其它 | `unexpected-status` | 不猜，交给上层决定 |
 *
 * 每个结果都带 `retryable`，避免调用方各自重推一套重试策略（那正是"重试风暴"的来源）。
 */

import { decodeBase64Url, encryptWebPushPayload } from "./webPushEncryption.js";
import { buildVapidAuthorization, defaultVapidExpiry, pushServiceOrigin, type VapidKeys } from "./webPushVapid.js";

/** RFC 8030 §5.2 要求请求带 `TTL`；默认 12 小时（比"永不过期"诚实：过时的审批请求没有价值）。 */
export const WEB_PUSH_DEFAULT_TTL_SECONDS = 12 * 60 * 60;

/** RFC 8030 §5.3 的 `Urgency` 取值。 */
export type WebPushUrgency = "very-low" | "low" | "normal" | "high";

export interface WebPushSubscription {
  /** 推送服务给的订阅 URL。 */
  readonly endpoint: string;
  readonly keys: {
    /** 浏览器的认证密钥（base64url，16 字节）。 */
    readonly auth: string;
    /** 浏览器的公钥（base64url，未压缩点 65 字节）。 */
    readonly p256dh: string;
  };
}

export interface WebPushRequestInit {
  readonly body: Uint8Array;
  readonly headers: Readonly<Record<string, string>>;
  readonly method: "POST";
}

export interface WebPushResponse {
  readonly headers?: WebPushResponseHeaders | undefined;
  readonly status: number;
}

/** 只依赖"能拿到某个响应头"这一件事，别的一概不问。 */
export interface WebPushResponseHeaders {
  get(name: string): string | null;
}

/** 注入的 HTTP 端口；返回状态码与（可选）响应头。 */
export type WebPushRequest = (url: string, init: WebPushRequestInit) => Promise<WebPushResponse>;

export type WebPushFailureReason =
  | "expired-subscription"
  | "invalid-request"
  | "payload-too-large"
  | "rate-limited"
  | "request-failed"
  | "server-error"
  | "unauthorized"
  | "unexpected-status";

export type WebPushSendResult =
  | { readonly ok: true; readonly status: number }
  | {
      readonly ok: false;
      readonly reason: WebPushFailureReason;
      /** 仅 `rate-limited` 时给出（来自 `Retry-After`，秒）。 */
      readonly retryAfterSeconds?: number | undefined;
      readonly retryable: boolean;
      readonly status?: number | undefined;
    };

export interface SendWebPushInput {
  /** 推送正文。字符串按 UTF-8 编码；SW 侧要 `JSON.parse` 的话由调用方自己传 JSON 字符串。 */
  readonly payload: string | Uint8Array;
  readonly request: WebPushRequest;
  readonly subscription: WebPushSubscription;
  /** `TTL` 秒。缺省 12 小时。 */
  readonly ttlSeconds?: number | undefined;
  readonly urgency?: WebPushUrgency | undefined;
  readonly vapid: {
    readonly keys: VapidKeys;
    /** 缺省 12 小时；上限 24 小时由 RFC 8292 §2 规定。 */
    readonly expiresAt?: number | undefined;
    readonly subject?: string | undefined;
  };
}

/**
 * 发送一条推送。
 *
 * 注意本模块**不做重试**：重试策略属于调用方（还要考虑 429 的 `Retry-After`、
 * 订阅失效要清理、以及"这个通知还有没有必要发"）。它只如实给出分类与 `retryable`。
 */
export async function sendWebPush(input: SendWebPushInput): Promise<WebPushSendResult> {
  const audience = pushServiceOrigin(input.subscription.endpoint);
  const authorization = buildVapidAuthorization({
    audience,
    expiresAt: input.vapid.expiresAt ?? defaultVapidExpiry(),
    keys: input.vapid.keys,
    ...(input.vapid.subject === undefined ? {} : { subject: input.vapid.subject }),
  });

  const payload =
    typeof input.payload === "string" ? Buffer.from(input.payload, "utf8") : Buffer.from(input.payload);
  const encrypted = encryptWebPushPayload({
    authSecret: decodeBase64Url(input.subscription.keys.auth),
    payload,
    userAgentPublicKey: decodeBase64Url(input.subscription.keys.p256dh),
  });

  const headers: Record<string, string> = {
    Authorization: authorization,
    // RFC 8188 §3.1 的说明：用加密编码时媒体类型要么设为 application/octet-stream、
    // 要么干脆省略——省略不泄露"这条通知是什么类型"，这里选择省略。
    "Content-Encoding": "aes128gcm",
    TTL: String(input.ttlSeconds ?? WEB_PUSH_DEFAULT_TTL_SECONDS),
  };
  if (input.urgency !== undefined) headers.Urgency = input.urgency;

  let response: WebPushResponse;
  try {
    response = await input.request(input.subscription.endpoint, {
      body: new Uint8Array(encrypted.body),
      headers,
      method: "POST",
    });
  } catch {
    // 网络层异常（DNS/超时/TLS）：可重试，但**不**在这里重试。
    return { ok: false, reason: "request-failed", retryable: true };
  }
  return classifyWebPushStatus(response);
}

/** 把推送服务的响应分类。抽成纯函数，便于按状态码逐条测。 */
export function classifyWebPushStatus(response: WebPushResponse): WebPushSendResult {
  const status = response.status;
  if (status === 200 || status === 201 || status === 202 || status === 204) {
    return { ok: true, status };
  }
  const retryAfterSeconds = parseRetryAfter(response.headers?.get("retry-after") ?? null);
  const failure = (reason: WebPushFailureReason, retryable: boolean): WebPushSendResult => ({
    ok: false,
    reason,
    retryable,
    status,
    ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
  });

  if (status === 404 || status === 410) return failure("expired-subscription", false);
  if (status === 401 || status === 403) return failure("unauthorized", false);
  if (status === 413) return failure("payload-too-large", false);
  if (status === 429) return failure("rate-limited", true);
  if (status === 400) return failure("invalid-request", false);
  if (status >= 500 && status <= 599) return failure("server-error", true);
  return failure("unexpected-status", false);
}

/** `Retry-After` 既可能是秒数也可能是 HTTP 日期；只认秒数，解析不了就返回 `undefined`（不猜）。 */
function parseRetryAfter(value: string | null): number | undefined {
  if (value === null) return undefined;
  const seconds = Number(value.trim());
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : undefined;
}
