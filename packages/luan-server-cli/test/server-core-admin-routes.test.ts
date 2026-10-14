import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createAuthThrottle } from "@luan/services";
import { createAccountAuthService, createAccountsStore } from "@luan/services/node";
import { resolveServerAdminCredential } from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";

/**
 * 管理端点的角色授权（PRD-Luan-Work.md FR-4.3/4.4 的种子，P0）。
 *
 * 这是本仓库的**第一条角色授权规则**。判定错的方向只有两个，且都静默：
 * 过宽 → 任何登录用户都能创建管理员、重置他人口令、禁用别人；
 * 过严 → 持有服务器凭据的运维被挡在门外，破窗路径只剩「能看不能改」。
 * 所以两个方向都要钉住。
 */

const PASSWORD = "correct horse battery staple";
const NEW_PASSWORD = "another perfectly good passphrase";

interface Harness {
  adminToken: string;
  base: string;
  close: () => Promise<void>;
  serverToken: string;
}

async function withServer<T>(run: (harness: Harness) => Promise<T>): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "luan-admin-routes-"));
  const credential = await resolveServerAdminCredential({ configDir, env: {} });
  const serverToken = (await readFile(join(configDir, "server-admin-token.txt"), "utf8")).trim();

  const store = createAccountsStore({ path: join(configDir, "accounts.db") });
  const accountAuth = createAccountAuthService({
    onAuditFailure: () => undefined,
    store,
    throttle: createAuthThrottle({ baseCooldownMs: 1_000, maxCooldownMs: 1_000, maxConsecutiveFailures: 50 }),
  });
  await accountAuth.register({ password: PASSWORD, role: "admin", username: "root" });
  await accountAuth.register({ password: PASSWORD, role: "member", username: "member" });

  const server = await createCoreHttpServer({} as never, {
    accountAuth,
    adminCredential: credential,
    host: "0.0.0.0",
  } as never);
  const base = `http://127.0.0.1:${server.port}`;

  const login = async (usernameOrEmail: string): Promise<string> => {
    const response = await fetch(`${base}/api/auth/login`, {
      body: JSON.stringify({ password: PASSWORD, usernameOrEmail }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(response.status, 200, `登录失败：${usernameOrEmail}`);
    return ((await response.json()) as { token: string }).token;
  };

  try {
    return await run({ adminToken: await login("root"), base, close: server.close, serverToken });
  } finally {
    await server.close();
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
}

const asSession = (token: string) => ({ authorization: `Bearer ${token}` });
const post = (url: string, headers: Record<string, string>, body: unknown) =>
  fetch(url, { body: JSON.stringify(body), headers: { "content-type": "application/json", ...headers }, method: "POST" });

const createUser = (base: string, headers: Record<string, string>, username: string, role?: string) =>
  post(`${base}/api/auth/users`, headers, {
    password: PASSWORD,
    ...(role ? { role } : {}),
    username,
  });

// -----------------------------------------------
// 授权边界
// -----------------------------------------------

test("授权：未认证的请求在闸门处就被拦下（401，而非授权层的 403）", async () => {
  await withServer(async ({ base }) => {
    assert.equal((await fetch(`${base}/api/auth/users`)).status, 401);
    assert.equal((await post(`${base}/api/auth/users`, {}, { password: PASSWORD, username: "x" })).status, 401);
  });
});

test("授权：普通成员在全部管理端点上都是 403", async () => {
  await withServer(async ({ base, serverToken }) => {
    const memberLogin = await post(`${base}/api/auth/login`, {}, { password: PASSWORD, usernameOrEmail: "member" });
    const memberToken = ((await memberLogin.json()) as { token: string }).token;
    const member = asSession(memberToken);

    // 列出用户
    assert.equal((await fetch(`${base}/api/auth/users`, { headers: member })).status, 403);
    // 创建用户（含给自己提权）
    assert.equal((await createUser(base, member, "escalated", "admin")).status, 403);
    // 重置他人口令
    assert.equal(
      (await post(`${base}/api/auth/users/some-id/password`, member, { newPassword: NEW_PASSWORD })).status,
      403,
    );
    // 禁用他人
    assert.equal(
      (await post(`${base}/api/auth/users/some-id/disabled`, member, { disabled: true })).status,
      403,
    );

    // 提权尝试不得留下账号——用服务器凭据核对，不依赖成员自己的视角。
    const listed = (await (
      await fetch(`${base}/api/auth/users?token=${serverToken}`)
    ).json()) as { users: { username: string }[] };
    assert.equal(
      listed.users.some((user) => user.username === "escalated"),
      false,
      "被拒绝的创建请求不得留下账号",
    );
  });
});

test("授权：管理员账号与服务器级凭据都放行", async () => {
  await withServer(async ({ adminToken, base, serverToken }) => {
    assert.equal((await fetch(`${base}/api/auth/users`, { headers: asSession(adminToken) })).status, 200);
    // 破窗路径必须既能看也能改，否则账号体系一出问题运维就只能旁观。
    assert.equal((await fetch(`${base}/api/auth/users?token=${serverToken}`)).status, 200);
  });
});

// -----------------------------------------------
// 列出与创建
// -----------------------------------------------

test("列出用户：不含口令哈希，也不含任何会话令牌", async () => {
  await withServer(async ({ adminToken, base }) => {
    const response = await fetch(`${base}/api/auth/users`, { headers: asSession(adminToken) });
    assert.equal(response.status, 200);

    const raw = JSON.stringify(await response.json());
    assert.equal(raw.includes("root"), true);
    assert.equal(raw.includes("member"), true);
    // 列表查询绝不能把凭据材料带出去。
    assert.equal(/password_hash|passwordHash|\$scrypt\$|scrypt\$/.test(raw), false);
    assert.equal(raw.includes(adminToken), false);
  });
});

test("创建用户：返回 201，新账号可立即登录", async () => {
  await withServer(async ({ adminToken, base }) => {
    const created = await createUser(base, asSession(adminToken), "newcomer");
    assert.equal(created.status, 201);

    const login = await post(`${base}/api/auth/login`, {}, { password: PASSWORD, usernameOrEmail: "newcomer" });
    assert.equal(login.status, 200);
  });
});

test("创建用户：重名返回 409（可纠正），而不是 500", async () => {
  await withServer(async ({ adminToken, base }) => {
    assert.equal((await createUser(base, asSession(adminToken), "duplicate")).status, 201);
    assert.equal((await createUser(base, asSession(adminToken), "duplicate")).status, 409);
  });
});

test("创建用户：字段非法返回 400，且不产生账号", async () => {
  await withServer(async ({ adminToken, base }) => {
    const headers = asSession(adminToken);
    assert.equal((await post(`${base}/api/auth/users`, headers, {})).status, 400);
    assert.equal((await post(`${base}/api/auth/users`, headers, { username: "x" })).status, 400);
    assert.equal((await createUser(base, headers, "x", "superuser")).status, 400, "role 只允许 admin/member");

    const listed = (await (await fetch(`${base}/api/auth/users`, { headers })).json()) as { users: unknown[] };
    assert.equal(listed.users.length, 2, "非法请求不得留下账号");
  });
});

// -----------------------------------------------
// 重置口令与禁用
// -----------------------------------------------

test("重置口令：不需要当前口令，且旧会话全部失效", async () => {
  await withServer(async ({ adminToken, base }) => {
    const headers = asSession(adminToken);
    const created = (await (await createUser(base, headers, "target")).json()) as {
      user: { userId: string };
    };

    const victimLogin = await post(`${base}/api/auth/login`, {}, { password: PASSWORD, usernameOrEmail: "target" });
    const victimToken = ((await victimLogin.json()) as { token: string }).token;
    assert.equal((await fetch(`${base}/api/auth/session`, { headers: asSession(victimToken) })).status, 200);

    const reset = await post(`${base}/api/auth/users/${created.user.userId}/password`, headers, {
      newPassword: NEW_PASSWORD,
    });
    assert.equal(reset.status, 200);

    // 不撤销的话，旧口令泄露后攻击者已建立的会话在重置之后仍然有效，重置就白做了。
    assert.equal(
      (await fetch(`${base}/api/auth/session`, { headers: asSession(victimToken) })).status,
      401,
      "重置口令必须让旧会话立即失效",
    );
    assert.equal(
      (await post(`${base}/api/auth/login`, {}, { password: PASSWORD, usernameOrEmail: "target" })).status,
      401,
    );
    assert.equal(
      (await post(`${base}/api/auth/login`, {}, { password: NEW_PASSWORD, usernameOrEmail: "target" })).status,
      200,
    );
  });
});

test("重置口令：不存在的用户 404；**已存在**用户的过短新口令 400（而不是 500）", async () => {
  await withServer(async ({ adminToken, base }) => {
    const headers = asSession(adminToken);
    assert.equal(
      (await post(`${base}/api/auth/users/missing/password`, headers, { newPassword: NEW_PASSWORD })).status,
      404,
    );
    assert.equal((await post(`${base}/api/auth/users/missing/password`, headers, {})).status, 400);

    // 这一条曾经会返回 500：长度策略由 hashPassword 抛出，异常一路冒泡出路由。
    // 调用方输入不合法必须是 400，否则会被误判成服务端故障并触发无意义的重试/告警。
    const created = (await (await createUser(base, headers, "shortpw")).json()) as {
      user: { userId: string };
    };
    const tooShort = await post(`${base}/api/auth/users/${created.user.userId}/password`, headers, {
      newPassword: "short",
    });
    assert.equal(tooShort.status, 400);
    assert.match(String(((await tooShort.json()) as { error?: string }).error), /at least/);

    // 拒绝之后旧口令必须仍然有效——不能留下半个状态。
    assert.equal(
      (await post(`${base}/api/auth/login`, {}, { password: PASSWORD, usernameOrEmail: "shortpw" })).status,
      200,
    );
  });
});

test("禁用：既有会话立即失效，且可逆", async () => {
  await withServer(async ({ adminToken, base }) => {
    const headers = asSession(adminToken);
    const created = (await (await createUser(base, headers, "suspect")).json()) as { user: { userId: string } };

    const login = await post(`${base}/api/auth/login`, {}, { password: PASSWORD, usernameOrEmail: "suspect" });
    const token = ((await login.json()) as { token: string }).token;

    const disabled = await post(`${base}/api/auth/users/${created.user.userId}/disabled`, headers, { disabled: true });
    assert.equal(disabled.status, 200);

    assert.equal((await fetch(`${base}/api/auth/session`, { headers: asSession(token) })).status, 401);
    assert.equal(
      (await post(`${base}/api/auth/login`, {}, { password: PASSWORD, usernameOrEmail: "suspect" })).status,
      401,
      "禁用账号不得登录",
    );

    // 可逆
    const enabled = await post(`${base}/api/auth/users/${created.user.userId}/disabled`, headers, { disabled: false });
    assert.equal(enabled.status, 200);
    assert.equal(
      (await post(`${base}/api/auth/login`, {}, { password: PASSWORD, usernameOrEmail: "suspect" })).status,
      200,
    );
  });
});

test("禁用：不存在的用户 404；非布尔值 400", async () => {
  await withServer(async ({ adminToken, base }) => {
    const headers = asSession(adminToken);
    assert.equal((await post(`${base}/api/auth/users/missing/disabled`, headers, { disabled: true })).status, 404);
    assert.equal((await post(`${base}/api/auth/users/missing/disabled`, headers, { disabled: "yes" })).status, 400);
    assert.equal((await post(`${base}/api/auth/users/missing/disabled`, headers, {})).status, 400);
  });
});
