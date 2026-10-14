/**
 * 桌面端连接自托管实例：发起登录与交接码交换（PRD-Quin-Work.md FR-4.15）。
 *
 * 与 `selfHostedEntitlement`（只读额度面）分开的理由：这里会**写**一份凭据（会话令牌）到设置里，
 * 而额度面只读。两者共用同一个 `baseUrl`，但失败语义完全不同——读不到额度只是少一块信息，
 * 拿错令牌却是身份问题。所以判定与副作用都放在这一层，注入 HTTP 端口便于离线测试。
 *
 * 三条不变量：
 *   1. **绝不抛**：调用点在渲染流程里，抛出会把一次"用户点了取消"变成界面崩溃；
 *   2. **码只交一次**：交换失败不回退重试（码是一次性的，重试只会得到"已失效"）；
 *   3. **只认自己的回调**：`quin://oauth/callback` 这个深链接官方登录也在用，
 *      所以必须同时满足"带握手标记 + state 是我们记住的那个"，才认领。
 */

/** 官方 provider 与自托管登录共用一个深链接路径，标记是唯一的区分依据（见 ssoRoutes 的回调）。 */
export const SELF_HOSTED_HANDOFF_FLOW = "self-hosted";

export const SELF_HOSTED_DESKTOP_PATHS = {
  start: "/api/auth/oidc/start",
  token: "/api/auth/desktop/token",
} as const;

export interface SelfHostedAccountFetch {
  (
    url: string,
    init?: {
      readonly body?: string;
      readonly headers?: Record<string, string>;
      readonly method?: string;
    },
  ): Promise<{ json: () => Promise<unknown>; readonly status: number }>;
}

export interface SelfHostedAccountUser {
  readonly displayName: string;
  readonly role: string;
  readonly userId: string;
  readonly username: string;
}

export type SelfHostedCodeExchange =
  | {
      readonly ok: true;
      readonly expiresAt: number;
      readonly token: string;
      readonly user: SelfHostedAccountUser;
    }
  /** `error` 是要显示给用户的一句话，不包含实例地址或令牌。 */
  | { readonly ok: false; readonly error: string };

export interface SelfHostedHandoff {
  readonly code: string;
  readonly state: string;
}

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/u, "");
}

/** 桌面端授权入口：`client=desktop` 让服务端走"交接口"而不是给浏览器种 cookie。 */
export function buildSelfHostedDesktopStartUrl(input: {
  readonly baseUrl: string;
  readonly state: string;
}): string {
  const base = trimTrailingSlash(input.baseUrl.trim());
  const query = new URLSearchParams({ client: "desktop", state: input.state });
  return `${base}${SELF_HOSTED_DESKTOP_PATHS.start}?${query.toString()}`;
}

/**
 * 这次深链接是不是"我们等的那次登录"。
 *
 * 四个条件缺一不可：协议与路径对得上、带握手标记、有码、state 与本次发起的一致。
 * 尤其最后一条——没有它，一个来自其它实例/其它窗口的回调会被当成成功登录。
 */
export function resolveSelfHostedHandoff(
  url: string,
  expectedState: string,
): SelfHostedHandoff | undefined {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  if (
    parsed.protocol !== "quin:" ||
    parsed.hostname !== "oauth" ||
    parsed.pathname !== "/callback"
  ) {
    return undefined;
  }
  if (parsed.searchParams.get("flow") !== SELF_HOSTED_HANDOFF_FLOW) return undefined;

  const code = parsed.searchParams.get("code")?.trim();
  const state = parsed.searchParams.get("state")?.trim();
  if (!code || !state || state !== expectedState) return undefined;
  return { code, state };
}

function readUser(value: unknown): SelfHostedAccountUser | undefined {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const { displayName, role, userId, username } = record;
  if (typeof userId !== "string" || typeof username !== "string") return undefined;
  return {
    displayName: typeof displayName === "string" && displayName.trim() ? displayName : username,
    role: typeof role === "string" ? role : "member",
    userId,
    username,
  };
}

/** 拿码换令牌。失败一律以 `{ok:false}` 返回，**不抛**、也不把实例地址写进错误文案。 */
export async function exchangeSelfHostedCode(input: {
  readonly baseUrl: string;
  readonly code: string;
  readonly fetch: SelfHostedAccountFetch;
}): Promise<SelfHostedCodeExchange> {
  const base = trimTrailingSlash(input.baseUrl.trim());
  let response: Awaited<ReturnType<SelfHostedAccountFetch>>;
  try {
    response = await input.fetch(`${base}${SELF_HOSTED_DESKTOP_PATHS.token}`, {
      body: JSON.stringify({ code: input.code }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }

  if (response.status === 400) {
    // 码过期/已用过/不是这个实例发的：三种都只能重来一次，不区分对用户更有意义。
    return { ok: false, error: "登录码已失效，请重新发起登录" };
  }
  if (response.status !== 200) {
    return { ok: false, error: `实例返回 ${response.status}` };
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "实例返回了无法识别的响应" };
  }
  const record = body as Record<string, unknown>;
  const token = typeof record["token"] === "string" ? record["token"].trim() : "";
  const expiresAt = typeof record["expiresAt"] === "number" ? record["expiresAt"] : undefined;
  const user = readUser(record["user"]);
  if (!token || expiresAt === undefined || !user) {
    return { ok: false, error: "实例返回的凭据不完整" };
  }
  return { expiresAt, ok: true, token, user };
}
