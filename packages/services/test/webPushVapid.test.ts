import assert from "node:assert/strict";
import { createPublicKey, verify } from "node:crypto";
import test from "node:test";
import { decodeBase64Url, encodeBase64Url } from "../src/notifications/webPushEncryption.js";
import {
  VAPID_DEFAULT_TOKEN_TTL_SECONDS,
  VAPID_MAX_TOKEN_TTL_SECONDS,
  buildVapidAuthorization,
  buildVapidJwt,
  defaultVapidExpiry,
  generateVapidKeys,
  pushServiceOrigin,
} from "../src/notifications/webPushVapid.js";

/**
 * VAPID 签名（RFC 8292）。PRD-Luan-Work.md FR-8 的推送部分。
 *
 * 为什么这些断言值得存在：VAPID 错了的表现是**推送服务回 401/403**，而本地测试若无其事——
 * 尤其是"aud 传了整条 endpoint"和"exp 超过 24 小时"这两种，都是"自己看着合理、推送服务一律拒收"。
 * RFC 8292 §2.4 给的示例（Figure 2）里 header/claims 的确切形状也在这里对齐。
 */

const NOW = 1_800_000_000;

function keysFromExample(): { privateKey: Buffer; publicKey: Buffer } {
  // RFC 8292 §2.4 Figure 2 给出的公钥（x/y）；私钥未给，用本人生成的密钥来验证签名。
  const x = decodeBase64Url("DUfHPKLVFQzVvnCPGyfucbECzPDa7rWbXriLcysAjEc");
  const y = decodeBase64Url("F6YK5h4SDYic-dRuU_RCPCfA5aq9ojSwk5Y2EmClBPs");
  return { privateKey: Buffer.alloc(32), publicKey: Buffer.concat([Buffer.from([4]), x, y]) };
}

test("JWT 形状与 RFC 8292 §2.4 的示例一致（header 与 claims 集合）", () => {
  const keys = generateVapidKeys();
  const jwt = buildVapidJwt({
    audience: "https://push.example.net",
    expiresAt: NOW + 3600,
    keys,
    now: NOW,
    subject: "mailto:push@example.com",
  });
  const [headerPart, claimsPart, signaturePart] = jwt.split(".");
  assert.ok(headerPart && claimsPart && signaturePart, "JWT 必须是三段");
  assert.deepEqual(JSON.parse(decodeBase64Url(headerPart).toString("utf8")), {
    alg: "ES256",
    typ: "JWT",
  });
  assert.deepEqual(JSON.parse(decodeBase64Url(claimsPart).toString("utf8")), {
    aud: "https://push.example.net",
    exp: NOW + 3600,
    sub: "mailto:push@example.com",
  });
  // ES256 的 JWS 签名是 r||s 原始 64 字节（不是 DER）。
  assert.equal(decodeBase64Url(signaturePart).length, 64);
});

test("签名可被公钥验证，且换一条消息就验不过（不是「签了个寂寞」）", () => {
  const keys = generateVapidKeys();
  const publicKey = createPublicKey({
    format: "jwk",
    key: {
      crv: "P-256",
      kty: "EC",
      x: encodeBase64Url(keys.publicKey.subarray(1, 33)),
      y: encodeBase64Url(keys.publicKey.subarray(33, 65)),
    },
  });
  const jwt = buildVapidJwt({
    audience: "https://fcm.googleapis.com",
    expiresAt: NOW + 60,
    keys,
    now: NOW,
  });
  const [headerPart, claimsPart, signaturePart] = jwt.split(".");
  const signingInput = Buffer.from(`${headerPart}.${claimsPart}`, "utf8");
  assert.equal(
    verify(
      "sha256",
      signingInput,
      { dsaEncoding: "ieee-p1363", key: publicKey },
      decodeBase64Url(signaturePart!),
    ),
    true,
    "ES256 签名必须能被公钥验证",
  );
  assert.equal(
    verify(
      "sha256",
      Buffer.from(`${headerPart}.${claimsPart}x`, "utf8"),
      { dsaEncoding: "ieee-p1363", key: publicKey },
      decodeBase64Url(signaturePart!),
    ),
    false,
    "改一个字节就该验不过",
  );
});

test("Authorization 头：vapid t=<jwt>,k=<base64url 未压缩点>", () => {
  const keys = generateVapidKeys();
  const header = buildVapidAuthorization({
    audience: "https://push.example.net",
    expiresAt: defaultVapidExpiry(NOW),
    keys,
    now: NOW,
  });
  const match = /^vapid t=(?<token>[^,]+),k=(?<key>[A-Za-z0-9_-]+)$/u.exec(header);
  assert.ok(match?.groups, `Authorization 头格式不对：${header.slice(0, 40)}…`);
  const tokenParts = match.groups.token.split(".");
  assert.equal(tokenParts.length, 3);
  assert.deepEqual(
    [...decodeBase64Url(match.groups.key)],
    [...keys.publicKey],
    "k 必须是未压缩点本身",
  );
});

test("aud 只能填原始域：带路径、查询或片段一律拒绝（否则推送服务 403）", () => {
  const keys = generateVapidKeys();
  const base = { expiresAt: NOW + 60, keys, now: NOW };
  const rejected = [
    "https://fcm.googleapis.com/send/abc123",
    "https://fcm.googleapis.com?x=1",
    "https://fcm.googleapis.com#frag",
  ];
  for (const audience of rejected) {
    assert.throws(() => buildVapidJwt({ ...base, audience }), /原始域/u, `应当拒绝：${audience}`);
  }
  assert.doesNotThrow(() => buildVapidJwt({ ...base, audience: "https://fcm.googleapis.com" }));
  // 反过来：从 endpoint 取原始域必须是"取出来就能用"的那种。
  assert.equal(
    pushServiceOrigin("https://fcm.googleapis.com/send/abc123"),
    "https://fcm.googleapis.com",
  );
});

test("endpoint 必须是 https，非法 URL 直接抛（不能静默拼一个可疑请求）", () => {
  assert.throws(() => pushServiceOrigin("not-a-url"), /不是合法 URL/u);
  assert.throws(() => pushServiceOrigin("http://localhost:8080/push"), /必须是 https/u);
});

test("exp 有上限与下限：超过 24 小时或已过期都要拒绝（RFC 8292 §2 / §4.2）", () => {
  const keys = generateVapidKeys();
  assert.throws(
    () =>
      buildVapidJwt({
        audience: "https://push.example.net",
        expiresAt: NOW + VAPID_MAX_TOKEN_TTL_SECONDS + 1,
        keys,
        now: NOW,
      }),
    /不得超过 24 小时/u,
  );
  assert.doesNotThrow(() =>
    buildVapidJwt({
      audience: "https://push.example.net",
      expiresAt: NOW + VAPID_MAX_TOKEN_TTL_SECONDS,
      keys,
      now: NOW,
    }),
  );
  assert.throws(
    () => buildVapidJwt({ audience: "https://push.example.net", expiresAt: NOW, keys, now: NOW }),
    /必须在当前时刻之后/u,
  );
  assert.equal(defaultVapidExpiry(NOW), NOW + VAPID_DEFAULT_TOKEN_TTL_SECONDS);
});

test("subject 只接受 mailto: 或 https: URI", () => {
  const keys = generateVapidKeys();
  const base = { audience: "https://push.example.net", expiresAt: NOW + 60, keys, now: NOW };
  assert.throws(
    () => buildVapidJwt({ ...base, subject: "push@example.com" }),
    /mailto: 或 https:/u,
  );
  assert.doesNotThrow(() => buildVapidJwt({ ...base, subject: "https://luanwork.com/contact" }));
});

test("签名密钥必须是 65 字节未压缩点（k 参数要按 X9.62 传，不能塞 JWK）", () => {
  const keys = generateVapidKeys();
  assert.equal(keys.publicKey.length, 65);
  assert.equal(keys.publicKey[0], 0x04);
  // 示例里那把公钥也能通过校验（说明我们校验的是曲线，不是"是不是自己生成的"）。
  assert.doesNotThrow(() =>
    buildVapidJwt({
      audience: "https://push.example.net",
      expiresAt: NOW + 60,
      keys: { privateKey: keys.privateKey, publicKey: keysFromExample().publicKey },
      now: NOW,
    }),
  );
});

test("生成的 VAPID 私钥恒为 32 字节：短标量会把长期密钥变成「每次重启都换一把」", () => {
  // 这条钉的是一个**只在少数实例上出现**的后果：`getPrivateKey()` 返回最短大端表示，
  // 标量首字节为 0 时只有 31 字节；而读回判据是 32 字节 → 那些实例每次重启都重新生成密钥，
  // 既有推送订阅全部失效，日志里却只有一行"重新生成了密钥"。
  for (let index = 0; index < 512; index += 1) {
    const keys = generateVapidKeys();
    assert.equal(keys.privateKey.length, 32);
    assert.equal(keys.publicKey.length, 65);
  }
});
