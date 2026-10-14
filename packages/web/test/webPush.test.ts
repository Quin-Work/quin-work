import assert from "node:assert/strict";
import { createECDH } from "node:crypto";
import test from "node:test";
import {
  isWebPushSupported,
  subscribeToWebPush,
  unsubscribeFromWebPush,
  type WebPushEnvironment,
  type WebPushSubscriptionJson,
  type WebPushSubscribeOptions,
} from "../src/webPush.js";

/**
 * Web Push 客户端订阅流程（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 这里全部用替身测：真机的"通知权限"没法在 CI/本机自动点掉，而订阅流程的错误恰恰都是
 * **静默的**——权限被拒还去 subscribe（抛异常被吞）、`applicationServerKey` 传成字符串、
 * 服务端登记失败却报成功（用户以为开了通知，其实一条都发不出来）。四种都在下面钉死。
 */

/** 生成一把合法的 VAPID 公钥（未压缩点 65 字节）并转成 base64url。 */
function vapidKey(): string {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return Buffer.from(ecdh.getPublicKey()).toString("base64").replace(/\+/gu, "-").replace(/\//gu, "_").replace(/=+$/u, "");
}

const SUBSCRIPTION: WebPushSubscriptionJson = {
  endpoint: "https://push.example.net/send/abc",
  keys: { auth: "YXV0aA", p256dh: "cDI1NmRo" },
};

function stubEnv(overrides: {
  existing?: WebPushSubscriptionJson | null;
  getSubscriptionError?: Error;
  permission?: NotificationPermission;
  registerError?: Error;
  subscribeError?: Error;
}): {
  env: WebPushEnvironment;
  calls: { getSubscription: number; register: WebPushSubscriptionJson[]; subscribe: WebPushSubscribeOptions[] };
} {
  const calls = { getSubscription: 0, register: [] as WebPushSubscriptionJson[], subscribe: [] as WebPushSubscribeOptions[] };
  const subscription = {
    toJSON: () => overrides.existing ?? SUBSCRIPTION,
    unsubscribe: async () => true,
  };
  return {
    calls,
    env: {
      pushManager: {
        async getSubscription() {
          calls.getSubscription += 1;
          if (overrides.getSubscriptionError) throw overrides.getSubscriptionError;
          return overrides.existing === undefined || overrides.existing === null ? null : subscription;
        },
        async subscribe(options) {
          calls.subscribe.push(options);
          if (overrides.subscribeError) throw overrides.subscribeError;
          return subscription;
        },
      },
      register: async (value) => {
        calls.register.push(value);
        if (overrides.registerError) throw overrides.registerError;
      },
      requestPermission: async () => overrides.permission ?? "granted",
    },
  };
}

test("成功路径：先查已有订阅 → 请求权限 → subscribe 收到 65 字节未压缩点 → 登记到服务端", async () => {
  const stub = stubEnv({ existing: null });
  const result = await subscribeToWebPush({ env: stub.env, vapidPublicKey: vapidKey() });

  assert.deepEqual(result, { created: true, ok: true });
  assert.equal(stub.calls.subscribe.length, 1);
  const options = stub.calls.subscribe[0]!;
  // 浏览器只收 ArrayBufferView：传字符串会抛 InvalidAccessError，看起来却像"推送服务拒绝"。
  assert.ok(options.applicationServerKey instanceof Uint8Array, "applicationServerKey 必须是 Uint8Array");
  assert.equal(options.applicationServerKey.length, 65);
  assert.equal(options.applicationServerKey[0], 0x04);
  assert.equal(options.userVisibleOnly, true);
  assert.deepEqual(stub.calls.register, [SUBSCRIPTION]);
});

test("已有订阅时复用并重新登记：不请求权限、不重复 subscribe", async () => {
  let permissionRequested = 0;
  const stub = stubEnv({ existing: SUBSCRIPTION });
  const env: WebPushEnvironment = {
    ...stub.env,
    requestPermission: async () => {
      permissionRequested += 1;
      return "granted";
    },
  };
  const result = await subscribeToWebPush({ env, vapidPublicKey: vapidKey() });

  assert.deepEqual(result, { created: false, ok: true });
  assert.equal(stub.calls.subscribe.length, 0);
  assert.equal(permissionRequested, 0, "已有订阅就不该再弹权限");
  assert.deepEqual(stub.calls.register, [SUBSCRIPTION], "重新登记让服务端拿到最新订阅");
});

test("权限被拒：直接返回 denied，且**不去 subscribe**（denied 是终态，再调只会抛）", async () => {
  const stub = stubEnv({ existing: null, permission: "denied" });
  const result = await subscribeToWebPush({ env: stub.env, vapidPublicKey: vapidKey() });

  assert.deepEqual(result, { ok: false, reason: "denied" });
  assert.equal(stub.calls.subscribe.length, 0);
  assert.equal(stub.calls.register.length, 0);
});

test("VAPID 公钥不合法：早报错，且一个浏览器 API 都不碰", async () => {
  const stub = stubEnv({ existing: null });
  for (const bad of ["", "abc", Buffer.alloc(64, 1).toString("base64url"), Buffer.alloc(65, 0).toString("base64url")]) {
    const result = await subscribeToWebPush({ env: stub.env, vapidPublicKey: bad });
    assert.equal(result.ok, false);
    assert.equal(result.ok === false ? result.reason : "", "invalid-vapid-key", `应当拒绝：${bad.slice(0, 12)}`);
  }
  assert.equal(stub.calls.getSubscription, 0);
  assert.equal(stub.calls.subscribe.length, 0);
});

test("subscribe 抛错 → subscribe-failed；getSubscription 抛错同样归类", async () => {
  const subscribeStub = stubEnv({ existing: null, subscribeError: new Error("InvalidAccessError") });
  const failed = await subscribeToWebPush({ env: subscribeStub.env, vapidPublicKey: vapidKey() });
  assert.equal(failed.ok, false);
  assert.equal(failed.ok === false ? failed.reason : "", "subscribe-failed");
  assert.match(failed.ok === false ? (failed.error ?? "") : "", /InvalidAccessError/u);

  const lookupStub = stubEnv({ getSubscriptionError: new Error("no registration") });
  const lookupFailed = await subscribeToWebPush({ env: lookupStub.env, vapidPublicKey: vapidKey() });
  assert.equal(lookupFailed.ok === false ? lookupFailed.reason : "", "subscribe-failed");
});

test("服务端登记失败必须算失败（报成功等于骗用户「通知已开」）", async () => {
  const stub = stubEnv({ existing: null, registerError: new Error("HTTP 500") });
  const result = await subscribeToWebPush({ env: stub.env, vapidPublicKey: vapidKey() });

  assert.equal(result.ok, false);
  assert.equal(result.ok === false ? result.reason : "", "register-failed");
  assert.match(result.ok === false ? (result.error ?? "") : "", /HTTP 500/u);
});

test("取消订阅：没有订阅算成功；`unsubscribe()` 返回 false 算失败", async () => {
  const none = stubEnv({ existing: null });
  assert.deepEqual(await unsubscribeFromWebPush(none.env), { created: false, ok: true });

  const stuck = stubEnv({ existing: SUBSCRIPTION });
  const env: WebPushEnvironment = {
    ...stuck.env,
    pushManager: {
      ...stuck.env.pushManager,
      getSubscription: async () => ({ toJSON: () => SUBSCRIPTION, unsubscribe: async () => false }),
    },
  };
  const failed = await unsubscribeFromWebPush(env);
  assert.equal(failed.ok === false ? failed.reason : "", "unsubscribe-failed");
});

test("能力探测：缺 ServiceWorker.ready 或缺 Notification 都算不支持", () => {
  assert.equal(isWebPushSupported({ Notification: class {}, navigator: { serviceWorker: { ready: {} } } }), true);
  assert.equal(isWebPushSupported({ navigator: { serviceWorker: { ready: {} } } }), false);
  assert.equal(isWebPushSupported({ Notification: class {}, navigator: {} }), false);
  assert.equal(isWebPushSupported({}), false);
});
