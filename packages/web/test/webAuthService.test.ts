import assert from "node:assert/strict";
import test from "node:test";
import { SESSION_LOGIN_PATHS, type SessionLoginFetch } from "../src/auth/sessionLogin.js";
import { WebAuthService } from "../src/auth/webAuthService.js";
import { createWebLuanAuthConfig } from "../src/auth/webLuanAuth.js";

/**
 * 自托管 Web 登录服务（FR-4.15）。
 *
 * 这条链路的两处关键取舍：
 *   ① **登录是整页跳转**，不是 fetch——`/api/auth/oidc/start` 会 302 到 IdP，跟过去会被 CORS 挡；
 *   ② **回调页只核实会话**，不再换令牌——令牌交换在实例服务端完成，浏览器只拿 HttpOnly cookie。
 */

const CONFIG = createWebLuanAuthConfig({ VITE_LUAN_BASE_URL: "https://work.example.com" });

interface StubFetch {
  readonly calls: string[];
  readonly fetch: SessionLoginFetch;
}

function stubFetch(
  routes: Record<string, { body?: unknown; status: number } | "network-error">,
): StubFetch {
  const calls: string[] = [];
  const fetchImpl: SessionLoginFetch = async (url, init) => {
    const key = `${init?.method ?? "GET"} ${new URL(url, "http://localhost").pathname}`;
    calls.push(key);
    const route = routes[key];
    if (route === undefined) return { json: async () => ({ error: "not_found" }), status: 404 };
    if (route === "network-error") throw new Error("network down");
    return { json: async () => route.body ?? {}, status: route.status };
  };
  return { calls, fetch: fetchImpl };
}

/** 返回地址存在 sessionStorage 里；Node 里没有它，注入一个 Map 版实现。 */
function createStorage() {
  const store = new Map<string, string>();
  return {
    store,
    storage: {
      getItem: (key: string) => store.get(key) ?? null,
      removeItem: (key: string) => void store.delete(key),
      setItem: (key: string, value: string) => void store.set(key, value),
    },
  };
}

function createRuntime(href = "https://work.example.com/share/abc") {
  const assigned: string[] = [];
  return {
    assigned,
    runtime: {
      assign: (url: string) => void assigned.push(url),
      getCurrentHref: () => href,
      getCurrentOrigin: () => new URL(href).origin,
    },
  };
}

const GET_SSO = `GET ${SESSION_LOGIN_PATHS.oidcStatus}`;
const GET_SESSION = `GET ${SESSION_LOGIN_PATHS.session}`;
const POST_LOGOUT = `POST ${SESSION_LOGIN_PATHS.logout}`;

test("登录：SSO 可用时整页跳到实例的 SSO 入口，并带上返回地址", async () => {
  const stub = stubFetch({ [GET_SSO]: { body: { enabled: true }, status: 200 } });
  const { assigned, runtime } = createRuntime();
  const { storage } = createStorage();
  const service = new WebAuthService({ config: CONFIG, fetch: stub.fetch, runtime, storage });

  await service.startLogin({ appReturnTo: "https://work.example.com/share/abc" });
  assert.deepEqual(stub.calls, [GET_SSO]);
  assert.deepEqual(assigned, ["https://work.example.com/api/auth/oidc/start?next=%2Fshare%2Fabc"]);
});

test("登录：SSO 未启用时回实例登录页（口令表单在那里），不至于把用户送进 404", async () => {
  const stub = stubFetch({ [GET_SSO]: { body: { enabled: false }, status: 200 } });
  const { assigned, runtime } = createRuntime();
  const { storage } = createStorage();
  const service = new WebAuthService({ config: CONFIG, fetch: stub.fetch, runtime, storage });

  await service.startLogin({ appReturnTo: "https://work.example.com/share/abc" });
  assert.deepEqual(assigned, ["https://work.example.com/"]);
});

test("登录：显式选账号入口时不再探测 SSO（少一次往返）", async () => {
  const stub = stubFetch({ [GET_SSO]: { body: { enabled: true }, status: 200 } });
  const { assigned, runtime } = createRuntime();
  const { storage } = createStorage();
  const service = new WebAuthService({ config: CONFIG, fetch: stub.fetch, runtime, storage });

  await service.startLogin({ appReturnTo: "/share/abc", mode: "account" });
  assert.deepEqual(stub.calls, []);
  assert.deepEqual(assigned, ["https://work.example.com/"]);
});

test("回调：会话已建立就成功，并按记下的返回地址回到原页", async () => {
  const stub = stubFetch({
    [GET_SESSION]: {
      body: { user: { displayName: "Lin", userId: "u1", username: "lin" } },
      status: 200,
    },
  });
  const { runtime } = createRuntime();
  const { storage } = createStorage();
  const service = new WebAuthService({ config: CONFIG, fetch: stub.fetch, runtime, storage });

  await service.startLogin({ appReturnTo: "/share/abc", mode: "account" });
  const result = await service.handleCallback("https://work.example.com/share/callback?state=abc");
  assert.equal(result?.userInfo.id, "u1");
  assert.equal(result?.userInfo.displayName, "Lin");
  assert.equal(result?.appReturnTo, "/share/abc");
});

test("回调：实例没建立会话时失败，不假装登录成功", async () => {
  const stub = stubFetch({ [GET_SESSION]: { status: 401 } });
  const { runtime } = createRuntime();
  const { storage } = createStorage();
  const service = new WebAuthService({ config: CONFIG, fetch: stub.fetch, runtime, storage });

  await assert.rejects(
    () => service.handleCallback("https://work.example.com/share/callback"),
    /did not establish a session/u,
  );
});

test("回调：IdP 明确拒绝时把错误码带出来（不是静默回首页）", async () => {
  const stub = stubFetch({ [GET_SESSION]: { status: 200 } });
  const { runtime } = createRuntime();
  const { storage } = createStorage();
  const service = new WebAuthService({ config: CONFIG, fetch: stub.fetch, runtime, storage });

  await assert.rejects(
    () => service.handleCallback("https://work.example.com/share/callback?error=access_denied"),
    /access_denied/u,
  );
});

test("无会话探测：网络不通按未登录处理，不把网络故障混成登录态", async () => {
  const stub = stubFetch({ [GET_SESSION]: "network-error" });
  const { runtime } = createRuntime();
  const { storage } = createStorage();
  const service = new WebAuthService({ config: CONFIG, fetch: stub.fetch, runtime, storage });

  assert.equal(await service.restoreCachedSession(), null);
  assert.equal(service.getLuanJwtToken(), null, "会话是 HttpOnly cookie，脚本里没有 bearer 令牌");
});

test("退出登录：POST 到实例的登出端点；失败不抛错（不把页面卡住）", async () => {
  const stub = stubFetch({ [POST_LOGOUT]: { status: 204 } });
  const { runtime } = createRuntime();
  const { storage } = createStorage();
  const service = new WebAuthService({ config: CONFIG, fetch: stub.fetch, runtime, storage });
  await service.logout();
  assert.deepEqual(stub.calls, [POST_LOGOUT]);

  const down = stubFetch({ [POST_LOGOUT]: "network-error" });
  const failing = new WebAuthService({ config: CONFIG, fetch: down.fetch, runtime, storage });
  await assert.doesNotReject(() => failing.logout());
});
