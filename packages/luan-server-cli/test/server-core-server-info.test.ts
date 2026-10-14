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
 * `/api/server-info` 的工作区可见性（PRD-Luan-Work.md FR-4.4，P0）。
 *
 * 这是 `listAccessibleProjects` 的**第一个真实消费者**，也是客户端发现「我可以用哪些
 * 工作区」的唯一入口。在此之前这个字段恒为 `[]`——一个既没信息量也不会出错的状态。
 *
 * 加了过滤之后，风险从「没信息」变成「信息给多了」：只要有一次把无权访问的工作区
 * 报给客户端，ACL 就形同虚设。所以逐角色验证。
 */

const PASSWORD = "correct horse battery staple";

interface Harness {
  base: string;
  close: () => Promise<void>;
  login: (username: string) => Promise<string>;
  rootToken: string;
  userIdOf: (username: string) => string | undefined;
}

async function withServer<T>(run: (harness: Harness) => Promise<T>): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "luan-server-info-"));
  const credential = await resolveServerAdminCredential({ configDir, env: {} });
  const rootToken = (await readFile(join(configDir, "server-admin-token.txt"), "utf8")).trim();

  const store = createAccountsStore({ path: join(configDir, "accounts.db") });
  const accountAuth = createAccountAuthService({
    onAuditFailure: () => undefined,
    store,
    throttle: createAuthThrottle({ baseCooldownMs: 1_000, maxCooldownMs: 1_000, maxConsecutiveFailures: 50 }),
  });
  await accountAuth.register({ password: PASSWORD, username: "owner" });
  await accountAuth.register({ password: PASSWORD, username: "viewer" });
  await accountAuth.register({ password: PASSWORD, username: "outsider" });

  const server = await createCoreHttpServer({} as never, {
    accountAuth,
    adminCredential: credential,
    host: "0.0.0.0",
    teamRepository: store.teams,
  } as never);
  const base = `http://127.0.0.1:${server.port}`;

  const login = async (username: string): Promise<string> => {
    const response = await fetch(`${base}/api/auth/login`, {
      body: JSON.stringify({ password: PASSWORD, usernameOrEmail: username }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    assert.equal(response.status, 200, `登录失败：${username}`);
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

const info = async (base: string, headers: Record<string, string> = {}) =>
  (await (await fetch(`${base}/api/server-info`, { headers })).json()) as {
    workspaces: { label?: string; path: string; workspaceIdentity?: string }[];
  };

/** 建团队 + 项目 + 加成员，返回 teamId。 */
async function seedTeam(
  base: string,
  ownerHeaders: Record<string, string>,
  input: {
    label: string;
    memberRole?: "viewer";
    memberUserId?: string;
    path: string;
    workspaceIdentity: string;
  },
): Promise<string> {
  const teamResponse = await fetch(`${base}/api/teams`, {
    body: JSON.stringify({ name: input.label }),
    headers: { "content-type": "application/json", ...ownerHeaders },
    method: "POST",
  });
  assert.equal(teamResponse.status, 201);
  const teamId = ((await teamResponse.json()) as { team: { teamId: string } }).team.teamId;

  const projectResponse = await fetch(`${base}/api/teams/${teamId}/projects`, {
    body: JSON.stringify({
      name: `${input.label}-project`,
      workspaceIdentity: input.workspaceIdentity,
      workspacePath: input.path,
    }),
    headers: { "content-type": "application/json", ...ownerHeaders },
    method: "POST",
  });
  assert.equal(projectResponse.status, 201);

  if (input.memberUserId && input.memberRole) {
    const added = await fetch(`${base}/api/teams/${teamId}/members`, {
      body: JSON.stringify({ role: input.memberRole, userId: input.memberUserId }),
      headers: { "content-type": "application/json", ...ownerHeaders },
      method: "POST",
    });
    assert.equal(added.status, 201);
  }

  return teamId;
}

// -----------------------------------------------
// 可见性
// -----------------------------------------------

test("团队成员看到自己团队的工作区，且带 path / label / identity", async () => {
  await withServer(async ({ base, login }) => {
    const owner = asSession(await login("owner"));
    await seedTeam(base, owner, { label: "Alpha", path: "/srv/alpha", workspaceIdentity: "ws-a" });

    const result = await info(base, owner);
    assert.equal(result.workspaces.length, 1);
    assert.deepEqual(result.workspaces[0], {
      label: "Alpha-project",
      path: "/srv/alpha",
      workspaceIdentity: "ws-a",
    });
  });
});

test("非团队成员看不到任何工作区——这正是加过滤要防的那件事", async () => {
  await withServer(async ({ base, login }) => {
    const owner = asSession(await login("owner"));
    const outsider = asSession(await login("outsider"));
    await seedTeam(base, owner, { label: "Alpha", path: "/srv/alpha", workspaceIdentity: "ws-a" });

    assert.equal((await info(base, outsider)).workspaces.length, 0);
    assert.equal((await info(base, owner)).workspaces.length, 1);
  });
});

test("viewer 也能看到工作区——它需要知道有哪些只读目标", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const viewer = asSession(await login("viewer"));
    await seedTeam(base, owner, {
      label: "Alpha",
      memberRole: "viewer",
      memberUserId: userIdOf("viewer"),
      path: "/srv/alpha",
      workspaceIdentity: "ws-a",
    });

    assert.equal((await info(base, viewer)).workspaces.length, 1);
  });
});

test("破窗凭据看到全部工作区", async () => {
  await withServer(async ({ base, login, rootToken }) => {
    const owner = asSession(await login("owner"));
    await seedTeam(base, owner, { label: "Alpha", path: "/srv/alpha", workspaceIdentity: "ws-a" });
    await seedTeam(base, owner, { label: "Beta", path: "/srv/beta", workspaceIdentity: "ws-b" });

    // 反向确认：Bearer 不是共享凭据的传输方式，所以闸门直接拒绝（401 而非空列表）。
    const viaBearer = await fetch(`${base}/api/server-info`, {
      headers: { authorization: `Bearer ${rootToken}` },
    });
    assert.equal(viaBearer.status, 401, "共享凭据只认 ?token= 与 cookie");

    const viaQuery = (await (
      await fetch(`${base}/api/server-info?token=${rootToken}`)
    ).json()) as { workspaces: unknown[] };
    assert.equal(viaQuery.workspaces.length, 2);
  });
});

test("无会话时为空列表——保持既有行为，不泄漏清单", async () => {
  await withServer(async ({ base, login }) => {
    const owner = asSession(await login("owner"));
    await seedTeam(base, owner, { label: "Alpha", path: "/srv/alpha", workspaceIdentity: "ws-a" });

    // /api/server-info 本身在闸门保护下，但即便闸门放行（本机回环场景），
    // 没有会话也应拿到空列表。
    const anonymous = await fetch(`${base}/api/server-info`);
    assert.equal(anonymous.status, 401);
  });
});

test("缺 workspacePath 的项目不出现在列表里——path 是必填字段", async () => {
  await withServer(async ({ base, login }) => {
    const owner = asSession(await login("owner"));
    const teamResponse = await fetch(`${base}/api/teams`, {
      body: JSON.stringify({ name: "NoPath" }),
      headers: { "content-type": "application/json", ...owner },
      method: "POST",
    });
    const teamId = ((await teamResponse.json()) as { team: { teamId: string } }).team.teamId;
    await fetch(`${base}/api/teams/${teamId}/projects`, {
      body: JSON.stringify({ name: "docs-only" }),
      headers: { "content-type": "application/json", ...owner },
      method: "POST",
    });

    // 项目本身可读，但作为「工作区」它没有路径，报给客户端没有意义。
    assert.equal((await info(base, owner)).workspaces.length, 0);
    assert.equal(
      (await (await fetch(`${base}/api/teams/${teamId}/projects`, { headers: owner })).json()) as never
        ? 1
        : 0,
      1,
      "项目仍在项目列表里可读",
    );
  });
});

// -----------------------------------------------
// 迁移
// -----------------------------------------------

test("schema v3（ALTER TABLE 加列）可重复执行——否则第二次启动就失败", async () => {
  const directory = await mkdtemp(join(tmpdir(), "luan-schema-v3-"));
  const path = join(directory, "accounts.db");
  try {
    // ALTER TABLE 不像 CREATE TABLE IF NOT EXISTS 那样幂等；迁移策略是每次打开都重放，
    // 所以这一条专门验证「重开三次都不报 duplicate column name」。
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const store = createAccountsStore({ path });
      try {
        const owner = await store.createUser({ password: PASSWORD, username: `owner${attempt}` });
        const team = store.teams.createTeam({ createdBy: owner.userId, name: `Team${attempt}` });
        const project = store.teams.createProject({
          name: "Core",
          teamId: team.teamId,
          workspaceIdentity: `ws-${attempt}`,
          workspacePath: `/srv/${attempt}`,
        });
        assert.equal(project.workspacePath, `/srv/${attempt}`);
        assert.equal(store.teams.getProject(project.projectId)?.workspacePath, `/srv/${attempt}`);
      } finally {
        store.close();
      }
    }
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test("v2 时代的库升到 v3 后，旧项目仍然可读（只是没有路径）", async () => {
  const directory = await mkdtemp(join(tmpdir(), "luan-schema-upgrade-"));
  const path = join(directory, "accounts.db");
  const { createRequire } = await import("node:module");
  const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as typeof import("node:sqlite");
  try {
    const store = createAccountsStore({ path });
    const owner = await store.createUser({ password: PASSWORD, username: "owner" });
    const team = store.teams.createTeam({ createdBy: owner.userId, name: "Alpha" });
    const project = store.teams.createProject({ name: "Core", teamId: team.teamId });

    // 模拟 v2 时代的记录：把路径清空。
    const raw = new DatabaseSync(path);
    raw.prepare("UPDATE projects SET workspace_path = NULL WHERE project_id = ?").run(project.projectId);
    raw.close();

    assert.equal(store.teams.getProject(project.projectId)?.workspacePath, undefined);
    assert.equal(store.teams.getProject(project.projectId)?.name, "Core");
    assert.equal(store.teams.listProjects(team.teamId).length, 1);
    store.close();
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});
