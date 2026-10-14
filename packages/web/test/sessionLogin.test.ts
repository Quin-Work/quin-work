import assert from "node:assert/strict";
import test from "node:test";
import {
  SESSION_LOGIN_PATHS,
  probeSessionLogin,
  readSsoStatus,
  ssoStartUrl,
  submitPasswordLogin,
  type SessionLoginFetch,
} from "../src/auth/sessionLogin.js";

/**
 * 自托管登录页的判定逻辑（FR-4.2 / FR-9.8）。
 *
 * 这些用例围着两件"判错就会很难查"的事：
 *   ① **探测顺序**——`/api/auth/session` 在不要求凭据的部署上同样回 401，先问它会把每个本机
 *      部署都误判成需要登录；
 *   ② **状态码到语义的映射**——429 必须显示成"稍后再试"而不是"口令错误"，
 *      否则用户会一直重试、越试越被限流。
 */

interface StubFetch {
  readonly calls: string[];
  readonly fetch: SessionLoginFetch;
}

/** 用一张"路径+方法 → 响应"表构造注入端口。 */
function stubFetch(
  routes: Record<string, { body?: unknown; headers?: Record<string, string>; status: number } | "network-error">,
): StubFetch {
  const calls: string[] = [];
  const client: SessionLoginFetch = async (url, init) => {
    const key = `${init?.method ?? "GET"} ${new URL(url, "http://localhost").pathname}`;
    calls.push(key);
    const route = routes[key];
    if (route === undefined) return { json: async () => ({ error: "not_found" }), status: 404 };
    if (route === "network-error") throw new Error("network down");
    return {
      headers: { get: (name) => route.headers?.[name.toLowerCase()] ?? null },
      json: async () => route.body ?? {},
      status: route.status,
    };
  };
  return { calls, fetch: client };
}

const GET_INFO = `GET ${SESSION_LOGIN_PATHS.serverInfo}`;
const GET_SESSION = `GET ${SESSION_LOGIN_PATHS.session}`;
const POST_LOGIN = `POST ${SESSION_LOGIN_PATHS.login}`;
const GET_SSO = `GET ${SESSION_LOGIN_PATHS.oidcStatus}`;

test("探测：不要求凭据的部署必须判成开放——先问 session 会把本机部署全挡住", async () => {
  const stub = stubFetch({
    [GET_INFO]: { status: 200 },
    // 关键前提：开放部署上 session 也是 401（本来就没有会话）。
    [GET_SESSION]: { status: 401 },
  });
  assert.deepEqual(await probeSessionLogin({ baseUrl: "", fetch: stub.fetch }), { kind: "open" });
  assert.deepEqual(stub.calls, [GET_INFO], "开放部署不该再去问 session");
});

test("探测：要求凭据且没有会话 → 需要登录；已登录 → 放行", async () => {
  const anonymous = stubFetch({ [GET_INFO]: { status: 401 }, [GET_SESSION]: { status: 401 } });
  assert.deepEqual(await probeSessionLogin({ baseUrl: "", fetch: anonymous.fetch }), { kind: "needs_login" });

  const signedIn = stubFetch({
    [GET_INFO]: { status: 401 },
    [GET_SESSION]: { body: { user: { username: "ada" } }, status: 200 },
  });
  assert.deepEqual(await probeSessionLogin({ baseUrl: "", fetch: signedIn.fetch }), { kind: "authenticated" });
});

test("探测：连不上或异常状态都不假装能登录（交给上层的错误页）", async () => {
  const down = stubFetch({ [GET_INFO]: "network-error" });
  const unreachable = await probeSessionLogin({ baseUrl: "", fetch: down.fetch });
  assert.equal(unreachable.kind, "unreachable");

  // 500 不是"需要登录"：把它当登录处理会让用户在服务故障时对着一张没用的表单输入口令。
  const broken = stubFetch({ [GET_INFO]: { status: 500 } });
  assert.equal((await probeSessionLogin({ baseUrl: "", fetch: broken.fetch })).kind, "unreachable");

  const weird = stubFetch({ [GET_INFO]: { status: 401 }, [GET_SESSION]: { status: 503 } });
  assert.equal((await probeSessionLogin({ baseUrl: "", fetch: weird.fetch })).kind, "unreachable");
});

test("口令登录：200 成功、401/400 判为凭据错误、429 带出等待秒数、其它状态不与故障混淆", async () => {
  const ok = stubFetch({ [POST_LOGIN]: { status: 200 } });
  assert.deepEqual(await submitPasswordLogin({ baseUrl: "", fetch: ok.fetch }, { password: "p", usernameOrEmail: "ada" }), {
    kind: "ok",
  });

  for (const status of [400, 401]) {
    const stub = stubFetch({ [POST_LOGIN]: { status } });
    assert.deepEqual(
      await submitPasswordLogin({ baseUrl: "", fetch: stub.fetch }, { password: "p", usernameOrEmail: "ada" }),
      { kind: "invalid" },
    );
  }

  const limited = stubFetch({ [POST_LOGIN]: { headers: { "retry-after": "37" }, status: 429 } });
  assert.deepEqual(
    await submitPasswordLogin({ baseUrl: "", fetch: limited.fetch }, { password: "p", usernameOrEmail: "ada" }),
    { kind: "rate_limited", retryAfterSeconds: 37 },
  );

  // 服务端一定会给 Retry-After；拿不到时退化成 60 秒，而不是显示成"口令错误"。
  const limitedNoHeader = stubFetch({ [POST_LOGIN]: { status: 429 } });
  assert.deepEqual(
    await submitPasswordLogin({ baseUrl: "", fetch: limitedNoHeader.fetch }, { password: "p", usernameOrEmail: "ada" }),
    { kind: "rate_limited", retryAfterSeconds: 60 },
  );

  const down = stubFetch({ [POST_LOGIN]: "network-error" });
  assert.equal(
    (await submitPasswordLogin({ baseUrl: "", fetch: down.fetch }, { password: "p", usernameOrEmail: "ada" })).kind,
    "unreachable",
  );

  const serverError = stubFetch({ [POST_LOGIN]: { status: 500 } });
  assert.equal(
    (await submitPasswordLogin({ baseUrl: "", fetch: serverError.fetch }, { password: "p", usernameOrEmail: "ada" })).kind,
    "unreachable",
  );
});

test("登录请求体是 JSON、方法是 POST（服务端读的就是这两个字段）", async () => {
  let captured: { body?: string; method?: string } | undefined;
  const fetch: SessionLoginFetch = async (_url, init) => {
    captured = { ...(init?.body === undefined ? {} : { body: init.body }), ...(init?.method === undefined ? {} : { method: init.method }) };
    return { json: async () => ({}), status: 200 };
  };
  await submitPasswordLogin({ baseUrl: "", fetch }, { password: "s3cret", usernameOrEmail: "ada@example.com" });
  assert.equal(captured?.method, "POST");
  assert.deepEqual(JSON.parse(captured?.body as string), { password: "s3cret", usernameOrEmail: "ada@example.com" });
});

test("SSO 状态：只在 enabled:true 时显示入口；404（未注册）与故障都降级为不显示", async () => {
  const enabled = stubFetch({ [GET_SSO]: { body: { enabled: true, issuer: "https://idp.test" }, status: 200 } });
  assert.deepEqual(await readSsoStatus({ baseUrl: "", fetch: enabled.fetch }), {
    enabled: true,
    issuer: "https://idp.test",
  });

  const disabled = stubFetch({ [GET_SSO]: { body: { enabled: false }, status: 200 } });
  assert.deepEqual(await readSsoStatus({ baseUrl: "", fetch: disabled.fetch }), { enabled: false });

  for (const status of [404, 500]) {
    const stub = stubFetch({ [GET_SSO]: { status } });
    assert.deepEqual(await readSsoStatus({ baseUrl: "", fetch: stub.fetch }), { enabled: false });
  }
  // 探测失败不能让口令登录也一起不可用。
  const down = stubFetch({ [GET_SSO]: "network-error" });
  assert.deepEqual(await readSsoStatus({ baseUrl: "", fetch: down.fetch }), { enabled: false });
});

test("SSO 入口是整页跳转地址：baseUrl 前缀与斜杠都要处理对（部署在子路径下）", () => {
  assert.equal(ssoStartUrl({ baseUrl: "", fetch: stubFetch({}).fetch }), SESSION_LOGIN_PATHS.oidcStart);
  assert.equal(
    ssoStartUrl({ baseUrl: "https://team.example.com/", fetch: stubFetch({}).fetch }),
    "https://team.example.com/api/auth/oidc/start",
  );
  assert.equal(
    ssoStartUrl({ baseUrl: "https://team.example.com/luan", fetch: stubFetch({}).fetch }),
    "https://team.example.com/luan/api/auth/oidc/start",
  );
});
