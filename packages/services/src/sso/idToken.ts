/**
 * id_token 的校验（PRD-Luan-Work.md FR-9.8）。
 *
 * 这是 SSO 里**唯一**把「IdP 说是谁」变成「我们认为是谁」的地方，所以它必须自己完成
 * 签名校验与声明校验，不能依赖"IdP 不会发坏令牌"这类假设。逐条说明为什么：
 *
 * 1. **算法白名单 + 与 JWK 的算法一致**：经典的 `alg: none` / HS256 混淆攻击就是让服务端
 *    用「令牌里声明的算法」去验签——`none` 直接不验，HS256 则拿 RSA 公钥当 HMAC 密钥。
 *    这里只认 RS256/PS256/ES256，且要求 JWK 自己声明的 `alg`（若有）与之一致。
 * 2. **密钥只从 JWKS 取**：令牌头里的 `jwk` / `jku` / `x5u` 一律拒绝。允许它们等于让持有者
 *    自带一把密钥来"证明"自己。
 * 3. **`iss` 逐字比对**、**`aud` 必须含本客户端**、**多受众时必须有匹配的 `azp`**：
 *    少任何一条，另一个客户端（甚至另一个租户）签发的令牌都能登进来。
 * 4. **`exp`/`iat`/`nbf` 必须存在且是数字**：字符串形式的 `"123"` 是类型混淆的常见手法，
 *    宽松比较会把它当成立刻过期或永不过期。
 * 5. **`nonce` 必须等于本次登录生成的值**（`loginFlow.ts` 的一次性状态）：没有它，
 *    一个被截获但未过期的 id_token 可以直接塞进回调换到会话。
 *
 * 时间比较全部走**带容差的单调比较**，容差方向固定为"更宽松一点"（时钟偏移在真实部署里
 * 一定存在），但绝不放宽 `iss`/`aud`/`nonce` 这几条非时间性的判定。
 */

import {
  constants,
  createPublicKey,
  timingSafeEqual,
  verify as verifySignature,
  type KeyObject,
} from "node:crypto";

/** 只接受这三种签名算法。刻意不含 `none` 与所有 HS*。 */
export const OIDC_ALLOWED_ALGORITHMS = ["RS256", "PS256", "ES256"] as const;
export type OidcJwsAlgorithm = (typeof OIDC_ALLOWED_ALGORITHMS)[number];

/** 默认时钟容差：60 秒。 */
export const OIDC_DEFAULT_CLOCK_TOLERANCE_SECONDS = 60;
/** 单条令牌的长度上限：畸形/超大令牌应在解码前被拒，而不是先分配内存。 */
const MAX_ID_TOKEN_BYTES = 64 * 1024;

export interface OidcJwk {
  readonly alg?: string;
  readonly crv?: string;
  readonly e?: string;
  readonly kid?: string;
  readonly kty: string;
  readonly n?: string;
  readonly use?: string;
  readonly x?: string;
  readonly y?: string;
}

export interface IdTokenClaims {
  readonly aud: string | readonly string[];
  readonly azp?: string;
  readonly email?: string;
  readonly email_verified?: boolean;
  readonly exp: number;
  readonly iat?: number;
  readonly iss: string;
  readonly name?: string;
  readonly nbf?: number;
  readonly nonce?: string;
  readonly preferred_username?: string;
  readonly sub: string;
  readonly [key: string]: unknown;
}

export type IdTokenVerification =
  | { readonly claims: IdTokenClaims; readonly header: { alg: OidcJwsAlgorithm; kid?: string }; readonly ok: true }
  | { readonly ok: false; readonly reason: string };

export interface VerifyIdTokenInput {
  readonly clientId: string;
  readonly clockToleranceSeconds?: number | undefined;
  readonly issuer: string;
  /** 本次登录的 nonce；给了就**必须**匹配（回调路径一律要给）。 */
  readonly nonce?: string | undefined;
  readonly now?: number | undefined;
  readonly token: string;
  readonly jwks: readonly OidcJwk[];
}

const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/u;

function decodeSegment(segment: string): Uint8Array | undefined {
  if (segment === "" || !BASE64URL_PATTERN.test(segment)) return undefined;
  return Buffer.from(segment, "base64url");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** 只接受有限数字；字符串 `"123"`、`null`、`NaN` 一律判否（类型混淆的常见来源）。 */
function readNumericClaim(source: Record<string, unknown>, name: string): number | undefined | "invalid" {
  const value = source[name];
  if (value === undefined) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) return "invalid";
  return value;
}

function isAllowedAlgorithm(value: unknown): value is OidcJwsAlgorithm {
  return typeof value === "string" && (OIDC_ALLOWED_ALGORITHMS as readonly string[]).includes(value);
}

/** 该 JWK 能不能用来验这个算法的签名：kty 必须匹配，声明的 alg/use（若有）不得冲突。 */
function isCompatibleJwk(jwk: OidcJwk, alg: OidcJwsAlgorithm): boolean {
  if (jwk.kty !== (alg === "ES256" ? "EC" : "RSA")) return false;
  if (alg === "ES256" && jwk.crv !== "P-256") return false;
  if (jwk.use !== undefined && jwk.use !== "sig") return false;
  if (jwk.alg !== undefined && jwk.alg !== alg) return false;
  return true;
}

function selectJwk(jwks: readonly OidcJwk[], header: { alg: OidcJwsAlgorithm; kid?: string }): OidcJwk | undefined {
  const candidates = jwks.filter((jwk) => isCompatibleJwk(jwk, header.alg));
  if (header.kid !== undefined) {
    return candidates.find((jwk) => jwk.kid === header.kid);
  }
  // 没有 kid 时只接受"唯一候选"：多把密钥下猜一把等于把验签交给运气。
  return candidates.length === 1 ? candidates[0] : undefined;
}

function importPublicKey(jwk: OidcJwk, alg: OidcJwsAlgorithm): KeyObject | undefined {
  try {
    if (alg === "ES256") {
      if (!jwk.x || !jwk.y || jwk.crv !== "P-256") return undefined;
      return createPublicKey({ format: "jwk", key: { crv: "P-256", kty: "EC", x: jwk.x, y: jwk.y } as never });
    }
    if (!jwk.n || !jwk.e) return undefined;
    return createPublicKey({ format: "jwk", key: { e: jwk.e, kty: "RSA", n: jwk.n } as never });
  } catch {
    // 密钥材料畸形（例如 base64url 里混了别的字符）时不要抛出：这是对端输入。
    return undefined;
  }
}

function verifySignatureFor(alg: OidcJwsAlgorithm, key: KeyObject, data: Uint8Array, signature: Uint8Array): boolean {
  try {
    switch (alg) {
      case "RS256":
        return verifySignature("sha256", data, key, signature);
      case "PS256":
        return verifySignature("sha256", data, { key, padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 }, signature);
      case "ES256":
        // JWS 的 ECDSA 签名是 r||s（64 字节），不是 DER——默认编码会让校验永远失败。
        if (signature.byteLength !== 64) return false;
        return verifySignature("sha256", data, { dsaEncoding: "ieee-p1363", key }, signature);
    }
  } catch {
    return false;
  }
}

function equalConstantTime(a: string, b: string): boolean {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  // 长度不同时先返回：长度本身不是秘密（nonce 是自己生成的定长值）。
  return left.byteLength === right.byteLength && timingSafeEqual(left, right);
}

/**
 * 拆开 JWS（3 段）并解出头部与载荷。
 *
 * **签名段允许为空**（`alg: none` 的令牌就是这么发的）：那种令牌的结构本身是合法的，
 * 该被拒绝的理由是**算法**，而不是"base64url 有问题"。把两种情况混在一起会让日志里
 * 出现误导性的原因，而"算法未白名单"正是安全审计最需要看到的字眼。
 */
export function decodeIdTokenStructure(
  token: string,
):
  | { header: Record<string, unknown>; payload: Record<string, unknown>; signingInput: Uint8Array; signature: Uint8Array | undefined }
  | { reason: string } {
  if (Buffer.byteLength(token, "utf8") > MAX_ID_TOKEN_BYTES) return { reason: "id_token 长度超出上限" };
  const parts = token.split(".");
  if (parts.length !== 3) return { reason: "id_token 不是三段式 JWS" };
  const [rawHeader, rawPayload, rawSignature] = parts as [string, string, string];
  const headerBytes = decodeSegment(rawHeader);
  const payloadBytes = decodeSegment(rawPayload);
  if (!headerBytes || !payloadBytes) return { reason: "id_token 存在非 base64url 段" };
  // 空签名段 = 无签名（会在算法白名单那里被拒）；非空但不是 base64url 才是结构问题。
  const signature = rawSignature === "" ? undefined : decodeSegment(rawSignature);
  if (rawSignature !== "" && !signature) return { reason: "id_token 存在非 base64url 段" };

  let header: unknown;
  let payload: unknown;
  try {
    header = JSON.parse(Buffer.from(headerBytes).toString("utf8"));
    payload = JSON.parse(Buffer.from(payloadBytes).toString("utf8"));
  } catch {
    return { reason: "id_token 头部或载荷不是合法 JSON" };
  }
  if (!isRecord(header) || !isRecord(payload)) return { reason: "id_token 头部或载荷不是 JSON 对象" };
  return {
    header,
    payload,
    signingInput: Buffer.from(`${rawHeader}.${rawPayload}`, "utf8"),
    signature,
  };
}

/**
 * 校验 id_token。返回结构化拒绝原因（进日志与审计），**不要**把 reason 原样回给浏览器——
 * 它包含"令牌哪里不合法"，而那是给攻击者的反馈。
 */
export function verifyIdToken(input: VerifyIdTokenInput): IdTokenVerification {
  const structure = decodeIdTokenStructure(input.token);
  if ("reason" in structure) return { ok: false, reason: structure.reason };
  const { header, payload, signingInput, signature } = structure;

  const alg = header["alg"];
  if (!isAllowedAlgorithm(alg)) {
    return { ok: false, reason: `不支持的签名算法：${String(alg)}（只接受 ${OIDC_ALLOWED_ALGORITHMS.join("/")}）` };
  }
  for (const forbidden of ["jwk", "jku", "x5u"]) {
    if (header[forbidden] !== undefined) {
      return { ok: false, reason: `拒绝携带 ${forbidden} 的令牌头（密钥必须来自 JWKS）` };
    }
  }
  const rawKid = header["kid"];
  if (rawKid !== undefined && typeof rawKid !== "string") return { ok: false, reason: "kid 必须是字符串" };
  const kid = rawKid as string | undefined;
  if (!signature) return { ok: false, reason: "id_token 缺少签名段（无签名令牌不可用）" };

  const jwk = selectJwk(input.jwks, { alg, ...(kid === undefined ? {} : { kid }) });
  if (!jwk) {
    return { ok: false, reason: kid === undefined ? "JWKS 中没有唯一匹配的密钥（且令牌未带 kid）" : `JWKS 中没有 kid=${kid} 的可用密钥` };
  }
  const key = importPublicKey(jwk, alg);
  if (!key) return { ok: false, reason: "JWKS 中的密钥材料无法用于该算法" };
  if (!verifySignatureFor(alg, key, signingInput, signature)) {
    return { ok: false, reason: "id_token 签名校验失败" };
  }

  // ---- 声明校验 ----
  const issuer = payload["iss"];
  if (typeof issuer !== "string" || issuer !== input.issuer) {
    return { ok: false, reason: `iss 不匹配（收到 ${String(issuer)}，期望 ${input.issuer}）` };
  }
  const audience = payload["aud"];
  const audiences = typeof audience === "string" ? [audience] : Array.isArray(audience) ? audience : undefined;
  if (!audiences || audiences.length === 0 || !audiences.every((entry) => typeof entry === "string")) {
    return { ok: false, reason: "aud 缺失或不是字符串/字符串数组" };
  }
  if (!audiences.includes(input.clientId)) {
    return { ok: false, reason: `aud 不含本客户端（${input.clientId}）` };
  }
  if (audiences.length > 1 && payload["azp"] !== input.clientId) {
    // OIDC Core §3.1.3.7：多受众时 azp 必须标明"令牌是发给谁的"。
    return { ok: false, reason: "多受众令牌缺少匹配的 azp" };
  }

  const exp = readNumericClaim(payload, "exp");
  if (exp === undefined || exp === "invalid") return { ok: false, reason: "exp 缺失或不是数字" };
  const now = input.now ?? Date.now();
  const toleranceMs = (input.clockToleranceSeconds ?? OIDC_DEFAULT_CLOCK_TOLERANCE_SECONDS) * 1000;
  if (now > exp * 1000 + toleranceMs) return { ok: false, reason: "id_token 已过期" };

  const iat = readNumericClaim(payload, "iat");
  if (iat === "invalid") return { ok: false, reason: "iat 不是数字" };
  if (iat !== undefined && iat * 1000 > now + toleranceMs) return { ok: false, reason: "id_token 的签发时间在未来" };

  const nbf = readNumericClaim(payload, "nbf");
  if (nbf === "invalid") return { ok: false, reason: "nbf 不是数字" };
  if (nbf !== undefined && nbf * 1000 > now + toleranceMs) return { ok: false, reason: "id_token 尚未生效（nbf）" };

  const sub = payload["sub"];
  if (typeof sub !== "string" || sub.trim() === "") return { ok: false, reason: "sub 缺失或为空" };

  if (input.nonce !== undefined) {
    const nonce = payload["nonce"];
    if (typeof nonce !== "string" || !equalConstantTime(nonce, input.nonce)) {
      return { ok: false, reason: "nonce 不匹配（令牌可能不是本次登录签发的）" };
    }
  }

  return { claims: payload as unknown as IdTokenClaims, header: { alg, ...(kid === undefined ? {} : { kid }) }, ok: true };
}
