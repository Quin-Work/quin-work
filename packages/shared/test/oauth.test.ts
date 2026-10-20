import assert from "node:assert/strict";
import test from "node:test";
import {
  BIGMODEL_PROVIDER_ID,
  CREDENTIAL_DECRYPT_ERROR_CODE,
  CREDENTIAL_DECRYPT_ERROR_PREFIX,
  QUIN_JWT_INVALID_BROADCAST_CHANNEL,
  ZAI_PROVIDER_ID,
  isCredentialDecryptError,
  resolveJwtExpiration,
} from "../src/oauth.js";

/**
 * OAuth 领域契约（packages/shared/src/oauth.ts）。
 *
 * 这个模块只有两个运行时判定，但都站在错误路径上：
 * - `isCredentialDecryptError` 决定鉴权失败是「提示重试」还是「请用户重新登录」，认错就把还能用的会话推去重登；
 * - `resolveJwtExpiration` 只读 JWT 的 exp 判断本地会话是否过期（不做签名校验），判错会让过期会话继续用、
 *   或把还没过期的会话提前踢下线。
 *
 * 所以这里钉的是两者的判定边界：合法样本、临界时刻，以及不可解析输入必须退化成 unknown 而不是抛错。
 */

const NOW = 1_700_000_000_000;
const DEFAULT_CLOCK_SKEW_MS = 30_000;

function encodeBytes(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

function encodeSegment(payload: unknown, encoding: "base64url" | "base64" = "base64url"): string {
  const base64 = encodeBytes(new TextEncoder().encode(JSON.stringify(payload)));
  return encoding === "base64"
    ? base64
    : base64.replace(/\+/gu, "-").replace(/\//gu, "_").replace(/=+$/u, "");
}

function tokenOf(payload: unknown, encoding: "base64url" | "base64" = "base64url"): string {
  return `header.${encodeSegment(payload, encoding)}.signature`;
}

test("跨进程稳定标识：稳定错误码与广播频道字面量不得漂移", () => {
  assert.equal(CREDENTIAL_DECRYPT_ERROR_CODE, "QUIN_CREDENTIAL_DECRYPT_FAILED");
  assert.equal(QUIN_JWT_INVALID_BROADCAST_CHANNEL, "auth:quin-jwt-invalid");
  assert.equal(BIGMODEL_PROVIDER_ID, "bigmodel");
  assert.equal(ZAI_PROVIDER_ID, "zai");
});

test("凭据解密错误：稳定 code 命中即判定，旧版前缀 message 仍兼容", () => {
  assert.equal(isCredentialDecryptError({ code: CREDENTIAL_DECRYPT_ERROR_CODE }), true);
  assert.equal(
    isCredentialDecryptError({ message: `${CREDENTIAL_DECRYPT_ERROR_PREFIX}密文损坏` }),
    true,
  );
  assert.equal(
    isCredentialDecryptError(
      Object.assign(new Error("boom"), { code: CREDENTIAL_DECRYPT_ERROR_CODE }),
    ),
    true,
  );
  assert.equal(
    isCredentialDecryptError(new Error(`${CREDENTIAL_DECRYPT_ERROR_PREFIX}密文损坏`)),
    true,
  );
});

test("凭据解密错误：同结构但 code 与 message 都不匹配时判 false", () => {
  // 对照样本：与下面的负例结构相同，只有 code / message 命中。
  assert.equal(isCredentialDecryptError({ code: CREDENTIAL_DECRYPT_ERROR_CODE }), true);
  assert.equal(
    isCredentialDecryptError({ message: `${CREDENTIAL_DECRYPT_ERROR_PREFIX}密文损坏` }),
    true,
  );

  assert.equal(isCredentialDecryptError({ code: "QUIN_CREDENTIAL_DECRYPT_FAILURE" }), false);
  assert.equal(isCredentialDecryptError({ message: "network unreachable" }), false);
  assert.equal(
    isCredentialDecryptError(
      Object.assign(new Error("network unreachable"), { code: "ECONNRESET" }),
    ),
    false,
  );
});

test("凭据解密错误：前缀必须落在 message 开头，包一层就认不出", () => {
  const raw = new Error(`${CREDENTIAL_DECRYPT_ERROR_PREFIX}密文损坏`);

  assert.equal(isCredentialDecryptError(raw), true);
  assert.equal(
    isCredentialDecryptError(new Error(`解密失败：${CREDENTIAL_DECRYPT_ERROR_PREFIX}密文损坏`)),
    false,
  );
  assert.equal(isCredentialDecryptError(new Error("密文损坏")), false);
  // cause 链不参与识别：调用方一旦把原错误包进 cause，就不再算解密失败。
  assert.equal(isCredentialDecryptError(new Error("wrapped", { cause: raw })), false);
});

test("凭据解密错误：非对象输入一律 false 且不抛错", () => {
  // 对照样本：同一个前缀放在对象 message 上就能命中。
  assert.equal(
    isCredentialDecryptError({ message: `${CREDENTIAL_DECRYPT_ERROR_PREFIX}密文损坏` }),
    true,
  );

  const hostile: readonly unknown[] = [
    `${CREDENTIAL_DECRYPT_ERROR_PREFIX}密文损坏`,
    "",
    null,
    undefined,
    0,
    false,
    Symbol("code"),
  ];
  for (const value of hostile) {
    assert.equal(isCredentialDecryptError(value), false, String(value));
  }
});

test("凭据解密错误：非空 code 优先于 message，code 缺失才回退看 message", () => {
  const legacyMessage = `${CREDENTIAL_DECRYPT_ERROR_PREFIX}密文损坏`;

  // code 非空即不再看 message：跨边界丢了 code 的老 payload 才会走到 message 兜底。
  assert.equal(isCredentialDecryptError({ code: "ECONNRESET", message: legacyMessage }), false);
  assert.equal(isCredentialDecryptError({ code: 0, message: legacyMessage }), false);

  assert.equal(isCredentialDecryptError({ code: "", message: legacyMessage }), true);
  assert.equal(isCredentialDecryptError({ code: null, message: legacyMessage }), true);
  assert.equal(isCredentialDecryptError({ message: legacyMessage }), true);
});

test("JWT 过期判定：未越过 exp 判 valid，exp 秒换算成毫秒返回", () => {
  const expSeconds = NOW / 1000 + 3_600;

  assert.deepEqual(resolveJwtExpiration(tokenOf({ sub: "u1", exp: expSeconds }), NOW), {
    kind: "valid",
    expiresAt: expSeconds * 1_000,
  });
});

test("JWT 过期判定：不传 now 时用当前时间，默认时钟偏移 30 秒", () => {
  assert.equal(resolveJwtExpiration(tokenOf({ exp: Date.now() / 1000 + 600 })).kind, "valid");
  assert.equal(resolveJwtExpiration(tokenOf({ exp: 1_000_000_000 })).kind, "expired");
});

test("JWT 过期判定：临界时刻 now+偏移 恰好等于 exp 即判 expired", () => {
  assert.deepEqual(
    resolveJwtExpiration(tokenOf({ exp: (NOW + DEFAULT_CLOCK_SKEW_MS) / 1000 }), NOW),
    {
      kind: "expired",
      expiresAt: NOW + DEFAULT_CLOCK_SKEW_MS,
    },
  );
  assert.deepEqual(
    resolveJwtExpiration(tokenOf({ exp: (NOW + DEFAULT_CLOCK_SKEW_MS + 1_000) / 1000 }), NOW),
    {
      kind: "valid",
      expiresAt: NOW + DEFAULT_CLOCK_SKEW_MS + 1_000,
    },
  );

  // 偏移为 0 时边界就是 now 本身，1 毫秒之差即区分过期与有效。
  assert.deepEqual(resolveJwtExpiration(tokenOf({ exp: NOW / 1000 }), NOW, 0), {
    kind: "expired",
    expiresAt: NOW,
  });
  assert.deepEqual(resolveJwtExpiration(tokenOf({ exp: NOW / 1000 + 0.001 }), NOW, 0), {
    kind: "valid",
    expiresAt: NOW + 1,
  });
});

test("JWT 过期判定：负偏移按 0 处理，不会把刚过期的 token 判成 valid", () => {
  const justExpired = tokenOf({ exp: NOW / 1000 - 1 });

  assert.deepEqual(resolveJwtExpiration(justExpired, NOW), {
    kind: "expired",
    expiresAt: NOW - 1_000,
  });
  // 若不把负偏移抬到 0，NOW-100000 >= NOW-1000 不成立，这个 token 会被误判为 valid。
  assert.deepEqual(resolveJwtExpiration(justExpired, NOW, -100_000), {
    kind: "expired",
    expiresAt: NOW - 1_000,
  });
  assert.equal(
    resolveJwtExpiration(tokenOf({ exp: NOW / 1000 + 3_600 }), NOW, -100_000).kind,
    "valid",
  );
});

test("JWT 过期判定：不可解析或非标准的 token 一律 unknown 且不抛错", () => {
  // 对照样本：同一个构造器产出的正常 token 能解出，说明下面失败只因为 payload 本身。
  assert.equal(resolveJwtExpiration(tokenOf({ exp: NOW / 1000 + 60 }), NOW).kind, "valid");

  const nonStandard = [
    "not-a-jwt",
    "",
    ".",
    "header.",
    "header..signature",
    "header.sig",
    "header.!!!!.signature",
    // 段长 % 4 === 1，atob 直接拒绝。
    "header.abcde.signature",
    tokenOf("hello"),
    tokenOf(null),
    tokenOf([1, 2]),
    tokenOf(12),
    tokenOf({ sub: "u1" }),
    tokenOf({ exp: "1700000060" }),
    tokenOf({ exp: 0 }),
    tokenOf({ exp: -5 }),
    // Infinity 经 JSON 序列化成 null，同样不算有效 exp。
    tokenOf({ exp: Number.POSITIVE_INFINITY }),
    `header.${encodeBytes(new Uint8Array([0xff, 0xfe, 0x01]))}.signature`,
  ];
  for (const token of nonStandard) {
    assert.deepEqual(resolveJwtExpiration(token, NOW), { kind: "unknown" }, token);
  }
});

test("JWT 过期判定：base64url 变体、带填充的标准 base64 与多字节 payload 都能解出 exp", () => {
  const expSeconds = NOW / 1000 + 3_600;
  const cases = [
    { payload: { n: "ă˳ः", exp: expSeconds }, encoding: "base64url", marker: "-" },
    { payload: { n: "ďȏί", exp: expSeconds }, encoding: "base64url", marker: "_" },
    { payload: { n: "Quin测试🎉", exp: expSeconds }, encoding: "base64url", marker: "" },
  ] as const;

  for (const { payload, encoding, marker } of cases) {
    const token = tokenOf(payload, encoding);
    const segment = token.split(".")[1] ?? "";
    if (marker) {
      assert.ok(segment.includes(marker), `样本需含 ${marker}：${segment}`);
    }
    assert.deepEqual(resolveJwtExpiration(token, NOW), {
      kind: "valid",
      expiresAt: expSeconds * 1_000,
    });
  }

  const paddedSegment = tokenOf({ n: "小囊", exp: expSeconds }, "base64").split(".")[1] ?? "";
  // 「带填充的标准 base64」的关键是 `=` 与标准字符集；`+` 是否出现取决于具体字节，不能硬编码。
  assert.ok(
    paddedSegment.endsWith("=") && /^[A-Za-z0-9+/]+={1,2}$/u.test(paddedSegment),
    `样本需为带填充的标准 base64：${paddedSegment}`,
  );
  assert.deepEqual(resolveJwtExpiration(`header.${paddedSegment}.signature`, NOW), {
    kind: "valid",
    expiresAt: expSeconds * 1_000,
  });

  // 只读第 2 段：段数多出 3 段也不影响判定。
  assert.deepEqual(resolveJwtExpiration(`${tokenOf({ exp: expSeconds })}.extra`, NOW), {
    kind: "valid",
    expiresAt: expSeconds * 1_000,
  });
});
