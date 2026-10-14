import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAuthorizeUrl,
  buildDiscoveryUrl,
  buildTokenAuthHeader,
  buildTokenExchangeBody,
  computeCodeChallenge,
  createCodeVerifier,
  createOidcLoginFlowStore,
  isAcceptableCodeVerifier,
  normalizeIssuer,
  parseTokenResponse,
  resolveOidcConfig,
  validateDiscoveryDocument,
} from "@quin/services/sso";

/**
 * OIDC 配置、发现文档、PKCE 与握手状态（PRD-Quin-Work.md FR-9.8）。
 *
 * 这些用例的共同点是**都能离线跑**：不发一个网络请求，就能把"配错了会怎样"覆盖掉。
 * SSO 最贵的故障是"启动成功但没人能登录"，所以这里的每条拒绝路径都要有确定的行为。
 */

const ISSUER = "https://idp.example.com";
const CALLBACK = "https://app.example.com/api/auth/oidc/callback";

test("配置解析：两项都没配 = 未启用；只配一项必须失败（半配置不允许静默跳过）", () => {
  assert.equal(resolveOidcConfig({ env: {} }), undefined);

  assert.throws(
    () => resolveOidcConfig({ env: { QUIN_OIDC_ISSUER: ISSUER } }),
    /QUIN_OIDC_CLIENT_ID/u,
  );
  assert.throws(
    () => resolveOidcConfig({ env: { QUIN_OIDC_CLIENT_ID: "client" } }),
    /QUIN_OIDC_ISSUER/u,
  );
});

test("issuer 校验：公网必须 https；回环允许 http；尾斜杠被规范化", () => {
  assert.throws(
    () => resolveOidcConfig({ env: { QUIN_OIDC_CLIENT_ID: "c", QUIN_OIDC_ISSUER: "http://idp.example.com" } }),
    /https/u,
  );
  // 本地 Keycloak 调试是常见需求，一刀切禁掉只会把人逼去用真的 http 公网地址。
  const local = resolveOidcConfig({
    env: { QUIN_OIDC_CLIENT_ID: "c", QUIN_OIDC_ISSUER: "http://127.0.0.1:8080/realms/quin/" },
  });
  assert.equal(local?.issuer, "http://127.0.0.1:8080/realms/quin");
  assert.equal(normalizeIssuer("https://idp.example.com///"), "https://idp.example.com");

  // 带用户名/口令的地址几乎必然是抄错了，也可能是钓鱼伪装。
  assert.throws(
    () => resolveOidcConfig({ env: { QUIN_OIDC_CLIENT_ID: "c", QUIN_OIDC_ISSUER: "https://u:p@idp.example.com" } }),
    /用户名/u,
  );
});

test("scope 必须包含 openid（少了它拿不到 id_token）；默认值含 email", () => {
  assert.throws(
    () =>
      resolveOidcConfig({ env: { QUIN_OIDC_CLIENT_ID: "c", QUIN_OIDC_ISSUER: ISSUER, QUIN_OIDC_SCOPES: "profile email" } }),
    /openid/u,
  );
  const config = resolveOidcConfig({ env: { QUIN_OIDC_CLIENT_ID: "c", QUIN_OIDC_ISSUER: ISSUER } });
  assert.deepEqual(config?.scopes, ["openid", "email", "profile"]);
  const custom = resolveOidcConfig({
    env: { QUIN_OIDC_CLIENT_ID: "c", QUIN_OIDC_ISSUER: ISSUER, QUIN_OIDC_SCOPES: "openid  groups" },
  });
  assert.deepEqual(custom?.scopes, ["openid", "groups"]);
});

test("发现文档地址按 OIDC Discovery 的规则拼（issuer 路径在前，Entra/Keycloak 都是这样）", () => {
  assert.equal(buildDiscoveryUrl("https://idp.example.com"), "https://idp.example.com/.well-known/openid-configuration");
  assert.equal(
    buildDiscoveryUrl("https://login.microsoftonline.com/tenant-id/v2.0/"),
    "https://login.microsoftonline.com/tenant-id/v2.0/.well-known/openid-configuration",
  );
});

function discovery(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    authorization_endpoint: `${ISSUER}/authorize`,
    code_challenge_methods_supported: ["S256"],
    issuer: ISSUER,
    jwks_uri: "https://keys.example.net/jwks",
    response_types_supported: ["code"],
    token_endpoint: `${ISSUER}/token`,
    ...overrides,
  };
}

test("发现文档：issuer 必须逐字匹配（这是整条信任链的锚点）", () => {
  const mismatch = validateDiscoveryDocument(discovery({ issuer: "https://evil.example.com" }), ISSUER);
  assert.equal(mismatch.ok, false);
  if (!mismatch.ok) assert.match(mismatch.reason, /issuer/u);

  // 尾斜杠差异不算不一致：同一个 issuer 的两种写法都会被规范化。
  assert.equal(validateDiscoveryDocument(discovery({ issuer: `${ISSUER}/` }), ISSUER).ok, true);
});

test("发现文档：端点必须是 https 绝对地址，但不要求同源（Google 的 jwks 就在别的域上）", () => {
  assert.equal(validateDiscoveryDocument(discovery(), ISSUER).ok, true, "jwks 异源应被接受");

  for (const field of ["authorization_endpoint", "token_endpoint", "jwks_uri"]) {
    const result = validateDiscoveryDocument(discovery({ [field]: "http://idp.example.com/x" }), ISSUER);
    assert.equal(result.ok, false, `${field} 用 http 必须被拒`);
    const missing = validateDiscoveryDocument(
      Object.fromEntries(Object.entries(discovery()).filter(([key]) => key !== field)),
      ISSUER,
    );
    assert.equal(missing.ok, false, `${field} 缺失必须被拒`);
  }
});

test("发现文档：不支持 code 或 PKCE S256 的 IdP 当场拒绝，而不是等用户点登录才失败", () => {
  const noCode = validateDiscoveryDocument(discovery({ response_types_supported: ["id_token"] }), ISSUER);
  assert.equal(noCode.ok, false);
  const noS256 = validateDiscoveryDocument(discovery({ code_challenge_methods_supported: ["plain"] }), ISSUER);
  assert.equal(noS256.ok, false);
  if (!noS256.ok) assert.match(noS256.reason, /S256/u);
});

test("PKCE：RFC 7636 的官方向量必须对得上；verifier 长度与字符集合法", () => {
  // RFC 7636 附录 B 的示例值。
  assert.equal(
    computeCodeChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
    "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
  );

  const verifier = createCodeVerifier();
  assert.equal(verifier.length, 43);
  assert.equal(isAcceptableCodeVerifier(verifier), true);
  assert.equal(isAcceptableCodeVerifier("too-short"), false);
  assert.equal(isAcceptableCodeVerifier(`${verifier}*`), false, "非 unreserved 字符必须被拒");
  assert.notEqual(createCodeVerifier(), createCodeVerifier());
});

test("握手状态：一次性、过期即失效、有上限（/start 是匿名端点，不能被喂爆）", () => {
  let now = 1_000;
  const store = createOidcLoginFlowStore({ maxPending: 3, now: () => now, ttlMs: 600_000 });

  const first = store.begin({ redirectUri: CALLBACK });
  assert.equal(first.codeVerifier.length, 43);
  assert.notEqual(first.state, first.nonce);
  // 回调地址必须随流程存下来：换令牌时要求与授权时逐字相同（否则 IdP 回 invalid_grant）。
  assert.equal(store.consume(first.state)?.redirectUri, CALLBACK);
  // 用过即删：同一个 state 再来一次就是重放。
  assert.equal(store.consume(first.state), undefined);

  const expiring = store.begin({ redirectUri: CALLBACK });
  now += 600_000;
  assert.equal(store.consume(expiring.state), undefined);

  now += 1_000;
  const a = store.begin({ redirectUri: CALLBACK });
  const b = store.begin({ redirectUri: CALLBACK });
  const c = store.begin({ redirectUri: CALLBACK });
  const d = store.begin({ redirectUri: CALLBACK });
  assert.equal(store.pending(), 3, "超过上限后淘汰最早的");
  assert.equal(store.consume(a.state), undefined, "被淘汰的那个 state 必须失效");
  assert.equal(store.consume(b.state)?.state, b.state);
  assert.equal(store.consume(d.state)?.state, d.state);
  assert.equal(store.consume(c.state)?.state, c.state);
});

test("授权 URL：只做授权码 + S256，必需参数一个不少，已有查询参数保留", () => {
  const url = new URL(
    buildAuthorizeUrl({
      authorizationEndpoint: "https://idp.example.com/authorize?audience=quin",
      clientId: "client-1",
      codeChallenge: "challenge-1",
      nonce: "nonce-1",
      redirectUri: "https://app.example.com/api/auth/oidc/callback",
      scope: ["openid", "email"],
      state: "state-1",
    }),
  );
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("client_id"), "client-1");
  assert.equal(url.searchParams.get("scope"), "openid email");
  assert.equal(url.searchParams.get("state"), "state-1");
  assert.equal(url.searchParams.get("nonce"), "nonce-1");
  assert.equal(url.searchParams.get("code_challenge"), "challenge-1");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("redirect_uri"), "https://app.example.com/api/auth/oidc/callback");
  assert.equal(url.searchParams.get("audience"), "quin");

  assert.throws(() => buildAuthorizeUrl({
    authorizationEndpoint: "https://idp.example.com/authorize#frag",
    clientId: "c",
    codeChallenge: "x",
    nonce: "n",
    redirectUri: "https://app/cb",
    scope: ["openid"],
    state: "s",
  }), /片段/u);
});

test("令牌交换：redirect_uri 与授权时逐字相同；有密客户端走 Basic 头", () => {
  const body = buildTokenExchangeBody({
    clientId: "client-1",
    code: "code-1",
    codeVerifier: "verifier-1",
    redirectUri: "https://app.example.com/api/auth/oidc/callback",
  });
  assert.equal(body.get("grant_type"), "authorization_code");
  assert.equal(body.get("code"), "code-1");
  assert.equal(body.get("code_verifier"), "verifier-1");
  assert.equal(body.get("redirect_uri"), "https://app.example.com/api/auth/oidc/callback");
  // 口令走 Basic 头而不是表单体：表单体更容易被中间件与日志带出去。
  assert.equal(body.get("client_secret"), null);

  const header = buildTokenAuthHeader("client id", "se:cret %");
  const decoded = Buffer.from((header.split(" ")[1] as string), "base64").toString("utf8");
  assert.equal(header.startsWith("Basic "), true);
  // 按 application/x-www-form-urlencoded 规则转义后再拼（RFC 6749 §2.3.1）。
  assert.equal(decoded, "client+id:se%3Acret+%25");
});

test("令牌响应解析：必须是对象、必须有 id_token；IdP 的显式错误单独识别", () => {
  const ok = parseTokenResponse({ access_token: "at", id_token: "it", token_type: "Bearer" });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.idToken, "it");
    assert.equal(ok.accessToken, "at");
  }

  assert.equal(parseTokenResponse(null).ok, false);
  assert.equal(parseTokenResponse([]).ok, false);
  const missing = parseTokenResponse({ access_token: "at" });
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.match(missing.reason, /openid/u);

  const refused = parseTokenResponse({ error: "invalid_grant", error_description: "code expired" });
  assert.equal(refused.ok, false);
  if (!refused.ok) {
    assert.match(refused.reason, /invalid_grant/u);
    assert.match(refused.reason, /code expired/u);
  }
});
