/**
 * Discord REST 客户端（PRD-Luan-Work.md FR-16）。
 *
 * 与 Telegram 适配器同一条路线：只用 REST，不引 SDK。Discord 的两处差异必须处理对：
 * - **限流语义**：429 回包里 `retry_after` 是**秒（可能是小数）**，不是毫秒；
 * - **消息上限 2000 字符**（比 Telegram 的 4096 短），分条阈值由适配器声明给基座。
 *
 * 与其它平台一致的收口：错误必须带可操作原因（含平台原文与状态码），
 * 令牌永不进错误文本（Discord 用 `Authorization: Bot <token>`，最容易在日志里漏出去）。
 */

export interface DiscordHttpResponse {
  body: string;
  ok: boolean;
  status: number;
}

export type DiscordHttpRequest = (
  url: string,
  init: { body?: string; headers: Record<string, string>; method: string; signal?: AbortSignal },
) => Promise<DiscordHttpResponse>;

export interface DiscordBotConfig {
  token: string;
  /** 覆盖 API 基址（自建反代/测试用）。 */
  apiBase?: string;
}

export const DISCORD_API_BASE = "https://discord.com/api/v10";
export const DISCORD_MAX_MESSAGE_CHARS = 2000;

export function createDiscordUrl(config: DiscordBotConfig, path: string): string {
  const base = (config.apiBase ?? DISCORD_API_BASE).replace(/\/+$/u, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/** 令牌脱敏：`Authorization: Bot xxx` 与裸 token 都抹掉。 */
export function redactDiscordToken(text: string): string {
  return text
    .replace(/Bot\s+[A-Za-z0-9._-]+/gu, "Bot <redacted>")
    .replace(/[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{20,}/gu, "<redacted-token>");
}

export interface DiscordApiResult<T> {
  ok: boolean;
  result?: T;
  error?: string;
  retryAfterSeconds?: number;
}

export async function callDiscord<T>(
  config: DiscordBotConfig,
  request: {
    body?: unknown;
    method: "GET" | "POST";
    path: string;
    signal?: AbortSignal;
  },
  deps: { request: DiscordHttpRequest },
): Promise<DiscordApiResult<T>> {
  let response: DiscordHttpResponse;
  try {
    response = await deps.request(createDiscordUrl(config, request.path), {
      headers: {
        authorization: `Bot ${config.token}`,
        "content-type": "application/json",
      },
      method: request.method,
      ...(request.body !== undefined ? { body: JSON.stringify(request.body) } : {}),
      ...(request.signal ? { signal: request.signal } : {}),
    });
  } catch (error) {
    return { error: redactDiscordToken(errorText(error)), ok: false };
  }

  if (response.status === 429) {
    // Discord 在 429 回包里给 `retry_after`（**秒**，可能带小数）。
    const retryAfterSeconds = readRetryAfterSeconds(response.body);
    return {
      error: "Discord 限流（429）",
      ok: false,
      ...(retryAfterSeconds !== undefined ? { retryAfterSeconds } : {}),
    };
  }

  let parsed: unknown;
  try {
    parsed = response.body.length > 0 ? JSON.parse(response.body) : null;
  } catch {
    return { error: `Discord 返回非 JSON（HTTP ${response.status}）`, ok: false };
  }

  if (!response.ok) {
    const message =
      typeof parsed === "object" &&
      parsed !== null &&
      typeof (parsed as { message?: unknown }).message === "string"
        ? (parsed as { message: string }).message
        : `HTTP ${response.status}`;
    return { error: redactDiscordToken(message), ok: false };
  }

  return { ok: true, result: parsed as T };
}

export async function sendDiscordMessage(
  config: DiscordBotConfig,
  message: { channelId: string; content: string },
  deps: { request: DiscordHttpRequest },
): Promise<DiscordApiResult<{ id: string }>> {
  return await callDiscord<{ id: string }>(
    config,
    {
      body: { content: message.content },
      method: "POST",
      path: `/channels/${message.channelId}/messages`,
    },
    deps,
  );
}

export async function getDiscordMe(
  config: DiscordBotConfig,
  deps: { request: DiscordHttpRequest },
): Promise<DiscordApiResult<{ id: string; username?: string }>> {
  return await callDiscord<{ id: string; username?: string }>(
    config,
    { method: "GET", path: "/users/@me" },
    deps,
  );
}

function readRetryAfterSeconds(body: string): number | undefined {
  try {
    const parsed = JSON.parse(body) as unknown;
    if (typeof parsed !== "object" || parsed === null) return undefined;
    const value = (parsed as { retry_after?: unknown }).retry_after;
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return undefined;
    return value;
  } catch {
    return undefined;
  }
}

function errorText(error: unknown): string {
  if (error instanceof Error) {
    return error.name === "TimeoutError" ? "请求超时" : error.message;
  }
  return String(error);
}
