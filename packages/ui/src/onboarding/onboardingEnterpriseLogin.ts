export interface EnterpriseAccountUser {
  readonly displayName: string;
  readonly role: string;
  readonly userId: string;
  readonly username: string;
}

export type EnterpriseBaseUrlResult =
  | { readonly ok: true; readonly baseUrl: string }
  | { readonly ok: false; readonly reason: "invalid_url" };

export type EnterprisePasswordLoginResult =
  | {
      readonly ok: true;
      readonly baseUrl: string;
      readonly token: string;
      readonly user: EnterpriseAccountUser;
    }
  | {
      readonly ok: false;
      readonly kind: "invalid_url" | "invalid_credentials" | "rate_limited" | "unreachable";
      readonly retryAfterSeconds?: number;
    };

export interface EnterpriseLoginFetchResponse {
  readonly headers?: { get(name: string): string | null } | undefined;
  json(): Promise<unknown>;
  readonly status: number;
}

export interface EnterpriseLoginFetch {
  (url: string, init?: { body?: string; headers?: Record<string, string>; method?: string }):
    Promise<EnterpriseLoginFetchResponse>;
}

/**
 * 企业地址既允许输入完整 URL，也允许输入域名。
 * 对 localhost / 回环地址默认 http，其他地址默认 https。
 */
export function normalizeEnterpriseBaseUrl(raw: string): EnterpriseBaseUrlResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: "invalid_url" };
  let candidate = trimmed;
  if (!/^[a-z][a-z\d+.-]*:\/\//iu.test(candidate)) {
    const local = /^(localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?(?:\/|$)/iu.test(candidate);
    candidate = `${local ? "http" : "https"}://${candidate}`;
  }
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, reason: "invalid_url" };
    }
    if (!parsed.hostname) return { ok: false, reason: "invalid_url" };
    parsed.hash = "";
    parsed.search = "";
    return { ok: true, baseUrl: parsed.toString().replace(/\/+$/u, "") };
  } catch {
    return { ok: false, reason: "invalid_url" };
  }
}

function readUser(value: unknown): EnterpriseAccountUser | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const userId = typeof record.userId === "string" ? record.userId.trim() : "";
  const username = typeof record.username === "string" ? record.username.trim() : "";
  if (!userId || !username) return undefined;
  return {
    displayName:
      typeof record.displayName === "string" && record.displayName.trim()
        ? record.displayName.trim()
        : username,
    role: typeof record.role === "string" ? record.role : "member",
    userId,
    username,
  };
}

export async function submitEnterprisePasswordLogin(
  input: {
    readonly baseUrl: string;
    readonly fetch: EnterpriseLoginFetch;
    readonly password: string;
    readonly usernameOrEmail: string;
  },
): Promise<EnterprisePasswordLoginResult> {
  const normalized = normalizeEnterpriseBaseUrl(input.baseUrl);
  if (!normalized.ok) return { ok: false, kind: "invalid_url" };

  let response: EnterpriseLoginFetchResponse;
  try {
    response = await input.fetch(`${normalized.baseUrl}/api/auth/login`, {
      body: JSON.stringify({
        password: input.password,
        usernameOrEmail: input.usernameOrEmail.trim(),
      }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
  } catch {
    return { ok: false, kind: "unreachable" };
  }

  if (response.status === 401 || response.status === 400) {
    return { ok: false, kind: "invalid_credentials" };
  }
  if (response.status === 429) {
    const rawRetryAfter = response.headers?.get("retry-after") ?? null;
    const retryAfterSeconds = rawRetryAfter ? Number.parseInt(rawRetryAfter, 10) : Number.NaN;
    return {
      ok: false,
      kind: "rate_limited",
      ...(Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0 ? { retryAfterSeconds } : {}),
    };
  }
  if (response.status !== 200) return { ok: false, kind: "unreachable" };

  const body: unknown = await response.json().catch(() => undefined);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, kind: "unreachable" };
  }
  const record = body as Record<string, unknown>;
  const token = typeof record.token === "string" ? record.token.trim() : "";
  const user = readUser(record.user);
  if (!token || !user) return { ok: false, kind: "unreachable" };
  return { ok: true, baseUrl: normalized.baseUrl, token, user };
}
