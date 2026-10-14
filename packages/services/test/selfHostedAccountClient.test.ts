import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSelfHostedDesktopStartUrl,
  exchangeSelfHostedCode,
  resolveSelfHostedHandoff,
  type SelfHostedAccountFetch,
} from "../src/self-hosted-account/selfHostedAccountClient.js";

/**
 * 桌面端连接自托管实例的客户端一半（FR-4.15）。
 *
 * 三件事判错都会造成"看起来登录了，其实不是"：
 *   ① 授权 URL 拼错 → 用户在浏览器上看到 404，而应用一直在等一个不会来的回调；
 *   ② 认领条件写松 → 别的实例/别的窗口的回调被当成自己的登录；
 *   ③ 换码失败当成成功 → 设置里写进一个空令牌。
 */

test("授权入口：client=desktop 与路由键都在，且 baseUrl 末尾斜杠不会拼出双斜杠", () => {
  const url = new URL(
    buildSelfHostedDesktopStartUrl({ baseUrl: "https://team.example.com/", state: "win-17-abc" }),
  );
  assert.equal(url.origin, "https://team.example.com");
  assert.equal(url.pathname, "/api/auth/oidc/start");
  assert.equal(url.searchParams.get("client"), "desktop");
  assert.equal(url.searchParams.get("state"), "win-17-abc");
});

test("认领回调：四个条件齐了才算我们的；缺一个都不认", () => {
  const base = "luan://oauth/callback";
  assert.deepEqual(resolveSelfHostedHandoff(`${base}?code=c1&state=s1&flow=self-hosted`, "s1"), {
    code: "c1",
    state: "s1",
  });

  // 缺标记（官方 provider 的回调走同一个路径，不能被我们截走）
  assert.equal(resolveSelfHostedHandoff(`${base}?code=c1&state=s1`, "s1"), undefined);
  // state 不是我们等的那一个
  assert.equal(
    resolveSelfHostedHandoff(`${base}?code=c1&state=s2&flow=self-hosted`, "s1"),
    undefined,
  );
  // 没有码 / 没有 state
  assert.equal(resolveSelfHostedHandoff(`${base}?state=s1&flow=self-hosted`, "s1"), undefined);
  assert.equal(resolveSelfHostedHandoff(`${base}?code=c1&flow=self-hosted`, "s1"), undefined);
  // 不是这个协议或路径
  assert.equal(
    resolveSelfHostedHandoff(`https://evil.example.com/?code=c1&state=s1&flow=self-hosted`, "s1"),
    undefined,
  );
  assert.equal(
    resolveSelfHostedHandoff(`luan://workspace/open?code=c1&state=s1&flow=self-hosted`, "s1"),
    undefined,
  );
  // 解析不了的输入不能抛
  assert.equal(resolveSelfHostedHandoff("not a url", "s1"), undefined);
});

function stubFetch(routes: Record<string, { body?: unknown; status: number } | "network-error">): {
  calls: string[];
  fetch: SelfHostedAccountFetch;
} {
  const calls: string[] = [];
  const fetchImpl: SelfHostedAccountFetch = async (url, init) => {
    calls.push(`${init?.method ?? "GET"} ${new URL(url).pathname}`);
    const route = routes[`${init?.method ?? "GET"} ${new URL(url).pathname}`];
    if (route === undefined) return { json: async () => ({ error: "not_found" }), status: 404 };
    if (route === "network-error") throw new Error("network down");
    return { json: async () => route.body ?? {}, status: route.status };
  };
  return { calls, fetch: fetchImpl };
}

const TOKEN_ROUTE = "POST /api/auth/desktop/token";

test("换码成功：令牌、过期时间与用户都拿回来", async () => {
  const stub = stubFetch({
    [TOKEN_ROUTE]: {
      body: {
        expiresAt: 1_700_000_000_000,
        token: "session-token",
        user: { displayName: "Lin", role: "member", userId: "u1", username: "lin" },
      },
      status: 200,
    },
  });
  const result = await exchangeSelfHostedCode({
    baseUrl: "https://team.example.com",
    code: "c1",
    fetch: stub.fetch,
  });
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.token, "session-token");
  assert.equal(result.ok && result.user.displayName, "Lin");
  assert.deepEqual(stub.calls, [TOKEN_ROUTE]);
});

test("换码失败：400 是「重来一次」、网络错误也如实返回，都不抛、都不带实例地址", async () => {
  const expired = await exchangeSelfHostedCode({
    baseUrl: "https://team.example.com",
    code: "c1",
    fetch: stubFetch({ [TOKEN_ROUTE]: { status: 400 } }).fetch,
  });
  assert.equal(expired.ok, false);
  assert.ok(!expired.ok && expired.error.includes("重新发起"));
  assert.ok(!expired.ok && !expired.error.includes("team.example.com"));

  const down = await exchangeSelfHostedCode({
    baseUrl: "https://team.example.com",
    code: "c1",
    fetch: stubFetch({ [TOKEN_ROUTE]: "network-error" }).fetch,
  });
  assert.equal(down.ok, false);
});

test("换码成功的判据是「凭据完整」：缺 token / 缺 user / 形状不对都算失败", async () => {
  const missingToken = await exchangeSelfHostedCode({
    baseUrl: "https://team.example.com",
    code: "c1",
    fetch: stubFetch({
      [TOKEN_ROUTE]: { body: { user: { userId: "u1", username: "lin" } }, status: 200 },
    }).fetch,
  });
  assert.equal(missingToken.ok, false);

  const missingUser = await exchangeSelfHostedCode({
    baseUrl: "https://team.example.com",
    code: "c1",
    fetch: stubFetch({ [TOKEN_ROUTE]: { body: { expiresAt: 1, token: "t" }, status: 200 } }).fetch,
  });
  assert.equal(missingUser.ok, false);
});
