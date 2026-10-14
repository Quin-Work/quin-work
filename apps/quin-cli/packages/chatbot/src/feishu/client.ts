/**
 * 飞书 / Lark 开放平台客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP：`tenant_access_token`、发消息、回复消息、bot 信息。
 * 与 Telegram/Discord 客户端同一取舍——不引官方 SDK，依赖体积与供应链面都不值得。
 *
 * 四处必须做对的地方（都在测试里钉住）：
 * 1. **飞书把错误塞在 HTTP 200 里**：`{code, msg}`，`code !== 0` 就是失败。只看 HTTP 状态码
 *    会把"应用没开通机器人能力"当成成功；
 * 2. **负载位置各接口不同**：`im/v1/*` 在 `data` 里、`bot/v3/info` 在 `bot` 里、
 *    取令牌把 `tenant_access_token` 放在**顶层**。统一按信封原文返回，由调用方读自己那一层；
 * 3. **`content` 是 JSON 字符串**：`{"text": "…"}` 要字符串化后再放进 body，少一层转义平台就报参数错；
 * 4. **令牌缓存要提前刷新且并发去重**：到期那一刻才换会在并发发送时集体吃 401；
 *    一条长回复分 3 条时也不该换 3 次令牌。
 */

export interface FeishuHttpResponse {
  body: string;
  ok: boolean;
  status: number;
}

export type FeishuHttpRequest = (
  url: string,
  init: { body?: string; headers: Record<string, string>; method: string; signal?: AbortSignal },
) => Promise<FeishuHttpResponse>;

export interface FeishuBotConfig {
  appId: string;
  appSecret: string;
  /** 覆盖 API 基址：Lark 国际站、自建反代、测试都用它。 */
  apiBase?: string;
}

export const FEISHU_API_BASE = "https://open.feishu.cn";
export const LARK_API_BASE = "https://open.larksuite.com";

/**
 * 单条上限：飞书真实上限远高于 4000，但基座出站统一夹在 `DEFAULT_MAX_MESSAGE_CHARS`。
 * 声明同一个值，避免"能力是 4096、实际只发 4000"的假象。
 */
export const FEISHU_MAX_MESSAGE_CHARS = 4000;

/** 到期前多久主动换令牌：留出一次网络往返 + 时钟偏差的余量。 */
export const FEISHU_TOKEN_REFRESH_MARGIN_MS = 60_000;
export const FEISHU_HTTP_TIMEOUT_MS = 15_000;
/** 平台侧未给 TTL 时的兜底（飞书实际约 2 小时）。 */
const FEISHU_DEFAULT_TOKEN_TTL_SECONDS = 7_200;

/** 飞书统一信封：`code === 0` 才是成功，负载位置各接口不同（见文件头注释）。 */
export interface FeishuEnvelope<T> {
  code?: number;
  msg?: string;
  /** `im/v1/*` 的负载。 */
  data?: T;
  /** `bot/v3/info` 的负载。 */
  bot?: T;
  /** 取令牌接口的凭据（顶层）。 */
  tenant_access_token?: string;
  expire?: number;
}

export interface FeishuCallOutcome<T> {
  ok: boolean;
  /** 成功时返回**信封原文**：负载在哪一层由调用方按接口决定。 */
  envelope?: FeishuEnvelope<T>;
  /** 归一化后的失败原因（已脱敏）。 */
  error?: string;
  /** 仅当平台明确要求等待时才有值；飞书限流口径不止一种，拿不到就如实留空。 */
  retryAfterSeconds?: number;
}

export function resolveFeishuApiBase(config: FeishuBotConfig): string {
  return (config.apiBase ?? FEISHU_API_BASE).replace(/\/+$/u, "");
}

/** 把凭据从任何要展示/落盘的字符串里抹掉：飞书错误文本可能带上请求体片段。 */
export function redactFeishuSecrets(text: string, config: { appSecret?: string }): string {
  let redacted = text;
  const secret = config.appSecret?.trim();
  if (secret && secret.length > 0) redacted = redacted.split(secret).join("<redacted>");
  return redacted.replace(/t-[A-Za-z0-9_-]{8,}/gu, "t-<redacted>");
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.name === "TimeoutError" ? "请求超时" : error.message;
  return String(error);
}

/**
 * 发一次业务请求并解信封。`path` 以 `/` 开头，直接拼在基址之后。
 * `auth` 为空表示这次不带 Bearer（只有取令牌那一次）。
 */
export async function callFeishu<T>(
  config: FeishuBotConfig,
  path: string,
  init: {
    auth?: string;
    body?: unknown;
    method: string;
    request: FeishuHttpRequest;
    signal?: AbortSignal;
    timeoutMs?: number;
  },
): Promise<FeishuCallOutcome<T>> {
  const headers: Record<string, string> = { "content-type": "application/json; charset=utf-8" };
  if (init.auth) headers.authorization = `Bearer ${init.auth}`;

  let response: FeishuHttpResponse;
  try {
    response = await init.request(`${resolveFeishuApiBase(config)}${path}`, {
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      headers,
      method: init.method,
      signal: init.signal ?? AbortSignal.timeout(init.timeoutMs ?? FEISHU_HTTP_TIMEOUT_MS),
    });
  } catch (error) {
    return { error: redactFeishuSecrets(errorText(error), config), ok: false };
  }

  let parsed: FeishuEnvelope<T>;
  try {
    parsed = JSON.parse(response.body) as FeishuEnvelope<T>;
  } catch {
    return { error: `飞书返回非 JSON（HTTP ${response.status}）`, ok: false };
  }

  if (parsed.code === 0) return { envelope: parsed, ok: true };
  if (parsed.code === undefined && response.ok) return { envelope: parsed, ok: true };

  const reason = parsed.msg ?? `HTTP ${response.status}`;
  // 限流：飞书各接口的限流码/响应头口径不一，这里只按 HTTP 429 判定并如实回报，
  // 不编造 retryAfterSeconds——运行时的指数退避本来就兜得住（见 runtime.ts）。
  const limited = response.status === 429;
  return {
    error: redactFeishuSecrets(
      limited ? `飞书限流（HTTP 429）：${reason}` : `${reason}（code ${parsed.code ?? "-"}）`,
      config,
    ),
    ok: false,
  };
}

/** 取令牌自成一种结果：它的负载在信封顶层，与业务接口不同。 */
export interface FeishuTokenOutcome {
  ok: boolean;
  token?: string;
  error?: string;
}

export interface FeishuTenantTokenProvider {
  /** 取一个可用令牌；并发调用共享同一次换取请求。 */
  get(signal?: AbortSignal): Promise<FeishuTokenOutcome>;
}

/**
 * 令牌缓存：到期前 `FEISHU_TOKEN_REFRESH_MARGIN_MS` 主动换新。
 * `now` 可注入，否则"提前刷新"这条规则就只能靠等两小时来验证。
 */
export function createFeishuTenantTokenProvider(options: {
  config: FeishuBotConfig;
  now?: () => number;
  request: FeishuHttpRequest;
}): FeishuTenantTokenProvider {
  const now = options.now ?? (() => Date.now());
  let cached: { expiresAtMs: number; token: string } | null = null;
  let inFlight: Promise<FeishuTokenOutcome> | null = null;

  const exchange = async (signal?: AbortSignal): Promise<FeishuTokenOutcome> => {
    const result = await callFeishu<unknown>(
      options.config,
      "/open-apis/auth/v3/tenant_access_token/internal",
      {
        body: { app_id: options.config.appId, app_secret: options.config.appSecret },
        method: "POST",
        request: options.request,
        ...(signal ? { signal } : {}),
      },
    );
    if (!result.ok) return { ...(result.error ? { error: result.error } : {}), ok: false };
    const token = result.envelope?.tenant_access_token;
    if (typeof token !== "string" || token.length === 0) {
      return { error: "飞书未返回 tenant_access_token", ok: false };
    }
    const expire = result.envelope?.expire;
    const ttlSeconds =
      typeof expire === "number" && expire > 0 ? expire : FEISHU_DEFAULT_TOKEN_TTL_SECONDS;
    cached = { expiresAtMs: now() + ttlSeconds * 1000, token };
    return { ok: true, token };
  };

  return {
    async get(signal?: AbortSignal): Promise<FeishuTokenOutcome> {
      if (cached && cached.expiresAtMs - FEISHU_TOKEN_REFRESH_MARGIN_MS > now()) {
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

export interface FeishuSendOutcome {
  ok: boolean;
  messageId?: string;
  error?: string;
  retryAfterSeconds?: number;
}

export interface FeishuMessagePayload {
  message_id?: string;
}

export interface FeishuBotInfo {
  name?: string;
  openId?: string;
}

/** `check` 专用结果：把平台的 `open_id` 归一成 camelCase，调用方不用记字段拼法。 */
export interface FeishuBotInfoOutcome {
  ok: boolean;
  name?: string;
  openId?: string;
  error?: string;
}

export interface FeishuClient {
  getBotInfo(signal?: AbortSignal): Promise<FeishuBotInfoOutcome>;
  replyText(
    params: { messageId: string; text: string },
    signal?: AbortSignal,
  ): Promise<FeishuSendOutcome>;
  sendText(
    params: { chatId: string; text: string },
    signal?: AbortSignal,
  ): Promise<FeishuSendOutcome>;
  /** 发送交互卡片（FR-16.9）：`card` 是已拼好的飞书卡片 JSON（见 feishu/cards.ts）。 */
  sendInteractive(
    params: { card: Record<string, unknown>; chatId: string },
    signal?: AbortSignal,
  ): Promise<FeishuSendOutcome>;
}

/** 会话 id 一律按 `chat_id` 传：它是入站事件里最稳定的会话标识。 */
export function createFeishuClient(options: {
  config: FeishuBotConfig;
  now?: () => number;
  request: FeishuHttpRequest;
}): FeishuClient {
  const tokens = createFeishuTenantTokenProvider(options);

  const withToken = async <T>(
    run: (auth: string) => Promise<FeishuCallOutcome<T>>,
    signal?: AbortSignal,
  ): Promise<FeishuCallOutcome<T>> => {
    const token = await tokens.get(signal);
    if (!token.ok || typeof token.token !== "string") {
      return { error: token.error ?? "取 tenant_access_token 失败", ok: false };
    }
    return await run(token.token);
  };

  const toSendOutcome = (result: FeishuCallOutcome<FeishuMessagePayload>): FeishuSendOutcome => {
    if (!result.ok) {
      return {
        ...(result.error ? { error: result.error } : {}),
        ok: false,
        ...(result.retryAfterSeconds !== undefined
          ? { retryAfterSeconds: result.retryAfterSeconds }
          : {}),
      };
    }
    const messageId = result.envelope?.data?.message_id;
    return { ok: true, ...(typeof messageId === "string" ? { messageId } : {}) };
  };

  return {
    async getBotInfo(signal?: AbortSignal): Promise<FeishuBotInfoOutcome> {
      // 只按 `bot` 这一层读（`bot/v3/info` 的负载就在这里）。形状不符时如实留空、不猜 `data`：
      // 猜负载位置会把真错误掩盖成"名字是空的"。
      const result = await withToken(
        async (auth) =>
          await callFeishu<{ name?: string; open_id?: string }>(
            options.config,
            "/open-apis/bot/v3/info",
            { auth, method: "GET", request: options.request, ...(signal ? { signal } : {}) },
          ),
        signal,
      );
      if (!result.ok) return { ...(result.error ? { error: result.error } : {}), ok: false };
      const bot = result.envelope?.bot;
      return {
        ok: true,
        ...(typeof bot?.name === "string" ? { name: bot.name } : {}),
        ...(typeof bot?.open_id === "string" ? { openId: bot.open_id } : {}),
      };
    },

    async replyText(params, signal) {
      const result = await withToken(
        async (auth) =>
          await callFeishu<FeishuMessagePayload>(
            options.config,
            `/open-apis/im/v1/messages/${encodeURIComponent(params.messageId)}/reply`,
            {
              auth,
              // 飞书把文本再包一层 JSON 字符串，这是最容易写错的一处。
              body: { content: JSON.stringify({ text: params.text }), msg_type: "text" },
              method: "POST",
              request: options.request,
              ...(signal ? { signal } : {}),
            },
          ),
        signal,
      );
      return toSendOutcome(result);
    },

    async sendText(params, signal) {
      const result = await withToken(
        async (auth) =>
          await callFeishu<FeishuMessagePayload>(
            options.config,
            "/open-apis/im/v1/messages?receive_id_type=chat_id",
            {
              auth,
              body: {
                content: JSON.stringify({ text: params.text }),
                msg_type: "text",
                receive_id: params.chatId,
              },
              method: "POST",
              request: options.request,
              ...(signal ? { signal } : {}),
            },
          ),
        signal,
      );
      return toSendOutcome(result);
    },

    async sendInteractive(params, signal) {
      const result = await withToken(
        async (auth) =>
          await callFeishu<FeishuMessagePayload>(
            options.config,
            "/open-apis/im/v1/messages?receive_id_type=chat_id",
            {
              auth,
              // 卡片同样是 JSON 字符串包裹：`content` 必须字符串化，与 text 同一个坑。
              body: {
                content: JSON.stringify(params.card),
                msg_type: "interactive",
                receive_id: params.chatId,
              },
              method: "POST",
              request: options.request,
              ...(signal ? { signal } : {}),
            },
          ),
        signal,
      );
      return toSendOutcome(result);
    },
  };
}
