/**
 * SSO / OIDC 的对外入口（PRD-Quin-Work.md FR-9.8）。
 *
 * 单独子路径（`@quin/services/sso`）而不是根入口，理由与 `./scim` 相同：这一层用
 * `node:crypto` 生成随机值并验签，而根入口会被 UI 打进浏览器包。
 *
 * 当前已落地的是**安全内核**（配置校验、PKCE、握手状态、id_token 校验、请求构造）；
 * 发现文档的获取与缓存、`/api/auth/oidc/*` 路由、账号映射还没接——它们要等这一层有测试
 * 兜住之后再往上叠，否则出了问题是"验签错了"还是"端点接错了"分不清。
 */

export {
  OIDC_AUTO_PROVISION_ENV,
  OIDC_CALLBACK_PATH,
  OIDC_CLIENT_ID_ENV,
  OIDC_CLIENT_SECRET_ENV,
  OIDC_DEFAULT_SCOPES,
  OIDC_ISSUER_ENV,
  OIDC_REDIRECT_URL_ENV,
  OIDC_SCOPES_ENV,
  OIDC_START_PATH,
  buildDiscoveryUrl,
  checkIdpUrl,
  normalizeIssuer,
  resolveOidcConfig,
  validateDiscoveryDocument,
} from "./oidcConfig.js";
export type {
  DiscoveryCheck,
  OidcConfig,
  OidcDiscoveryDocument,
  ResolveOidcConfigOptions,
  UrlCheck,
} from "./oidcConfig.js";
export {
  OIDC_ALLOWED_ALGORITHMS,
  OIDC_DEFAULT_CLOCK_TOLERANCE_SECONDS,
  decodeIdTokenStructure,
  verifyIdToken,
} from "./idToken.js";
export type {
  IdTokenClaims,
  IdTokenVerification,
  OidcJwk,
  OidcJwsAlgorithm,
  VerifyIdTokenInput,
} from "./idToken.js";
export { deriveIdentitySuffix, deriveUsernameFromEmail, planSsoAccount } from "./accountMapping.js";
export type { PlanSsoAccountInput, SsoAccountLookup, SsoAccountPlan, SsoIdentity } from "./accountMapping.js";
export {
  OIDC_DISCOVERY_TTL_MS,
  OIDC_JWKS_TTL_MS,
  OIDC_MIN_FORCE_REFRESH_INTERVAL_MS,
  OIDC_STALE_GRACE_MS,
  createOidcMetadataCache,
} from "./discovery.js";
export type {
  OidcDiagnostic,
  OidcFetch,
  OidcFetchResponse,
  OidcJwksResult,
  OidcMetadataCache,
  OidcMetadataCacheOptions,
  OidcMetadataResult,
} from "./discovery.js";
export {
  OIDC_LOGIN_FLOW_MAX_PENDING,
  OIDC_LOGIN_FLOW_TTL_MS,
  createOidcLoginFlowStore,
} from "./loginFlow.js";
export type {
  OidcLoginFlow,
  OidcLoginFlowStore,
  OidcLoginFlowStoreOptions,
} from "./loginFlow.js";
export {
  buildAuthorizeUrl,
  buildTokenAuthHeader,
  buildTokenExchangeBody,
  parseTokenResponse,
} from "./oidcRequests.js";
export type { BuildAuthorizeUrlInput, TokenExchangeInput, TokenResponseParse } from "./oidcRequests.js";
export {
  SAML_NAME_ID_FORMATS,
  buildSamlAuthnRequest,
  buildSamlPostFormFields,
  buildSamlRedirectQuery,
  buildSpMetadata,
  createSamlRequestId,
  escapeXmlText,
} from "./samlRequest.js";
export type { SamlAuthnRequestInput, SamlNameIdFormat, SamlSpMetadataInput } from "./samlRequest.js";
export {
  PKCE_MAX_VERIFIER_LENGTH,
  PKCE_MIN_VERIFIER_LENGTH,
  computeCodeChallenge,
  createCodeVerifier,
  encodeBase64Url,
  isAcceptableCodeVerifier,
} from "./pkce.js";
