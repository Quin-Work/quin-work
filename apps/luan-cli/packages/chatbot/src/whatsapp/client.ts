import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * WhatsApp Cloud API 客户端（PRD-Luan-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP，零依赖。四处必须做对的地方（都在测试里钉住）：
 *
 * 1. **令牌是平台直接给的**，没有"换取"这一步：所以验凭据只能靠读一次号码信息；
 * 2. **24 小时客服窗口**：用户最后一条消息之后 24h 内才能发自由文本，超窗口必须用**模板消息**，
 *    平台回 `131047`。这不是网络故障，是"该换模板"——错误文案必须把这件事说清楚，
 *    否则用户只会反复重试；
 * 3. **错误藏在 `error` 对象里**：`{error: {message, code, fbtrace_id}}`，只看 HTTP 状态码会读错原因；
 * 4. **凭据不进日志**：访问令牌要抹掉。
 */

export interface WhatsAppHttpResponse {
  body: string;
  ok: boolean;
  status: number;
}

export type WhatsAppHttpRequest = (
  url: string,
  init: { body?: string; headers: Record<string, string>; method: string; signal?: AbortSignal },
) => Promise<WhatsAppHttpResponse>;

export interface WhatsAppBotConfig {
  /** Meta 应用的 App Secret：用来校验入站 webhook 的 `X-Hub-Signature-256`。 */
  appSecret: string;
  /** 长期访问令牌。 */
  accessToken: string;
  /** 覆盖 API 基址（自建反代/测试用）。 */
  apiBase?: string;
  /** 业务号码 ID（发消息的路径参数）。 */
  phoneNumberId: string;
}

export const WHATSAPP_API_BASE = "https://graph.facebook.com";
/** Graph API 版本：固定在这里，升级是一次有意识的改动（新增字段/行为都跟着版本走）。 */
export const WHATSAPP_API_VERSION = "v21.0";
/** 自由文本上限：官方口径 4096 个字符。 */
export const WHATSAPP_MAX_MESSAGE_CHARS = 4096;
/**
 * 模板 body 变量的**单变量**字符上限（官方口径 1024）。
 *
 * 与自由文本的 4096 不同：超了整条发送会被拒，而截断一段给人看的回复比拒绝更糟，
 * 所以超限时宁可明确失败，也不静默截一半。
 */
export const WHATSAPP_TEMPLATE_PARAM_MAX_CHARS = 1024;
export const WHATSAPP_HTTP_TIMEOUT_MS = 15_000;
/** 「超出 24 小时客服窗口」——需要改用模板消息，不是网络错误。 */
export const WHATSAPP_REENGAGEMENT_CODE = 131047;

export function resolveWhatsAppApiBase(config: WhatsAppBotConfig): string {
  return (config.apiBase ?? WHATSAPP_API_BASE).replace(/\/+$/u, "");
}

export function redactWhatsAppSecrets(text: string, config: { accessToken?: string }): string {
  let redacted = text;
  const token = config.accessToken?.trim();
  if (token && token.length > 0) redacted = redacted.split(token).join("<redacted>");
  return redacted.replace(/"(access_token|accessToken)"\s*:\s*"[^"]*"/gu, '"$1":"<redacted>"');
}

/** `hub.challenge` 的 GET 校验：`sha256=<hex>` 的 HMAC 验签。 */
export function computeWhatsAppSignature(rawBody: string, appSecret: string): string {
  return `sha256=${createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex")}`;
}

/**
 * 验签。长度不同直接判否（`timingSafeEqual` 会抛），比较用恒定时间实现。
 * 注意：**必须用原始 body**，不要用重新序列化过的 JSON——字节变了签名就对不上。
 */
export function verifyWhatsAppSignature(params: {
  appSecret: string;
  header: string | undefined;
  rawBody: string;
}): boolean {
  if (!params.header || !params.header.startsWith("sha256=")) return false;
  const expected = computeWhatsAppSignature(params.rawBody, params.appSecret);
  const left = Buffer.from(expected, "utf8");
  const right = Buffer.from(params.header, "utf8");
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.name === "TimeoutError" ? "请求超时" : error.message;
  return String(error);
}

interface WhatsAppEnvelope {
  error?: {
    code?: number;
    error_data?: { details?: string };
    fbtrace_id?: string;
    message?: string;
    type?: string;
  };
  messages?: { id?: string }[];
  [key: string]: unknown;
}

export interface WhatsAppCallOutcome<T> {
  ok: boolean;
  data?: T;
  error?: string;
  retryAfterSeconds?: number;
  /** 超出 24h 客服窗口：调用方应改用模板消息。 */
  needsTemplate?: boolean;
}

export async function callWhatsApp<T extends WhatsAppEnvelope>(
  config: WhatsAppBotConfig,
  path: string,
  init: {
    body?: unknown;
    method: string;
    request: WhatsAppHttpRequest;
    signal?: AbortSignal;
    timeoutMs?: number;
  },
): Promise<WhatsAppCallOutcome<T>> {
  let response: WhatsAppHttpResponse;
  try {
    // 版本段在这里统一拼：每个调用点自己写版本，迟早有一处漏掉。
    response = await init.request(
      `${resolveWhatsAppApiBase(config)}/${WHATSAPP_API_VERSION}${path}`,
      {
        ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
        headers: {
          authorization: `Bearer ${config.accessToken}`,
          "content-type": "application/json",
        },
        method: init.method,
        signal: init.signal ?? AbortSignal.timeout(init.timeoutMs ?? WHATSAPP_HTTP_TIMEOUT_MS),
      },
    );
  } catch (error) {
    return { error: redactWhatsAppSecrets(errorText(error), config), ok: false };
  }

  let parsed: T;
  try {
    parsed = JSON.parse(response.body) as T;
  } catch {
    return { error: `WhatsApp 返回非 JSON（HTTP ${response.status}）`, ok: false };
  }

  const failure = parsed.error;
  if (failure) {
    const code = failure.code;
    const needsTemplate = code === WHATSAPP_REENGAGEMENT_CODE;
    const reason = [
      failure.message ?? "WhatsApp 返回错误",
      code === undefined ? "" : `（code ${code}）`,
      failure.error_data?.details ? ` ${failure.error_data.details}` : "",
      // Meta 的支持排查会要这个 id：带上它，用户才不用回头再复现一次。
      failure.fbtrace_id === undefined ? "" : ` fbtrace_id=${failure.fbtrace_id}`,
    ]
      .filter((part) => part.length > 0)
      .join("");
    return {
      error: redactWhatsAppSecrets(
        needsTemplate ? `${reason}；超出 24 小时客服窗口，需要改用模板消息` : reason,
        config,
      ),
      ok: false,
      ...(needsTemplate ? { needsTemplate } : {}),
    };
  }

  if (!response.ok) {
    // Graph API 正常时也返回 2xx；非 2xx 且没有 error 对象属于异常形状，如实回报。
    // 限流（HTTP 429）由平台按业务用例计费口径给出，官方不给 Retry-After，因此不编造秒数。
    return { error: `WhatsApp 返回 HTTP ${response.status}`, ok: false };
  }
  return { data: parsed, ok: true };
}

export interface WhatsAppSendOutcome {
  ok: boolean;
  messageId?: string;
  error?: string;
  needsTemplate?: boolean;
}

export interface WhatsAppClient {
  sendText(
    params: { text: string; to: string },
    signal?: AbortSignal,
  ): Promise<WhatsAppSendOutcome>;
  /**
   * 模板消息：**超出 24 小时客服窗口后的唯一合法发送方式**（平台回 `131047` 就是在说这件事）。
   *
   * 参数只收最常用的一种形状：模板名 + 语言 + body 里的若干文本变量。
   * 头部/按钮变量、媒体头、快速回复都不在这里——它们各自需要模板侧的配合，
   * 先把"能发出去"这条主路走通，比提前覆盖所有模板形状更有价值。
   */
  sendTemplate(
    params: {
      bodyParameters?: readonly string[];
      languageCode: string;
      templateName: string;
      to: string;
    },
    signal?: AbortSignal,
  ): Promise<WhatsAppSendOutcome>;
  verifyCredentials(signal?: AbortSignal): Promise<{ ok: boolean; error?: string; displayPhone?: string }>;
}

export function createWhatsAppClient(options: {
  config: WhatsAppBotConfig;
  request: WhatsAppHttpRequest;
}): WhatsAppClient {
  return {
    async verifyCredentials(signal?: AbortSignal) {
      // 令牌是平台自己签发的，没有"换取"这一步；读一次号码信息既验令牌又验号码 id。
      const result = await callWhatsApp<WhatsAppEnvelope & { display_phone_number?: string }>(
        options.config,
        `/${encodeURIComponent(options.config.phoneNumberId)}?fields=display_phone_number`,
        { method: "GET", request: options.request, ...(signal ? { signal } : {}) },
      );
      if (!result.ok) return { error: result.error ?? "读取号码信息失败", ok: false };
      const displayPhone = result.data?.display_phone_number;
      return { ok: true, ...(typeof displayPhone === "string" ? { displayPhone } : {}) };
    },

    async sendText(params, signal) {
      const result = await callWhatsApp<WhatsAppEnvelope>(
        options.config,
        `/${encodeURIComponent(options.config.phoneNumberId)}/messages`,
        {
          body: {
            messaging_product: "whatsapp",
            text: { body: params.text, preview_url: false },
            to: params.to,
            type: "text",
          },
          method: "POST",
          request: options.request,
          ...(signal ? { signal } : {}),
        },
      );
      if (!result.ok) {
        return {
          ...(result.error ? { error: result.error } : {}),
          ok: false,
          ...(result.needsTemplate ? { needsTemplate: true } : {}),
        };
      }
      const messageId = result.data?.messages?.[0]?.id;
      return { ok: true, ...(typeof messageId === "string" ? { messageId } : {}) };
    },

    async sendTemplate(params, signal) {
      const parameters = (params.bodyParameters ?? []).map((text) => ({ text, type: "text" as const }));
      const result = await callWhatsApp<WhatsAppEnvelope>(
        options.config,
        `/${encodeURIComponent(options.config.phoneNumberId)}/messages`,
        {
          body: {
            messaging_product: "whatsapp",
            template: {
              language: { code: params.languageCode },
              name: params.templateName,
              // 没有变量时**不带 components**：给一个空的 body 部件会被平台判成形状错误，
              // 而无变量的模板（例如"我们稍后回复你"）本身是合法的。
              ...(parameters.length > 0 ? { components: [{ parameters, type: "body" }] } : {}),
            },
            to: params.to,
            type: "template",
          },
          method: "POST",
          request: options.request,
          ...(signal ? { signal } : {}),
        },
      );
      if (!result.ok) {
        return { ...(result.error ? { error: result.error } : {}), ok: false };
      }
      const messageId = result.data?.messages?.[0]?.id;
      return { ok: true, ...(typeof messageId === "string" ? { messageId } : {}) };
    },
  };
}
