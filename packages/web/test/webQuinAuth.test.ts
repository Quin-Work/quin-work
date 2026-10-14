import assert from "node:assert/strict";
import test from "node:test";
import {
  WEB_AUTH_RETURN_TARGET_KEY,
  buildLogoutUrl,
  buildSessionUrl,
  buildSsoStartUrl,
  createWebQuinAuthConfig,
  rememberReturnTarget,
  resolveWebAuthBaseUrl,
  sanitizeWebReturnTarget,
  takeReturnTarget,
  webAuthEndpointUrl,
} from "../src/auth/webQuinAuth.js";

/**
 * 自托管 Web 登录的地址解析（FR-4.15）。
 *
 * 两件"判错就很难查"的事：
 *   ① **基础地址**判错 → 登录页指向一个不存在的实例，用户看到的是 404 或跨域报错，
 *      而代码里一切正常；
 *   ② **返回地址**放行了跨站值 → 实例就成了开放重定向的跳板。
 */

test("基础地址：VITE_QUIN_BASE_URL 优先，其次 ENDPOINT_ORIGIN，再回退页面 origin", () => {
  assert.equal(
    resolveWebAuthBaseUrl(
      {
        VITE_QUIN_BASE_URL: "https://work.example.com/",
        VITE_QUIN_ENDPOINT_ORIGIN: "https://other.example.com",
      },
      "http://localhost:5173",
    ),
    "https://work.example.com",
  );
  assert.equal(
    resolveWebAuthBaseUrl(
      { VITE_QUIN_ENDPOINT_ORIGIN: "https://work.example.com/api/" },
      "http://localhost:5173",
    ),
    "https://work.example.com",
  );
  assert.equal(resolveWebAuthBaseUrl({}, "http://localhost:5173/"), "http://localhost:5173");
});

test("基础地址：配错了不抛错，回退页面 origin（登录页不该因为一个环境变量打不开）", () => {
  assert.equal(
    resolveWebAuthBaseUrl({ VITE_QUIN_BASE_URL: "not a url" }, "http://localhost:5173"),
    "http://localhost:5173",
  );
});

test("基地址：都没有时用产品默认域名", () => {
  assert.equal(resolveWebAuthBaseUrl({}, ""), "https://www.quinwork.com");
});

test("端点 URL：baseUrl 末尾的斜杠不会拼出双斜杠", () => {
  const config = createWebQuinAuthConfig({ VITE_QUIN_BASE_URL: "https://work.example.com/" });
  assert.equal(
    webAuthEndpointUrl(config, "/api/server-info"),
    "https://work.example.com/api/server-info",
  );
  assert.equal(buildSessionUrl(config), "https://work.example.com/api/auth/session");
  assert.equal(buildLogoutUrl(config), "https://work.example.com/api/auth/logout");
});

test("SSO 入口：带上编码后的返回地址；不传时保持干净", () => {
  const config = createWebQuinAuthConfig({ VITE_QUIN_BASE_URL: "https://work.example.com" });
  assert.equal(buildSsoStartUrl(config), "https://work.example.com/api/auth/oidc/start");
  assert.equal(
    buildSsoStartUrl(config, "/share/abc?x=1"),
    "https://work.example.com/api/auth/oidc/start?next=%2Fshare%2Fabc%3Fx%3D1",
  );
});

test("返回地址：站内路径放行，协议相对与跨站拒绝", () => {
  assert.equal(sanitizeWebReturnTarget("/share/abc"), "/share/abc");
  assert.equal(sanitizeWebReturnTarget("//evil.example.com"), undefined);
  assert.equal(sanitizeWebReturnTarget("https://evil.example.com/x"), undefined);
  assert.equal(sanitizeWebReturnTarget("javascript:alert(1)"), undefined);
  assert.equal(sanitizeWebReturnTarget(""), undefined);
});

test("返回地址：同源绝对地址降级成路径，dev 私有网段按配置放行", () => {
  assert.equal(
    sanitizeWebReturnTarget("https://work.example.com/share/abc", {
      currentOrigin: "https://work.example.com",
    }),
    "/share/abc",
  );
  assert.equal(
    sanitizeWebReturnTarget("http://192.168.1.9:5173/share/abc", {
      currentOrigin: "http://localhost:5173",
    }),
    undefined,
  );
  assert.equal(
    sanitizeWebReturnTarget("http://192.168.1.9:5173/share/abc", {
      allowDevOrigin: "http://192.168.1.9:5173",
      currentOrigin: "http://localhost:5173",
    }),
    "http://192.168.1.9:5173/share/abc",
  );
});

test("返回地址：跨整页跳转靠 sessionStorage 记住，且只能消费一次", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    removeItem: (key: string) => void store.delete(key),
    setItem: (key: string, value: string) => void store.set(key, value),
  };
  rememberReturnTarget("/share/abc", storage);
  assert.equal(store.get(WEB_AUTH_RETURN_TARGET_KEY), "/share/abc");
  assert.equal(takeReturnTarget(storage), "/share/abc");
  assert.equal(takeReturnTarget(storage), undefined, "消费过就不该再回来一次");
});

test("返回地址：写不进去（隐私模式）也不抛错", () => {
  const hostile = {
    getItem: () => null,
    removeItem: () => undefined,
    setItem: () => {
      throw new Error("quota exceeded");
    },
  };
  assert.doesNotThrow(() => {
    rememberReturnTarget("/share/abc", hostile);
  });
});
