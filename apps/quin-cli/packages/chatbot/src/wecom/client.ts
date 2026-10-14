/**
 * 企业微信客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP。四处必须做对的地方（都在测试里钉住）：
 *
 * 1. **成功判据是 `errcode === 0`**，不是 HTTP 状态码——企微把业务错误也放在 200 里；
 *    官方明确要求"根据 errcode 判断，不要依赖 errmsg 匹配"（errmsg 会调整）；
 * 2. **`42001`（access_token 过期）要透明重取一次**：平台会提前失效令牌，
 *    不重试就会在"刚换过的令牌"上莫名失败；
 * 3. **限流按错误码退避**：`45009` 分钟级拦截 60 秒、小时级 60 分钟，`45033` 并发超限。
 *    企微**不在响应头里给 `Retry-After`**（官方文档与各家 SDK 都没有），所以这里按码给保守值；
 * 4. **凭据不进日志**：corpsecret 与 access_token 都要抹掉。
 */

export interface WeComHttpResponse {
  body: string;
  ok: boolean;
  status: number;
}

export type WeComHttpRequest = (
  url: string,
  init: { body?: string; headers: Record<string, string>; method: string; signal?: AbortSignal },
) => Promise<WeComHttpResponse>;

export interface WeComBotConfig {
  /** 企业 ID。 */
  corpId: string;
  /** 自建应用的 Secret。 */
  corpSecret: string;
  /** 自建应用的 AgentId（主动发消息必填）。 */
  agentId: number;
  /** 覆盖 API 基址（自建反代/测试用）。 */
  apiBase?: string;
}

export const WECOM_API_BASE = "https://qyapi.weixin.qq.com";
/**
 * 单条上限：官方文档写的是 **2048 字节**（超过会被静默截断）。
 * 这里比基座的 4000 字符夹紧值更严，按字节算——中文一个字 3 字节。
 */
export const WECOM_MAX_MESSAGE_BYTES = 2048;
export const WECOM_TOKEN_REFRESH_MARGIN_MS = 300_000;
export const WECOM_HTTP_TIMEOUT_MS = 15_000;
/** 令牌过期错误码：透明重取一次。 */
export const WECOM_TOKEN_EXPIRED_CODE = 42001;
/** 限流错误码 → 保守退避秒数（官方口径：分钟级拦 60s、小时级拦 60 分钟、并发 60s）。 */
const WECOM_RATE_LIMIT_SECONDS: Record<number, number> = { 45009: 60, 45033: 60 };

export function resolveWeComApiBase(config: WeComBotConfig): string {
  return (config.apiBase ?? WECOM_API_BASE).replace(/\/+$/u, "");
}

export function redactWeComSecrets(text: string, config: { corpSecret?: string }): string {
  let redacted = text;
  const secret = config.corpSecret?.trim();
  if (secret && secret.length > 0) redacted = redacted.split(secret).join("<redacted>");
  return redacted.replace(/"access_token"\s*:\s*"[^"]*"/gu, '"access_token":"<redacted>"');
}

export interface WeComCallOutcome<T> {
  ok: boolean;
  data?: T;
  error?: string;
  retryAfterSeconds?: number;
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.name === "TimeoutError" ? "请求超时" : error.message;
  return String(error);
}

interface WeComEnvelope {
  errcode?: number;
  errmsg?: string;
  [key: string]: unknown;
}

function readRateLimit(errcode: number | undefined): number | undefined {
  if (errcode === undefined) return undefined;
  return WECOM_RATE_LIMIT_SECONDS[errcode];
}

/** 发一次业务请求并判 errcode。`query` 会拼在 path 后（含 access_token）。 */
export async function callWeCom<T extends WeComEnvelope>(
  config: WeComBotConfig,
  path: string,
  init: {
    body?: unknown;
    method: string;
    request: WeComHttpRequest;
    signal?: AbortSignal;
    timeoutMs?: number;
  },
): Promise<WeComCallOutcome<T>> {
  let response: WeComHttpResponse;
  try {
    response = await init.request(`${resolveWeComApiBase(config)}${path}`, {
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      headers: { "content-type": "application/json" },
      method: init.method,
      signal: init.signal ?? AbortSignal.timeout(init.timeoutMs ?? WECOM_HTTP_TIMEOUT_MS),
    });
  } catch (error) {
    return { error: redactWeComSecrets(errorText(error), config), ok: false };
  }

  let parsed: T;
  try {
    parsed = JSON.parse(response.body) as T;
  } catch {
    return { error: `企业微信返回非 JSON（HTTP ${response.status}）`, ok: false };
  }

  const errcode = typeof parsed.errcode === "number" ? parsed.errcode : undefined;
  if (errcode === undefined || errcode === 0) {
    // 有些接口（取令牌）成功时 errcode 就是 0；缺失也当成功，但 HTTP 非 2xx 时不放过。
    if (!response.ok && errcode === undefined)
      return { error: `HTTP ${response.status}`, ok: false };
    return { data: parsed, ok: true };
  }
  const retryAfterSeconds = readRateLimit(errcode);
  return {
    error: redactWeComSecrets(
      `${parsed.errmsg ?? "企业微信返回错误"}（errcode ${errcode}）`,
      config,
    ),
    ok: false,
    ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
  };
}

export interface WeComTokenOutcome {
  ok: boolean;
  token?: string;
  error?: string;
}

export interface WeComTokenProvider {
  get(signal?: AbortSignal): Promise<WeComTokenOutcome>;
  /** 令牌被平台提前失效时把手里的缓存作废（下一次 `get` 会重取）。 */
  invalidate(): void;
}

export function createWeComTokenProvider(options: {
  config: WeComBotConfig;
  now?: () => number;
  request: WeComHttpRequest;
}): WeComTokenProvider {
  const now = options.now ?? (() => Date.now());
  let cached: { expiresAtMs: number; token: string } | null = null;
  let inFlight: Promise<WeComTokenOutcome> | null = null;

  const exchange = async (signal?: AbortSignal): Promise<WeComTokenOutcome> => {
    const result = await callWeCom<WeComEnvelope & { access_token?: string; expires_in?: number }>(
      options.config,
      `/cgi-bin/gettoken?corpid=${encodeURIComponent(options.config.corpId)}&corpsecret=${encodeURIComponent(options.config.corpSecret)}`,
      { method: "GET", request: options.request, ...(signal ? { signal } : {}) },
    );
    if (!result.ok) return { ...(result.error ? { error: result.error } : {}), ok: false };
    const token = result.data?.access_token;
    if (typeof token !== "string" || token.length === 0) {
      return { error: "企业微信未返回 access_token", ok: false };
    }
    const expiresIn = result.data?.expires_in;
    const ttlSeconds = typeof expiresIn === "number" && expiresIn > 0 ? expiresIn : 7_200;
    cached = { expiresAtMs: now() + ttlSeconds * 1000, token };
    return { ok: true, token };
  };

  return {
    async get(signal?: AbortSignal): Promise<WeComTokenOutcome> {
      if (cached && cached.expiresAtMs - WECOM_TOKEN_REFRESH_MARGIN_MS > now()) {
        return { ok: true, token: cached.token };
      }
      if (inFlight) return await inFlight;
      const pending = exchange(signal).finally(() => {
        inFlight = null;
      });
      inFlight = pending;
      return await pending;
    },
    invalidate() {
      cached = null;
    },
  };
}

export interface WeComSendOutcome {
  ok: boolean;
  messageId?: string;
  error?: string;
  retryAfterSeconds?: number;
  /** 部分接收人不在可见范围时平台会照发并回报这些 id。 */
  invalidUser?: string;
}

export interface WeComClient {
  sendText(
    params: { text: string; toUser: string },
    signal?: AbortSignal,
  ): Promise<WeComSendOutcome>;
  verifyCredentials(signal?: AbortSignal): Promise<{ ok: boolean; error?: string }>;
}

export function createWeComClient(options: {
  config: WeComBotConfig;
  now?: () => number;
  request: WeComHttpRequest;
}): WeComClient {
  const tokens = createWeComTokenProvider(options);

  const sendOnce = async (
    token: string,
    params: { text: string; toUser: string },
    signal?: AbortSignal,
  ) =>
    await callWeCom<WeComEnvelope & { invaliduser?: string; msgid?: string }>(
      options.config,
      `/cgi-bin/message/send?access_token=${encodeURIComponent(token)}`,
      {
        body: {
          agentid: options.config.agentId,
          msgtype: "text",
          safe: 0,
          text: { content: params.text },
          touser: params.toUser,
        },
        method: "POST",
        request: options.request,
        ...(signal ? { signal } : {}),
      },
    );

  return {
    async verifyCredentials(signal?: AbortSignal) {
      const token = await tokens.get(signal);
      return token.ok ? { ok: true } : { error: token.error ?? "取 access_token 失败", ok: false };
    },

    async sendText(params, signal) {
      const token = await tokens.get(signal);
      if (!token.ok || !token.token) return { error: token.error ?? "取令牌失败", ok: false };
      let result = await sendOnce(token.token, params, signal);
      if (!result.ok && /（errcode 42001）/u.test(result.error ?? "")) {
        // 平台会提前失效令牌：作废缓存重取一次再发，这是官方推荐的写法。
        tokens.invalidate();
        const refreshed = await tokens.get(signal);
        if (!refreshed.ok || !refreshed.token) {
          return { error: refreshed.error ?? "取令牌失败", ok: false };
        }
        result = await sendOnce(refreshed.token, params, signal);
      }
      if (!result.ok) {
        return {
          ...(result.error ? { error: result.error } : {}),
          ok: false,
          ...(result.retryAfterSeconds === undefined
            ? {}
            : { retryAfterSeconds: result.retryAfterSeconds }),
        };
      }
      const messageId = result.data?.msgid;
      const invalidUser = result.data?.invaliduser;
      return {
        ok: true,
        ...(typeof messageId === "string" ? { messageId } : {}),
        ...(typeof invalidUser === "string" && invalidUser.length > 0 ? { invalidUser } : {}),
      };
    },
  };
}

/**
 * 按**字节**分条（企微的上限是 2048 字节，中文一个字 3 字节）。
 * 先按字符粗切再回退到字节边界，避免把一个多字节字符切成乱码。
 */
export function splitForWeCom(text: string, maxBytes = WECOM_MAX_MESSAGE_BYTES): string[] {
  if (Buffer.byteLength(text, "utf8") <= maxBytes) return text.length === 0 ? [] : [text];
  const parts: string[] = [];
  let rest = text;
  while (Buffer.byteLength(rest, "utf8") > maxBytes) {
    let cut = rest.length;
    while (cut > 1 && Buffer.byteLength(rest.slice(0, cut), "utf8") > maxBytes) {
      // 先按比例估算，再线性收敛：每次减 1 在大消息上会慢得离谱。
      const over = Buffer.byteLength(rest.slice(0, cut), "utf8") - maxBytes;
      cut -= Math.max(1, Math.floor(over / 3));
    }
    const newline = rest.lastIndexOf("\n", cut);
    if (newline > cut * 0.5) cut = newline + 1;
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest.length > 0) parts.push(rest);
  return parts;
}
