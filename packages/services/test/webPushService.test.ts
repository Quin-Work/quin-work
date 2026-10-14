import assert from "node:assert/strict";
import { createECDH } from "node:crypto";
import test from "node:test";
import { decodeBase64Url, encodeBase64Url } from "../src/notifications/webPushEncryption.js";
import { createWebPushService } from "../src/notifications/webPushService.js";
import type { WebPushRequest } from "../src/notifications/webPushSender.js";
import { createFileWebPushStore } from "../src/notifications/webPushState.js";
import { generateVapidKeys } from "../src/notifications/webPushVapid.js";
import { decryptForTest } from "./helpers/webPushDecrypt.js";

/**
 * 推送服务端编排（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 这里钉的是**业务决策**（规范实现已在各自模块里有向量测试）：
 * `410/404` 必须当场删订阅（否则每次通知都对死订阅白试一次）、限流/服务端错误要**保留**订阅、
 * 过期的通知一条都不发、以及——最关键的一条——**发出去的东西收件人能解开**。
 */

/** 模拟浏览器订阅：一对 P-256 密钥 + 16 字节认证密钥。 */
function browserSubscription(tag: string) {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    keys: { auth: encodeBase64Url(Buffer.alloc(16, tag.charCodeAt(0))), p256dh: encodeBase64Url(ecdh.getPublicKey()) },
    privateKey: ecdh.getPrivateKey(),
    subscription: {
      endpoint: `https://push.example.net/send/${tag}`,
      keys: {
        auth: encodeBase64Url(Buffer.alloc(16, tag.charCodeAt(0))),
        p256dh: encodeBase64Url(ecdh.getPublicKey()),
      },
    },
  };
}

function stubRequest(plan: Record<string, number>) {
  const calls: Array<{ body: Uint8Array; endpoint: string }> = [];
  let inFlight = 0;
  let overlapped = false;
  const request: WebPushRequest = async (url, init) => {
    inFlight += 1;
    if (inFlight > 1) overlapped = true;
    calls.push({ body: init.body, endpoint: url });
    // 让出一次事件循环：真并发会在这里被抓到。
    await new Promise((resolve) => setTimeout(resolve, 1));
    inFlight -= 1;
    return { status: plan[url] ?? 201 };
  };
  return {
    calls,
    get overlapped() {
      return overlapped;
    },
    request,
  };
}

function serviceWith(plan: Record<string, number>) {
  const store = createFileWebPushStore({
    filePath: "subs.json",
    readFile: () => undefined,
    writeFile: () => undefined,
  });
  const stub = stubRequest(plan);
  const service = createWebPushService({
    keys: generateVapidKeys(),
    now: () => 1_000_000,
    request: stub.request,
    store,
  });
  return { service, store, stub };
}

test("publicKey()：给出浏览器 applicationServerKey 需要的 base64url 未压缩点", () => {
  const keys = generateVapidKeys();
  const store = createFileWebPushStore({ filePath: "s.json", readFile: () => undefined, writeFile: () => undefined });
  const service = createWebPushService({ keys, request: async () => ({ status: 201 }), store });

  assert.deepEqual([...decodeBase64Url(service.publicKey())], [...keys.publicKey]);
  assert.equal(decodeBase64Url(service.publicKey()).length, 65);
  assert.equal(service.subscriptionCount(), 0);
});

test("注册与注销都落在订阅表上（同一 endpoint 重复注册不翻倍）", () => {
  const { service, store } = serviceWith({});
  const first = browserSubscription("a");
  service.register(first.subscription);
  service.register(first.subscription);
  assert.equal(service.subscriptionCount(), 1);
  assert.equal(store.list().length, 1);
  service.unregister(first.subscription.endpoint);
  assert.equal(service.subscriptionCount(), 0);
});

test("发送：成功的计入 delivered，410 的当场删掉，其余失败保留订阅", async () => {
  const live = browserSubscription("live");
  const dead = browserSubscription("dead");
  const limited = browserSubscription("limited");
  const { service, store } = serviceWith({
    [dead.subscription.endpoint]: 410,
    [limited.subscription.endpoint]: 429,
  });
  service.register(live.subscription);
  service.register(dead.subscription);
  service.register(limited.subscription);

  const summary = await service.send({ payload: JSON.stringify({ title: "Luan Work" }), subject: "mailto:a@b.c" });

  assert.deepEqual(summary, { delivered: 1, droppedExpired: 1, failed: 1, skippedExpired: 0 });
  const endpoints = store.list().map((entry) => entry.endpoint).sort();
  assert.deepEqual(
    endpoints,
    [live.subscription.endpoint, limited.subscription.endpoint].sort(),
    "死订阅必须当场删掉；限流不该丢通知渠道",
  );
});

test("发送：收件人能真正解开（这条才是「通知发得出去」的硬证据）", async () => {
  const browser = browserSubscription("decrypt");
  const { service, stub } = serviceWith({});
  service.register(browser.subscription);

  const payload = JSON.stringify({ body: "会话已完成", tag: "luan-session-s1", title: "Luan Work" });
  await service.send({ payload, subject: "mailto:push@luanwork.com" });

  assert.equal(stub.calls.length, 1);
  const decrypted = decryptForTest({
    authSecret: Buffer.alloc(16, "d".charCodeAt(0)),
    body: Buffer.from(stub.calls[0]!.body),
    privateKey: browser.privateKey,
  });
  assert.equal(decrypted, payload, "服务端整套流程产出的载荷必须能被收件人解开");
});

test("发送：通知过期就一条都不发（过期的审批请求比没有通知更糟）", async () => {
  const { service, stub } = serviceWith({});
  service.register(browserSubscription("a").subscription);
  service.register(browserSubscription("b").subscription);

  const summary = await service.send({ payload: "x", expiresAtMs: 999_999 });

  assert.deepEqual(summary, { delivered: 0, droppedExpired: 0, failed: 0, skippedExpired: 2 });
  assert.equal(stub.calls.length, 0, "过期时连请求都不该发");
});

test("发送：串行而不是并发（并发只会把推送服务的 429 提前触发）", async () => {
  const { service, stub } = serviceWith({});
  service.register(browserSubscription("a").subscription);
  service.register(browserSubscription("b").subscription);
  service.register(browserSubscription("c").subscription);

  const summary = await service.send({ payload: "x" });

  assert.equal(summary.delivered, 3);
  assert.equal(stub.overlapped, false, "同一时刻不该有两条在途请求");
});

test("发送：没有订阅时是空转，不报错也不发请求", async () => {
  const { service, stub } = serviceWith({});
  const summary = await service.send({ payload: "x" });
  assert.deepEqual(summary, { delivered: 0, droppedExpired: 0, failed: 0, skippedExpired: 0 });
  assert.equal(stub.calls.length, 0);
});
