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
 * 团队管理路由契约（PRD-Luan-Work.md FR-4.3 / FR-4.4，P0）。
 *
 * 三条最关键的语义：
 *   ① **共享凭据是 root**——它能做团队管理的任何事（口径已在 teamRoutes.ts 说明）；
 *   ② **`users.role = admin` 的账号不会自动获得任何团队角色**——必须被显式加进团队；
 *   ③ 无权访问与不存在都返回**同一个 404**——差异本身就是信息泄露（可用于枚举团队 id）。
 */

const PASSWORD = "correct horse battery staple";

interface Harness {
  base: string;
  close: () => Promise<void>;
  login: (usernameOrEmail: string) => Promise<string>;
  rootToken: string;
  userIdOf: (username: string) => string | undefined;
}

async function withServer<T>(run: (harness: Harness) => Promise<T>): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "luan-team-routes-"));
  const credential = await resolveServerAdminCredential({ configDir, env: {} });
  const rootToken = (await readFile(join(configDir, "server-admin-token.txt"), "utf8")).trim();

  const store = createAccountsStore({ path: join(configDir, "accounts.db") });
  const accountAuth = createAccountAuthService({
    onAuditFailure: () => undefined,
    store,
    throttle: createAuthThrottle({ baseCooldownMs: 1_000, maxCooldownMs: 1_000, maxConsecutiveFailures: 50 }),
  });
  // root 是服务器管理员，但按设计**不是任何团队的成员**。
  await accountAuth.register({ password: PASSWORD, role: "admin", username: "root" });
  await accountAuth.register({ password: PASSWORD, username: "owner" });
  await accountAuth.register({ password: PASSWORD, username: "outsider" });

  const server = await createCoreHttpServer({} as never, {
    accountAuth,
    adminCredential: credential,
    host: "0.0.0.0",
    teamRepository: store.teams,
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
    return await run({
      base,
      close: server.close,
      login,
      rootToken,
      userIdOf: (username) => store.listUsers().find((user) => user.username === username)?.userId,
    });
  } finally {
    await server.close();
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
}

const asSession = (token: string) => ({ authorization: `Bearer ${token}` });
const get = (base: string, path: string, headers: Record<string, string> = {}) =>
  fetch(`${base}${path}`, { headers });
const post = (base: string, path: string, headers: Record<string, string>, body: unknown = {}) =>
  fetch(`${base}${path}`, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", ...headers },
    method: "POST",
  });

/** 建一个团队，owner 是 `owner`，返回 teamId。 */
async function createTeamFor(
  base: string,
  headers: Record<string, string>,
  name: string,
): Promise<string> {
  const response = await post(base, "/api/teams", headers, { name });
  assert.equal(response.status, 201, `建团队失败：${name}`);
  return ((await response.json()) as { team: { teamId: string } }).team.teamId;
}

// -----------------------------------------------
// 创建与列举
// -----------------------------------------------

test("创建团队：创建者成为 owner", async () => {
  await withServer(async ({ base, login }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");

    const members = (await (await get(base, `/api/teams/${teamId}/members`, headers)).json()) as {
      members: { role: string; username?: string; userId: string }[];
    };
    assert.equal(members.members.length, 1);
    assert.equal(members.members[0]?.role, "owner");
  });
});

test("创建团队：重名 409，缺名 400，未认证 401", async () => {
  await withServer(async ({ base, login }) => {
    const headers = asSession(await login("owner"));
    await createTeamFor(base, headers, "Platform");

    assert.equal((await post(base, "/api/teams", headers, { name: "platform" })).status, 409);
    assert.equal((await post(base, "/api/teams", headers, {})).status, 400);
    assert.equal((await post(base, "/api/teams", {}, { name: "x" })).status, 401);
  });
});

test("root 凭据不能创建团队——它没有账号身份，会造出没有 owner 的团队", async () => {
  await withServer(async ({ base, rootToken }) => {
    const response = await post(base, `/api/teams?token=${rootToken}`, {}, { name: "Orphan" });
    assert.equal(response.status, 403);
    assert.match(String(((await response.json()) as { error?: string }).error), /becomes its owner/);
  });
});

test("列举团队：普通账号只看到自己加入的；root 看到全部", async () => {
  await withServer(async ({ base, login, rootToken }) => {
    const owner = asSession(await login("owner"));
    const outsider = asSession(await login("outsider"));
    const alpha = await createTeamFor(base, owner, "Alpha");
    const beta = await createTeamFor(base, owner, "Beta");

    const mine = (await (await get(base, "/api/teams", owner)).json()) as { teams: unknown[] };
    assert.equal(mine.teams.length, 2);

    const theirs = (await (await get(base, "/api/teams", outsider)).json()) as { teams: unknown[] };
    assert.deepEqual(theirs.teams, [], "未加入任何团队时应为空");

    const all = (await (await get(base, `/api/teams?token=${rootToken}`)).json()) as { teams: unknown[] };
    assert.equal(all.teams.length, 2, "root 能看到全部团队");
    void alpha;
    void beta;
  });
});

// -----------------------------------------------
// 授权边界
// -----------------------------------------------

test("非成员访问团队资源：与不存在返回同一个 404", async () => {
  await withServer(async ({ base, login }) => {
    const owner = asSession(await login("owner"));
    const outsider = asSession(await login("outsider"));
    const teamId = await createTeamFor(base, owner, "Platform");

    const forbidden = await get(base, `/api/teams/${teamId}/members`, outsider);
    assert.equal(forbidden.status, 404);
    const missing = await get(base, "/api/teams/does-not-exist/members", outsider);
    assert.equal(missing.status, 404);
    // 两者的响应体也必须一致——否则差异本身就能用来枚举团队 id。
    assert.deepEqual(await forbidden.json(), await missing.json());
  });
});

test("服务器管理员账号不会自动获得团队角色——两级权威仍分开", async () => {
  await withServer(async ({ base, login }) => {
    // root 账号的 users.role 是 admin（见 withServer 的注册）。
    const rootAccount = asSession(await login("root"));
    const owner = asSession(await login("owner"));
    const teamId = await createTeamFor(base, owner, "Platform");

    assert.equal(
      (await get(base, `/api/teams/${teamId}/members`, rootAccount)).status,
      404,
      "账号级 admin 不等于团队成员",
    );
    // 但它依然能管账号（FR-4.2 的端点）。
    assert.equal((await get(base, "/api/auth/users", rootAccount)).status, 200);
  });
});

test("root 凭据可以管理任意团队——这是破窗路径的本意", async () => {
  await withServer(async ({ base, login, rootToken, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const teamId = await createTeamFor(base, owner, "Platform");

    // 共享凭据的传递方式与闸门一致：`?token=`（后续靠 cookie），**不走 Bearer**
    // ——Bearer 是账号会话的传输方式，两者不混用。
    assert.equal(
      (await get(base, `/api/teams/${teamId}/members?token=${rootToken}`)).status,
      200,
    );

    const added = await post(
      base,
      `/api/teams/${teamId}/members?token=${rootToken}`,
      {},
      { role: "member", userId: userIdOf("outsider") },
    );
    assert.equal(added.status, 201);

    // 反向确认：把同一个令牌放进 Authorization 头不生效，避免出现第二种权威传输方式。
    assert.equal(
      (await get(base, `/api/teams/${teamId}/members`, { authorization: `Bearer ${rootToken}` })).status,
      401,
    );
  });
});

test("viewer 能读成员列表但不能加人（PRD 1258 验收项）", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const outsider = asSession(await login("outsider"));
    const teamId = await createTeamFor(base, owner, "Platform");

    await post(base, `/api/teams/${teamId}/members`, owner, {
      role: "viewer",
      userId: userIdOf("outsider"),
    });

    assert.equal((await get(base, `/api/teams/${teamId}/members`, outsider)).status, 200);
    assert.equal(
      (
        await post(base, `/api/teams/${teamId}/members`, outsider, {
          role: "member",
          userId: userIdOf("root"),
        })
      ).status,
      404,
      "viewer 不得修改团队资产",
    );
  });
});

test("member 能读但不得管成员；admin 可以", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const outsider = asSession(await login("outsider"));
    const teamId = await createTeamFor(base, owner, "Platform");

    await post(base, `/api/teams/${teamId}/members`, owner, {
      role: "member",
      userId: userIdOf("outsider"),
    });
    assert.equal(
      (
        await post(base, `/api/teams/${teamId}/members`, outsider, {
          role: "viewer",
          userId: userIdOf("root"),
        })
      ).status,
      404,
      "member 不得管成员",
    );

    // 升为 admin 后即可。
    await post(base, `/api/teams/${teamId}/members/${userIdOf("outsider")}/role`, owner, {
      role: "admin",
    });
    assert.equal(
      (
        await post(base, `/api/teams/${teamId}/members`, outsider, {
          role: "viewer",
          userId: userIdOf("root"),
        })
      ).status,
      201,
    );
  });
});

// -----------------------------------------------
// 成员与所有权
// -----------------------------------------------

test("加成员：不接受 owner 角色；未知用户 404；重复加入 409", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const teamId = await createTeamFor(base, owner, "Platform");

    assert.equal(
      (await post(base, `/api/teams/${teamId}/members`, owner, { role: "owner", userId: userIdOf("outsider") }))
        .status,
      400,
      "owner 只能经移交产生",
    );
    assert.equal(
      (await post(base, `/api/teams/${teamId}/members`, owner, { role: "member", userId: "missing" })).status,
      404,
    );
    assert.equal(
      (await post(base, `/api/teams/${teamId}/members`, owner, { userId: userIdOf("outsider") })).status,
      400,
      "缺 role",
    );

    await post(base, `/api/teams/${teamId}/members`, owner, {
      role: "member",
      userId: userIdOf("outsider"),
    });
    assert.equal(
      (
        await post(base, `/api/teams/${teamId}/members`, owner, {
          role: "viewer",
          userId: userIdOf("outsider"),
        })
      ).status,
      409,
    );
  });
});

test("改角色：不能把 owner 降级（409，属业务规则而非笔误）", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const teamId = await createTeamFor(base, owner, "Platform");

    const demote = await post(
      base,
      `/api/teams/${teamId}/members/${userIdOf("owner")}/role`,
      owner,
      { role: "admin" },
    );
    assert.equal(demote.status, 409);
    assert.match(String(((await demote.json()) as { error?: string }).error), /Transfer ownership/);
  });
});

test("移交所有权：新 owner 生效、原 owner 降为 admin", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const teamId = await createTeamFor(base, owner, "Platform");
    const outsiderId = userIdOf("outsider") as string;
    await post(base, `/api/teams/${teamId}/members`, owner, { role: "member", userId: outsiderId });

    assert.equal(
      (await post(base, `/api/teams/${teamId}/owner`, owner, { userId: outsiderId })).status,
      200,
    );

    const members = (await (
      await get(base, `/api/teams/${teamId}/members`, owner)
    ).json()) as { members: { role: string; userId: string }[] };
    assert.equal(members.members.find((member) => member.userId === outsiderId)?.role, "owner");
    assert.equal(
      members.members.find((member) => member.userId === userIdOf("owner"))?.role,
      "admin",
    );
    assert.equal(members.members.filter((member) => member.role === "owner").length, 1);
  });
});

test("移交所有权：目标非成员 400；缺 userId 400", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const teamId = await createTeamFor(base, owner, "Platform");

    assert.equal(
      (await post(base, `/api/teams/${teamId}/owner`, owner, { userId: userIdOf("outsider") })).status,
      400,
    );
    assert.equal((await post(base, `/api/teams/${teamId}/owner`, owner, {})).status, 400);
  });
});

test("移除成员：不能移除 owner（409）；移除后不再可见团队", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const outsider = asSession(await login("outsider"));
    const teamId = await createTeamFor(base, owner, "Platform");
    const outsiderId = userIdOf("outsider") as string;

    assert.equal(
      (await post(base, `/api/teams/${teamId}/members/${userIdOf("owner")}/removal`, owner)).status,
      409,
    );

    await post(base, `/api/teams/${teamId}/members`, owner, { role: "member", userId: outsiderId });
    assert.equal(
      (await post(base, `/api/teams/${teamId}/members/${outsiderId}/removal`, owner)).status,
      200,
    );
    assert.equal((await get(base, `/api/teams/${teamId}/members`, outsider)).status, 404);
    assert.deepEqual(
      ((await (await get(base, "/api/teams", outsider)).json()) as { teams: unknown[] }).teams,
      [],
    );
  });
});

// -----------------------------------------------
// 项目
// -----------------------------------------------

test("项目：只有 owner 能建；建后可被团队成员读到；重名 409", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const outsider = asSession(await login("outsider"));
    const teamId = await createTeamFor(base, owner, "Platform");
    await post(base, `/api/teams/${teamId}/members`, owner, {
      role: "admin",
      userId: userIdOf("outsider"),
    });

    // admin 有 manage_members 但没有 manage_team。
    assert.equal(
      (await post(base, `/api/teams/${teamId}/projects`, outsider, { name: "Core" })).status,
      404,
    );

    const created = await post(base, `/api/teams/${teamId}/projects`, owner, {
      name: "Core",
      workspaceIdentity: "ws-1",
    });
    assert.equal(created.status, 201);
    const projects = (await (await get(base, `/api/teams/${teamId}/projects`, outsider)).json()) as {
      projects: { workspaceIdentity?: string }[];
    };
    assert.equal(projects.projects[0]?.workspaceIdentity, "ws-1");

    assert.equal(
      (await post(base, `/api/teams/${teamId}/projects`, owner, { name: "core" })).status,
      409,
    );
    assert.equal((await post(base, `/api/teams/${teamId}/projects`, owner, {})).status, 400);
  });
});
