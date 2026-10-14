import assert from "node:assert/strict";
import test from "node:test";
import {
  addMember,
  archiveTeam,
  createInvite,
  createProject,
  createTeam,
  deleteTeam,
  listInvites,
  listMembers,
  listProjects,
  listTeams,
  redeemInvite,
  removeMember,
  restoreTeam,
  revokeInvite,
  setMemberRole,
  transferOwnership,
  type TeamsClientDeps,
  type TeamsFetch,
} from "../src/self-hosted-account/teamsClient.js";
import {
  requestTeamEndpoint,
  type TeamResult,
} from "../src/self-hosted-account/teamsClientTransport.js";

/**
 * 团队与成员管理的客户端一半（FR-5.1 / FR-5.2）。
 *
 * 服务端路由是既成事实（`packages/luan-server-cli/src/server-core/teamRoutes.ts`），
 * 这里钉住的是**客户端有没有按那份契约说话**：
 *   ① 未配置时不许发请求（拿空地址去 fetch 会把"还没连接实例"说成"连不上实例"）；
 *   ② 鉴权头与请求体形状（`Authorization: Bearer`、POST 带 json 头、路径不含双斜杠）；
 *   ③ 401/403/404/409 是业务判定、网络失败是链路问题，两者不能混成一句话；
 *   ④ 成功响应字段逐个透传（界面靠它们渲染，少一个字段就少一块信息）；
 *   ⑤ 任何输入都不能让调用方拿到一个异常——包括非 Error 的抛出与坏 JSON。
 */

const CONFIG = { baseUrl: "https://team.example.com", token: "session-token" } as const;

interface Call {
  readonly body?: string | undefined;
  readonly headers?: Record<string, string> | undefined;
  readonly method: string;
  readonly path: string;
  readonly search: string;
}

type Route = { body?: unknown; status: number } | "network-error" | "bad-json";

function stubFetch(routes: Record<string, Route>): { calls: Call[]; fetch: TeamsFetch } {
  const calls: Call[] = [];
  const fetchImpl: TeamsFetch = async (url, init) => {
    const parsed = new URL(url);
    const method = init?.method ?? "GET";
    calls.push({
      body: init?.body,
      headers: init?.headers,
      method,
      path: parsed.pathname,
      search: parsed.search,
    });
    const route = routes[`${method} ${parsed.pathname}`];
    if (route === undefined) return { json: async () => ({ error: "Not Found" }), status: 404 };
    if (route === "network-error") throw new TypeError("fetch failed");
    if (route === "bad-json") {
      return { json: () => Promise.reject(new SyntaxError("Unexpected token")), status: 200 };
    }
    return { json: async () => route.body ?? {}, status: route.status };
  };
  return { calls, fetch: fetchImpl };
}

/** 不能给 `config` 一个默认值：`undefined` 本身就是"未配置"这个用例的输入。 */
function deps(fetch: TeamsFetch, config: TeamsClientDeps["config"]): TeamsClientDeps {
  return { config, fetch };
}

function configured(fetch: TeamsFetch): TeamsClientDeps {
  return deps(fetch, CONFIG);
}

function expectOk<T extends object>(result: TeamResult<T>): { readonly ok: true } & T {
  assert.equal(result.ok, true, result.ok ? "" : `期望成功，实际：${result.error}`);
  return result as { readonly ok: true } & T;
}

test("未配置：缺 baseUrl 或缺 token 都直接返回失败，且**一次请求都不发**", async () => {
  for (const config of [undefined, { token: "t" }, { baseUrl: "https://x.example.com" }, {}]) {
    const stub = stubFetch({});
    const result = await listTeams(deps(stub.fetch, config as TeamsClientDeps["config"]));
    assert.equal(result.ok, false);
    assert.ok(!result.ok && result.reason === "unconfigured");
    assert.ok(!result.ok && result.error.includes("自托管"));
    assert.deepEqual(stub.calls, []);
  }
});

test("鉴权与请求形状：Bearer 头、POST 的 json 头、method、路径、baseUrl 末尾斜杠", async () => {
  const stub = stubFetch({
    "POST /api/teams": { body: { team: { name: "核心", teamId: "t1" } }, status: 201 },
  });
  const result = await createTeam(deps(stub.fetch, { ...CONFIG, baseUrl: `${CONFIG.baseUrl}/` }), {
    name: "  核心  ",
  });
  expectOk(result);
  assert.deepEqual(stub.calls, [
    {
      body: JSON.stringify({ name: "核心" }),
      headers: {
        accept: "application/json",
        authorization: "Bearer session-token",
        "content-type": "application/json",
      },
      method: "POST",
      path: "/api/teams",
      search: "",
    },
  ]);
});

test("GET 不带请求体与 content-type：列成员只发一个鉴权头", async () => {
  const stub = stubFetch({ "GET /api/teams/t1/members": { body: { members: [] }, status: 200 } });
  expectOk(await listMembers(configured(stub.fetch), { teamId: "t1" }));
  assert.deepEqual(stub.calls, [
    {
      body: undefined,
      headers: { accept: "application/json", authorization: "Bearer session-token" },
      method: "GET",
      path: "/api/teams/t1/members",
      search: "",
    },
  ]);
});

test("状态码到失败分类：400/401/403/404/409/500 各归各类，且都不抛", async () => {
  const cases: Array<{ reason: string; status: number }> = [
    { reason: "invalid", status: 400 },
    { reason: "unauthorized", status: 401 },
    { reason: "forbidden", status: 403 },
    { reason: "notFound", status: 404 },
    { reason: "conflict", status: 409 },
    { reason: "unexpected", status: 500 },
  ];
  for (const entry of cases) {
    const stub = stubFetch({ "GET /api/teams": { status: entry.status } });
    const result = await listTeams(configured(stub.fetch));
    assert.equal(result.ok, false, `${entry.status} 不该被当成成功`);
    assert.ok(!result.ok && result.reason === entry.reason, `${entry.status} → ${entry.reason}`);
    assert.ok(!result.ok && result.status === entry.status);
    assert.ok(!result.ok && result.error.length > 0);
  }
});

test("链路问题与业务结果分开：fetch 抛是 network，超时是 timeout", async (t) => {
  const down = await listTeams(configured(stubFetch({ "GET /api/teams": "network-error" }).fetch));
  assert.equal(down.ok, false);
  assert.ok(!down.ok && down.reason === "network");
  assert.ok(!down.ok && down.reason !== "unauthorized");

  t.mock.timers.enable({ apis: ["setTimeout"] });
  const hanging: TeamsFetch = (_url, init) =>
    new Promise((_resolve, reject) => {
      // 真实 fetch 在 signal 中止时会 reject；用同一路径验证超时分支。
      init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
    });
  const pending = listTeams(configured(hanging));
  t.mock.timers.tick(60_000);
  const timedOut = await pending;
  assert.equal(timedOut.ok, false);
  assert.ok(!timedOut.ok && timedOut.reason === "timeout");
});

test("失败文案不含令牌与实例地址；端点可以覆盖默认说法", async () => {
  const unauthorized = await listTeams(
    configured(stubFetch({ "GET /api/teams": { status: 401 } }).fetch),
  );
  assert.equal(unauthorized.ok, false);
  assert.ok(!unauthorized.ok);
  assert.ok(!unauthorized.error.includes("session-token"));
  assert.ok(!unauthorized.error.includes("team.example.com"));
  assert.ok(!unauthorized.error.includes("https://"));

  const conflict = await addMember(
    configured(stubFetch({ "POST /api/teams/t1/members": { status: 409 } }).fetch),
    {
      role: "member",
      teamId: "t1",
      userId: "u2",
    },
  );
  assert.ok(!conflict.ok && conflict.error === "这个账号已经是团队成员了。");

  const redeemed = await redeemInvite(
    configured(stubFetch({ "POST /api/invites/redeem": { status: 400 } }).fetch),
    { code: "c1" },
  );
  assert.ok(!redeemed.ok && redeemed.reason === "invalid");
  assert.ok(!redeemed.ok && redeemed.error.includes("邀请码不可用"));
});

test("2xx 但响应体形状不认识（或 JSON 坏掉）一律报 malformed，不把半个对象画出来", async () => {
  const weird = await listTeams(
    configured(stubFetch({ "GET /api/teams": { body: { teams: 7 }, status: 200 } }).fetch),
  );
  assert.ok(!weird.ok && weird.reason === "malformed");

  const badJson = await listTeams(configured(stubFetch({ "GET /api/teams": "bad-json" }).fetch));
  assert.ok(!badJson.ok && badJson.reason === "malformed");

  const notAnObject = await listTeams(
    configured(stubFetch({ "GET /api/teams": { body: [1, 2], status: 200 } }).fetch),
  );
  assert.ok(!notAnObject.ok && notAnObject.reason === "malformed");
});

test("列团队：root 的裸数组与普通账号的 {role, team} 归一成同一份视图", async () => {
  const bare = stubFetch({
    "GET /api/teams": {
      body: {
        teams: [{ createdAt: 1, createdBy: "u1", name: "核心", teamId: "t1", updatedAt: 2 }],
      },
      status: 200,
    },
  });
  const rootView = expectOk(await listTeams(configured(bare.fetch)));
  assert.deepEqual(rootView.teams, [
    { createdAt: 1, createdBy: "u1", name: "核心", teamId: "t1", updatedAt: 2 },
  ]);

  const wrapped = stubFetch({
    "GET /api/teams": {
      body: {
        teams: [
          { role: "admin", team: { createdAt: 1, name: "核心", teamId: "t1", updatedAt: 2 } },
          { role: "viewer", team: { name: "外部", teamId: "t2" } },
        ],
      },
      status: 200,
    },
  });
  const accountView = expectOk(await listTeams(configured(wrapped.fetch)));
  assert.deepEqual(
    accountView.teams.map((team) => [team.teamId, team.role, team.name]),
    [
      ["t1", "admin", "核心"],
      ["t2", "viewer", "外部"],
    ],
  );
});

test("列成员的字段透传：每一条都带着 userId 与 role", async () => {
  const stub = stubFetch({
    "GET /api/teams/t1/members": {
      body: {
        members: [
          { createdAt: 1, role: "owner", teamId: "t1", updatedAt: 2, userId: "u1" },
          { createdAt: 3, role: "viewer", teamId: "t1", updatedAt: 3, userId: "u2" },
        ],
      },
      status: 200,
    },
  });
  const result = expectOk(await listMembers(configured(stub.fetch), { teamId: "t1" }));
  assert.deepEqual(result.members, [
    { createdAt: 1, role: "owner", teamId: "t1", updatedAt: 2, userId: "u1" },
    { createdAt: 3, role: "viewer", teamId: "t1", updatedAt: 3, userId: "u2" },
  ]);
});

test("加成员 / 改角色 / 移除 / 移交：请求体与路径逐条对齐服务端路由", async () => {
  const stub = stubFetch({
    "POST /api/teams/t1/members": {
      body: { member: { role: "member", teamId: "t1", userId: "u2" } },
      status: 201,
    },
    "POST /api/teams/t1/members/u2/role": {
      body: { member: { role: "admin", teamId: "t1", userId: "u2" } },
      status: 200,
    },
    "POST /api/teams/t1/members/u2/removal": { body: { ok: true }, status: 200 },
    "POST /api/teams/t1/owner": { body: { ok: true }, status: 200 },
  });
  const client = configured(stub.fetch);

  const added = expectOk(await addMember(client, { role: "member", teamId: "t1", userId: " u2 " }));
  assert.equal(added.member.userId, "u2");

  const promoted = expectOk(
    await setMemberRole(client, { role: "admin", teamId: "t1", userId: "u2" }),
  );
  assert.equal(promoted.member.role, "admin");

  assert.equal((await removeMember(client, { teamId: "t1", userId: "u2" })).ok, true);
  assert.equal((await transferOwnership(client, { teamId: "t1", userId: " u2 " })).ok, true);

  assert.deepEqual(
    stub.calls.map((call) => [call.method, call.path, call.body]),
    [
      ["POST", "/api/teams/t1/members", JSON.stringify({ role: "member", userId: "u2" })],
      ["POST", "/api/teams/t1/members/u2/role", JSON.stringify({ role: "admin" })],
      ["POST", "/api/teams/t1/members/u2/removal", undefined],
      ["POST", "/api/teams/t1/owner", JSON.stringify({ userId: "u2" })],
    ],
  );
});

test("建邀请：只发填了的可选字段，明文码与链接一次性交付", async () => {
  const stub = stubFetch({
    "POST /api/teams/t1/invites": {
      body: {
        code: "plain-code",
        invite: {
          createdAt: 10,
          expiresAt: 99,
          inviteId: "i1",
          maxUses: 2,
          revoked: false,
          role: "member",
          status: "pending",
          teamId: "t1",
          usedCount: 0,
        },
        invite_url: "https://team.example.com/join/plain-code",
      },
      status: 201,
    },
  });
  const result = expectOk(
    await createInvite(configured(stub.fetch), {
      teamId: "t1",
      role: "member",
      email: " a@b.com ",
    }),
  );
  assert.equal(result.code, "plain-code");
  assert.equal(result.invite.inviteId, "i1");
  assert.equal(result.invite.status, "pending");
  assert.equal(result.inviteUrl, "https://team.example.com/join/plain-code");
  // 没填的字段一个都不发明：多送 `maxUses: undefined` 会被服务端按"非法取值"拒掉。
  assert.equal(stub.calls[0]?.body, JSON.stringify({ role: "member", email: "a@b.com" }));
});

test("列邀请 / 撤邀请 / 兑换 / 列项目 / 建项目：路径与响应形状", async () => {
  const stub = stubFetch({
    "GET /api/teams/t1/invites": {
      body: {
        invites: [
          {
            createdAt: 1,
            inviteId: "i1",
            maxUses: 1,
            revoked: false,
            role: "member",
            status: "accepted",
            teamId: "t1",
            usedCount: 1,
          },
        ],
      },
      status: 200,
    },
    "POST /api/teams/t1/invites/i1/revocation": { body: { ok: true }, status: 200 },
    "POST /api/invites/redeem": {
      body: { member: { role: "member", teamId: "t1", userId: "u5" }, teamId: "t1" },
      status: 200,
    },
    "GET /api/teams/t1/projects": {
      body: { projects: [{ name: "网站", projectId: "p1", teamId: "t1" }] },
      status: 200,
    },
    "POST /api/teams/t1/projects": {
      body: {
        project: { name: "网站", projectId: "p2", teamId: "t1", workspacePath: "/srv/site" },
      },
      status: 201,
    },
  });
  const client = configured(stub.fetch);

  const invites = expectOk(await listInvites(client, { teamId: "t1" }));
  assert.equal(invites.invites[0]?.status, "accepted");
  assert.equal(invites.invites[0]?.usedCount, 1);
  // 列表里没有明文码：服务端只存摘要。
  assert.equal(invites.invites[0]?.label, undefined);

  assert.equal((await revokeInvite(client, { inviteId: "i1", teamId: "t1" })).ok, true);

  const redeemed = expectOk(await redeemInvite(client, { code: " c1 " }));
  assert.equal(redeemed.teamId, "t1");
  assert.equal(redeemed.member?.userId, "u5");

  const projects = expectOk(await listProjects(client, { teamId: "t1" }));
  assert.deepEqual(
    projects.projects.map((project) => [project.projectId, project.name, project.teamId]),
    [["p1", "网站", "t1"]],
  );

  const created = expectOk(
    await createProject(client, { name: " 网站 ", teamId: "t1", workspacePath: "/srv/site" }),
  );
  assert.equal(created.project.workspacePath, "/srv/site");

  assert.deepEqual(
    stub.calls.map((call) => [call.method, call.path]),
    [
      ["GET", "/api/teams/t1/invites"],
      ["POST", "/api/teams/t1/invites/i1/revocation"],
      ["POST", "/api/invites/redeem"],
      ["GET", "/api/teams/t1/projects"],
      ["POST", "/api/teams/t1/projects"],
    ],
  );
});

test("永不抛：坏 fetch（抛非 Error / 同步抛 / json 抛）都只得到失败结果", async () => {
  const throwing: TeamsFetch = () => {
    throw "boom";
  };
  const rejected = await listTeams(configured(throwing));
  assert.ok(!rejected.ok && rejected.reason === "network");

  const badJson: TeamsFetch = async () => ({
    json: () => Promise.reject(new Error("bad")),
    status: 200,
  });
  const malformed = await listTeams(configured(badJson));
  assert.ok(!malformed.ok && malformed.reason === "malformed");

  // 也直接钉一层传输层：端点函数都走它，"永不抛"只需要在这一处成立。
  const direct = await requestTeamEndpoint({
    config: CONFIG,
    fetch: throwing,
    method: "GET",
    path: "/api/teams",
    read: () => ({}),
  });
  assert.equal(direct.ok, false);
});

// -----------------------------------------------
// 归档 / 恢复 / 删除（FR-5.1）
// -----------------------------------------------

test("列团队：includeArchived 才带查询串，且归档/人数/上限逐字段透传", async () => {
  const body = {
    teams: [
      {
        archivedAt: 1_700_000_000_000,
        memberCount: 12,
        memberLimit: 100,
        name: "已归档的",
        teamId: "t1",
      },
    ],
  };
  const withoutFlag = stubFetch({ "GET /api/teams": { body, status: 200 } });
  const plain = expectOk(await listTeams(configured(withoutFlag.fetch)));
  assert.equal(withoutFlag.calls[0]?.search, "", "不传就一个查询串都不加（服务端的默认视图）");
  // 服务端给了字段就逐个带出来——界面靠它们画徽章与「人数/上限」。
  assert.equal(plain.teams[0]?.archivedAt, 1_700_000_000_000);
  assert.equal(plain.teams[0]?.memberCount, 12);
  assert.equal(plain.teams[0]?.memberLimit, 100);

  const withFlag = stubFetch({ "GET /api/teams": { body, status: 200 } });
  expectOk(await listTeams(configured(withFlag.fetch), { includeArchived: true }));
  assert.equal(withFlag.calls[0]?.search, "?includeArchived=true");
});

test("旧实例（没有 archivedAt / memberCount / memberLimit）不得被当成「已归档 / 0 人」", async () => {
  const stub = stubFetch({
    "GET /api/teams": { body: { teams: [{ name: "旧的", teamId: "t1" }] }, status: 200 },
  });
  const result = expectOk(await listTeams(configured(stub.fetch)));
  // 关键：字段**不存在**而不是等于 0。界面据此隐藏那一项，而不是画一个「0/0」。
  assert.equal("archivedAt" in (result.teams[0] ?? {}), false);
  assert.equal("memberCount" in (result.teams[0] ?? {}), false);
  assert.equal("memberLimit" in (result.teams[0] ?? {}), false);
});

test("归档 / 恢复：POST 到 archival 与 restoration，回传的团队带 archivedAt", async () => {
  const stub = stubFetch({
    "POST /api/teams/t1/archival": {
      body: {
        team: { archivedAt: 42, memberCount: 3, memberLimit: 100, name: "核心", teamId: "t1" },
      },
      status: 200,
    },
    "POST /api/teams/t1/restoration": {
      body: { team: { memberCount: 3, memberLimit: 100, name: "核心", teamId: "t1" } },
      status: 200,
    },
  });
  const client = configured(stub.fetch);

  const archived = expectOk(await archiveTeam(client, { teamId: "t1" }));
  assert.equal(archived.team.archivedAt, 42);

  const restored = expectOk(await restoreTeam(client, { teamId: "t1" }));
  assert.equal(restored.team.archivedAt, undefined);
  assert.equal(restored.team.teamId, "t1");

  assert.deepEqual(
    stub.calls.map((call) => [call.method, call.path]),
    [
      ["POST", "/api/teams/t1/archival"],
      ["POST", "/api/teams/t1/restoration"],
    ],
  );
  // 两个动作都是**无请求体**的：状态已经在路径里，多发一个 `{}` 只是噪音。
  assert.deepEqual(
    stub.calls.map((call) => call.body),
    [undefined, undefined],
  );
});

test("删除：DELETE 到团队路径，未归档时 409 的文案指向「先归档」", async () => {
  const stub = stubFetch({
    "DELETE /api/teams/t1": {
      body: { deleted: { invites: 2, members: 3, projects: 1 }, ok: true },
      status: 200,
    },
  });
  const deleted = expectOk(await deleteTeam(configured(stub.fetch), { teamId: "t1" }));
  assert.deepEqual(deleted.deleted, { invites: 2, members: 3, projects: 1 });
  assert.deepEqual(
    stub.calls.map((call) => [call.method, call.path]),
    [["DELETE", "/api/teams/t1"]],
  );

  // 409：未归档。文案必须自己说清下一步，而不是回一句「当前状态不允许」。
  const conflict = await deleteTeam(
    configured(stubFetch({ "DELETE /api/teams/t1": { status: 409 } }).fetch),
    { teamId: "t1" },
  );
  assert.ok(!conflict.ok && conflict.reason === "conflict");
  assert.ok(!conflict.ok && conflict.error.includes("先归档"));
  assert.ok(!conflict.ok && conflict.error.includes("不可撤销"));
});

test("删除的响应缺 deleted 时按 0 报，而不是判 malformed——删除已经发生了", async () => {
  const ok = expectOk(
    await deleteTeam(
      configured(stubFetch({ "DELETE /api/teams/t1": { body: { ok: true }, status: 200 } }).fetch),
      { teamId: "t1" },
    ),
  );
  assert.deepEqual(ok.deleted, { invites: 0, members: 0, projects: 0 });

  // 但响应体连一个对象都不是（对面压根不是这个契约）时仍然判 malformed：
  // 那说明版本/地址不对，把 `[1,2]` 当成删除成功会掩盖真正的问题。
  const weird = await deleteTeam(
    configured(stubFetch({ "DELETE /api/teams/t1": { body: [1, 2], status: 200 } }).fetch),
    { teamId: "t1" },
  );
  assert.ok(!weird.ok && weird.reason === "malformed");
});

test("归档/恢复/删除的 teamId 先做 URL 编码，不会被拼成另一条路径", async () => {
  const stub = stubFetch({});
  const client = configured(stub.fetch);
  await archiveTeam(client, { teamId: "a/b c" });
  await restoreTeam(client, { teamId: "a/b c" });
  await deleteTeam(client, { teamId: "a/b c" });
  assert.deepEqual(
    stub.calls.map((call) => [call.method, call.path]),
    [
      ["POST", "/api/teams/a%2Fb%20c/archival"],
      ["POST", "/api/teams/a%2Fb%20c/restoration"],
      ["DELETE", "/api/teams/a%2Fb%20c"],
    ],
    "teamId 里的斜杠不能变出一条不存在的子路径",
  );
});
