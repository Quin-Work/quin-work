/**
 * Microsoft Teams / Bot Framework 客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP，零依赖。四处必须做对的地方（都在测试里钉住）：
 *
 * 1. **令牌是 OAuth2 client_credentials**：`POST https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token`，
 *    body 是 `application/x-www-form-urlencoded`（不是 JSON），scope 固定 `.default`；
 * 2. **发消息要回到 Activity 里带来的 `serviceUrl`**：Bot Framework 的会话地址是**每条 Activity 自带的**，
 *    不是全局常量——写死 `https://smba.trafficmanager.net/...` 换租户就废；
 * 3. **限流是 429 + `Retry-After`（秒）**：Bot Framework 明确会给这个头，照它退避；
 * 4. **凭据不进日志**：App Secret 与 access_token 都要抹掉。
 *
 * 注意：Teams 的机器人能力需要在 Azure 侧注册并**等待平台审核**（PRD 的「待平台审核」状态）。
 * 这里交付的是客户端与适配器本身——配置可填、连接测试会给明确原因，审核通过后无需改代码即可用。
 */

export interface TeamsHttpResponse {
  body: string;
  headers?: Record<string, string>;
  ok: boolean;
  status: number;
}

export type TeamsHttpRequest = (
  url: string,
  init: { body?: string; headers: Record<string, string>; method: string; signal?: AbortSignal },
) => Promise<TeamsHttpResponse>;

export interface TeamsBotConfig {
  /** Azure 应用（机器人）的 App ID。 */
  appId: string;
  /** 应用密码（client secret）。 */
  appSecret: string;
  /** 租户 id；单租户应用填具体值，多租户可用 `botframework.com`。 */
  tenantId: string;
  /** 覆盖登录基址（自建反代/测试用）。 */
  loginBase?: string;
}

export const TEAMS_LOGIN_BASE = "https://login.microsoftonline.com";
export const TEAMS_BOT_SCOPE = "https://api.botframework.com/.default";
/** Teams 消息上限远大于此；与基座夹紧值一致，避免出现"声明很大、实际发不出去"。 */
export const TEAMS_MAX_MESSAGE_CHARS = 4000;
export const TEAMS_TOKEN_REFRESH_MARGIN_MS = 300_000;
export const TEAMS_HTTP_TIMEOUT_MS = 15_000;
const TEAMS_DEFAULT_TOKEN_TTL_SECONDS = 3_600;

export function resolveTeamsLoginBase(config: TeamsBotConfig): string {
  return (config.loginBase ?? TEAMS_LOGIN_BASE).replace(/\/+$/u, "");
}

export function redactTeamsSecrets(text: string, config: { appSecret?: string }): string {
  let redacted = text;
  const secret = config.appSecret?.trim();
  if (secret && secret.length > 0) redacted = redacted.split(secret).join("<redacted>");
  return redacted.replace(/"(access_token|accessToken)"\s*:\s*"[^"]*"/gu, '"$1":"<redacted>"');
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.name === "TimeoutError" ? "请求超时" : error.message;
  return String(error);
}

function readRetryAfterSeconds(headers: Record<string, string> | undefined): number | undefined {
  const raw = headers?.["retry-after"] ?? headers?.["Retry-After"];
  if (raw === undefined) return undefined;
  const seconds = Number(raw);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

export interface TeamsTokenOutcome {
  ok: boolean;
  token?: string;
  error?: string;
}

export interface TeamsTokenProvider {
  get(signal?: AbortSignal): Promise<TeamsTokenOutcome>;
}

/** OAuth2 client_credentials：body 必须是表单编码，不是 JSON。 */
export async function fetchTeamsToken(
  config: TeamsBotConfig,
  deps: { request: TeamsHttpRequest; signal?: AbortSignal },
): Promise<TeamsTokenOutcome> {
  const body = new URLSearchParams({
    client_id: config.appId,
    client_secret: config.appSecret,
    grant_type: "client_credentials",
    scope: TEAMS_BOT_SCOPE,
  }).toString();
  try {
    const response = await deps.request(
      `${resolveTeamsLoginBase(config)}/${encodeURIComponent(config.tenantId)}/oauth2/v2.0/token`,
      {
        body,
        headers: { "content-type": "application/x-www-form-urlencoded" },
        method: "POST",
        signal: deps.signal ?? AbortSignal.timeout(TEAMS_HTTP_TIMEOUT_MS),
      },
    );
    const parsed = JSON.parse(response.body) as {
      access_token?: string;
      error?: string;
      error_description?: string;
      expires_in?: number;
    };
    if (typeof parsed.access_token === "string" && parsed.access_token.length > 0) {
      return { ok: true, token: parsed.access_token };
    }
    // 两个都带上：`error` 是机器可读的原因（如 invalid_client），`error_description` 是人读的细节。
    // 只留后者会丢掉最关键的判据，只留前者又看不到平台补充的说明。
    const reason =
      [parsed.error, parsed.error_description]
        .filter((part): part is string => typeof part === "string" && part.length > 0)
        .join("：") || `HTTP ${response.status}`;
    return { error: redactTeamsSecrets(reason, config), ok: false };
  } catch (error) {
    return { error: redactTeamsSecrets(errorText(error), config), ok: false };
  }
}

export function createTeamsTokenProvider(options: {
  config: TeamsBotConfig;
  now?: () => number;
  request: TeamsHttpRequest;
}): TeamsTokenProvider {
  const now = options.now ?? (() => Date.now());
  let cached: { expiresAtMs: number; token: string } | null = null;
  let inFlight: Promise<TeamsTokenOutcome> | null = null;

  const exchange = async (signal?: AbortSignal): Promise<TeamsTokenOutcome> => {
    const result = await fetchTeamsToken(options.config, {
      request: options.request,
      ...(signal ? { signal } : {}),
    });
    if (!result.ok || !result.token) return result;
    cached = {
      expiresAtMs: now() + TEAMS_DEFAULT_TOKEN_TTL_SECONDS * 1000,
      token: result.token,
    };
    return result;
  };

  return {
    async get(signal?: AbortSignal): Promise<TeamsTokenOutcome> {
      if (cached && cached.expiresAtMs - TEAMS_TOKEN_REFRESH_MARGIN_MS > now()) {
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

export interface TeamsSendOutcome {
  ok: boolean;
  activityId?: string;
  error?: string;
  retryAfterSeconds?: number;
}

export interface TeamsClient {
  sendActivity(
    params: { conversationId: string; serviceUrl: string; text: string },
    signal?: AbortSignal,
  ): Promise<TeamsSendOutcome>;
  verifyCredentials(signal?: AbortSignal): Promise<{ ok: boolean; error?: string }>;
}

export function createTeamsClient(options: {
  config: TeamsBotConfig;
  now?: () => number;
  request: TeamsHttpRequest;
}): TeamsClient {
  const tokens = createTeamsTokenProvider(options);

  return {
    async verifyCredentials(signal?: AbortSignal) {
      const token = await tokens.get(signal);
      // 能拿到机器人令牌就说明 App ID / Secret / 租户三件套都对；能力开通与否要等平台审核。
      return token.ok ? { ok: true } : { error: token.error ?? "取令牌失败", ok: false };
    },

    async sendActivity(params, signal) {
      const token = await tokens.get(signal);
      if (!token.ok || !token.token) return { error: token.error ?? "取令牌失败", ok: false };
      const serviceUrl = params.serviceUrl.replace(/\/+$/u, "");
      try {
        const response = await options.request(
          `${serviceUrl}/v3/conversations/${encodeURIComponent(params.conversationId)}/activities`,
          {
            body: JSON.stringify({ text: params.text, type: "message" }),
            headers: {
              authorization: `Bearer ${token.token}`,
              "content-type": "application/json",
            },
            method: "POST",
            signal: signal ?? AbortSignal.timeout(TEAMS_HTTP_TIMEOUT_MS),
          },
        );
        if (!response.ok) {
          const retryAfterSeconds = readRetryAfterSeconds(response.headers);
          return {
            error: redactTeamsSecrets(
              response.status === 429
                ? `Teams 限流（HTTP 429）`
                : `Teams 返回 HTTP ${response.status}：${response.body.slice(0, 200)}`,
              options.config,
            ),
            ok: false,
            ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
          };
        }
        const parsed = JSON.parse(response.body || "{}") as { id?: string };
        return { ok: true, ...(typeof parsed.id === "string" ? { activityId: parsed.id } : {}) };
      } catch (error) {
        return { error: redactTeamsSecrets(errorText(error), options.config), ok: false };
      }
    },
  };
}
