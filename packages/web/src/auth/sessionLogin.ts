/**
 * 自托管部署的「这个浏览器要不要先登录」判定与登录提交（PRD-Luan-Work.md FR-4.2 / FR-9.8）。
 *
 * 这一层是纯逻辑（HTTP 端口注入），因为它的失败方式很隐蔽：
 * 判成"不需要登录"会让后续所有请求 401（用户看到的是"功能全都坏了"），
 * 判成"需要登录"则会把不要求凭据的本机部署挡在一张登录页后面。
 *
 * 探测顺序是**先问 server-info 再问 session**，这一点不能颠倒：
 * `/api/auth/session` 在"不要求凭据的部署"上同样回 401（本来就没有会话），
 * 先问它会把每个本机部署都误判成需要登录。
 */

/** 依赖注入的 HTTP 端口：只要 `status` 与 `json()`，测试可以完全离线。 */
export interface SessionLoginFetch {
  (
    url: string,
    init?: {
      readonly body?: string;
      readonly headers?: Record<string, string>;
      readonly method?: string;
    },
  ): Promise<{
    readonly headers?: { get: (name: string) => string | null };
    json: () => Promise<unknown>;
    readonly status: number;
  }>;
}

export type SessionLoginProbe =
  /** 部署不要求凭据（本机回环默认如此）：直接进应用。 */
  | { readonly kind: "open" }
  /** 已持有有效账号会话。 */
  | { readonly kind: "authenticated" }
  | { readonly kind: "needs_login" }
  /** 连 server-info 都拿不到：交给上层的错误页去解释，不要在这里假装能登录。 */
  | { readonly kind: "unreachable"; readonly reason: string };

export type PasswordLoginResult =
  | { readonly kind: "ok" }
  | { readonly kind: "invalid" }
  | { readonly kind: "rate_limited"; readonly retryAfterSeconds: number }
  | { readonly kind: "unreachable"; readonly reason: string };

export interface SessionLoginClient {
  readonly baseUrl: string;
  readonly fetch: SessionLoginFetch;
}

export const SESSION_LOGIN_PATHS = {
  login: "/api/auth/login",
  logout: "/api/auth/logout",
  oidcStart: "/api/auth/oidc/start",
  oidcStatus: "/api/auth/oidc/status",
  serverInfo: "/api/server-info",
  session: "/api/auth/session",
} as const;

/**
 * 浏览器可用的 HTTP 端口。
 *
 * **必须带 `credentials: "same-origin"`**：会话是 HttpOnly cookie，缺了它 `/api/auth/session`
 * 永远 401 —— 表现是"登录成功后又立刻回到登录页"，而请求本身看起来完全正常。
 */
export function createBrowserSessionLoginFetch(): SessionLoginFetch {
  return async (url, init) => {
    const response = await fetch(url, {
      ...(init?.body === undefined ? {} : { body: init.body }),
      credentials: "same-origin",
      headers: { "content-type": "application/json", ...init?.headers },
      ...(init?.method === undefined ? {} : { method: init.method }),
    });
    return {
      headers: { get: (name) => response.headers.get(name) },
      json: async () => await response.json(),
      status: response.status,
    };
  };
}

function joinUrl(baseUrl: string, path: string): string {
  const trimmed = baseUrl.replace(/\/+$/u, "");
  return `${trimmed}${path}`;
}

async function readStatus(
  client: SessionLoginClient,
  path: string,
  init?: { body?: string; method?: string },
): Promise<number | { reason: string }> {
  try {
    const response = await client.fetch(joinUrl(client.baseUrl, path), init ?? {});
    return response.status;
  } catch (error) {
    return { reason: error instanceof Error ? error.message : String(error) };
  }
}

export async function probeSessionLogin(client: SessionLoginClient): Promise<SessionLoginProbe> {
  const info = await readStatus(client, SESSION_LOGIN_PATHS.serverInfo);
  if (typeof info !== "number") return { kind: "unreachable", reason: info.reason };
  if (info === 200) return { kind: "open" };
  if (info !== 401) return { kind: "unreachable", reason: `server-info 返回 ${info}` };

  const session = await readStatus(client, SESSION_LOGIN_PATHS.session);
  if (typeof session !== "number") return { kind: "unreachable", reason: session.reason };
  if (session === 200) return { kind: "authenticated" };
  if (session === 401) return { kind: "needs_login" };
  return { kind: "unreachable", reason: `auth/session 返回 ${session}` };
}

export async function submitPasswordLogin(
  client: SessionLoginClient,
  input: { readonly password: string; readonly usernameOrEmail: string },
): Promise<PasswordLoginResult> {
  let response: Awaited<ReturnType<SessionLoginFetch>>;
  try {
    response = await client.fetch(joinUrl(client.baseUrl, SESSION_LOGIN_PATHS.login), {
      body: JSON.stringify({ password: input.password, usernameOrEmail: input.usernameOrEmail }),
      method: "POST",
    });
  } catch (error) {
    return { kind: "unreachable", reason: error instanceof Error ? error.message : String(error) };
  }

  if (response.status === 200) return { kind: "ok" };
  if (response.status === 401 || response.status === 400) return { kind: "invalid" };
  if (response.status === 429) {
    const header = response.headers?.get("retry-after") ?? null;
    const parsed = header === null ? Number.NaN : Number.parseInt(header, 10);
    // 服务端一定会给 Retry-After；拿不到时退化成 60 秒，而不是把"限流"显示成"口令错误"。
    return {
      kind: "rate_limited",
      retryAfterSeconds: Number.isFinite(parsed) && parsed > 0 ? parsed : 60,
    };
  }
  return { kind: "unreachable", reason: `登录返回 ${response.status}` };
}

/** SSO 是否可用。端点未注册（部署没有账号体系）时 404，等价于"没启用"。 */
export async function readSsoStatus(
  client: SessionLoginClient,
): Promise<{ enabled: boolean; issuer?: string }> {
  try {
    const response = await client.fetch(
      joinUrl(client.baseUrl, SESSION_LOGIN_PATHS.oidcStatus),
      {},
    );
    if (response.status !== 200) return { enabled: false };
    const body: unknown = await response.json();
    if (body === null || typeof body !== "object" || Array.isArray(body)) return { enabled: false };
    const record = body as Record<string, unknown>;
    if (record["enabled"] !== true) return { enabled: false };
    return {
      enabled: true,
      ...(typeof record["issuer"] === "string" ? { issuer: record["issuer"] } : {}),
    };
  } catch {
    // SSO 探测失败不该挡住口令登录：降级为"只显示口令表单"。
    return { enabled: false };
  }
}

/**
 * SSO 入口地址。
 *
 * 用整页跳转（不是 fetch）：`/start` 会 302 到 IdP，而**跨域重定向必须由浏览器发起**——
 * 用 fetch 跟过去会被 CORS 挡住，症状是"点了没反应，控制台一条跨域错误"。
 */
export function ssoStartUrl(client: SessionLoginClient): string {
  return joinUrl(client.baseUrl, SESSION_LOGIN_PATHS.oidcStart);
}
