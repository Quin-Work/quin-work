import assert from "node:assert/strict";
import { createECDH } from "node:crypto";
import test from "node:test";
import { WEB_PUSH_NOTIFY_PATH, WEB_PUSH_PUBLIC_KEY_PATH, WEB_PUSH_SUBSCRIPTIONS_PATH } from "@luan/shared";
import { createWebPushWiring } from "../src/webPushWiring.js";

/**
 * Web 端推送接线（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 这一层是"设置页开关"唯一要调的东西，所以它必须在 Node 里测干净。钉住四件事：
 *   ① 顺序：**先取公钥**再弹权限（公钥拿不到就到此为止，别让用户以为是自己拒绝了）；
 *   ② 凭据口径：`/api/*` 认 cookie（`credentials: "same-origin"`），**不发** Bearer；
 *   ③ 注销是两件事：先记住 endpoint → 再取消浏览器订阅 → 最后通知服务端；
 *   ④ 环境不支持时**一个请求都不发**。
 */

/** 一个能过校验的订阅对象（endpoint 必须 https）。 */
function subscriptionJson(): { endpoint: string; keys: { auth: string; p256dh: string } } {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return {
    endpoint: "https://push.example.net/send/abc",
    keys: {
      auth: Buffer.alloc(16, 7).toString("base64url"),
      p256dh: Buffer.from(ecdh.getPublicKey()).toString("base64url"),
    },
  };
}

const PUBLIC_KEY = (() => {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  return Buffer.from(ecdh.getPublicKey()).toString("base64url");
})();

interface Harness {
  readonly calls: Array<{ init?: RequestInit | undefined; url: string }>;
  readonly fetchImpl: (url: string, init: RequestInit) => Promise<Response>;
  readonly getRegistration: () => Promise<ServiceWorkerRegistration>;
  readonly unsubscribed: () => number;
}

function harness(options: {
  readonly existing?: boolean;
  readonly publicKey?: { body?: unknown; status: number };
}): Harness {
  const calls: Array<{ init?: RequestInit | undefined; url: string }> = [];
  const json = subscriptionJson();
  let unsubscribes = 0;
  const subscription = {
    endpoint: json.endpoint,
    toJSON: () => json,
    unsubscribe: async () => {
      unsubscribes += 1;
      return true;
    },
  };
  const registration = {
    pushManager: {
      getSubscription: async () => (options.existing === false ? null : subscription),
      subscribe: async () => subscription,
    },
  } as unknown as ServiceWorkerRegistration;

  return {
    calls,
    fetchImpl: async (url, init) => {
      calls.push({ init, url });
      if (url === WEB_PUSH_PUBLIC_KEY_PATH) {
        const status = options.publicKey?.status ?? 200;
        return new Response(JSON.stringify(options.publicKey?.body ?? { publicKey: PUBLIC_KEY }), {
          headers: { "content-type": "application/json" },
          status,
        });
      }
      if (url === WEB_PUSH_SUBSCRIPTIONS_PATH && init.method === "POST") return new Response(null, { status: 204 });
      if (url === WEB_PUSH_SUBSCRIPTIONS_PATH && init.method === "DELETE") return new Response(null, { status: 204 });
      if (url === WEB_PUSH_NOTIFY_PATH) return new Response(JSON.stringify({ delivered: 1 }), { status: 200 });
      return new Response(null, { status: 404 });
    },
    getRegistration: async () => registration,
    unsubscribed: () => unsubscribes,
  };
}

/** 让 `isWebPushSupported()` 在当前进程返回真（Node 默认没有 ServiceWorker 与 Notification）。 */
function withBrowserGlobals<T>(run: () => Promise<T>): Promise<T> {
  // Node 24 的 `globalThis.navigator` 是**只读 getter**：直接赋值会抛
  // `Cannot set property navigator`。必须用 defineProperty 并在结束后还原描述符。
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const notificationDescriptor = Object.getOwnPropertyDescriptor(globalThis, "Notification");
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { serviceWorker: { ready: Promise.resolve(undefined) } },
    writable: true,
  });
  Object.defineProperty(globalThis, "Notification", {
    configurable: true,
    value: class {
      static async requestPermission(): Promise<NotificationPermission> {
        return "granted";
      }
    },
    writable: true,
  });

  return run().finally(() => {
    if (navigatorDescriptor) Object.defineProperty(globalThis, "navigator", navigatorDescriptor);
    else Reflect.deleteProperty(globalThis, "navigator");
    if (notificationDescriptor) Object.defineProperty(globalThis, "Notification", notificationDescriptor);
    else Reflect.deleteProperty(globalThis, "Notification");
  });
}

test("环境不支持时：supported() 为假，enable/disable 都不发请求", async () => {
  const stub = harness({});
  const wiring = createWebPushWiring({ fetchImpl: stub.fetchImpl, getRegistration: stub.getRegistration });
  assert.equal(wiring.supported(), false, "Node 里默认没有 ServiceWorker/Notification");
  assert.deepEqual(await wiring.enable(), { ok: false, reason: "unsupported" });
  assert.deepEqual(await wiring.disable(), { ok: false, reason: "unsupported" });
  assert.equal(stub.calls.length, 0, "不支持时一个请求都不该发");
  assert.equal(await wiring.isEnabled(), false);
});

test("enable：先取公钥（带 cookie）再订阅并登记", async () => {
  await withBrowserGlobals(async () => {
    const stub = harness({ existing: false });
    const wiring = createWebPushWiring({ fetchImpl: stub.fetchImpl, getRegistration: stub.getRegistration });

    const result = await wiring.enable();
    assert.deepEqual(result, { created: true, ok: true });

    assert.equal(stub.calls[0]?.url, WEB_PUSH_PUBLIC_KEY_PATH, "第一步必须是取公钥");
    assert.equal(stub.calls[0]?.init?.credentials, "same-origin", "/api/* 认 cookie，不发 Bearer");
    assert.equal(stub.calls[1]?.url, WEB_PUSH_SUBSCRIPTIONS_PATH);
    assert.equal(stub.calls[1]?.init?.method, "POST");
    assert.equal(stub.calls[1]?.init?.credentials, "same-origin");
    const body = JSON.parse(String(stub.calls[1]?.init?.body)) as { endpoint: string };
    assert.equal(body.endpoint, subscriptionJson().endpoint);
    // 登记请求里不该出现凭据头（那会让"凭据只走 cookie"的口径分叉）。
    const headers = (stub.calls[1]?.init?.headers ?? {}) as Record<string, string>;
    assert.equal(headers.authorization, undefined);
  });
});

test("enable：公钥拿不到就停在那一步（不弹权限、不订阅）", async () => {
  await withBrowserGlobals(async () => {
    for (const keyResponse of [
      { status: 401 },
      { status: 500 },
      { body: { publicKey: "" }, status: 200 },
      { body: { nope: true }, status: 200 },
    ]) {
      const stub = harness({ existing: false, publicKey: keyResponse });
      const wiring = createWebPushWiring({ fetchImpl: stub.fetchImpl, getRegistration: stub.getRegistration });
      const result = await wiring.enable();
      assert.equal(result.ok, false);
      assert.equal(result.ok === false ? result.reason : "", "public-key-unavailable");
      assert.equal(stub.calls.length, 1, "只应有取公钥那一个请求");
    }
  });
});

test("disable：先记住 endpoint → 再取消浏览器订阅 → 最后通知服务端", async () => {
  await withBrowserGlobals(async () => {
    const stub = harness({ existing: true });
    // 记录调用顺序：取消订阅之后 `getSubscription()` 会变成 null，顺序错了这条就会失败。
    const order: string[] = [];
    const originalGet = stub.getRegistration;
    const getRegistration = async (): Promise<ServiceWorkerRegistration> => {
      const registration = await originalGet();
      return {
        pushManager: {
          getSubscription: async () => {
            if (stub.unsubscribed() > 0) return null;
            order.push("getSubscription");
            return await registration.pushManager.getSubscription();
          },
        },
      } as unknown as ServiceWorkerRegistration;
    };

    const wiring = createWebPushWiring({ fetchImpl: stub.fetchImpl, getRegistration });
    const result = await wiring.disable();

    assert.deepEqual(result, { created: false, ok: true });
    // 不变量是「所有 getSubscription 都发生在取消之前」：取 endpoint 与
    // `unsubscribeFromWebPush` 内部各查一次，两次都必须在 unsubscribe 之前。
    // 顺序写错的表现很具体：DELETE 的 body 会变成空的 endpoint（服务端 400）。
    assert.ok(order.length >= 1, "必须先查过订阅");
    assert.equal(stub.unsubscribed(), 1);
    assert.equal(stub.calls.length, 1);
    assert.equal(stub.calls[0]?.init?.method, "DELETE");
    assert.deepEqual(JSON.parse(String(stub.calls[0]?.init?.body)), {
      endpoint: subscriptionJson().endpoint,
    });
  });
});

test("isEnabled：反映浏览器当前有没有订阅", async () => {
  await withBrowserGlobals(async () => {
    const withSubscription = harness({ existing: true });
    assert.equal(
      await createWebPushWiring({
        fetchImpl: withSubscription.fetchImpl,
        getRegistration: withSubscription.getRegistration,
      }).isEnabled(),
      true,
    );
    const withoutSubscription = harness({ existing: false });
    assert.equal(
      await createWebPushWiring({
        fetchImpl: withoutSubscription.fetchImpl,
        getRegistration: withoutSubscription.getRegistration,
      }).isEnabled(),
      false,
    );
  });
});

test("notify：把成品文案交给同源服务端扇出（带 cookie，不发 Bearer）", async () => {
  await withBrowserGlobals(async () => {
    const stub = harness({ existing: true });
    const wiring = createWebPushWiring({ fetchImpl: stub.fetchImpl, getRegistration: stub.getRegistration });

    await wiring.notify({ body: "会话「重构登录」已完成", tag: "luan-session-s1", title: "Luan Work" });

    assert.equal(stub.calls.length, 1);
    const call = stub.calls[0]!;
    assert.equal(call.url, WEB_PUSH_NOTIFY_PATH);
    assert.equal(call.init?.method, "POST");
    assert.equal(call.init?.credentials, "same-origin");
    assert.deepEqual(JSON.parse(String(call.init?.body)), {
      body: "会话「重构登录」已完成",
      tag: "luan-session-s1",
      title: "Luan Work",
      url: "/",
    });
  });
});

test("notify：失败与网络异常都只留痕，不向调用方抛（不能打断任务生命周期回调）", async () => {
  await withBrowserGlobals(async () => {
    for (const fetchImpl of [
      async (url: string) => (url === WEB_PUSH_NOTIFY_PATH ? new Response(null, { status: 500 }) : new Response("{}")),
      async (url: string) => {
        if (url === WEB_PUSH_NOTIFY_PATH) throw new Error("ECONNREFUSED");
        return new Response("{}");
      },
    ]) {
      const wiring = createWebPushWiring({ fetchImpl, getRegistration: harness({}).getRegistration });
      await assert.doesNotReject(async () => wiring.notify({ body: "x", title: "Luan Work" }));
    }
  });
});
