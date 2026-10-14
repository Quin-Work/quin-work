import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createAuthThrottle } from "@quin/services";
import {
  AUDIT_LOG_DIRECTORY_NAME,
  TEAM_MEMBER_LIMIT,
  createAccountAuthService,
  createAccountsStore,
  createFileAuditLog,
  setDataBaseDir,
  type AccountsStore,
} from "@quin/services/node";
import { resolveServerAdminCredential } from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";
import { createTeamAuditRecorder } from "../src/server-core/teamAudit.js";

/**
 * 团队的归档 / 恢复 / 删除路由（PRD-Quin-Work.md FR-5.1）。
 *
 * 四条最要紧的语义：
 *   ① 三个端点都要 `manage_team`——**admin 也不行**（它只有 `manage_members`），
 *      非成员与不存在同样是 404（差异会泄露团队是否存在）；
 *   ② 删除**只接受已归档的团队**：未归档回 409，且文案指向「先归档」；
 *   ③ 归档后默认列表不再包含它，`?includeArchived=true` 才拿得到；
 *   ④ 三个动作**都留审计**——删除尤其不能漏：删完团队行就没了，
 *      审计是「这里曾经有个团队」唯一的记录。
 */

const PASSWORD = "correct horse battery staple";

interface Harness {
  auditEvents: () => Promise<
    Array<{ actor?: string; detail?: Record<string, string | number | boolean>; outcome: string }>
  >;
  base: string;
  /** 账号库文件路径：灌满团队要直接写库（见 `fillTeam` 的注释）。 */
  dbPath: string;
  flush: () => Promise<void>;
  login: (usernameOrEmail: string) => Promise<string>;
  rootToken: string;
  store: AccountsStore;
  userIdOf: (username: string) => string | undefined;
}

async function withServer<T>(run: (harness: Harness) => Promise<T>): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "quin-team-lifecycle-routes-"));
  const appConfigDir = join(configDir, ".quin", "v2");
  const auditDirectory = join(appConfigDir, AUDIT_LOG_DIRECTORY_NAME);
  setDataBaseDir(configDir);
  const credential = await resolveServerAdminCredential({ configDir: appConfigDir, env: {} });
  const rootToken = (await readFile(join(appConfigDir, "server-admin-token.txt"), "utf8")).trim();

  const store = createAccountsStore({ path: join(appConfigDir, "accounts.db") });
  const accountAuth = createAccountAuthService({
    onAuditFailure: () => undefined,
    store,
    throttle: createAuthThrottle({
      baseCooldownMs: 1_000,
      maxCooldownMs: 1_000,
      maxConsecutiveFailures: 50,
    }),
  });
  await accountAuth.register({ password: PASSWORD, role: "admin", username: "root" });
  await accountAuth.register({ password: PASSWORD, username: "owner" });
  await accountAuth.register({ password: PASSWORD, username: "admin" });
  await accountAuth.register({ password: PASSWORD, username: "outsider" });

  const teamAudit = createTeamAuditRecorder(createFileAuditLog({ directory: auditDirectory }));
  const server = await createCoreHttpServer(
    {} as never,
    {
      accountAuth,
      adminCredential: credential,
      configDir: appConfigDir,
      host: "0.0.0.0",
      onTeamEvent: teamAudit.record,
      teamRepository: store.teams,
    } as never,
  );
  const base = `http://127.0.0.1:${server.port}`;

  try {
    return await run({
      auditEvents: async () =>
        await createFileAuditLog({ directory: auditDirectory }).read({
          classes: ["member_change"],
        }),
      base,
      dbPath: join(appConfigDir, "accounts.db"),
      flush: async () => await teamAudit.flush(),
      login: async (usernameOrEmail) => {
        const response = await fetch(`${base}/api/auth/login`, {
          body: JSON.stringify({ password: PASSWORD, usernameOrEmail }),
          headers: { "content-type": "application/json" },
          method: "POST",
        });
        assert.equal(response.status, 200, `登录失败：${usernameOrEmail}`);
        return ((await response.json()) as { token: string }).token;
      },
      rootToken,
      store,
      userIdOf: (username) => store.listUsers().find((user) => user.username === username)?.userId,
    });
  } finally {
    await server.close().catch(() => undefined);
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
const del = (base: string, path: string, headers: Record<string, string> = {}) =>
  fetch(`${base}${path}`, { headers, method: "DELETE" });

async function createTeamFor(
  base: string,
  headers: Record<string, string>,
  name: string,
): Promise<string> {
  const response = await post(base, "/api/teams", headers, { name });
  assert.equal(response.status, 201, `建团队失败：${name}`);
  return ((await response.json()) as { team: { teamId: string } }).team.teamId;
}

const teamIds = async (
  base: string,
  headers: Record<string, string>,
  query = "",
): Promise<string[]> => {
  const body = (await (await get(base, `/api/teams${query}`, headers)).json()) as {
    teams: Array<{ role?: string; team?: { teamId: string }; teamId?: string }>;
  };
  // 两种形状：root 的裸数组与账号的 `{role, team}`。
  return body.teams.map((entry) => entry.team?.teamId ?? (entry.teamId as string));
};

// -----------------------------------------------
// 归档 / 恢复
// -----------------------------------------------

test("归档：默认列表不再出现，includeArchived 能拿到，恢复后回到列表", async () => {
  await withServer(async ({ base, login }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");

    const archived = await post(base, `/api/teams/${teamId}/archival`, headers);
    assert.equal(archived.status, 200);
    const archivedTeam = (
      (await archived.json()) as { team: { archivedAt?: number; memberCount: number } }
    ).team;
    assert.equal(
      typeof archivedTeam.archivedAt,
      "number",
      "响应带回归档时间，界面不必再拉一次列表",
    );
    assert.equal(archivedTeam.memberCount, 1);

    assert.deepEqual(await teamIds(base, headers), [], "默认列表排除已归档");
    assert.deepEqual(await teamIds(base, headers, "?includeArchived=true"), [teamId]);

    assert.equal((await post(base, `/api/teams/${teamId}/restoration`, headers)).status, 200);
    assert.deepEqual(await teamIds(base, headers), [teamId], "恢复后回到默认列表");
  });
});

test("归档 / 恢复是幂等的：重复调用都回 200，不产生第二个状态", async () => {
  await withServer(async ({ base, login }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");

    assert.equal((await post(base, `/api/teams/${teamId}/archival`, headers)).status, 200);
    assert.equal((await post(base, `/api/teams/${teamId}/archival`, headers)).status, 200);
    // 未归档时恢复同样是 200（空操作），而不是 409——它不是破坏性动作。
    await post(base, `/api/teams/${teamId}/restoration`, headers);
    assert.equal((await post(base, `/api/teams/${teamId}/restoration`, headers)).status, 200);
    assert.deepEqual(await teamIds(base, headers), [teamId]);
  });
});

test("归档的团队不能加成员 / 建项目 / 发邀请，但读端点照常", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");
    await post(base, `/api/teams/${teamId}/archival`, headers);

    const addMember = await post(base, `/api/teams/${teamId}/members`, headers, {
      role: "member",
      userId: userIdOf("outsider"),
    });
    assert.equal(addMember.status, 409, "归档团队不得加人");
    assert.match(String(((await addMember.json()) as { error?: string }).error), /[Aa]rchived/);

    assert.equal(
      (await post(base, `/api/teams/${teamId}/projects`, headers, { name: "Core" })).status,
      409,
    );
    assert.equal(
      (await post(base, `/api/teams/${teamId}/invites`, headers, { role: "member" })).status,
      409,
    );

    // 读端点不受影响：归档不是「读不到」，而是「看得见、动不了」。
    for (const path of ["members", "projects", "invites"]) {
      assert.equal((await get(base, `/api/teams/${teamId}/${path}`, headers)).status, 200, path);
    }
  });
});

test("删除：未归档 409 且指向「先归档」；归档后 200 并说清删了什么", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");
    await post(base, `/api/teams/${teamId}/members`, headers, {
      role: "member",
      userId: userIdOf("outsider"),
    });
    await post(base, `/api/teams/${teamId}/projects`, headers, { name: "Core" });
    await post(base, `/api/teams/${teamId}/invites`, headers, { role: "viewer" });

    const early = await del(base, `/api/teams/${teamId}`, headers);
    assert.equal(early.status, 409, "未归档不得删除");
    const earlyBody = (await early.json()) as { error?: string };
    assert.match(String(earlyBody.error), /archive/i, "文案必须点明先归档");
    assert.match(String(earlyBody.error), /cannot be undone/i);
    assert.deepEqual(await teamIds(base, headers), [teamId], "被拒绝的删除不得改变任何状态");

    await post(base, `/api/teams/${teamId}/archival`, headers);
    const removed = await del(base, `/api/teams/${teamId}`, headers);
    assert.equal(removed.status, 200);
    const removedBody = (await removed.json()) as {
      deleted: { invites: number; members: number; projects: number };
      ok: boolean;
    };
    assert.equal(removedBody.ok, true);
    assert.deepEqual(removedBody.deleted, { invites: 1, members: 2, projects: 1 });

    assert.deepEqual(await teamIds(base, headers, "?includeArchived=true"), [], "删完就查不到了");
    assert.equal((await get(base, `/api/teams/${teamId}/members`, headers)).status, 404);
    assert.equal((await del(base, `/api/teams/${teamId}`, headers)).status, 404, "再删一次是 404");
  });
});

// -----------------------------------------------
// 授权
// -----------------------------------------------

test("admin 能管成员但不能归档/删除——三个端点都要 manage_team", async () => {
  await withServer(async ({ base, login, userIdOf }) => {
    const owner = asSession(await login("owner"));
    const admin = asSession(await login("admin"));
    const teamId = await createTeamFor(base, owner, "Platform");
    await post(base, `/api/teams/${teamId}/members`, owner, {
      role: "admin",
      userId: userIdOf("admin"),
    });

    // admin 确实管得动成员（对照组：不是「一切都被拒」）。
    assert.equal(
      (
        await post(base, `/api/teams/${teamId}/members`, admin, {
          role: "viewer",
          userId: userIdOf("outsider"),
        })
      ).status,
      201,
    );
    // 但改团队存续状态要 owner。
    assert.equal((await post(base, `/api/teams/${teamId}/archival`, admin)).status, 404);
    assert.equal((await post(base, `/api/teams/${teamId}/restoration`, admin)).status, 404);
    assert.equal((await del(base, `/api/teams/${teamId}`, admin)).status, 404);
  });
});

test("非成员与不存在的团队：三个端点都回同一个 404（不泄露存在性）", async () => {
  await withServer(async ({ base, login }) => {
    const owner = asSession(await login("owner"));
    const outsider = asSession(await login("outsider"));
    const teamId = await createTeamFor(base, owner, "Platform");

    const paths: Array<[string, string]> = [
      ["POST", `/api/teams/${teamId}/archival`],
      ["POST", `/api/teams/${teamId}/restoration`],
      ["POST", "/api/teams/does-not-exist/archival"],
      ["POST", "/api/teams/does-not-exist/restoration"],
    ];
    for (const [, path] of paths) {
      const response = await post(base, path, outsider);
      assert.equal(response.status, 404, path);
      assert.deepEqual(await response.json(), { error: "Not Found" }, `Body 也要一致：${path}`);
    }
    for (const path of [`/api/teams/${teamId}`, "/api/teams/does-not-exist"]) {
      const response = await del(base, path, outsider);
      assert.equal(response.status, 404, path);
      assert.deepEqual(await response.json(), { error: "Not Found" });
    }
  });
});

test("未认证：401（与「不存在」的 404 分得开）", async () => {
  await withServer(async ({ base, login }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");
    assert.equal((await post(base, `/api/teams/${teamId}/archival`, {})).status, 401);
    assert.equal((await del(base, `/api/teams/${teamId}`)).status, 401);
  });
});

test("root（共享凭据）能做团队管理的任何事，包括归档与解散", async () => {
  await withServer(async ({ base, login, rootToken }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");

    assert.equal(
      (await post(base, `/api/teams/${teamId}/archival?token=${rootToken}`)).status,
      200,
    );
    assert.equal((await del(base, `/api/teams/${teamId}?token=${rootToken}`)).status, 200);
    assert.deepEqual(await teamIds(base, {}, `?token=${rootToken}&includeArchived=true`), []);
  });
});

// -----------------------------------------------
// 成员上限（走 HTTP 的那一层）
// -----------------------------------------------

test("成员上限：HTTP 上回 409 且文案带上限与实际人数；列表带回每团队的人数与上限", async () => {
  await withServer(async ({ base, dbPath, login, store, userIdOf }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");
    await post(base, `/api/teams/${teamId}/members`, headers, {
      role: "viewer",
      userId: userIdOf("outsider"),
    });

    const listed = (await (await get(base, "/api/teams", headers)).json()) as {
      teams: Array<{ team: { memberCount: number; memberLimit: number } }>;
    };
    assert.equal(listed.teams[0]?.team.memberCount, 2);
    assert.equal(listed.teams[0]?.team.memberLimit, TEAM_MEMBER_LIMIT);

    // 灌满（直接写库 + 仓储层加人，见 fillTeam 的注释）：这里要验的是**路由层**
    // 是否真的把上限翻成 409，而不是仓储层判得对不对（后者由 teamLifecycle.test.ts 覆盖）。
    assert.equal(fillTeam(dbPath, store, teamId), TEAM_MEMBER_LIMIT, "前提：团队已经满了");

    const extra = await post(base, `/api/teams/${teamId}/members`, headers, {
      role: "viewer",
      userId: userIdOf("admin"),
    });
    assert.equal(extra.status, 409);
    const message = String(((await extra.json()) as { error?: string }).error);
    assert.match(message, new RegExp(String(TEAM_MEMBER_LIMIT)), "文案要带上限");
    assert.match(message, /already has/);
  });
});

/**
 * 把团队填到上限，返回成员数。
 *
 * 用户行**直接写库**（口令哈希是 scrypt，走注册端点算一百次要好几秒，而这条路径
 * 根本不关心口令），成员关系走仓储层。走 HTTP 逐个加人也能做到，但那样测的是
 * 「99 次请求都成功」而不是上限本身——慢且脆弱。
 */
function fillTeam(dbPath: string, store: AccountsStore, teamId: string): number {
  const { DatabaseSync } = createRequire(import.meta.url)(
    "node:sqlite",
  ) as typeof import("node:sqlite");
  const raw = new DatabaseSync(dbPath);
  const at = Date.now();
  let filled = store.teams.listMembers(teamId).length;
  let index = 0;
  try {
    while (filled < TEAM_MEMBER_LIMIT) {
      index += 1;
      const userId = `filler-${index}`;
      raw
        .prepare(
          `INSERT INTO users (user_id, username, username_normalized, password_hash, display_name, role, disabled, created_at, updated_at, password_updated_at)
           VALUES (?, ?, ?, 'scrypt$filler', '', 'member', 0, ?, ?, ?)`,
        )
        .run(userId, userId, userId, at, at, at);
      store.teams.addMember({ role: "viewer", teamId, userId });
      filled += 1;
    }
  } finally {
    raw.close();
  }
  return filled;
}

// -----------------------------------------------
// 审计
// -----------------------------------------------

test("归档 / 恢复 / 删除都留审计，主体是操作者账号", async () => {
  await withServer(async ({ auditEvents, base, flush, login }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");
    await post(base, `/api/teams/${teamId}/archival`, headers);
    await post(base, `/api/teams/${teamId}/restoration`, headers);
    await post(base, `/api/teams/${teamId}/archival`, headers);
    assert.equal((await del(base, `/api/teams/${teamId}`, headers)).status, 200);
    await flush();

    const events = await auditEvents();
    const byReason = new Map(events.map((event) => [event.detail?.reason, event]));
    // 被拒绝的删除（未归档）不在这里：它发生在状态允许之前，什么都没变。
    for (const reason of ["team_archived", "team_restored", "team_deleted"]) {
      const event = byReason.get(reason);
      assert.ok(event, `缺审计事件：${reason}`);
      assert.equal(event.outcome, "succeeded");
      assert.equal(event.actor, byReason.get("team_created")?.actor, "主体是同一个操作者账号");
      assert.equal(event.detail?.team_id, teamId);
    }
  });
});

test("删除**未归档**团队的失败尝试不写审计——什么都没变就没有留痕的必要", async () => {
  await withServer(async ({ auditEvents, base, flush, login }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");
    await flush();
    const before = (await auditEvents()).length;

    assert.equal((await del(base, `/api/teams/${teamId}`, headers)).status, 409);
    await flush();
    assert.equal((await auditEvents()).length, before, "被拒绝且无副作用的请求不产生事件");
  });
});

test("归档路径不接受请求体里的 userId 自称——actor 只能来自会话", async () => {
  await withServer(async ({ auditEvents, base, flush, login, userIdOf }) => {
    const headers = asSession(await login("owner"));
    const teamId = await createTeamFor(base, headers, "Platform");
    // outsider 不是成员；即使请求体里塞一个「我其实是 owner」，也不该被采信。
    const forged = await post(
      base,
      `/api/teams/${teamId}/archival`,
      asSession(await login("outsider")),
      {
        userId: userIdOf("owner"),
      },
    );
    assert.equal(forged.status, 404);
    await flush();
    const events = await auditEvents();
    assert.equal(
      events.filter((event) => event.detail?.reason === "team_archived").length,
      0,
      "被拒绝的归档不得留痕成成功事件",
    );
  });
});
