import assert from "node:assert/strict";
import test from "node:test";
import { decryptForTest } from "./helpers/webPushDecrypt.js";
import { encodeBase64Url } from "../src/notifications/webPushEncryption.js";
import { generateVapidKeys } from "../src/notifications/webPushVapid.js";
import {
  WEB_PUSH_DEFAULT_TTL_SECONDS,
  classifyWebPushStatus,
  sendWebPush,
  type WebPushRequest,
  type WebPushRequestInit,
} from "../src/notifications/webPushSender.js";

/**
 * Web Push 发送器（RFC 8030 的投递请求 + 状态分类）。
 *
 * 用注入的 `request` 端口，所以本机没有真实推送服务也能把"发什么、怎么分类"测清楚。
 * 这里钉的是三件最容易错的事：
 *
 * 1. **正文必须是加密后的字节**（不是明文），且头部齐全（TTL / Content-Encoding / Authorization）；
 * 2. **状态分类**决定调用方行为（410 要删订阅、429 要按 Retry-After 退避、4xx 不该重试）——
 *    分错类会造成"无限重试已经失效的订阅"或"该重试的直接丢弃"；
 * 3. 收件人**能真的解开**这条推送（用浏览器侧同样的算法解密），而不是只验长度。
 */

/** 模拟浏览器生成的订阅密钥：一个 P-256 密钥对 + 16 字节认证密钥。 */
function subscriptionKeys() {
  const browser = generateVapidKeys();
  return {
    auth: encodeBase64Url(Buffer.alloc(16, 0x42)),
    p256dh: encodeBase64Url(browser.publicKey),
    privateKey: browser.privateKey,
  };
}

function stubRequest(response: { status: number; retryAfter?: string }) {
  const calls: Array<{ init: WebPushRequestInit; url: string }> = [];
  const request: WebPushRequest = async (url, init) => {
    calls.push({ init, url });
    return {
      headers: {
        get: (name) => (name.toLowerCase() === "retry-after" ? (response.retryAfter ?? null) : null),
      },
      status: response.status,
    };
  };
  return { calls, request };
}

const VAPID = { keys: generateVapidKeys(), subject: "mailto:push@quinwork.com" };

test("成功：正文是加密字节，头部齐全，url 就是订阅 endpoint", async () => {
  const keys = subscriptionKeys();
  const stub = stubRequest({ status: 201 });
  const result = await sendWebPush({
    payload: JSON.stringify({ body: "会话已完成", title: "Quin Work" }),
    request: stub.request,
    subscription: { endpoint: "https://push.example.net/send/abc", keys },
    vapid: VAPID,
  });

  assert.deepEqual(result, { ok: true, status: 201 });
  assert.equal(stub.calls.length, 1);
  const call = stub.calls[0]!;
  assert.equal(call.url, "https://push.example.net/send/abc");
  assert.equal(call.init.method, "POST");
  assert.equal(call.init.headers["Content-Encoding"], "aes128gcm");
  assert.equal(call.init.headers.TTL, String(WEB_PUSH_DEFAULT_TTL_SECONDS));
  assert.match(call.init.headers.Authorization ?? "", /^vapid t=[^,]+,k=[A-Za-z0-9_-]+$/u);
  // 明文不该出现在正文里——这是"加密了没有"的最低证据。
  assert.equal(Buffer.from(call.init.body).includes(Buffer.from("会话已完成", "utf8")), false);

  // 收件人侧按同样算法解密，内容必须一致（这才是"真的能收到"）。
  const decrypted = decryptForTest({
    authSecret: Buffer.alloc(16, 0x42),
    body: Buffer.from(call.init.body),
    privateKey: keys.privateKey,
  });
  assert.equal(decrypted, JSON.stringify({ body: "会话已完成", title: "Quin Work" }));
});

test("TTL 与 Urgency 可显式覆盖（TTL 由调用方决定「过时通知还要不要发」）", async () => {
  const stub = stubRequest({ status: 201 });
  await sendWebPush({
    payload: "x",
    request: stub.request,
    subscription: { endpoint: "https://push.example.net/send/abc", keys: subscriptionKeys() },
    ttlSeconds: 60,
    urgency: "high",
    vapid: VAPID,
  });
  assert.equal(stub.calls[0]!.init.headers.TTL, "60");
  assert.equal(stub.calls[0]!.init.headers.Urgency, "high");
});

test("状态分类逐条正确（分类决定调用方行为，分错会无限重试已失效订阅）", () => {
  const fake = (status: number, retryAfter?: string) => ({
    headers: { get: (name: string) => (name.toLowerCase() === "retry-after" ? (retryAfter ?? null) : null) },
    status,
  });

  for (const status of [200, 201, 202, 204]) {
    assert.deepEqual(classifyWebPushStatus(fake(status)), { ok: true, status });
  }
  // 订阅失效：必须让调用方删掉它，且**不可重试**。
  for (const status of [404, 410]) {
    assert.deepEqual(classifyWebPushStatus(fake(status)), {
      ok: false,
      reason: "expired-subscription",
      retryable: false,
      status,
    });
  }
  // VAPID 被拒：重试无用（要么改 aud/exp，要么查密钥）。
  for (const status of [401, 403]) {
    assert.deepEqual(classifyWebPushStatus(fake(status)), {
      ok: false,
      reason: "unauthorized",
      retryable: false,
      status,
    });
  }
  assert.equal(classifyWebPushStatus(fake(400)).reason, "invalid-request");
  assert.equal(classifyWebPushStatus(fake(413)).reason, "payload-too-large");
  assert.equal(classifyWebPushStatus(fake(500)).reason, "server-error");
  assert.equal(classifyWebPushStatus(fake(503)).retryable, true);
  assert.equal(classifyWebPushStatus(fake(418)).reason, "unexpected-status");
  assert.equal(classifyWebPushStatus(fake(418)).retryable, false);

  // 429 必须带出 Retry-After，否则调用方只能瞎退避。
  assert.deepEqual(classifyWebPushStatus(fake(429, "120")), {
    ok: false,
    reason: "rate-limited",
    retryAfterSeconds: 120,
    retryable: true,
    status: 429,
  });
  // 解析不了的值**不猜**（Retry-After 也可能是 HTTP 日期）。
  assert.equal(classifyWebPushStatus(fake(429, "Wed, 21 Oct 2026 07:28:00 GMT")).retryAfterSeconds, undefined);
});

test("网络异常归为 request-failed 且可重试（不在这一层重试）", async () => {
  const result = await sendWebPush({
    payload: "x",
    request: async () => {
      throw new Error("ECONNREFUSED");
    },
    subscription: { endpoint: "https://push.example.net/send/abc", keys: subscriptionKeys() },
    vapid: VAPID,
  });
  assert.deepEqual(result, { ok: false, reason: "request-failed", retryable: true });
});

test("订阅字段非法（认证密钥长度不对）时不发请求，直接抛", async () => {
  const stub = stubRequest({ status: 201 });
  await assert.rejects(
    sendWebPush({
      payload: "x",
      request: stub.request,
      subscription: {
        endpoint: "https://push.example.net/send/abc",
        keys: { auth: encodeBase64Url(Buffer.alloc(8)), p256dh: encodeBase64Url(generateVapidKeys().publicKey) },
      },
      vapid: VAPID,
    }),
    /认证密钥必须是 16 字节/u,
  );
  assert.equal(stub.calls.length, 0, "参数非法时不该真的发出请求");
});
