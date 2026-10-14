/**
 * 钉钉开放平台客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP，与 Telegram / Discord / 飞书同一取舍：不引官方 SDK。
 *
 * 四处必须做对的地方（都在测试里钉住）：
 * 1. **两套错误形状**：新版 v1.0 是 `{code, message}`，老 oapi（sessionWebhook 回复）是
 *    `{errcode, errmsg}`，`errcode: 0` 才是成功——只看 HTTP 状态码会把失败当成功；
 * 2. **返回键名两套**：`/v1.0/oauth2/accessToken` 给 `accessToken`/`expireIn`（驼峰），
 *    老接口给 `access_token`/`expires_in`（下划线）。写混了就是"令牌永远是空"；
 * 3. **令牌缓存 + 提前刷新**：官方 Python SDK 留 5 分钟余量，这里沿用同一口径；
 *    并发取用共享在途请求，避免一条长回复分 N 条就换 N 次令牌；
 * 4. **凭据不进日志/错误文本**：appSecret 与 accessToken 都要抹掉。
 *
 * 回复消息走 **sessionWebhook**（钉钉在每条入站消息里给的临时回复地址，直接 POST、不需要令牌），
 * 这是官方各语言 SDK 的默认路径；需要长期主动推送时才用 REST（那是另一套权限，未做，见 SPEC）。
 */

export interface DingTalkHttpResponse {
  body: string;
  ok: boolean;
  status: number;
}

export type DingTalkHttpRequest = (
  url: string,
  init: { body?: string; headers: Record<string, string>; method: string; signal?: AbortSignal },
) => Promise<DingTalkHttpResponse>;

export interface DingTalkBotConfig {
  appKey: string;
  appSecret: string;
  /** 覆盖 API 基址（自建反代/测试用）。 */
  apiBase?: string;
}

export const DINGTALK_API_BASE = "https://api.dingtalk.com";
export const DINGTALK_GATEWAY_PATH = "/v1.0/gateway/connections/open";
export const DINGTALK_TOKEN_PATH = "/v1.0/oauth2/accessToken";
/** 机器人消息 topic（订阅与回调都用它）。 */
export const DINGTALK_BOT_MESSAGE_TOPIC = "/v1.0/im/bot/messages/get";

/**
 * 单条上限：钉钉文档站不可达，真实上限**未能核实**；这里取与基座夹紧值（4000）一致的口径，
 * 宁可早分条，也不要让超长消息被平台整条拒掉。
 */
export const DINGTALK_MAX_MESSAGE_CHARS = 4000;

/** 到期前多久换令牌：与官方 Python SDK 的 5 分钟余量一致。 */
export const DINGTALK_TOKEN_REFRESH_MARGIN_MS = 300_000;
export const DINGTALK_HTTP_TIMEOUT_MS = 15_000;
const DINGTALK_DEFAULT_TOKEN_TTL_SECONDS = 7_200;

export interface DingTalkCallOutcome<T> {
  ok: boolean;
  data?: T;
  error?: string;
  /** 仅当平台明确要求等待时才有值。 */
  retryAfterSeconds?: number;
}

export function resolveDingTalkApiBase(config: DingTalkBotConfig): string {
  return (config.apiBase ?? DINGTALK_API_BASE).replace(/\/+$/u, "");
}

/** 把凭据从任何要展示/落盘的字符串里抹掉。 */
export function redactDingTalkSecrets(text: string, config: { appSecret?: string }): string {
  let redacted = text;
  const secret = config.appSecret?.trim();
  if (secret && secret.length > 0) redacted = redacted.split(secret).join("<redacted>");
  return redacted.replace(/"(accessToken|access_token)"\s*:\s*"[^"]*"/gu, '"$1":"<redacted>"');
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.name === "TimeoutError" ? "请求超时" : error.message;
  return String(error);
}

/** 两种错误形状都认；成功返回 undefined。 */
function readDingTalkError(payload: Record<string, unknown>, status: number): string | undefined {
  const errcode = payload.errcode;
  if (typeof errcode === "number" && errcode !== 0) {
    return `${String(payload.errmsg ?? "钉钉返回错误")}（errcode ${errcode}）`;
  }
  const code = payload.code;
  if (typeof code === "string" && code.length > 0 && code !== "0") {
    return `${String(payload.message ?? "钉钉返回错误")}（${code}）`;
  }
  if (!status.toString().startsWith("2")) return `HTTP ${status}`;
  return undefined;
}

export async function callDingTalk<T extends Record<string, unknown>>(
  config: DingTalkBotConfig,
  path: string,
  init: {
    auth?: string;
    body?: unknown;
    headers?: Record<string, string>;
    method: string;
    request: DingTalkHttpRequest;
    signal?: AbortSignal;
    timeoutMs?: number;
  },
): Promise<DingTalkCallOutcome<T>> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    ...init.headers,
  };
  if (init.auth) headers["x-acs-dingtalk-access-token"] = init.auth;

  let response: DingTalkHttpResponse;
  try {
    response = await init.request(`${resolveDingTalkApiBase(config)}${path}`, {
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      headers,
      method: init.method,
      signal: init.signal ?? AbortSignal.timeout(init.timeoutMs ?? DINGTALK_HTTP_TIMEOUT_MS),
    });
  } catch (error) {
    return { error: redactDingTalkSecrets(errorText(error), config), ok: false };
  }

  let parsed: T;
  try {
    parsed = JSON.parse(response.body) as T;
  } catch {
    return { error: `钉钉返回非 JSON（HTTP ${response.status}）`, ok: false };
  }

  const failure = readDingTalkError(parsed, response.status);
  if (failure) {
    // 限流：钉钉的限流口径（QPS/额度）在源码里查不到，因此如实回报、不编造退避秒数。
    const limited = response.status === 429;
    return {
      error: redactDingTalkSecrets(limited ? `钉钉限流（HTTP 429）：${failure}` : failure, config),
      ok: false,
    };
  }
  return { data: parsed, ok: true };
}

/** 直接 POST 到 sessionWebhook：不走 API 基址、也不需要令牌。 */
export async function postDingTalkWebhook(
  webhookUrl: string,
  body: unknown,
  deps: { request: DingTalkHttpRequest; signal?: AbortSignal },
): Promise<DingTalkCallOutcome<Record<string, unknown>>> {
  let response: DingTalkHttpResponse;
  try {
    response = await deps.request(webhookUrl, {
      body: JSON.stringify(body),
      headers: { accept: "*/*", "content-type": "application/json" },
      method: "POST",
      ...(deps.signal ? { signal: deps.signal } : {}),
    });
  } catch (error) {
    return { error: errorText(error), ok: false };
  }
  try {
    const parsed = JSON.parse(response.body) as Record<string, unknown>;
    const failure = readDingTalkError(parsed, response.status);
    return failure ? { error: failure, ok: false } : { data: parsed, ok: true };
  } catch {
    return { error: `钉钉返回非 JSON（HTTP ${response.status}）`, ok: false };
  }
}

/** 取令牌自成一种结果（成功时只需要那个字符串）。 */
export interface DingTalkTokenOutcome {
  ok: boolean;
  token?: string;
  error?: string;
}

export interface DingTalkTokenProvider {
  /** 取一个可用令牌；并发调用共享同一次换取请求。 */
  get(signal?: AbortSignal): Promise<DingTalkTokenOutcome>;
}

export function createDingTalkTokenProvider(options: {
  config: DingTalkBotConfig;
  now?: () => number;
  request: DingTalkHttpRequest;
}): DingTalkTokenProvider {
  const now = options.now ?? (() => Date.now());
  let cached: { expiresAtMs: number; token: string } | null = null;
  let inFlight: Promise<DingTalkTokenOutcome> | null = null;

  const exchange = async (signal?: AbortSignal): Promise<DingTalkTokenOutcome> => {
    const result = await callDingTalk<{ accessToken?: string; expireIn?: number }>(
      options.config,
      DINGTALK_TOKEN_PATH,
      {
        body: { appKey: options.config.appKey, appSecret: options.config.appSecret },
        method: "POST",
        request: options.request,
        ...(signal ? { signal } : {}),
      },
    );
    if (!result.ok) return { ...(result.error ? { error: result.error } : {}), ok: false };
    const token = result.data?.accessToken;
    if (typeof token !== "string" || token.length === 0) {
      return { error: "钉钉未返回 accessToken", ok: false };
    }
    const expireIn = result.data?.expireIn;
    const ttlSeconds =
      typeof expireIn === "number" && expireIn > 0 ? expireIn : DINGTALK_DEFAULT_TOKEN_TTL_SECONDS;
    cached = { expiresAtMs: now() + ttlSeconds * 1000, token };
    return { ok: true, token };
  };

  return {
    async get(signal?: AbortSignal): Promise<DingTalkTokenOutcome> {
      if (cached && cached.expiresAtMs - DINGTALK_TOKEN_REFRESH_MARGIN_MS > now()) {
        return { ok: true, token: cached.token };
      }
      if (inFlight) return await inFlight;
      const pending = exchange(signal).finally(() => {
        inFlight = null;
      });
      inFlight = pending;
      return await pending;
    },
  };
}

export interface DingTalkClient {
  /** 取令牌成功即证明 appKey/appSecret 有效（钉钉没有更便宜的"我是谁"接口）。 */
  verifyCredentials(signal?: AbortSignal): Promise<{ ok: boolean; error?: string }>;
}

export function createDingTalkClient(options: {
  config: DingTalkBotConfig;
  now?: () => number;
  request: DingTalkHttpRequest;
}): DingTalkClient {
  const tokens = createDingTalkTokenProvider(options);
  return {
    async verifyCredentials(signal?: AbortSignal) {
      const token = await tokens.get(signal);
      return token.ok ? { ok: true } : { error: token.error ?? "取 accessToken 失败", ok: false };
    },
  };
}
