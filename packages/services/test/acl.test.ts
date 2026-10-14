import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  AclPermission,
  canAccessWorkspace,
  canAnywhere,
  listAccessibleProjects,
  permissionsForRole,
  roleGrantsPermission,
} from "@luan/services";
import { createAccountsStore, type AccountsStore } from "@luan/services/node";

/**
 * 团队资源访问判定契约（PRD-Luan-Work.md FR-4.4，P0）。
 *
 * 这一层是 FR-4.3 的角色模型与请求路径之间的唯一接口。判定错的方向只有两个，
 * 且都静默：**过宽** → viewer 能派发 agent、改成员；**过严** → 正常协作成员被挡在门外。
 * PRD 1258 行的验收项「viewer 角色无法修改团队资产、无法执行 destructive 工具」
 * 与 1232 行的派发权约束都由这里保证。
 */

const PASSWORD = "correct horse battery staple";

interface Fixture {
  bobMember: string;
  bobViewer: string;
  cleo: string;
  owner: string;
  store: AccountsStore;
  teamA: string;
  teamB: string;
  workspaceA: string;
  workspaceB: string;
}

async function withFixture<T>(run: (fixture: Fixture) => Promise<T> | T): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-acl-"));
  const store = createAccountsStore({ path: join(directory, "accounts.db") });
  try {
    const owner = await store.createUser({ password: PASSWORD, role: "admin", username: "owner" });
    const bobMember = await store.createUser({ password: PASSWORD, username: "bob" });
    const bobViewer = await store.createUser({ password: PASSWORD, username: "carol" });
    const cleo = await store.createUser({ password: PASSWORD, username: "cleo" });

    const teamA = store.teams.createTeam({ createdBy: owner.userId, name: "Alpha" });
    store.teams.addMember({ role: "member", teamId: teamA.teamId, userId: bobMember.userId });
    store.teams.addMember({ role: "viewer", teamId: teamA.teamId, userId: bobViewer.userId });
    store.teams.createProject({ name: "A-core", teamId: teamA.teamId, workspaceIdentity: "ws-a" });

    const teamB = store.teams.createTeam({ createdBy: cleo.userId, name: "Beta" });
    store.teams.createProject({ name: "B-core", teamId: teamB.teamId, workspaceIdentity: "ws-b" });

    return await run({
      bobMember: bobMember.userId,
      bobViewer: bobViewer.userId,
      cleo: cleo.userId,
      owner: owner.userId,
      store,
      teamA: teamA.teamId,
      teamB: teamB.teamId,
      workspaceA: "ws-a",
      workspaceB: "ws-b",
    });
  } finally {
    store.close();
    await rm(directory, { force: true, recursive: true });
  }
}

// -----------------------------------------------
// 角色 → 权限
// -----------------------------------------------

test("viewer 只读：不能派发 agent，也不能管成员或团队（PRD 1258 验收项）", () => {
  assert.equal(roleGrantsPermission("viewer", AclPermission.ReadTeam), true);
  assert.equal(roleGrantsPermission("viewer", AclPermission.DispatchAgent), false);
  assert.equal(roleGrantsPermission("viewer", AclPermission.ManageMembers), false);
  assert.equal(roleGrantsPermission("viewer", AclPermission.ManageTeam), false);
});

test("member：可派发与读取，但不得管成员或团队", () => {
  assert.equal(roleGrantsPermission("member", AclPermission.ReadTeam), true);
  assert.equal(roleGrantsPermission("member", AclPermission.DispatchAgent), true);
  assert.equal(roleGrantsPermission("member", AclPermission.ManageMembers), false);
  assert.equal(roleGrantsPermission("member", AclPermission.ManageTeam), false);
});

test("admin：可管成员，但团队级设置仍属 owner", () => {
  assert.equal(roleGrantsPermission("admin", AclPermission.ManageMembers), true);
  assert.equal(roleGrantsPermission("admin", AclPermission.ManageTeam), false);
});

test("owner：四项全有；且权限集合随角色单调递增", () => {
  for (const permission of Object.values(AclPermission)) {
    assert.equal(roleGrantsPermission("owner", permission), true, `owner 应具备 ${permission}`);
  }

  const ranks: readonly ("viewer" | "member" | "admin" | "owner")[] = [
    "viewer",
    "member",
    "admin",
    "owner",
  ];
  for (let index = 1; index < ranks.length; index += 1) {
    const lower = permissionsForRole(ranks[index - 1]!);
    const higher = permissionsForRole(ranks[index]!);
    for (const permission of lower) {
      assert.ok(
        higher.includes(permission),
        `${ranks[index]} 必须包含 ${ranks[index - 1]} 的 ${permission}`,
      );
    }
  }
});

// -----------------------------------------------
// 按工作区判定
// -----------------------------------------------

test("团队成员按工作区身份取得访问权，角色就是团队角色", async () => {
  await withFixture(async ({ bobMember, bobViewer, owner, store, workspaceA }) => {
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.ReadTeam,
        userId: bobMember,
        workspaceIdentity: workspaceA,
      }),
      true,
    );
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.DispatchAgent,
        userId: bobViewer,
        workspaceIdentity: workspaceA,
      }),
      false,
      "viewer 不得派发 agent",
    );
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.ReadTeam,
        userId: owner,
        workspaceIdentity: workspaceA,
      }),
      true,
    );
  });
});

test("跨团队隔离：A 团队成员看不见 B 团队的工作区", async () => {
  await withFixture(async ({ bobMember, cleo, owner, store, workspaceA, workspaceB }) => {
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.ReadTeam,
        userId: cleo,
        workspaceIdentity: workspaceA,
      }),
      false,
      "B 团队的 owner 不得访问 A 团队的工作区",
    );
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.ReadTeam,
        userId: owner,
        workspaceIdentity: workspaceB,
      }),
      false,
      "反向同样不成立——服务器管理员不是任何团队的成员",
    );
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.ReadTeam,
        userId: cleo,
        workspaceIdentity: workspaceB,
      }),
      true,
    );
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.ReadTeam,
        userId: bobMember,
        workspaceIdentity: workspaceB,
      }),
      false,
    );
  });
});

test("未归类的工作区不等于公开——必须当作无权限", async () => {
  await withFixture(async ({ bobMember, store }) => {
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.ReadTeam,
        userId: bobMember,
        workspaceIdentity: "ws-never-registered",
      }),
      false,
      "若默认为放行，任何新建工作区在归入项目之前都会人人可见",
    );
  });
});

test("非团队成员在所有工作区上都没有权限", async () => {
  await withFixture(async ({ cleo, store, workspaceA }) => {
    // cleo 只属于 Beta 团队。
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.ReadTeam,
        userId: cleo,
        workspaceIdentity: workspaceA,
      }),
      false,
    );
  });
});

// -----------------------------------------------
// 无工作区语义
// -----------------------------------------------

test("canAnywhere：只要在某个团队里具备该权限即成立（用于申请派发权）", async () => {
  await withFixture(async ({ bobMember, bobViewer, cleo, store }) => {
    assert.equal(
      canAnywhere(store.teams, { permission: AclPermission.DispatchAgent, userId: bobMember }),
      true,
    );
    assert.equal(
      canAnywhere(store.teams, { permission: AclPermission.DispatchAgent, userId: bobViewer }),
      false,
      "纯 viewer 不得派发",
    );
    assert.equal(
      canAnywhere(store.teams, { permission: AclPermission.DispatchAgent, userId: cleo }),
      true,
    );
    assert.equal(
      canAnywhere(store.teams, { permission: AclPermission.ManageTeam, userId: bobMember }),
      false,
    );
  });
});

test("canAnywhere：未加入任何团队时为 false", async () => {
  await withFixture(async ({ store }) => {
    const nobody = await store.createUser({ password: PASSWORD, username: "nobody" });
    assert.equal(
      canAnywhere(store.teams, { permission: AclPermission.ReadTeam, userId: nobody.userId }),
      false,
    );
  });
});

test("一个团队是 viewer、另一个是 member 时，按较高者判定", async () => {
  await withFixture(async ({ bobViewer, store, teamA, teamB }) => {
    const cleo = store.teams.getTeam(teamB)?.createdBy;
    assert.ok(cleo);
    store.teams.addMember({ role: "member", teamId: teamB, userId: bobViewer });

    // 在 A 里是 viewer，在 B 里是 member：派发权取并集。
    assert.equal(
      canAnywhere(store.teams, { permission: AclPermission.DispatchAgent, userId: bobViewer }),
      true,
    );
    // 但具体到 A 的工作区仍是 viewer。
    assert.equal(
      canAccessWorkspace(store.teams, {
        permission: AclPermission.DispatchAgent,
        userId: bobViewer,
        workspaceIdentity: store.teams.listProjects(teamA)[0]?.workspaceIdentity ?? "",
      }),
      false,
      "per-resource 判定不得被其他团队的角色抬高",
    );
  });
});

// -----------------------------------------------
// 可见工作区列表
// -----------------------------------------------

test("listAccessibleProjects：只列出自己团队的项目", async () => {
  await withFixture(async ({ bobMember, bobViewer, cleo, owner, store }) => {
    assert.deepEqual(
      listAccessibleProjects(store.teams, bobMember).map(
        (entry) => entry.project.workspaceIdentity,
      ),
      ["ws-a"],
    );
    assert.equal(listAccessibleProjects(store.teams, bobViewer).length, 1, "viewer 仍可读");
    assert.deepEqual(
      listAccessibleProjects(store.teams, cleo).map((entry) => entry.project.workspaceIdentity),
      ["ws-b"],
    );
    assert.deepEqual(
      listAccessibleProjects(store.teams, owner).map((entry) => entry.project.workspaceIdentity),
      ["ws-a"],
      "服务器管理员只看到自己加入的团队",
    );
  });
});

test("listAccessibleProjects：未加入任何团队时为空", async () => {
  await withFixture(async ({ store }) => {
    const nobody = await store.createUser({ password: PASSWORD, username: "nobody" });
    assert.deepEqual(listAccessibleProjects(store.teams, nobody.userId), []);
  });
});
