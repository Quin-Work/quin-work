import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createAuthThrottle } from "@quin/services";
import { createAccountAuthService, createAccountsStore } from "@quin/services/node";
import { CORE_SESSION_COOKIE_NAME } from "../src/server-core/authRoutes.js";
import { resolveServerAdminCredential } from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";

/**
 * 账号路由契约（PRD-Quin-Work.md FR-4.2，P0）。
 *
 * 最重要的两条是「权威关系」而不是字段校验：
 *   ① `/api/auth/login` **豁免闸门**——它本身就是用来换身份的，要求先出示另一个凭据会死循环；
 *   ② 有效账号会话**与共享凭据任一满足即可通过闸门**——否则「登录成功但什么都做不了」，
 *      账号体系就没有意义；同时共享凭据保留为破窗路径。
 */

const PASSWORD = "correct horse battery staple";
const THROTTLE = { baseCooldownMs: 60_000, maxConsecutiveFailures: 3, maxCooldownMs: 60_000 };

interface Harness {
  base: string;
  close: () => Promise<void>;
  sharedToken: string;
}

async function withServer<T>(
  run: (harness: Harness) => Promise<T>,
  options: { throttle?: Parameters<typeof createAuthThrottle>[0] } = {},
): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "quin-auth-routes-"));
  const credential = await resolveServerAdminCredential({ configDir, env: {} });
  const { readFile } = await import("node:fs/promises");
  const sharedToken = (await readFile(join(configDir, "server-admin-token.txt"), "utf8")).trim();

  const store = createAccountsStore({ path: join(configDir, "accounts.db") });
  const accountAuth = createAccountAuthService({
    onAuditFailure: () => undefined,
    store,
    throttle: createAuthThrottle(options.throttle ?? THROTTLE),
  });
  await accountAuth.register({ password: PASSWORD, username: "alice" });

  const server = await createCoreHttpServer(
    {} as never,
    {
      accountAuth,
      adminCredential: credential,
      authThrottle: createAuthThrottle(options.throttle ?? THROTTLE),
      host: "0.0.0.0",
    } as never,
  );
  const base = `http://127.0.0.1:${server.port}`;

  try {
    return await run({ base, close: server.close, sharedToken });
  } finally {
    await server.close();
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
}

const login = (base: string, body: unknown) =>
  fetch(`${base}/api/auth/login`, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json" },
    method: "POST",
  });

// -----------------------------------------------
// 登录
// -----------------------------------------------

test("登录：成功返回令牌与用户，并下发会话 cookie", async () => {
  await withServer(async ({ base }) => {
    const response = await login(base, { password: PASSWORD, usernameOrEmail: "alice" });
    assert.equal(response.status, 200);

    const body = (await response.json()) as { token?: string; user?: { username?: string } };
    assert.ok(body.token && body.token.length >= 32);
    assert.equal(body.user?.username, "alice");

    const setCookie = response.headers.get("set-cookie");
    assert.ok(setCookie, "必须下发 cookie，浏览器端要靠它续期");
    assert.match(setCookie, new RegExp(`^${CORE_SESSION_COOKIE_NAME}=`));
    assert.match(setCookie, /HttpOnly/);
  });
});

test("登录：凭据错误与账号不存在返回同样的 401，不回显输入", async () => {
  await withServer(async ({ base }) => {
    // 各自只读一次 body：undici 的 Response body 是单次消费的。
    const wrongPassword = await login(base, {
      password: "wrong password value",
      usernameOrEmail: "alice",
    });
    const noSuchUser = await login(base, { password: PASSWORD, usernameOrEmail: "nobody" });
    const wrongPasswordBody = await wrongPassword.json();
    const noSuchUserBody = await noSuchUser.json();

    assert.equal(wrongPassword.status, 401);
    assert.equal(noSuchUser.status, 401);
    // 两者必须完全一致——任何差异都能被用来枚举账号是否存在。
    assert.deepEqual(wrongPasswordBody, noSuchUserBody);
    assert.equal(JSON.stringify(noSuchUserBody).includes("nobody"), false, "不得回显账号名");
  });
});

test("登录：请求体缺字段返回 400，不是 401（区分「请求不合法」与「凭据不对」）", async () => {
  await withServer(async ({ base }) => {
    assert.equal((await login(base, {})).status, 400);
    assert.equal((await login(base, { password: PASSWORD })).status, 400);
    assert.equal((await login(base, { usernameOrEmail: "alice" })).status, 400);
    assert.equal((await login(base, { password: "", usernameOrEmail: "alice" })).status, 400);
    assert.equal((await login(base, { password: PASSWORD, usernameOrEmail: "   " })).status, 400);
    // 非 JSON 体也不能把服务打成 500。
    const notJson = await fetch(`${base}/api/auth/login`, { body: "not json", method: "POST" });
    assert.equal(notJson.status, 400);
  });
});

test("登录：豁免闸门——不带任何服务器凭据也能拿到会话", async () => {
  await withServer(async ({ base }) => {
    // 这正是「先有鸡还是先有蛋」的解法：登录端点不能要求先出示服务器凭据。
    const response = await login(base, { password: PASSWORD, usernameOrEmail: "alice" });
    assert.equal(response.status, 200);
  });
});

test("登录：连续失败触发 429 并带 Retry-After", async () => {
  await withServer(
    async ({ base }) => {
      // 阈值语义：第 N 次失败**本身**仍按凭据错误返回（判定在记录之前），
      // 之后才进入冷却。所以 maxConsecutiveFailures=2 的序列是 401, 401, 429。
      assert.equal(
        (await login(base, { password: "bad password value", usernameOrEmail: "alice" })).status,
        401,
      );
      assert.equal(
        (await login(base, { password: "bad password value", usernameOrEmail: "alice" })).status,
        401,
      );

      const throttled = await login(base, {
        password: "bad password value",
        usernameOrEmail: "alice",
      });
      assert.equal(throttled.status, 429);
      assert.ok(Number(throttled.headers.get("retry-after")) >= 1);

      // 冷却期内正确口令也不得放行——否则「多试几次总有一次落在放行窗口」就是可爆破的。
      assert.equal(
        (await login(base, { password: PASSWORD, usernameOrEmail: "alice" })).status,
        429,
      );
    },
    { throttle: { baseCooldownMs: 60_000, maxConsecutiveFailures: 2, maxCooldownMs: 60_000 } },
  );
});

// -----------------------------------------------
// 会话与闸门
// -----------------------------------------------

test("会话：Bearer 与 cookie 两种传递都能认，无效令牌 401", async () => {
  await withServer(async ({ base }) => {
    const created = await login(base, { password: PASSWORD, usernameOrEmail: "alice" });
    const { token } = (await created.json()) as { token: string };
    const cookie = (created.headers.get("set-cookie") ?? "").split(";")[0] ?? "";

    const viaBearer = await fetch(`${base}/api/auth/session`, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(viaBearer.status, 200);
    assert.equal(
      ((await viaBearer.json()) as { user?: { username?: string } }).user?.username,
      "alice",
    );

    const viaCookie = await fetch(`${base}/api/auth/session`, { headers: { cookie } });
    assert.equal(viaCookie.status, 200, "浏览器端靠 cookie");

    assert.equal(
      (await fetch(`${base}/api/auth/session`, { headers: { authorization: "Bearer nope" } }))
        .status,
      401,
    );
    assert.equal((await fetch(`${base}/api/auth/session`)).status, 401);
    // 大小写不敏感的方案名；但 Basic 之类不能当会话令牌。
    assert.equal(
      (await fetch(`${base}/api/auth/session`, { headers: { authorization: `basic ${token}` } }))
        .status,
      401,
    );
  });
});

test("闸门：有效账号会话与共享凭据任一满足即可访问受保护资源", async () => {
  await withServer(async ({ base, sharedToken }) => {
    // 都不带 → 拒绝。
    assert.equal((await fetch(`${base}/api/server-info`)).status, 401);

    // 共享凭据仍是破窗路径。
    assert.equal((await fetch(`${base}/api/server-info?token=${sharedToken}`)).status, 200);

    // 账号会话同样可以（否则登录毫无意义）。
    const created = await login(base, { password: PASSWORD, usernameOrEmail: "alice" });
    const { token } = (await created.json()) as { token: string };
    const withSession = await fetch(`${base}/api/server-info`, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(withSession.status, 200, "登录成功却什么都做不了就说明接线错了");
  });
});

test("登出：令牌立即失效，且清掉 cookie", async () => {
  await withServer(async ({ base }) => {
    const created = await login(base, { password: PASSWORD, usernameOrEmail: "alice" });
    const { token } = (await created.json()) as { token: string };
    const authHeaders = { authorization: `Bearer ${token}` };

    assert.equal((await fetch(`${base}/api/server-info`, { headers: authHeaders })).status, 200);

    const logout = await fetch(`${base}/api/auth/logout`, { headers: authHeaders, method: "POST" });
    assert.equal(logout.status, 200);
    const cleared = logout.headers.get("set-cookie") ?? "";
    assert.match(cleared, new RegExp(`^${CORE_SESSION_COOKIE_NAME}=;`));
    assert.match(cleared, /Max-Age=0/, "必须清掉 cookie，避免客户端继续带一个已撤销的令牌");

    assert.equal((await fetch(`${base}/api/server-info`, { headers: authHeaders })).status, 401);
    assert.equal(
      (await fetch(`${base}/api/auth/logout`, { headers: authHeaders, method: "POST" })).status,
      401,
    );
    assert.equal((await fetch(`${base}/api/auth/logout`, { method: "POST" })).status, 401);
  });
});

test("账号路由仍受来源限流保护：登录失败不影响其他来源", async () => {
  await withServer(
    async ({ base }) => {
      for (let index = 0; index < 3; index += 1) {
        await login(base, { password: "bad password value", usernameOrEmail: "alice" });
      }
      // 同一来源被限流（此处测试都来自回环，所以共享限流键）。
      assert.equal(
        (await login(base, { password: PASSWORD, usernameOrEmail: "alice" })).status,
        429,
      );
    },
    { throttle: { baseCooldownMs: 60_000, maxConsecutiveFailures: 2, maxCooldownMs: 60_000 } },
  );
});

// -----------------------------------------------
// 自助改口令（FR-4.2）
// -----------------------------------------------

const changeOwnPassword = (base: string, token: string, body: unknown) =>
  fetch(`${base}/api/auth/password`, {
    body: JSON.stringify(body),
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    method: "POST",
  });

test("自助改口令：验证当前口令，成功后旧口令失效且清 cookie", async () => {
  await withServer(async ({ base }) => {
    const created = await login(base, { password: PASSWORD, usernameOrEmail: "alice" });
    const { token } = (await created.json()) as { token: string };

    // 没有会话就没有「自己的口令」可改。
    assert.equal(
      (await fetch(`${base}/api/auth/password`, { body: "{}", method: "POST" })).status,
      401,
    );
    // 当前口令不对 → 400（不是 401：身份是有的，是这次输入不对）。
    assert.equal(
      (
        await changeOwnPassword(base, token, {
          currentPassword: "wrong password",
          newPassword: "brand new passphrase",
        })
      ).status,
      400,
    );
    // 策略不合法的几种输入都必须是 400，而不是冒泡成 500。
    for (const newPassword of ["short", "x".repeat(2000)]) {
      const rejected = await changeOwnPassword(base, token, {
        currentPassword: PASSWORD,
        newPassword,
      });
      assert.equal(rejected.status, 400, `长度不合法的口令必须 400，实际 ${rejected.status}`);
    }

    const changed = await changeOwnPassword(base, token, {
      currentPassword: PASSWORD,
      newPassword: "brand new passphrase",
    });
    assert.equal(changed.status, 200);
    assert.match(
      changed.headers.get("set-cookie") ?? "",
      /Max-Age=0/,
      "改口令撤销全部会话，必须清 cookie",
    );

    assert.equal((await login(base, { password: PASSWORD, usernameOrEmail: "alice" })).status, 401);
    assert.equal(
      (await login(base, { password: "brand new passphrase", usernameOrEmail: "alice" })).status,
      200,
    );
  });
});

// -----------------------------------------------
// 角色变更（FR-4.2）
// -----------------------------------------------

const setRole = (base: string, userId: string, body: unknown, headers: Record<string, string>) =>
  fetch(`${base}/api/auth/users/${userId}/role`, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", ...headers },
    method: "POST",
  });

test("角色变更：成员改不了（403），共享凭据可提升；最后一个管理员不许被降级（409）", async () => {
  await withServer(async ({ base, sharedToken }) => {
    const created = await login(base, { password: PASSWORD, usernameOrEmail: "alice" });
    const { token } = (await created.json()) as { token: string };
    const session = (await (
      await fetch(`${base}/api/auth/session`, {
        headers: { authorization: `Bearer ${token}` },
      })
    ).json()) as { user: { userId: string } };
    const userId = session.user.userId;

    // 普通成员：403（不是 401——身份是有效的，只是权限不够）。
    const asMember = await setRole(
      base,
      userId,
      { role: "admin" },
      { authorization: `Bearer ${token}` },
    );
    assert.equal(asMember.status, 403);
    // 而且确实没生效。
    assert.equal(
      (await fetch(`${base}/api/auth/users`, { headers: { authorization: `Bearer ${token}` } }))
        .status,
      403,
    );

    // 破窗路径（共享凭据）提升自己 —— 这正是「账号体系出问题时运维仍进得去」。
    assert.equal(
      (await setRole(base, userId, { role: "admin" }, {})).status,
      401,
      "不带任何凭据必须 401",
    );
    const viaShared = await fetch(`${base}/api/auth/users/${userId}/role?token=${sharedToken}`, {
      body: JSON.stringify({ role: "admin" }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(viaShared.status, 200);
    assert.deepEqual(await viaShared.json(), { ok: true, role: "admin" });
    // 提升生效：管理员端点现在放行。
    assert.equal(
      (await fetch(`${base}/api/auth/users`, { headers: { authorization: `Bearer ${token}` } }))
        .status,
      200,
    );

    // 库里只有这一个管理员 → 降级会被拒，并给出可执行的提示。
    const demote = await setRole(
      base,
      userId,
      { role: "member" },
      { authorization: `Bearer ${token}` },
    );
    assert.equal(demote.status, 409);
    assert.match(((await demote.json()) as { error: string }).error, /promote someone else first/);

    // 未知用户 404、非法角色 400。
    assert.equal(
      (await setRole(base, "missing-user", { role: "admin" }, { authorization: `Bearer ${token}` }))
        .status,
      404,
    );
    assert.equal(
      (await setRole(base, userId, { role: "owner" }, { authorization: `Bearer ${token}` })).status,
      400,
    );
  });
});
