/**
 * OIDC 配置解析（PRD-Luan-Work.md FR-9.8 的第一刀）。
 *
 * 这一层只做「把环境变量变成**已验证**的配置对象」，不做任何网络请求——发现文档的获取与
 * 缓存、令牌交换、路由都在后续切片里。这样切分的原因很实际：SSO 出错时最难查的不是
 * "IdP 回了个错"，而是"我们压根连错了地方"，而后者全都能在这里的校验里当场暴露。
 *
 * 三条硬口径：
 *   1. **半配置必须失败**。只给了 issuer 没给 client_id（或反过来）时抛错，而不是"当作没配置"：
 *      后者表现是启动成功、SSO 入口消失，运维会以为是前端问题。
 *   2. **issuer 必须是 https 绝对地址**（唯一例外：回环地址上的 http，本地 Keycloak 用）。
 *      issuer 是整条信任链的锚点——它决定发现文档从哪来，也决定 `iss` 必须等于什么。
 *   3. **scope 必须包含 `openid`**。少了它 IdP 不会回 id_token，而错误会以"token 响应缺字段"
 *      的形式出现在很远的地方。
 */

export const OIDC_ISSUER_ENV = "LUAN_OIDC_ISSUER";
export const OIDC_CLIENT_ID_ENV = "LUAN_OIDC_CLIENT_ID";
export const OIDC_CLIENT_SECRET_ENV = "LUAN_OIDC_CLIENT_SECRET";
export const OIDC_SCOPES_ENV = "LUAN_OIDC_SCOPES";
/** 显式指定回调地址；缺省由请求的 origin 推导（反向代理部署下必须显式给）。 */
export const OIDC_REDIRECT_URL_ENV = "LUAN_OIDC_REDIRECT_URL";
/**
 * 首次 SSO 登录时是否自动开户（默认**开启**）。
 *
 * 默认开着是因为这正是 SSO 的用处：一个两百人的目录不该要求管理员先手建两百个账号。
 * 它的门由 `planSsoAccount` 把守——邮箱必须可用且未被标记未验证、角色固定 `member`、
 * 口令是随机不可用值。设 `false` 则退化成 fail-closed：「IdP 里有的人」也得先在实例里存在，
 * 适合"目录比实例大得多，只放行少数人"的部署。
 */
export const OIDC_AUTO_PROVISION_ENV = "LUAN_OIDC_AUTO_PROVISION";

/** 默认 scope：`openid` 必需，`email` 用来匹配本地账号（见下一张切片的账号映射）。 */
export const OIDC_DEFAULT_SCOPES: readonly string[] = ["openid", "email", "profile"];

/** 回调路径（`authRoutes` 与 UI 都要用它拼地址，所以放常量而不是各写一遍）。 */
export const OIDC_CALLBACK_PATH = "/api/auth/oidc/callback";
export const OIDC_START_PATH = "/api/auth/oidc/start";

export interface OidcConfig {
  /** 规范化后的 issuer（去尾斜杠），`iss` 必须逐字等于它。 */
  readonly issuer: string;
  /** 首次登录是否自动开户（见 `OIDC_AUTO_PROVISION_ENV`）。 */
  readonly autoProvision: boolean;
  readonly clientId: string;
  /** 有密客户端才需要；纯 PKCE 的公共客户端留空。 */
  readonly clientSecret?: string | undefined;
  readonly redirectUrl?: string | undefined;
  readonly scopes: readonly string[];
}

export type UrlCheck = { readonly ok: true; readonly url: URL } | { readonly ok: false; readonly reason: string };

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return normalized === "127.0.0.1" || normalized === "::1" || normalized === "[::1]" || normalized === "localhost";
}

/**
 * 校验一个 IdP 端点地址。
 *
 * 允许 http **仅限回环**：本地起一个 Keycloak 调试 SSO 是常见需求，而把它一刀切禁掉的结果
 * 是有人把 issuer 写成 http 公网地址来绕开限制——那才是真正的风险。公网地址必须是 https，
 * 且不允许带用户信息段（`https://user:pass@idp/...` 是钓鱼页面常见的伪装写法，出现在配置里
 * 几乎必然是抄错了）。
 */
export function checkIdpUrl(raw: string, label: string): UrlCheck {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: `${label} 不是合法 URL：${raw}` };
  }
  if (url.username !== "" || url.password !== "") {
    return { ok: false, reason: `${label} 不能带用户名/口令：${raw}` };
  }
  const secure = url.protocol === "https:";
  const loopbackHttp = url.protocol === "http:" && isLoopbackHostname(url.hostname);
  if (!secure && !loopbackHttp) {
    return { ok: false, reason: `${label} 必须是 https（仅回环地址允许 http）：${raw}` };
  }
  return { ok: true, url };
}

/** 规范化 issuer：去空白与尾斜杠（`https://idp/` 与 `https://idp` 是同一个 issuer，但字符串比较不会这么认为）。 */
export function normalizeIssuer(raw: string): string {
  return raw.trim().replace(/\/+$/u, "");
}

/**
 * 发现文档地址。
 *
 * 用 **OIDC Discovery 1.0 §4** 的规则（`{issuer}/.well-known/openid-configuration`），
 * 而不是 RFC 8414 把 well-known 插在路径**前**的写法：Entra ID（`.../{tenant}/v2.0`）、
 * Okta、Keycloak 都按 OIDC 那条规则提供服务，按 RFC 8414 拼会 404。
 */
export function buildDiscoveryUrl(issuer: string): string {
  return `${normalizeIssuer(issuer)}/.well-known/openid-configuration`;
}

export interface ResolveOidcConfigOptions {
  env?: NodeJS.ProcessEnv;
}

/**
 * 从环境变量解析 OIDC 配置。两项都没配 → `undefined`（SSO 未启用）；只配一项 → 抛错。
 */
export function resolveOidcConfig(options: ResolveOidcConfigOptions = {}): OidcConfig | undefined {
  const env = options.env ?? process.env;
  const rawIssuer = env[OIDC_ISSUER_ENV]?.trim();
  const rawClientId = env[OIDC_CLIENT_ID_ENV]?.trim();

  if (!rawIssuer && !rawClientId) return undefined;
  if (!rawIssuer || !rawClientId) {
    const missing = rawIssuer ? OIDC_CLIENT_ID_ENV : OIDC_ISSUER_ENV;
    throw new Error(
      `OIDC 配置不完整：${OIDC_ISSUER_ENV} 与 ${OIDC_CLIENT_ID_ENV} 必须同时提供（缺少 ${missing}）。` +
        "只配置一项时 SSO 不会生效，静默跳过会让问题看起来在前端。",
    );
  }

  const issuer = normalizeIssuer(rawIssuer);
  const issuerCheck = checkIdpUrl(issuer, OIDC_ISSUER_ENV);
  if (!issuerCheck.ok) throw new Error(issuerCheck.reason);

  const scopes = (env[OIDC_SCOPES_ENV]?.trim() || OIDC_DEFAULT_SCOPES.join(" "))
    .split(/\s+/u)
    .filter((scope) => scope !== "");
  if (!scopes.includes("openid")) {
    throw new Error(`${OIDC_SCOPES_ENV} 必须包含 openid：缺少它 IdP 不会返回 id_token。`);
  }

  const rawRedirect = env[OIDC_REDIRECT_URL_ENV]?.trim();
  if (rawRedirect) {
    const redirectCheck = checkIdpUrl(rawRedirect, OIDC_REDIRECT_URL_ENV);
    if (!redirectCheck.ok) throw new Error(redirectCheck.reason);
  }

  const clientSecret = env[OIDC_CLIENT_SECRET_ENV]?.trim();
  const rawAutoProvision = env[OIDC_AUTO_PROVISION_ENV]?.trim().toLowerCase();
  if (rawAutoProvision !== undefined && rawAutoProvision !== "" && rawAutoProvision !== "true" && rawAutoProvision !== "false") {
    // 只认这两个字面量：`1` / `yes` / `on` 这类写法说明配置者以为有别的语义，
    // 而"自动开户"是个安全开关，猜错方向的代价不对称。
    throw new Error(`${OIDC_AUTO_PROVISION_ENV} 只接受 true 或 false（收到：${rawAutoProvision}）`);
  }
  return {
    autoProvision: rawAutoProvision !== "false",
    issuer,
    clientId: rawClientId,
    scopes,
    ...(clientSecret ? { clientSecret } : {}),
    ...(rawRedirect ? { redirectUrl: rawRedirect } : {}),
  };
}

/** 发现文档里必须有的字段（`jwks_uri` 与我们自己的 JWS 校验直接相关）。 */
export interface OidcDiscoveryDocument {
  readonly issuer: string;
  readonly authorization_endpoint: string;
  readonly token_endpoint: string;
  readonly jwks_uri: string;
  readonly response_types_supported?: readonly string[];
  readonly code_challenge_methods_supported?: readonly string[];
  readonly [key: string]: unknown;
}

export type DiscoveryCheck =
  | { readonly discovery: OidcDiscoveryDocument; readonly ok: true }
  | { readonly ok: false; readonly reason: string };

function readEndpoint(document: Record<string, unknown>, field: string, label: string): UrlCheck | { ok: false; reason: string } {
  const value = document[field];
  if (typeof value !== "string" || value.trim() === "") {
    return { ok: false, reason: `发现文档缺少 ${field}` };
  }
  return checkIdpUrl(value, label);
}

/**
 * 校验发现文档。
 *
 * 关键的一条是 **`issuer` 必须逐字等于我们配置的 issuer**（OIDC Discovery 1.0 §4.3）：
 * 这是防止"发现文档被换掉"的唯一锚点——若 IdP 返回了另一个 issuer，我们就该拒绝整份文档，
 * 而不是拿它的端点去发令牌请求。
 *
 * 端点只要求"https 绝对地址"，**不要求同源**：Google 的 `jwks_uri` 就在
 * `www.googleapis.com` 上，而 issuer 是 `accounts.google.com`，强制同源会把合法部署挡在门外。
 * 信任来自"文档是经 TLS 从 issuer 处取得的"，而不是同源。
 */
export function validateDiscoveryDocument(raw: unknown, expectedIssuer: string): DiscoveryCheck {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "发现文档不是 JSON 对象" };
  }
  const document = raw as Record<string, unknown>;

  const issuer = document["issuer"];
  if (typeof issuer !== "string" || normalizeIssuer(issuer) !== normalizeIssuer(expectedIssuer)) {
    return {
      ok: false,
      reason: `发现文档的 issuer 与配置不一致（文档：${String(issuer)}，配置：${expectedIssuer}）`,
    };
  }

  for (const [field, label] of [
    ["authorization_endpoint", "authorization_endpoint"],
    ["token_endpoint", "token_endpoint"],
    ["jwks_uri", "jwks_uri"],
  ] as const) {
    const check = readEndpoint(document, field, label);
    if (!check.ok) return { ok: false, reason: check.reason };
  }

  const responseTypes = document["response_types_supported"];
  if (Array.isArray(responseTypes) && !responseTypes.includes("code")) {
    // 只支持授权码 + PKCE。IdP 明确不支持 code 时必须当场说清楚，而不是等到用户点了登录才失败。
    return { ok: false, reason: "IdP 未声明支持 authorization code 流程（response_types_supported 不含 code）" };
  }

  const challengeMethods = document["code_challenge_methods_supported"];
  if (Array.isArray(challengeMethods) && !challengeMethods.includes("S256")) {
    // 只接受 S256：`plain` 等于把 verifier 明文放在授权请求里，PKCE 的意义就没了。
    return { ok: false, reason: "IdP 未声明支持 PKCE 的 S256 方式（code_challenge_methods_supported）" };
  }

  return { discovery: document as unknown as OidcDiscoveryDocument, ok: true };
}
