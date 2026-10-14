import assert from "node:assert/strict";
import {
  constants,
  createHmac,
  generateKeyPairSync,
  sign as signData,
  type KeyObject,
} from "node:crypto";
import test from "node:test";
import { decodeIdTokenStructure, verifyIdToken, type OidcJwk } from "@luan/services/sso";

/**
 * id_token 校验的契约（PRD-Luan-Work.md FR-9.8）。
 *
 * 这里**不造假签名**：临时生成真实密钥、真的签、真的验。之所以值得这么做，是因为
 * 这一层的失败模式不是"报错"而是"悄悄放行"——`alg: none`、HS256 用公钥当 HMAC 密钥、
 * 令牌头自带 `jku`、`iss` 不比对、`nonce` 不比对，这几条里有任何一条漏掉，
 * 攻击者都能自签一个"我是任何人"的令牌登进自托管实例。所以每条都单独一个用例。
 */

const ISSUER = "https://idp.example.com";
const CLIENT_ID = "luan-work-desktop";
const NOW = 1_700_000_000_000;

interface KeyMaterial {
  readonly jwk: OidcJwk;
  readonly privateKey: KeyObject;
}

function rsaKey(kid: string, alg: "RS256" | "PS256" = "RS256"): KeyMaterial {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = publicKey.export({ format: "jwk" }) as unknown as OidcJwk;
  return { jwk: { ...jwk, alg, kid, use: "sig" }, privateKey };
}

function ecKey(kid: string): KeyMaterial {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = publicKey.export({ format: "jwk" }) as unknown as OidcJwk;
  return { jwk: { ...jwk, alg: "ES256", crv: "P-256", kid, use: "sig" }, privateKey };
}

type Alg = "RS256" | "PS256" | "ES256";

function encodeJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

function signJwt(input: {
  alg: Alg;
  header?: Record<string, unknown>;
  key: KeyObject;
  kid?: string;
  payload: Record<string, unknown>;
}): string {
  const header = { alg: input.alg, typ: "JWT", ...(input.kid === undefined ? {} : { kid: input.kid }), ...input.header };
  const signingInput = Buffer.from(`${encodeJson(header)}.${encodeJson(input.payload)}`, "utf8");
  const signature =
    input.alg === "ES256"
      ? signData("sha256", signingInput, { dsaEncoding: "ieee-p1363", key: input.key })
      : input.alg === "PS256"
        ? signData("sha256", signingInput, { key: input.key, padding: constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 })
        : signData("sha256", signingInput, input.key);
  return `${signingInput.toString("utf8")}.${signature.toString("base64url")}`;
}

function claims(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    aud: CLIENT_ID,
    email: "ada@example.com",
    email_verified: true,
    exp: Math.floor(NOW / 1000) + 300,
    iat: Math.floor(NOW / 1000),
    iss: ISSUER,
    nonce: "nonce-value",
    sub: "idp-user-1",
    ...overrides,
  };
}

function verify(
  token: string,
  jwks: readonly OidcJwk[],
  overrides: Partial<Parameters<typeof verifyIdToken>[0]> = {},
): ReturnType<typeof verifyIdToken> {
  return verifyIdToken({
    clientId: CLIENT_ID,
    issuer: ISSUER,
    nonce: "nonce-value",
    now: NOW,
    token,
    jwks,
    ...overrides,
  });
}

test("RS256 / PS256 / ES256 三种算法都能验过（真实密钥、真实签名）", () => {
  const rsa = rsaKey("rsa-1");
  const rsaPss = rsaKey("rsa-2", "PS256");
  const ec = ecKey("ec-1");

  const rs256 = signJwt({ alg: "RS256", key: rsa.privateKey, kid: "rsa-1", payload: claims() });
  const ps256 = signJwt({ alg: "PS256", key: rsaPss.privateKey, kid: "rsa-2", payload: claims() });
  const es256 = signJwt({ alg: "ES256", key: ec.privateKey, kid: "ec-1", payload: claims() });
  const jwks = [rsa.jwk, rsaPss.jwk, ec.jwk];

  const verifiedRsa = verify(rs256, jwks);
  assert.equal(verifiedRsa.ok, true);
  if (verifiedRsa.ok) assert.equal(verifiedRsa.claims.sub, "idp-user-1");

  assert.equal(verify(ps256, jwks).ok, true);
  assert.equal(verify(es256, jwks).ok, true);
});

test("载荷被改一个字符就过不去（签名覆盖整个 JWS）", () => {
  const rsa = rsaKey("rsa-1");
  const token = signJwt({ alg: "RS256", key: rsa.privateKey, kid: "rsa-1", payload: claims() });
  const [header, , signature] = token.split(".") as [string, string, string];
  const tampered = `${header}.${encodeJson(claims({ sub: "someone-else" }))}.${signature}`;

  const result = verify(tampered, [rsa.jwk]);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.reason, /签名/u);
});

test("换一把密钥签（kid 相同）必须失败：不能凭 kid 就相信密钥", () => {
  const trusted = rsaKey("shared-kid");
  const attacker = rsaKey("shared-kid");
  const forged = signJwt({ alg: "RS256", key: attacker.privateKey, kid: "shared-kid", payload: claims() });

  assert.equal(verify(forged, [trusted.jwk]).ok, false);
});

test("拒绝 alg: none 与 HS256 类混淆：算法白名单是硬判据", () => {
  const rsa = rsaKey("rsa-1");
  const noneToken = `${encodeJson({ alg: "none", typ: "JWT" })}.${encodeJson(claims())}.`;
  const noneResult = verify(noneToken, [rsa.jwk]);
  assert.equal(noneResult.ok, false);
  if (!noneResult.ok) assert.match(noneResult.reason, /算法/u);

  // 用 RSA 公钥当 HMAC 密钥 —— 经典的算法混淆攻击（公钥是公开的，谁都能签）。
  const hmacToken = (() => {
    const header = { alg: "HS256", kid: "rsa-1", typ: "JWT" };
    const signingInput = `${encodeJson(header)}.${encodeJson(claims())}`;
    const key = Buffer.from(JSON.stringify(rsa.jwk), "utf8");
    const signature = createHmac("sha256", key).update(signingInput, "utf8").digest("base64url");
    return `${signingInput}.${signature}`;
  })();
  assert.equal(verify(hmacToken, [rsa.jwk]).ok, false);
});

test("令牌头自带 jwk / jku / x5u 一律拒绝（密钥只能来自 JWKS）", () => {
  const rsa = rsaKey("rsa-1");
  const embedded = signJwt({
    alg: "RS256",
    header: { jku: "https://attacker.example.com/jwks.json" },
    key: rsa.privateKey,
    kid: "rsa-1",
    payload: claims(),
  });
  const result = verify(embedded, [rsa.jwk]);
  assert.equal(result.ok, false);
  if (!result.ok) assert.match(result.reason, /jku/u);
});

test("时间声明：过期、未来签发、尚未生效都被拒；容差内仍接受", () => {
  const rsa = rsaKey("rsa-1");
  const jwks = [rsa.jwk];
  const sign = (payload: Record<string, unknown>) =>
    signJwt({ alg: "RS256", key: rsa.privateKey, kid: "rsa-1", payload });

  const expired = sign(claims({ exp: Math.floor(NOW / 1000) - 3600 }));
  assert.equal(verify(expired, jwks).ok, false);

  // 容差（默认 60 秒）之内不算过期：部署里时钟偏移必然存在。
  const justExpired = sign(claims({ exp: Math.floor(NOW / 1000) - 10 }));
  assert.equal(verify(justExpired, jwks).ok, true);

  const future = sign(claims({ iat: Math.floor(NOW / 1000) + 3_600 }));
  assert.equal(verify(future, jwks).ok, false);

  const notYet = sign(claims({ nbf: Math.floor(NOW / 1000) + 3_600 }));
  assert.equal(verify(notYet, jwks).ok, false);

  // 字符串形式的 exp 是类型混淆：宽松比较会把它当成"永不过期"。
  const stringy = sign(claims({ exp: String(Math.floor(NOW / 1000) + 300) }));
  assert.equal(verify(stringy, jwks).ok, false);
});

test("iss / aud / azp：必须逐字比对，多受众时必须有匹配的 azp", () => {
  const rsa = rsaKey("rsa-1");
  const jwks = [rsa.jwk];
  const sign = (payload: Record<string, unknown>) =>
    signJwt({ alg: "RS256", key: rsa.privateKey, kid: "rsa-1", payload });

  assert.equal(verify(sign(claims({ iss: "https://evil.example.com" })), jwks).ok, false);
  assert.equal(verify(sign(claims({ aud: "another-client" })), jwks).ok, false);

  const multiWithoutAzp = sign(claims({ aud: [CLIENT_ID, "another-client"] }));
  assert.equal(verify(multiWithoutAzp, jwks).ok, false);

  const multiWithAzp = sign(claims({ aud: [CLIENT_ID, "another-client"], azp: CLIENT_ID }));
  assert.equal(verify(multiWithAzp, jwks).ok, true);

  const multiWrongAzp = sign(claims({ aud: [CLIENT_ID, "another-client"], azp: "another-client" }));
  assert.equal(verify(multiWrongAzp, jwks).ok, false);
});

test("nonce 必须匹配：这是挡住「截获的令牌重放」的那一条", () => {
  const rsa = rsaKey("rsa-1");
  const jwks = [rsa.jwk];
  const stale = signJwt({
    alg: "RS256",
    key: rsa.privateKey,
    kid: "rsa-1",
    payload: claims({ nonce: "an-old-nonce" }),
  });
  const mismatch = verify(stale, jwks);
  assert.equal(mismatch.ok, false);
  if (!mismatch.ok) assert.match(mismatch.reason, /nonce/u);

  const missing = verify(signJwt({ alg: "RS256", key: rsa.privateKey, kid: "rsa-1", payload: claims({ nonce: undefined }) }), jwks);
  assert.equal(missing.ok, false);
});

test("JWKS 选择：kid 不存在要拒；无 kid 时只在唯一候选下接受；sub 必须有", () => {
  const a = rsaKey("rsa-1");
  const b = rsaKey("rsa-2");
  const jwks = [a.jwk, b.jwk];

  const unknownKid = signJwt({ alg: "RS256", key: a.privateKey, kid: "rsa-9", payload: claims() });
  assert.equal(verify(unknownKid, jwks).ok, false);

  // 同一把密钥签但不带 kid：多把候选密钥下不能猜。
  const noKid = signJwt({ alg: "RS256", key: a.privateKey, payload: claims() });
  assert.equal(verify(noKid, jwks).ok, false);
  assert.equal(verify(noKid, [a.jwk]).ok, true, "唯一候选时允许不带 kid");

  const emptySub = signJwt({ alg: "RS256", key: a.privateKey, kid: "rsa-1", payload: claims({ sub: "  " }) });
  assert.equal(verify(emptySub, [a.jwk]).ok, false);
});

test("结构问题在解码阶段被拒：段数、base64url、JSON、超长", () => {
  const rsa = rsaKey("rsa-1");
  assert.equal(verify("not-a-jwt", [rsa.jwk]).ok, false);
  assert.equal(verify(`${encodeJson({ alg: "RS256" })}.${encodeJson({})}`, [rsa.jwk]).ok, false);
  assert.equal("reason" in decodeIdTokenStructure("%%%%.aaaa.bbbb"), true);

  const huge = signJwt({
    alg: "RS256",
    key: rsa.privateKey,
    kid: "rsa-1",
    payload: claims({ padding: "x".repeat(70_000) }),
  });
  const oversized = verify(huge, [rsa.jwk]);
  assert.equal(oversized.ok, false);
  if (!oversized.ok) assert.match(oversized.reason, /长度/u);
});
