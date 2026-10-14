import { createPublicKey, verify as verifySignature } from "node:crypto";

/**
 * Bot Framework 的 JWT 验签（PRD-Luan-Work.md FR-16 的「Teams 完整 JWT 验签」）。
 *
 * 在此之前，Teams 回调**只校验 Authorization 头的形状**（见 callback-server.ts 文件头）：
 * 缺头才 401，任何 `Bearer <随便什么>` 都会被当成合法活动。公网入口一旦转发进来，
 * 任何人都能往这个端点投活动——这是"上线前必做"的那一类缺口。
 *
 * 这里做完整验证，四步一步不少：
 *   1. **算法**必须是 RS256（拒绝 `none` 与任何对称算法——那是把密钥当口令用）；
 *   2. **签名**用 JWKS 里的公钥验（`kid` 命中；未知 `kid` 触发一次重取，处理密钥轮换）；
 *   3. **受众**必须等于机器人自己的 app id（否则别人机器人的 token 可以投给我们）；
 *   4. **签发者**必须是 Bot Framework 或本租户的 STS，且**时间窗**有效。
 *
 * 联网只发生在"取 OpenID 配置与 JWKS"，两者都带 TTL 缓存；网络失败**一律判不通过**
 * （fail-closed）——验签失败比放过一条伪造活动安全得多。
 */

export interface JwtVerifierLogger {
  info?(message: string): void;
  warn?(message: string): void;
}

export interface JwksJsonWebKey {
  alg?: string;
  e?: string;
  kid?: string;
  kty?: string;
  n?: string;
  use?: string;
  x5c?: string[];
}

export interface BotFrameworkJwtVerifierOptions {
  /** 机器人自己的 App ID（= Azure AD 应用 ID），来自 `--app-id`。 */
  appId: string;
  /** 取 JSON 的注入点（测试用它喂本地 JWKS，生产用真实 https）。 */
  fetchJson: (url: string) => Promise<unknown>;
  /** 可注入的时钟，测试用。 */
  now?: () => number;
  /** OpenID 配置地址；自托管/测试可覆盖。 */
  openIdConfigUrl?: string;
  /** JWKS 缓存时长。密钥轮换靠"未知 kid 触发重取"兜底，所以这里可以给得比较长。 */
  jwksTtlMs?: number;
  logger?: JwtVerifierLogger;
  /** 允许的签发者额外名单（多租户部署时用）。 */
  extraIssuers?: readonly string[];
}

/** 验签失败的**封闭词表**——日志与测试都按它断言，不靠错误文本。 */
export const JWT_VERIFY_FAILURE_REASONS = [
  "malformed",
  "unsupported_algorithm",
  "missing_key",
  "bad_signature",
  "bad_audience",
  "bad_issuer",
  "expired",
  "not_yet_valid",
  "keys_unavailable",
] as const;
export type JwtVerifyFailureReason = (typeof JWT_VERIFY_FAILURE_REASONS)[number];

export type JwtVerifyResult = { ok: true; appId: string } | { ok: false; reason: JwtVerifyFailureReason };

export interface BotFrameworkJwtVerifier {
  verify(authorizationHeader: string | undefined): Promise<JwtVerifyResult>;
}

const DEFAULT_OPENID_CONFIG_URL = "https://login.botframework.com/v1/.well-known/openidconfiguration";
const DEFAULT_JWKS_TTL_MS = 24 * 60 * 60 * 1_000;
/** 允许的时钟偏斜：跨机器的 nbf/exp 判定不能要求零偏差。 */
const CLOCK_SKEW_SECONDS = 300;

interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signingInput: string;
  signature: Buffer;
}

function decodeSegment(segment: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(segment, "base64url").toString("utf8"));
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function decodeJwt(token: string): DecodedJwt | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerSegment, payloadSegment, signatureSegment] = parts as [string, string, string];
  const header = decodeSegment(headerSegment);
  const payload = decodeSegment(payloadSegment);
  if (!header || !payload) return null;
  return {
    header,
    payload,
    signature: Buffer.from(signatureSegment, "base64url"),
    signingInput: `${headerSegment}.${payloadSegment}`,
  };
}

function readNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function readString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function createBotFrameworkJwtVerifier(
  options: BotFrameworkJwtVerifierOptions,
): BotFrameworkJwtVerifier {
  const now = options.now ?? Date.now;
  const openIdConfigUrl = options.openIdConfigUrl ?? DEFAULT_OPENID_CONFIG_URL;
  const jwksTtlMs = options.jwksTtlMs ?? DEFAULT_JWKS_TTL_MS;
  const logger = options.logger;
  let cachedKeys: { keys: JwksJsonWebKey[]; fetchedAtMs: number } | null = null;
  let inFlight: Promise<JwksJsonWebKey[] | null> | null = null;
  let warnedAboutTenantScope: string | null = null;

  const allowedIssuers = (): string[] => [
    "https://api.botframework.com",
    ...(options.extraIssuers ?? []),
  ];

  async function fetchKeys(): Promise<JwksJsonWebKey[] | null> {
    try {
      const config = (await options.fetchJson(openIdConfigUrl)) as { jwks_uri?: unknown } | null;
      const jwksUri = readString(config?.jwks_uri);
      if (!jwksUri) {
        logger?.warn?.("Bot Framework OpenID 配置里没有 jwks_uri");
        return null;
      }
      const jwks = (await options.fetchJson(jwksUri)) as { keys?: unknown } | null;
      const keys = Array.isArray(jwks?.keys) ? (jwks.keys as JwksJsonWebKey[]) : [];
      if (keys.length === 0) {
        logger?.warn?.("Bot Framework JWKS 为空");
        return null;
      }
      return keys;
    } catch (error) {
      logger?.warn?.(
        `Bot Framework JWKS 获取失败：${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  /** 取密钥：命中缓存直接用；未知 kid 由调用方先清缓存再调一次（密钥轮换）。 */
  async function getKeys(options2?: { forceRefresh?: boolean }): Promise<JwksJsonWebKey[] | null> {
    const cached = cachedKeys;
    if (!options2?.forceRefresh && cached && now() - cached.fetchedAtMs < jwksTtlMs) {
      return cached.keys;
    }
    if (inFlight) return await inFlight;
    inFlight = fetchKeys().then((keys) => {
      inFlight = null;
      if (keys) {
        cachedKeys = { fetchedAtMs: now(), keys };
      }
      return keys;
    });
    return await inFlight;
  }

  function findKey(keys: JwksJsonWebKey[], kid: string): JwksJsonWebKey | undefined {
    return keys.find((key) => key.kid === kid);
  }

  function verifySignatureWithKey(key: JwksJsonWebKey, jwt: DecodedJwt): boolean {
    try {
      // JWKS 类型是"取回来的 JSON 的形状"；`createPublicKey` 要的是 Node 的 `JsonWebKey`。
      // **不写 `import("node:crypto").JsonWebKey`**：那个类型在部分 `@types/node` 版本里不存在，
      // 一旦这个文件被别的 tsconfig（例如根工作区里 import 它的宿主代码）编译就会报 TS2694。
      // 这里用一个结构等价的最小类型，跨 tsconfig 都能编过，也不改变运行期行为。
      const publicKey = createPublicKey({
        format: "jwk",
        key: key as unknown as {
          kty: string;
          n?: string;
          e?: string;
          [key: string]: unknown;
        },
      });
      return verifySignature(
        "RSA-SHA256",
        Buffer.from(jwt.signingInput, "utf8"),
        publicKey,
        jwt.signature,
      );
    } catch (error) {
      // 公钥本身不合法（缺 n/e、kty 不对）：当作验签失败，不往上抛。
      logger?.warn?.(`Bot Framework 公钥不可用：${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  }

  return {
    async verify(authorizationHeader) {
      const header = authorizationHeader?.trim() ?? "";
      const bearer = /^bearer\s+(.+)$/iu.exec(header)?.[1];
      if (!bearer) return { ok: false, reason: "malformed" };
      const jwt = decodeJwt(bearer);
      if (!jwt) return { ok: false, reason: "malformed" };

      const alg = readString(jwt.header.alg);
      // 只认 RS256：`none` 与对称算法都是把"未签名"或"共享口令"当签名用。
      if (alg !== "RS256") return { ok: false, reason: "unsupported_algorithm" };

      const kid = readString(jwt.header.kid);
      if (!kid) return { ok: false, reason: "missing_key" };

      const audience = jwt.payload.aud;
      const audienceMatches = Array.isArray(audience)
        ? audience.some((entry) => entry === options.appId)
        : audience === options.appId;
      if (!audienceMatches) return { ok: false, reason: "bad_audience" };

      const nowSeconds = Math.floor(now() / 1000);
      const exp = readNumber(jwt.payload.exp);
      if (exp !== undefined && nowSeconds > exp + CLOCK_SKEW_SECONDS) {
        return { ok: false, reason: "expired" };
      }
      const nbf = readNumber(jwt.payload.nbf);
      if (nbf !== undefined && nowSeconds + CLOCK_SKEW_SECONDS < nbf) {
        return { ok: false, reason: "not_yet_valid" };
      }

      let keys = await getKeys();
      if (!keys) return { ok: false, reason: "keys_unavailable" };
      let key = findKey(keys, kid);
      if (!key) {
        // 未知 kid 多半是密钥轮换：强制重取一次再判。
        keys = await getKeys({ forceRefresh: true });
        if (!keys) return { ok: false, reason: "keys_unavailable" };
        key = findKey(keys, kid);
      }
      if (!key) return { ok: false, reason: "missing_key" };

      if (!verifySignatureWithKey(key, jwt)) return { ok: false, reason: "bad_signature" };

      const issuer = readString(jwt.payload.iss);
      if (!issuer || !isAllowedIssuer(issuer)) {
        // 只警告一次：issuer 不匹配可能是多租户部署没配 extraIssuers，日志刷屏没有意义。
        if (warnedAboutTenantScope !== issuer) {
          warnedAboutTenantScope = issuer ?? "(缺失)";
          logger?.warn?.(`Bot Framework token 的 issuer 不在允许名单：${issuer ?? "(缺失)"}`);
        }
        return { ok: false, reason: "bad_issuer" };
      }

      return { ok: true, appId: options.appId };
    },
  };

  function isAllowedIssuer(issuer: string): boolean {
    if (allowedIssuers().includes(issuer)) return true;
    // Azure AD 的租户 STS：形如 https://sts.windows.net/<tenantId>/。
    return /^https:\/\/sts\.windows\.net\/[0-9a-fA-F-]{36}\/$/u.test(issuer);
  }
}
