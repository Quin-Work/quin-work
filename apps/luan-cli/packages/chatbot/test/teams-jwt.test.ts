import assert from "node:assert/strict";
import { createSign, generateKeyPairSync } from "node:crypto";
import test from "node:test";
import {
  createBotFrameworkJwtVerifier,
  type JwtVerifyFailureReason,
} from "../src/teams/jwt-verifier.js";

/**
 * Bot Framework JWT 验签（PRD-Luan-Work.md FR-16「Teams 完整 JWT 验签」）。
 *
 * 在补这一层之前，Teams 回调只校验 `Bearer ` 这个前缀——**任何人都能往公网入口投活动**。
 * 所以这里每一条断言的重心都是"**什么情况下必须拒**"：算法降级、签名被改、受众是别人、过期、
 * 未知密钥。全部用本地生成的 RSA 密钥签名，不联网。
 */

const APP_ID = "11111111-2222-3333-4444-555555555555";
const KID = "test-key-1";
const OPENID_URL = "https://login.example.test/v1/.well-known/openidconfiguration";
const JWKS_URL = "https://login.example.test/v1/.well-known/keys";

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = publicKey.export({ format: "jwk" });

function base64Url(value: unknown): string {
  return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
}

interface TokenSpec {
  alg?: string;
  aud?: unknown;
  exp?: number;
  iss?: string;
  kid?: string;
  nbf?: number;
  payloadExtra?: Record<string, unknown>;
}

function signToken(spec: TokenSpec = {}): string {
  const header = { alg: spec.alg ?? "RS256", kid: spec.kid ?? KID, typ: "JWT" };
  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload = {
    aud: spec.aud ?? APP_ID,
    exp: spec.exp ?? nowSeconds + 600,
    iss: spec.iss ?? "https://api.botframework.com",
    nbf: spec.nbf ?? nowSeconds - 10,
    ...spec.payloadExtra,
  };
  const signingInput = `${base64Url(header)}.${base64Url(payload)}`;
  const signature = createSign("RSA-SHA256").update(signingInput).sign(privateKey);
  return `${signingInput}.${signature.toString("base64url")}`;
}

/** 记账版取 JSON：喂 OpenID 配置 + JWKS，并记录每个 URL 被取了几次。 */
function fetcherOf(spec: { keys?: unknown[]; jwksFail?: Error; configFail?: Error } = {}) {
  const calls: string[] = [];
  const jwks = { keys: spec.keys ?? [{ ...jwk, alg: "RS256", kid: KID, use: "sig" }] };
  return {
    calls,
    fetchJson: async (url: string): Promise<unknown> => {
      calls.push(url);
      if (url === OPENID_URL) {
        if (spec.configFail) throw spec.configFail;
        return { issuer: "https://api.botframework.com", jwks_uri: JWKS_URL };
      }
      if (url === JWKS_URL) {
        if (spec.jwksFail) throw spec.jwksFail;
        return jwks;
      }
      throw new Error(`unexpected url ${url}`);
    },
  };
}

function verifierOf(spec: { keys?: unknown[]; jwksFail?: Error; configFail?: Error } = {}) {
  const fetcher = fetcherOf(spec);
  const verifier = createBotFrameworkJwtVerifier({
    appId: APP_ID,
    fetchJson: fetcher.fetchJson,
    openIdConfigUrl: OPENID_URL,
  });
  return { fetcher, verifier };
}

async function expectReason(
  verifier: { verify(header: string | undefined): Promise<{ ok: boolean }> },
  token: string | undefined,
  reason: JwtVerifyFailureReason,
): Promise<void> {
  const result = (await verifier.verify(
    token === undefined ? undefined : `Bearer ${token}`,
  )) as { ok: boolean; reason?: JwtVerifyFailureReason };
  assert.equal(result.ok, false);
  assert.equal(result.reason, reason);
}

test("合法的 Bot Framework token：验签通过", async () => {
  const { fetcher, verifier } = verifierOf();
  const result = await verifier.verify(`Bearer ${signToken()}`);
  assert.deepEqual(result, { ok: true, appId: APP_ID });
  // 第一次取 OpenID 配置 + JWKS，各一次
  assert.deepEqual(fetcher.calls, [OPENID_URL, JWKS_URL]);
});

test("JWKS 有缓存：连续验签不重复联网", async () => {
  const { fetcher, verifier } = verifierOf();
  await verifier.verify(`Bearer ${signToken()}`);
  await verifier.verify(`Bearer ${signToken()}`);
  await verifier.verify(`Bearer ${signToken()}`);
  assert.deepEqual(fetcher.calls, [OPENID_URL, JWKS_URL], "只该在一开始取一次");
});

test("拒绝算法降级：alg=none 与对称算法一律不通过", async () => {
  const { verifier } = verifierOf();
  await expectReason(verifier, signToken({ alg: "none" }), "unsupported_algorithm");
  await expectReason(verifier, signToken({ alg: "HS256" }), "unsupported_algorithm");
});

test("拒绝签名被改的 token（同一份载荷换掉签名）", async () => {
  const { verifier } = verifierOf();
  const token = signToken();
  const [header, payload] = token.split(".");
  const tampered = `${header}.${payload}.${Buffer.from("not-a-signature").toString("base64url")}`;
  await expectReason(verifier, tampered, "bad_signature");
});

test("拒绝受众不匹配（别人的机器人 token 不能投给我们）", async () => {
  const { verifier } = verifierOf();
  await expectReason(verifier, signToken({ aud: "some-other-bot" }), "bad_audience");
});

test("拒绝过期与尚未生效（允许 5 分钟时钟偏斜）", async () => {
  const { verifier } = verifierOf();
  const nowSeconds = Math.floor(Date.now() / 1000);
  await expectReason(verifier, signToken({ exp: nowSeconds - 3600 }), "expired");
  await expectReason(verifier, signToken({ nbf: nowSeconds + 3600 }), "not_yet_valid");
  // 偏斜范围内仍然通过
  const okSoon = await verifier.verify(`Bearer ${signToken({ exp: nowSeconds - 60 })}`);
  assert.equal(okSoon.ok, true);
});

test("签发者校验：Bot Framework 与租户 STS 放行，其他一律拒", async () => {
  const { verifier } = verifierOf();
  const tenant = "https://sts.windows.net/11111111-2222-3333-4444-555555555555/";
  const tenantResult = await verifier.verify(`Bearer ${signToken({ iss: tenant })}`);
  assert.equal(tenantResult.ok, true);
  await expectReason(verifier, signToken({ iss: "https://evil.example.com" }), "bad_issuer");
});

test("密钥轮换：缓存里没有的 kid 会触发一次重取，换过私钥的新 token 仍能通过", async () => {
  // 先跑一轮"老密钥"的缓存，再把服务端密钥换成新的（模拟轮换）。
  const rotated = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const state = { keys: [{ ...jwk, alg: "RS256", kid: KID, use: "sig" }] };
  const calls: string[] = [];
  const verifier = createBotFrameworkJwtVerifier({
    appId: APP_ID,
    fetchJson: async (url: string) => {
      calls.push(url);
      if (url === OPENID_URL) return { issuer: "https://api.botframework.com", jwks_uri: JWKS_URL };
      return { keys: state.keys };
    },
    openIdConfigUrl: OPENID_URL,
  });

  const warm = await verifier.verify(`Bearer ${signToken()}`);
  assert.equal(warm.ok, true);
  const afterWarm = calls.length;

  // 轮换：服务端只留新 kid，客户端缓存里还是旧的
  state.keys = [
    { ...rotated.publicKey.export({ format: "jwk" }), alg: "RS256", kid: "rotated", use: "sig" },
  ];
  const header = { alg: "RS256", kid: "rotated", typ: "JWT" };
  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload = {
    aud: APP_ID,
    exp: nowSeconds + 600,
    iss: "https://api.botframework.com",
    nbf: nowSeconds - 10,
  };
  const signingInput = `${base64Url(header)}.${base64Url(payload)}`;
  const rotatedToken = `${signingInput}.${createSign("RSA-SHA256")
    .update(signingInput)
    .sign(rotated.privateKey)
    .toString("base64url")}`;

  const afterRotation = await verifier.verify(`Bearer ${rotatedToken}`);
  assert.equal(afterRotation.ok, true, "未知 kid 必须触发重取，否则轮换期间会全量 401");
  assert.ok(calls.length > afterWarm, "重取确实发生了联网");
});

test("未知 kid 重取之后仍不存在：按 missing_key 拒", async () => {
  const { fetcher, verifier } = verifierOf();
  await expectReason(verifier, signToken({ kid: "never-existed" }), "missing_key");
  assert.ok(fetcher.calls.length >= 4, "第一次验签会取一次、未知 kid 再重取一次");
});

test("联网失败一律 fail-closed：JWKS 取不到就不通过", async () => {
  const { verifier } = verifierOf({ jwksFail: new Error("network down") });
  await expectReason(verifier, signToken(), "keys_unavailable");

  const { verifier: configDown } = verifierOf({ configFail: new Error("network down") });
  await expectReason(configDown, signToken(), "keys_unavailable");
});

test("形状不对的授权头：缺头、非 Bearer、段数不对都按 malformed 拒", async () => {
  const { verifier } = verifierOf();
  await expectReason(verifier, undefined, "malformed");
  const notBearer = await verifier.verify("Basic abc");
  assert.equal(notBearer.ok, false);
  assert.equal(notBearer.ok ? undefined : notBearer.reason, "malformed");
  await expectReason(verifier, "a.b", "malformed");
  await expectReason(verifier, "not-base64.not-base64.not-base64", "malformed");
});
