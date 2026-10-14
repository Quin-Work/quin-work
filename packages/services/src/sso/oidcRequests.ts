/**
 * OIDC 的请求构造与响应解析（PRD-Luan-Work.md FR-9.8）。
 *
 * 这一层**不发请求**：拼授权 URL、拼令牌交换的表单体、解析令牌响应，全是纯函数。
 * 网络那一步（发现文档获取与缓存、令牌交换、路由）在后续切片里，这样这些"字段写错了
 * 却要等 IdP 报错才知道"的部分可以离线测。
 */

export interface BuildAuthorizeUrlInput {
  readonly authorizationEndpoint: string;
  readonly clientId: string;
  readonly codeChallenge: string;
  readonly nonce: string;
  readonly redirectUri: string;
  readonly scope: readonly string[];
  readonly state: string;
}

/**
 * 拼授权请求 URL。
 *
 * `response_type=code` 与 `code_challenge_method=S256` 是**写死**的：这个客户端只做
 * 授权码 + PKCE，不提供隐式流程或 `plain` 的开关——少一个开关就少一种配错的方式。
 */
export function buildAuthorizeUrl(input: BuildAuthorizeUrlInput): string {
  const url = new URL(input.authorizationEndpoint);
  if (url.hash !== "") {
    throw new Error(`授权端点不能带片段标识：${input.authorizationEndpoint}`);
  }
  const parameters = url.searchParams;
  parameters.set("response_type", "code");
  parameters.set("client_id", input.clientId);
  parameters.set("redirect_uri", input.redirectUri);
  parameters.set("scope", input.scope.join(" "));
  parameters.set("state", input.state);
  parameters.set("nonce", input.nonce);
  parameters.set("code_challenge", input.codeChallenge);
  parameters.set("code_challenge_method", "S256");
  return url.toString();
}

export interface TokenExchangeInput {
  readonly clientId: string;
  readonly clientSecret?: string | undefined;
  readonly code: string;
  readonly codeVerifier: string;
  readonly redirectUri: string;
}

/**
 * 令牌交换的表单体。
 *
 * `redirect_uri` 必须与授权请求里的**逐字相同**（RFC 6749 §4.1.3），所以这里要求调用方
 * 传同一个值，而不是"由端点自己推导"——反代后面推导出来的地址与授权时用的经常不一致，
 * 症状是 IdP 回 `invalid_grant`，看起来像授权码过期。
 */
export function buildTokenExchangeBody(input: TokenExchangeInput): URLSearchParams {
  return new URLSearchParams({
    client_id: input.clientId,
    code: input.code,
    code_verifier: input.codeVerifier,
    grant_type: "authorization_code",
    redirect_uri: input.redirectUri,
  });
}

/**
 * 客户端认证头。
 *
 * 有密客户端用 `client_secret_basic`（RFC 6749 §2.3.1 推荐的方式，且比把口令放进表单体
 * 更不容易被日志带出去）；`client_id`/`client_secret` 要按 `application/x-www-form-urlencoded`
 * 规则转义后再拼，否则口令里含 `:` 或 `%` 时认证必然失败。
 */
export function buildTokenAuthHeader(clientId: string, clientSecret: string): string {
  const encoded = (value: string) => encodeURIComponent(value).replace(/%20/gu, "+");
  return `Basic ${Buffer.from(`${encoded(clientId)}:${encoded(clientSecret)}`, "utf8").toString("base64")}`;
}

export type TokenResponseParse =
  | { readonly accessToken?: string; readonly idToken: string; readonly ok: true; readonly tokenType?: string }
  | { readonly ok: false; readonly reason: string };

/**
 * 解析令牌端点响应（RFC 6749 §5.1）。
 *
 * `id_token` **必须存在**：缺它意味着 scope 里没有 `openid`（配置问题）或 IdP 行为异常，
 * 而两种情况下继续下去都没有身份可用——所以这里拒绝，而不是"退化成没有身份的会话"。
 * 错误响应（`error`/`error_description`）单独识别：它是 IdP 明确的拒绝，与"响应畸形"不同。
 */
export function parseTokenResponse(raw: unknown): TokenResponseParse {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "令牌响应不是 JSON 对象" };
  }
  const body = raw as Record<string, unknown>;
  if (typeof body["error"] === "string") {
    const description = typeof body["error_description"] === "string" ? `：${body["error_description"]}` : "";
    return { ok: false, reason: `IdP 拒绝了令牌交换（${body["error"]}${description}）` };
  }
  const idToken = body["id_token"];
  if (typeof idToken !== "string" || idToken.trim() === "") {
    return { ok: false, reason: "令牌响应缺少 id_token（scope 是否包含 openid？）" };
  }
  const accessToken = body["access_token"];
  const tokenType = body["token_type"];
  return {
    idToken,
    ok: true,
    ...(typeof accessToken === "string" ? { accessToken } : {}),
    ...(typeof tokenType === "string" ? { tokenType } : {}),
  };
}
