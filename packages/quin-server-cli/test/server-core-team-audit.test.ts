import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createAuthThrottle } from "@quin/services";
import {
  AUDIT_LOG_DIRECTORY_NAME,
  createAccountAuthService,
  createAccountsStore,
  createFileAuditLog,
  setDataBaseDir,
} from "@quin/services/node";
import { resolveServerAdminCredential } from "../src/server-core/adminCredential.js";
import { createCoreHttpServer } from "../src/server-core/http.js";
import { createTeamAuditEmitters, createTeamAuditRecorder } from "../src/server-core/teamAudit.js";

/**
 * 团队/成员变更接入审计（FR-4.3 / FR-4.4 的变更 → FR-4.7 的存储）的端到端契约。
 *
 * 补齐之前的状态：账号侧的新建/禁用已经在发 `member_change`，而**改动权限本身的团队侧
 * 一条都没有**。这里断言的是**落盘的行**：主体是谁、动作是什么、作用对象是谁。
 */

const PASSWORD = "correct horse battery staple";

interface Harness {
  base: string;
  auditDirectory: string;
  auditEvents: () => Promise<
    Array<{ actor?: string; detail?: Record<string, string | number | boolean>; outcome: string; target?: string }>
  >;
  auditRawText: () => Promise<string>;
  flush: () => Promise<void>;
  login: (usernameOrEmail: string) => Promise<string>;
  rootToken: string;
  userIdOf: (username: string) => string | undefined;
}

async function withAuditedServer<T>(run: (harness: Harness) => Promise<T>): Promise<T> {
  const configDir = await mkdtemp(join(tmpdir(), "quin-team-audit-"));
  const appConfigDir = join(configDir, ".quin", "v2");
  const auditDirectory = join(appConfigDir, AUDIT_LOG_DIRECTORY_NAME);
  setDataBaseDir(configDir);
  const credential = await resolveServerAdminCredential({ configDir: appConfigDir, env: {} });
  const rootToken = (
    await readFile(join(appConfigDir, "server-admin-token.txt"), "utf8")
  ).trim();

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
  await accountAuth.register({ password: PASSWORD, username: "outsider" });

  const teamAudit = createTeamAuditRecorder(createFileAuditLog({ directory: auditDirectory }));
  const server = await createCoreHttpServer({} as never, {
    accountAuth,
    adminCredential: credential,
    configDir: appConfigDir,
    host: "0.0.0.0",
    onTeamEvent: teamAudit.record,
    teamRepository: store.teams,
  } as never);
  const base = `http://127.0.0.1:${server.port}`;

  const auditLog = () => createFileAuditLog({ directory: auditDirectory });

  try {
    return await run({
      auditDirectory,
      auditEvents: async () => await auditLog().read({ classes: ["member_change"] }),
      auditRawText: async () => {
        const files = await readdir(auditDirectory);
        const parts = await Promise.all(
          files.map(async (file) => await readFile(join(auditDirectory, file), "utf8")),
        );
        return parts.join("");
      },
      base,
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
      userIdOf: (username) => store.listUsers().find((user) => user.username === username)?.userId,
    });
  } finally {
    await server.close().catch(() => undefined);
    store.close();
    await rm(configDir, { force: true, recursive: true });
  }
}

const asSession = (token: string) => ({ authorization: `Bearer ${token}` });
const post = (base: string, path: string, headers: Record<string, string>, body: unknown = {}) =>
  fetch(`${base}${path}`, {
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", ...headers },
    method: "POST",
  });

test("团队与成员的每次变更都留痕：主体是操作者账号，动作与对象可检索", async () => {
  await withAuditedServer(async ({ auditEvents, base, flush, login, userIdOf }) => {
    const ownerToken = await login("owner");
    const ownerId = userIdOf("owner");
    const outsiderId = userIdOf("outsider");
    assert.ok(ownerId && outsiderId);

    // 建团队 → 加成员 → 改角色 → 建项目 → 邀请 → 撤销 → 移交
    const created = await post(base, "/api/teams", asSession(ownerToken), { name: "Alpha" });
    assert.equal(created.status, 201);
    const teamId = ((await created.json()) as { team: { teamId: string } }).team.teamId;

    assert.equal(
      (await post(base, `/api/teams/${teamId}/members`, asSession(ownerToken), {
        role: "member",
        userId: outsiderId,
      })).status,
      201,
    );
    assert.equal(
      (await post(base, `/api/teams/${teamId}/members/${outsiderId}/role`, asSession(ownerToken), {
        role: "admin",
      })).status,
      200,
    );
    const project = await post(base, `/api/teams/${teamId}/projects`, asSession(ownerToken), {
      name: "Web",
      workspacePath: "/srv/web",
    });
    assert.equal(project.status, 201);
    const projectId = ((await project.json()) as { project: { projectId: string } }).project
      .projectId;

    const invite = await post(base, `/api/teams/${teamId}/invites`, asSession(ownerToken), {
      label: "入职",
      role: "viewer",
    });
    assert.equal(invite.status, 201);
    const inviteBody = (await invite.json()) as { code: string; invite: { inviteId: string } };
    assert.equal(
      (
        await post(
          base,
          `/api/teams/${teamId}/invites/${inviteBody.invite.inviteId}/revocation`,
          asSession(ownerToken),
        )
      ).status,
      200,
    );
    await flush();

    const events = await auditEvents();
    const byReason = new Map(events.map((event) => [event.detail?.reason, event]));
    assert.deepEqual(
      [...byReason.keys()].sort(),
      [
        "invite_created",
        "invite_revoked",
        "member_added",
        "member_role_changed",
        "project_created",
        "team_created",
      ],
      "六类变更各留一条",
    );

    assert.equal(byReason.get("team_created")?.target, teamId);
    assert.equal(byReason.get("member_added")?.target, outsiderId, "target 落到被加的人");
    assert.equal(byReason.get("member_added")?.detail?.role, "member");
    assert.equal(byReason.get("member_role_changed")?.detail?.role, "admin");
    assert.equal(byReason.get("project_created")?.target, projectId);
    assert.equal(byReason.get("invite_created")?.detail?.label, "入职");
    assert.equal(byReason.get("invite_created")?.detail?.role, "viewer");

    // 主体口径：账号会话记 userId，而不是用户名或「已认证」。
    for (const event of events) {
      assert.equal(event.actor, ownerId, `主体必须是操作者账号：${String(event.detail?.reason)}`);
      assert.equal(event.outcome, "succeeded");
      assert.equal(event.detail?.team_id, teamId);
    }
  });
});

test("越权邀请的映射：拒绝会写成 denied（含不可达防线的直接覆盖）", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-team-audit-denial-"));
  try {
    const auditLog = createFileAuditLog({ directory });
    const recorder = createTeamAuditRecorder(auditLog);
    // 这条分支在**当前 ACL 矩阵**下经 HTTP 不可达（只有 owner/admin 持有 manage_members，
    // 二者相对其可请求的角色都满足「≥」）。可达性会随矩阵变化，所以映射本身要单独覆盖：
    // 否则等它变成真实路径时，没人知道这条记录长什么样。
    createTeamAuditEmitters({ audit: { record: recorder.record } }).emit("user-admin", {
      reason: "invite_above_own_role",
      role: "owner",
      teamId: "team-1",
    });
    await recorder.flush();

    const [event] = await auditLog.read({ classes: ["member_change"] });
    assert.ok(event);
    assert.equal(event.outcome, "denied");
    assert.equal(event.actor, "user-admin");
    assert.equal(event.detail?.reason, "invite_above_own_role");
    assert.equal(event.detail?.role, "owner");
    assert.equal(event.target, "team-1");
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test("同级邀请是允许的且照常留痕：admin 邀请 admin 走成功路径", async () => {
  await withAuditedServer(async ({ auditEvents, base, flush, login, userIdOf }) => {
    const ownerToken = await login("owner");
    const inviteeId = userIdOf("outsider") as string;
    const created = await post(base, "/api/teams", asSession(ownerToken), { name: "Charlie" });
    const teamId = ((await created.json()) as { team: { teamId: string } }).team.teamId;
    await post(base, `/api/teams/${teamId}/members`, asSession(ownerToken), {
      role: "admin",
      userId: inviteeId,
    });

    const adminToken = await login("outsider");
    const invite = await post(base, `/api/teams/${teamId}/invites`, asSession(adminToken), {
      role: "admin",
    });
    assert.equal(invite.status, 201, "同级允许：这是被测试钉住的既有策略");
    await flush();

    const events = await auditEvents();
    const event = events.find((entry) => entry.detail?.reason === "invite_created");
    assert.ok(event);
    assert.equal(event.actor, inviteeId, "主体是发起邀请的那个 admin");
    assert.equal(event.detail?.role, "admin");
  });
});

test("root（共享凭据）的动作主体记为 shared-root，与分享侧同一口径", async () => {
  await withAuditedServer(async ({ auditEvents, base, flush, login, rootToken }) => {
    const ownerToken = await login("owner");
    const created = await post(base, "/api/teams", asSession(ownerToken), { name: "Delta" });
    const teamId = ((await created.json()) as { team: { teamId: string } }).team.teamId;

    const rootInvite = await post(base, `/api/teams/${teamId}/invites?token=${rootToken}`, {}, {
      role: "admin",
    });
    assert.equal(rootInvite.status, 201);
    await flush();

    const rootEvent = (await auditEvents()).find(
      (event) => event.detail?.reason === "invite_created" && event.actor === "shared-root",
    );
    assert.ok(rootEvent, "破窗凭据做团队变更时必须留下 shared-root 主体");
  });
});

test("读端点不写审计，且员工号/团队名不落进 detail", async () => {
  await withAuditedServer(async ({ auditDirectory, auditEvents, base, flush, login, userIdOf }) => {
    const ownerToken = await login("owner");
    const created = await post(base, "/api/teams", asSession(ownerToken), {
      name: "绝密团队名",
    });
    const teamId = ((await created.json()) as { team: { teamId: string } }).team.teamId;
    await post(base, `/api/teams/${teamId}/members`, asSession(ownerToken), {
      role: "member",
      userId: userIdOf("outsider") as string,
    });
    await flush();
    const afterMutations = (await auditEvents()).length;

    // 读端点：列表、成员、项目、邀请。
    for (const path of [
      "/api/teams",
      `/api/teams/${teamId}/members`,
      `/api/teams/${teamId}/projects`,
      `/api/teams/${teamId}/invites`,
    ]) {
      const response = await fetch(`${base}${path}`, { headers: asSession(ownerToken) });
      assert.ok(response.ok, `${path} 应可读`);
    }
    await flush();
    assert.equal((await auditEvents()).length, afterMutations, "读端点不产生审计事件");

    // 团队名是自由文本，不进审计 detail（这份文件长期留存、供人翻阅）。
    const raw = await readdir(auditDirectory);
    assert.ok(raw.length > 0);
    const text = await readFile(join(auditDirectory, raw[0] as string), "utf8");
    assert.equal(text.includes("绝密团队名"), false);
  });
});
