/**
 * Telegram Bot API 客户端（PRD-Luan-Work.md FR-16）。
 *
 * 只用 REST：`getUpdates`（长轮询）与 `sendMessage` 就够跑一个可用的 bot，
 * 因此不引任何 SDK——依赖越少，供应链面越小，跨平台打包也越省事。
 *
 * 三处必须做对的地方（都在测试里钉住）：
 * 1. **长轮询超时要大于平台侧等待**：`timeout` 参数让 Telegram 挂住连接 25s，
 *    客户端自己的超时必须更宽，否则每到点就断一次连接，看着像"网络不稳"；
 * 2. **429 要按 `retry_after` 退避**，而不是立刻重试——硬重试会把自己打进更长的限流；
 * 3. **游标只前移**：`getUpdates` 返回的 update_id 是单调的，回退会导致重复处理。
 */

import type { ChatBotOutboundAttachment } from "../types.js";

export interface TelegramHttpResponse {
  body: string;
  ok: boolean;
  status: number;
}

export type TelegramHttpPost = (
  url: string,
  body: string,
  init?: { signal?: AbortSignal },
) => Promise<TelegramHttpResponse>;

export interface TelegramBotConfig {
  token: string;
  /** 覆盖 API 基址（自建反代/测试用）。 */
  apiBase?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: {
    message_id: number;
    date?: number;
    text?: string;
    chat: { id: number | string; type: "private" | "group" | "supergroup" | "channel" };
    from?: { id: number | string; is_bot?: boolean; first_name?: string; username?: string };
    reply_to_message?: { message_id: number };
    photo?: { file_id: string; file_size?: number }[];
    document?: { file_id: string; file_name?: string; mime_type?: string; file_size?: number };
    voice?: { file_id: string; mime_type?: string; file_size?: number };
    video?: { file_id: string; mime_type?: string; file_size?: number };
  };
}

export interface TelegramApiEnvelope<T> {
  ok: boolean;
  result?: T;
  description?: string;
  error_code?: number;
  parameters?: { retry_after?: number };
}

const DEFAULT_API_BASE = "https://api.telegram.org";
/** 平台侧挂起 25s 等新消息；客户端给它 10s 余量。 */
export const TELEGRAM_POLL_TIMEOUT_SECONDS = 25;
export const TELEGRAM_HTTP_TIMEOUT_MS = 35_000;

export function createTelegramUrl(config: TelegramBotConfig, method: string): string {
  const base = (config.apiBase ?? DEFAULT_API_BASE).replace(/\/+$/u, "");
  return `${base}/bot${config.token}/${method}`;
}

/** 把 token 从任何要展示/落盘的字符串里抹掉：错误里常带完整 URL。 */
export function redactTelegramToken(text: string): string {
  return text.replace(/bot\d+:[A-Za-z0-9_-]+/gu, "bot<redacted>");
}

export async function callTelegram<T>(
  config: TelegramBotConfig,
  method: string,
  payload: Record<string, unknown>,
  deps: { post: TelegramHttpPost; signal?: AbortSignal; timeoutMs?: number },
): Promise<{ ok: true; result: T } | { ok: false; error: string; retryAfterSeconds?: number }> {
  let response: TelegramHttpResponse;
  try {
    response = await deps.post(createTelegramUrl(config, method), JSON.stringify(payload), {
      // 长轮询的 HTTP 超时必须宽于平台等待时间，否则每个周期都会"刚好断线"。
      signal: deps.signal ?? AbortSignal.timeout(deps.timeoutMs ?? TELEGRAM_HTTP_TIMEOUT_MS),
    });
  } catch (error) {
    return { ok: false, error: redactTelegramToken(errorText(error)) };
  }

  let parsed: TelegramApiEnvelope<T>;
  try {
    parsed = JSON.parse(response.body) as TelegramApiEnvelope<T>;
  } catch {
    return {
      ok: false,
      error: `Telegram 返回非 JSON（HTTP ${response.status}）`,
    };
  }

  if (parsed.ok === true && parsed.result !== undefined) {
    return { ok: true, result: parsed.result };
  }

  const retryAfter = parsed.parameters?.retry_after;
  const reason = parsed.description ?? `HTTP ${response.status}`;
  return {
    ok: false,
    error: redactTelegramToken(reason),
    ...(typeof retryAfter === "number" ? { retryAfterSeconds: retryAfter } : {}),
  };
}

/** 取一批新消息。`offset` 传上一次最大 update_id + 1，平台会把之前的分支确认为已处理。 */
export async function getTelegramUpdates(
  config: TelegramBotConfig,
  offset: number | null,
  deps: { post: TelegramHttpPost; signal?: AbortSignal; timeoutMs?: number },
): Promise<
  { ok: true; updates: TelegramUpdate[] } | { ok: false; error: string; retryAfterSeconds?: number }
> {
  const payload: Record<string, unknown> = {
    allowed_updates: ["message"],
    timeout: TELEGRAM_POLL_TIMEOUT_SECONDS,
  };
  if (offset !== null) payload.offset = offset;
  const result = await callTelegram<TelegramUpdate[]>(config, "getUpdates", payload, deps);
  if (!result.ok) return result;
  return { ok: true, updates: Array.isArray(result.result) ? result.result : [] };
}

export async function sendTelegramMessage(
  config: TelegramBotConfig,
  message: { chatId: string; text: string; replyToMessageId?: string },
  deps: { post: TelegramHttpPost; signal?: AbortSignal },
): Promise<
  { ok: true; messageId: string } | { ok: false; error: string; retryAfterSeconds?: number }
> {
  const result = await callTelegram<{ message_id: number }>(
    config,
    "sendMessage",
    {
      chat_id: message.chatId,
      disable_web_page_preview: true,
      text: message.text,
      ...(message.replyToMessageId
        ? { reply_parameters: { message_id: Number(message.replyToMessageId) } }
        : {}),
    },
    deps,
  );
  if (!result.ok) return result;
  return { ok: true, messageId: String(result.result.message_id) };
}

/** 附件 kind → Telegram 的发送方法：URL 形态直接把地址给平台，由它拉取。 */
const TELEGRAM_ATTACHMENT_METHODS: ReadonlyMap<
  ChatBotOutboundAttachment["kind"],
  { field: string; method: string }
> = new Map([
  ["audio", { field: "audio", method: "sendAudio" }],
  ["file", { field: "document", method: "sendDocument" }],
  ["image", { field: "photo", method: "sendPhoto" }],
  ["video", { field: "video", method: "sendVideo" }],
]);

export async function sendTelegramAttachment(
  config: TelegramBotConfig,
  message: { attachment: ChatBotOutboundAttachment; chatId: string },
  deps: { post: TelegramHttpPost; signal?: AbortSignal },
): Promise<
  { ok: true; messageId: string } | { ok: false; error: string; retryAfterSeconds?: number }
> {
  const target = TELEGRAM_ATTACHMENT_METHODS.get(message.attachment.kind);
  if (target === undefined) {
    return { ok: false, error: `不支持的附件类型：${message.attachment.kind}` };
  }
  const result = await callTelegram<{ message_id: number }>(
    config,
    target.method,
    {
      chat_id: message.chatId,
      // URL 形态：平台自己拉取，本机不需要上传字节（multipart 是另一条路）。
      ...(message.attachment.caption ? { caption: message.attachment.caption } : {}),
      [target.field]: message.attachment.url,
    },
    deps,
  );
  if (!result.ok) return result;
  return { ok: true, messageId: String(result.result.message_id) };
}

function errorText(error: unknown): string {
  if (error instanceof Error) {
    return error.name === "TimeoutError" ? "请求超时" : error.message;
  }
  return String(error);
}
