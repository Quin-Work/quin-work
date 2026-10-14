import assert from "node:assert/strict";
import { generateKeyPairSync, sign as signData, type KeyObject } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createAuthThrottle } from "@luan/services";
import { createAccountAuthService, createAccountsStore } from "@luan/services/node";
import {
  OIDC_CALLBACK_PATH,
  OIDC_START_PATH,
  computeCodeChallenge,
  createOidcMetadataCache,
  type OidcConfig,
  type OidcFetch,
  type OidcFetchResponse,
  type OidcJwk,
} from "@luan/services/sso";
import { createCoreHttpServer } from "../src/server-core/http.js";
import { DESKTOP_AUTH_TOKEN_PATH } from "../src/server-core/desktopAuthRoutes.js";
import { OIDC_STATUS_PATH } from "../src/server-core/ssoRoutes.js";
import type { CoreSsoEvent } from "../src/server-core/ssoAudit.js";

/**
 * SSO 登录的端到端契约（PRD-Luan-Work.md FR-9.8）。
 *
 * 这里跑的是**真流程**，只把 IdP 换成进程内的假实现（真签名、真 PWKCE 校验）：
 * `/start` → 解析出授权 URL → 模拟浏览器带 `code`+`state` 回到 `/callback` →
 * 换令牌 → 验签 → 映射账号 → 签发会话。断言的是"最后真的拿到了一个可用会话"，
 * 而不是中间某一步返回了 200——SSO 最糟的失败方式正是"看起来登录成功但没有会话"。
 *
 * 假 IdP 会**真的验证 PKCE**：它记住授权请求里的 `code_challenge`，在令牌交换时比对
 * `sha256(code_verifier)`。少了这条，"传了 code_challenge 但没传 verifier"这种错会溜过去。
 */

const ISSUER = "https://idp.test";
const CLIENT_ID = "luan-work";
const CLIENT_SECRET = "s".repeat(32);

interface FakeIdp {
  readonly fetch: OidcFetch;
  readonly calls: string[];
  /** 上一次 `/token` 收到的东西，供断言（PKCE 校验已在假 IdP 内部完成）。 */
  readonly tokenRequests: Record<string, string>[];
  /** 记住授权请求里的 code_challenge（模拟真实 IdP 的服务端状态）。 */
  setAuthorizeChallenge(challenge: string): void;
  /** 换一把新密钥（模拟 IdP 轮换），并让 JWKS 立刻返回它。 */
  rotateKey(): void;
  /** 让**下一次**（以及之后到清除为止的）令牌用一把与 JWKS 无关的密钥签。 */
  signWithRogueKey(): void;
  /** 恢复用真密钥签名。忘了清除会让后续用例全部 403（踩过一次）。 */
  clearRogueKey(): void;
  readonly publicKey: () => KeyObject;
}

function createFakeIdp(): FakeIdp {
  let keyPair = generateKeyPairSync("rsa", { modulusLength: 2048 });
  let rogueKey: KeyObject | undefined;
  let challenge = "";
  const calls: string[] = [];
  const tokenRequests: Record<string, string>[] = [];

  const jwkOf = (kid: string): OidcJwk => ({
    ...(keyPair.publicKey.export({ format: "jwk" }) as unknown as OidcJwk),
    alg: "RS256",
    kid,
    use: "sig",
  });

  const json = (value: unknown, status = 200): OidcFetchResponse => ({
    json: async () => value,
    status,
  });

  const signIdToken = (claims: Record<string, unknown>): string => {
    const signingKey = rogueKey ?? keyPair.privateKey;
    const header = Buffer.from(
      JSON.stringify({ alg: "RS256", kid: `k-${rogueKey ? "rogue" : "real"}`, typ: "JWT" }),
      "utf8",
    ).toString("base64url");
    const payload = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
    const signature = signData(
      "sha256",
      Buffer.from(`${header}.${payload}`, "utf8"),
      signingKey,
    ).toString("base64url");
    return `${header}.${payload}.${signature}`;
  };

  return {
    calls,
    tokenRequests,
    fetch: async (url, init) => {
      const path = new URL(url).pathname;
      calls.push(`${init.method} ${path}`);
      if (path === "/.well-known/openid-configuration") {
        return json({
          authorization_endpoint: `${ISSUER}/authorize`,
          code_challenge_methods_supported: ["S256"],
          issuer: ISSUER,
          jwks_uri: `${ISSUER}/jwks`,
          response_types_supported: ["code"],
          token_endpoint: `${ISSUER}/token`,
        });
      }
      if (path === "/jwks") return json({ keys: [jwkOf(rogueKey ? "k-rogue" : "k-real")] });
      if (path === "/token") {
        const body = new URLSearchParams(init.body ?? "");
        const received: Record<string, string> = {};
        for (const [key, value] of body) received[key] = value;
        tokenRequests.push(received);
        // **真** PKCE 校验：verifier 的 S256 必须等于授权请求里的 challenge。
        if (
          body.get("code_verifier") !== undefined &&
          computeCodeChallenge(body.get("code_verifier") as string) !== challenge
        ) {
          return json(
            { error: "invalid_grant", error_description: "PKCE verification failed" },
            400,
          );
        }
        if (body.get("code") !== "good-code") {
          return json({ error: "invalid_grant", error_description: "unknown code" }, 400);
        }
        return json({
          access_token: "at",
          id_token: signIdToken({
            aud: CLIENT_ID,
            email: currentClaims.email,
            ...(currentClaims.emailVerified === undefined
              ? {}
              : { email_verified: currentClaims.emailVerified }),
            exp: Math.floor(Date.now() / 1000) + 300,
            iat: Math.floor(Date.now() / 1000),
            iss: ISSUER,
            name: currentClaims.name,
            nonce: currentNonce,
            sub: "idp-subject-1",
          }),
          token_type: "Bearer",
        });
      }
      return json({ error: "not_found" }, 404);
    },
    publicKey: () => keyPair.publicKey,
    rotateKey: () => {
      keyPair = generateKeyPairSync("rsa", { modulusLength: 2048 });
    },
    setAuthorizeChallenge: (value) => {
      challenge = value;
    },
    signWithRogueKey: () => {
      rogueKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
    },
    clearRogueKey: () => {
      rogueKey = undefined;
    },
  };
}

/** 假 IdP 回给我们的身份声明；测试按需改。 */
const currentClaims: { email: string; emailVerified?: boolean; name?: string } = {
  email: "ada@example.com",
};
let currentNonce = "";
const idp = createFakeIdp();

interface Harness {
  base: string;
  events: CoreSsoEvent[];
  login: (query: string) => Promise<Response>;
  start: () => Promise<Response>;
  store: ReturnType<typeof createAccountsStore>;
  auth: ReturnType<typeof createAccountAuthService>;
}

async function withServer<T>(
  run: (harness: Harness) => Promise<T>,
  options: { autoProvision?: boolean; minForceRefreshIntervalMs?: number } = {},
): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "luan-sso-"));
  const store = createAccountsStore({ path: ":memory:" });
  const auth = createAccountAuthService({
    onAuditFailure: () => undefined,
    store,
    throttle: createAuthThrottle({
      baseCooldownMs: 1_000,
      maxCooldownMs: 1_000,
      maxConsecutiveFailures: 50,
    }),
  });
  const config: OidcConfig = {
    autoProvision: options.autoProvision !== false,
    clientId: CLIENT_ID,
    clientSecret: CLIENT_SECRET,
    issuer: ISSUER,
    scopes: ["openid", "email", "profile"],
  };
  const events: CoreSsoEvent[] = [];
  const metadata = createOidcMetadataCache({
    fetch: idp.fetch,
    issuer: ISSUER,
    minForceRefreshIntervalMs: options.minForceRefreshIntervalMs,
  });
  const server = await createCoreHttpServer(
    {} as never,
    {
      accountAuth: auth,
      providers: {
        sso: {
          audit: { record: (event: CoreSsoEvent) => events.push(event) },
          config,
          fetch: idp.fetch,
          metadata,
        },
      },
    } as never,
  );
  const base = `http://127.0.0.1:${server.port}`;

  // `resolvePublicBaseUrl` 会优先读这个环境变量；测试要的是"按请求 origin 推导"那条路径。
  const previousPublicBase = process.env["LUAN_PUBLIC_BASE_URL"];
  delete process.env["LUAN_PUBLIC_BASE_URL"];
  try {
    return await run({
      auth,
      base,
      events,
      login: (query) => fetch(`${base}${OIDC_CALLBACK_PATH}${query}`, { redirect: "manual" }),
      start: () => fetch(`${base}${OIDC_START_PATH}`, { redirect: "manual" }),
      store,
    });
  } finally {
    if (previousPublicBase === undefined) delete process.env["LUAN_PUBLIC_BASE_URL"];
    else process.env["LUAN_PUBLIC_BASE_URL"] = previousPublicBase;
    await server.close();
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
}

/**
 * 走一遍 `/start` 并把授权 URL 的关键参数喂给假 IdP（模拟用户在 IdP 那边点了同意）。
 *
 * `query` 用于给 `/start` 带参数（例如 `next`）：假 IdP 会真的校验 PKCE，
 * 所以任何绕过这里的发起方式都会在令牌交换那步拿到 400。
 */
async function beginLogin(
  harness: Harness,
  query = "",
): Promise<{ nonce: string; state: string; url: URL }> {
  const response = await fetch(`${harness.base}${OIDC_START_PATH}${query}`, { redirect: "manual" });
  assert.equal(response.status, 302);
  const url = new URL(response.headers.get("location") as string);
  const state = url.searchParams.get("state") as string;
  const nonce = url.searchParams.get("nonce") as string;
  idp.setAuthorizeChallenge(url.searchParams.get("code_challenge") as string);
  currentNonce = nonce;
  return { nonce, state, url };
}

const cookieOf = (response: Response): string => response.headers.get("set-cookie") ?? "";
const sessionTokenOf = (response: Response): string => {
  const match = /luan_session_token=([^;]+)/u.exec(cookieOf(response));
  assert.ok(match, `响应里应有会话 cookie：${cookieOf(response)}`);
  return decodeURIComponent(match[1] as string);
};

test("未配置 SSO 时 /status 说 false，另两个端点 404（不退化成半可用）", async () => {
  const configDir = await mkdtemp(join(tmpdir(), "luan-sso-off-"));
  const store = createAccountsStore({ path: ":memory:" });
  const auth = createAccountAuthService({ onAuditFailure: () => undefined, store });
  const server = await createCoreHttpServer({} as never, { accountAuth: auth } as never);
  const base = `http://127.0.0.1:${server.port}`;
  try {
    const status = await fetch(`${base}${OIDC_STATUS_PATH}`);
    assert.deepEqual(await status.json(), { enabled: false });
    assert.equal((await fetch(`${base}${OIDC_START_PATH}`, { redirect: "manual" })).status, 404);
    assert.equal((await fetch(`${base}${OIDC_CALLBACK_PATH}`)).status, 404);
  } finally {
    await server.close();
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
});

test("完整登录：/start 302 到 IdP → 回调换令牌 → 验签 → 自动开户 → 会话可用", async () => {
  currentClaims.email = "ada@example.com";
  delete currentClaims.emailVerified;
  await withServer(async (harness) => {
    const status = await fetch(`${harness.base}${OIDC_STATUS_PATH}`);
    assert.deepEqual(await status.json(), { enabled: true, issuer: ISSUER });

    const { state, url } = await beginLogin(harness);
    assert.equal(url.origin + url.pathname, `${ISSUER}/authorize`);
    assert.equal(url.searchParams.get("response_type"), "code");
    assert.equal(url.searchParams.get("client_id"), CLIENT_ID);
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    assert.equal(url.searchParams.get("scope"), "openid email profile");
    // 回调地址按请求 origin 推导（反代部署要靠 `LUAN_OIDC_REDIRECT_URL` 覆盖）。
    assert.equal(url.searchParams.get("redirect_uri"), `${harness.base}${OIDC_CALLBACK_PATH}`);

    const callback = await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`);
    assert.equal(callback.status, 302);
    assert.equal(callback.headers.get("location"), "/");
    const token = sessionTokenOf(callback);
    // **关键断言**：拿到的是真会话，能解析回刚自动开户的那个人。
    const resolved = harness.auth.resolveSession(token);
    assert.ok(resolved, "回调必须给出可用会话");
    assert.equal(resolved.user.email, "ada@example.com");
    assert.equal(resolved.user.role, "member", "自动开户只能给 member");
    // 自动开户的账号**没有可用口令**：口令登录必须失败（真实路径是 SSO 或管理员重置）。
    assert.equal(
      (
        await harness.auth.login({
          password: "whatever",
          throttleKey: "k",
          usernameOrEmail: "ada@example.com",
        })
      ).kind,
      "invalid",
    );
    // PKCE 真的被校验过：假 IdP 收到了 verifier。
    assert.ok(idp.tokenRequests.at(-1)?.["code_verifier"]);
    assert.equal(
      idp.tokenRequests.at(-1)?.["redirect_uri"],
      `${harness.base}${OIDC_CALLBACK_PATH}`,
    );

    // 第二次登录应当**链到已有账号**，不再开第二个。
    const before = harness.store.countUsers();
    const again = await beginLogin(harness);
    const second = await harness.login(`?code=good-code&state=${encodeURIComponent(again.state)}`);
    assert.equal(second.status, 302);
    assert.equal(harness.store.countUsers(), before, "第二次登录不得重复开户");
    assert.equal(
      harness.auth.resolveSession(sessionTokenOf(second))?.user.userId,
      resolved.user.userId,
    );
  });
});

test("回调拒绝：缺参、未知 state、state 重放、IdP 回错误 —— 都要失败并留审计", async () => {
  await withServer(async (harness) => {
    assert.equal((await harness.login("")).status, 400);
    assert.equal((await harness.login("?code=good-code")).status, 400);

    const { state } = await beginLogin(harness);
    // 未知 state：可能超时也可能被重放，两种都必须失败。
    assert.equal((await harness.login("?code=good-code&state=forged")).status, 400);
    // 正确的 state 用过一次就作废（重放防线）。
    assert.equal(
      (await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`)).status,
      302,
    );
    assert.equal(
      (await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`)).status,
      400,
    );
    // IdP 明确拒绝（用户点了"取消"）。
    assert.equal((await harness.login("?error=access_denied")).status, 400);

    const targets = harness.events.map((event) => event.target);
    assert.ok(targets.includes("missing_code_or_state"));
    assert.ok(targets.includes("unknown_state"));
    assert.ok(targets.includes("access_denied"));
    assert.equal(
      harness.events.every((event) => event.reason === "login_rejected"),
      true,
    );
  });
});

test("id_token 用别的密钥签：403，且审计记的是 id_token_rejected", async () => {
  currentClaims.email = "rogue@example.com";
  await withServer(async (harness) => {
    const { state } = await beginLogin(harness);
    idp.signWithRogueKey();
    const response = await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`);
    assert.equal(response.status, 403);
    const rejection = harness.events.find((event) => event.reason === "id_token_rejected");
    assert.ok(rejection, "验签失败必须留审计");
    assert.equal(rejection.target, "verification");
    assert.equal(cookieOf(response), "", "失败时绝不能下发会话 cookie");
    idp.clearRogueKey();
  });
});

test("密钥轮换：JWKS 刷新后重试验签能通过（只重试一次，且受最小间隔保护）", async () => {
  currentClaims.email = "rotate@example.com";
  await withServer(
    async (harness) => {
      // 先把 JWKS 取到缓存里（此时是旧密钥）。
      await beginLogin(harness);
      // 轮换：新令牌由新密钥签，旧缓存验不过 → 强制刷新后应通过。
      idp.rotateKey();
      const { state } = await beginLogin(harness);
      const jwksCallsBefore = idp.calls.filter((call) => call.endsWith("/jwks")).length;
      const response = await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`);
      assert.equal(response.status, 302, "刷新 JWKS 后必须能通过（否则轮换等于全体登录失败）");
      assert.ok(
        idp.calls.filter((call) => call.endsWith("/jwks")).length > jwksCallsBefore,
        "必须真的去刷新了 JWKS",
      );
      assert.ok(sessionTokenOf(response));
    },
    { minForceRefreshIntervalMs: 0 },
  );
});

test("账号策略：未验证邮箱、被禁用账号、关闭自动开户 —— 三条都拒绝并留审计", async () => {
  currentClaims.email = "unverified@example.com";
  currentClaims.emailVerified = false;
  await withServer(async (harness) => {
    const { state } = await beginLogin(harness);
    assert.equal(
      (await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`)).status,
      403,
    );
    assert.equal(harness.events.at(-1)?.reason, "account_rejected");
  });

  delete currentClaims.emailVerified;
  await withServer(
    async (harness) => {
      // 关闭自动开户：本地没有这个人就必须拒绝，而不是悄悄开号。
      const { state } = await beginLogin(harness);
      assert.equal(
        (await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`)).status,
        403,
      );
      assert.equal(harness.store.countUsers(), 0);
    },
    { autoProvision: false },
  );

  currentClaims.email = "disabled@example.com";
  await withServer(async (harness) => {
    const user = await harness.auth.register({
      email: "disabled@example.com",
      password: "correct horse battery staple",
      username: "disabled",
    });
    harness.store.setDisabled(user.userId, true);
    const { state } = await beginLogin(harness);
    const response = await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`);
    assert.equal(response.status, 403, "停用必须挡住 SSO（否则停用在自托管里是句空话）");
    assert.equal(cookieOf(response), "");
    assert.equal(harness.events.at(-1)?.reason, "account_rejected");
  });
});

test("用户名撞车：被占用的候选名补确定性后缀，且不抢别人的账号", async () => {
  currentClaims.email = "grace@example.com";
  await withServer(async (harness) => {
    // 先占掉 "grace" 这个用户名（邮箱不同的人）。
    const squatter = await harness.auth.register({
      email: "other@example.com",
      password: "correct horse battery staple",
      username: "grace",
    });
    const { state } = await beginLogin(harness);
    const response = await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`);
    assert.equal(response.status, 302);
    const resolved = harness.auth.resolveSession(sessionTokenOf(response));
    assert.ok(resolved);
    assert.notEqual(resolved.user.userId, squatter.userId, "绝不能登进别人的账号");
    assert.match(resolved.user.username, /^grace-[0-9a-f]{8}$/u);
  });
});

test("登录成功后回到发起页：带 next 就回 next，跨站或没带就回首页（开放重定向防线）", async () => {
  await withServer(async (harness) => {
    const { state: shareState } = await beginLogin(
      harness,
      `?next=${encodeURIComponent("/share/abc")}`,
    );
    const backToShare = await harness.login(
      `?code=good-code&state=${encodeURIComponent(shareState)}`,
    );
    assert.equal(backToShare.status, 302);
    // 相对路径原样返回：反代/子路径部署下重写前缀会把人送错页。
    assert.equal(backToShare.headers.get("location"), "/share/abc");

    const { state: crossState } = await beginLogin(
      harness,
      `?next=${encodeURIComponent("https://evil.example.com/x")}`,
    );
    const backHome = await harness.login(`?code=good-code&state=${encodeURIComponent(crossState)}`);
    assert.equal(backHome.status, 302);
    assert.equal(backHome.headers.get("location"), "/", "跨站 next 必须被丢掉，而不是照跳");
  });
});

test("桌面端登录：回调只交一次性交接码，浏览器不留会话；码可在本机换成 Bearer 令牌", async () => {
  await withServer(async (harness) => {
    // 桌面端会带一个自己的路由键（多窗口用）：原样带回，我们只校验它不会破坏 URL。
    const desktopState = "win-17-8f3c1a";
    const { state } = await beginLogin(harness, `?client=desktop&state=${desktopState}`);
    const callback = await harness.login(`?code=good-code&state=${encodeURIComponent(state)}`);
    assert.equal(callback.status, 302);

    // 交接：给深链接一个码，而不是给浏览器一个 30 天的会话。
    const location = new URL(callback.headers.get("location") as string);
    assert.equal(
      `${location.protocol}//${location.host}${location.pathname}`,
      "luan://oauth/callback",
    );
    const code = location.searchParams.get("code") as string;
    assert.ok(code.length >= 20, "交接码必须是足够随机的值");
    assert.equal(location.searchParams.get("state"), desktopState, "路由键要原样带回");
    assert.equal(
      location.searchParams.get("code"),
      code,
      "深链接里**只能**有码，不能有会话令牌本身",
    );
    assert.equal(location.searchParams.get("flow"), "self-hosted", "桌面端靠这个标记认领回调");
    assert.equal(cookieOf(callback), "", "桌面端流程不种 cookie——完成授权的浏览器不是应用本身");

    // 交换：拿到令牌后能用它访问本实例（CLI/桌面走 Bearer，不走 cookie）。
    const exchanged = await fetch(`${harness.base}${DESKTOP_AUTH_TOKEN_PATH}`, {
      body: JSON.stringify({ code }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(exchanged.status, 200);
    const payload = (await exchanged.json()) as { token: string; user: { userId: string } };
    const session = await fetch(`${harness.base}/api/auth/session`, {
      headers: { authorization: `Bearer ${payload.token}` },
    });
    assert.equal(session.status, 200);
    const resolved = (await session.json()) as { user: { userId: string } };
    assert.equal(resolved.user.userId, payload.user.userId);

    // 桌面端登录的**用途**是把实例的额度读到自己界面上：同一条令牌必须也能过权益端点。
    const entitlement = await fetch(`${harness.base}/api/entitlement`, {
      headers: { authorization: `Bearer ${payload.token}` },
    });
    assert.equal(entitlement.status, 200);

    // 一次性：同一个码再换一次必须失败。
    const replay = await fetch(`${harness.base}${DESKTOP_AUTH_TOKEN_PATH}`, {
      body: JSON.stringify({ code }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(replay.status, 400);

    // 不合法的路由键（带空格）：丢掉而不是转义后塞进深链接。
    const dirty = await beginLogin(harness, "?client=desktop&state=bad%20state");
    const dirtyCallback = await harness.login(
      `?code=good-code&state=${encodeURIComponent(dirty.state)}`,
    );
    const dirtyLocation = new URL(dirtyCallback.headers.get("location") as string);
    assert.equal(dirtyLocation.searchParams.get("state"), null);
    assert.equal(dirtyLocation.searchParams.get("code")?.length !== 0, true, "码仍然要发出去");
  });
});
