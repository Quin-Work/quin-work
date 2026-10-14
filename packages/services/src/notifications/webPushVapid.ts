/**
 * VAPID 签名（RFC 8292）：让推送服务能识别"同一条推送消息来自同一个应用服务器"。
 *
 * 三条**硬性**要求（RFC 8292 §2，不是风格建议），全部在代码里校验而不是"交给调用方注意"：
 *
 * 1. `aud` 必须是推送资源的**原始域**（origin 的 Unicode 序列化，RFC 6454），
 *    不能带路径/查询/片段。传整条 endpoint 是最常见的错法——推送服务会回 403，而本地看不出问题。
 * 2. `exp` **不得超过请求时刻之后 24 小时**（§2）。超了推送服务按"令牌无效"处理（§4.2）。
 * 3. 签名必须是 **ES256**（P-256 上的 ECDSA），JWS 的签名段是 r||s 的原始 64 字节。
 *
 * 还要记一条**密钥分离**要求（§3.2）：签名密钥与 RFC 8291 的密钥协商密钥**必须不同**
 * （"An application server MUST select a different private key for the key exchange [RFC8291] and
 * signing the authentication token."）。本模块的密钥是**长期**签名密钥，
 * 而 `webPushEncryption.ts` 里的发送方密钥对是**每次发送临时生成**的——两者不可混用。
 */

import { createECDH, createPrivateKey, sign } from "node:crypto";
import { assertP256PublicKey, encodeBase64Url, padP256PrivateKey } from "./webPushEncryption.js";

/** RFC 8292 §2：`exp` 距请求时刻的上限。 */
export const VAPID_MAX_TOKEN_TTL_SECONDS = 24 * 60 * 60;
/** 默认令牌有效期：12 小时。推送服务会缓存签名校验结果，所以不必每次用满 24 小时。 */
export const VAPID_DEFAULT_TOKEN_TTL_SECONDS = 12 * 60 * 60;

export interface VapidKeys {
  /** 未压缩点（65 字节）——就是 `k` 参数里那个。 */
  readonly publicKey: Uint8Array;
  /** 原始私钥（32 字节）。长期密钥，需要持久化。 */
  readonly privateKey: Uint8Array;
}

export interface VapidTokenInput {
  /** 推送资源 URL 的原始域，例如 `https://fcm.googleapis.com`。 */
  readonly audience: string;
  /** 过期时刻（Unix 秒）。 */
  readonly expiresAt: number;
  readonly keys: VapidKeys;
  /** 当前时刻（Unix 秒）；注入是为了让"不超过 24 小时"这条可以被测试。 */
  readonly now?: number | undefined;
  /** 联系人（`mailto:` 或 `https:`）。可选，但强烈建议填——推送服务出异常时要靠它联系运营方。 */
  readonly subject?: string | undefined;
}

/**
 * 生成 VAPID 签名密钥对（长期使用，需要持久化）。
 *
 * **不要**把它当作 RFC 8291 的密钥协商密钥：§3.2 明确要求两者不同。
 */
export function generateVapidKeys(): VapidKeys {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const publicKey = ecdh.getPublicKey();
  assertP256PublicKey(publicKey);
  // `getPrivateKey()` 返回**最短**大端表示：标量首字节为 0 时是 31 字节（实测 20000 次里 86 次 ≈1/233）。
  // 不补零的后果比"发不出去"更隐蔽——读回判据是 32 字节，于是这些实例**每次重启都重新生成 VAPID 密钥**，
  // 既有推送订阅全部失效，而日志里只有一行"重新生成了密钥"。
  return { privateKey: padP256PrivateKey(ecdh.getPrivateKey()), publicKey };
}

/** 从推送 endpoint 取出 `aud` 该用的原始域。取不出就抛——那说明 endpoint 本身不合法。 */
export function pushServiceOrigin(endpoint: string): string {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new Error(`推送 endpoint 不是合法 URL：${endpoint}`);
  }
  if (url.protocol !== "https:") {
    // RFC 8030 §5 要求推送投递走 HTTPS；http 只可能是本地测试桩，不该出现在真实配置里。
    throw new Error(`推送 endpoint 必须是 https：${endpoint}`);
  }
  return url.origin;
}

/** 校验 `aud` 是"裸 origin"：带路径/查询/片段都会让推送服务拒绝。 */
export function assertAudienceIsOrigin(audience: string): void {
  let url: URL;
  try {
    url = new URL(audience);
  } catch {
    throw new Error(`VAPID 的 audience 必须是原始域（如 https://fcm.googleapis.com）：${audience}`);
  }
  if (url.pathname !== "/" || url.search !== "" || url.hash !== "") {
    throw new Error(
      `VAPID 的 audience 只能包含原始域，不能带路径/查询/片段（收到 ${audience}）；` +
        "请用 pushServiceOrigin(endpoint) 取",
    );
  }
}

function assertSubject(subject: string): void {
  if (!subject.startsWith("mailto:") && !subject.startsWith("https:")) {
    throw new Error(`VAPID 的 subject 必须是 mailto: 或 https: URI（收到 ${subject}）`);
  }
}

/** 校验令牌有效期：必须在未来，且不超过 24 小时（RFC 8292 §2）。 */
export function assertTokenLifetime(input: {
  readonly expiresAt: number;
  readonly now: number;
}): void {
  const ttl = input.expiresAt - input.now;
  if (ttl <= 0) throw new Error("VAPID 令牌的 exp 必须在当前时刻之后");
  if (ttl > VAPID_MAX_TOKEN_TTL_SECONDS) {
    throw new Error(
      `VAPID 令牌有效期不得超过 24 小时（当前 ${Math.round(ttl / 3600)} 小时）；RFC 8292 §2 的要求`,
    );
  }
}

/** 构造 JWT（`t` 参数的值）。 */
export function buildVapidJwt(input: VapidTokenInput): string {
  assertAudienceIsOrigin(input.audience);
  if (input.subject !== undefined) assertSubject(input.subject);
  const now = input.now ?? Math.floor(Date.now() / 1000);
  assertTokenLifetime({ expiresAt: input.expiresAt, now });
  assertP256PublicKey(input.keys.publicKey);

  const header = { alg: "ES256", typ: "JWT" } as const;
  const claims: Record<string, unknown> = { aud: input.audience, exp: input.expiresAt };
  if (input.subject !== undefined) claims.sub = input.subject;

  const signingInput = `${encodeBase64Url(Buffer.from(JSON.stringify(header), "utf8"))}.${encodeBase64Url(
    Buffer.from(JSON.stringify(claims), "utf8"),
  )}`;
  const signature = sign("sha256", Buffer.from(signingInput, "utf8"), {
    // JWS 要求 r||s 的原始形式（不是 DER）：`ieee-p1363` 正是它。
    dsaEncoding: "ieee-p1363",
    key: createPrivateKey({
      format: "jwk",
      key: {
        crv: "P-256",
        d: encodeBase64Url(input.keys.privateKey),
        kty: "EC",
        x: encodeBase64Url(input.keys.publicKey.subarray(1, 33)),
        y: encodeBase64Url(input.keys.publicKey.subarray(33, 65)),
      },
    }),
  });
  return `${signingInput}.${encodeBase64Url(signature)}`;
}

/** 构造完整的 `Authorization` 头：`vapid t=<jwt>,k=<base64url 未压缩点>`。 */
export function buildVapidAuthorization(input: VapidTokenInput): string {
  const token = buildVapidJwt(input);
  return `vapid t=${token},k=${encodeBase64Url(input.keys.publicKey)}`;
}

/** 默认的 `exp`（Unix 秒）：请求时刻 + 12 小时。 */
export function defaultVapidExpiry(now: number = Math.floor(Date.now() / 1000)): number {
  return now + VAPID_DEFAULT_TOKEN_TTL_SECONDS;
}
