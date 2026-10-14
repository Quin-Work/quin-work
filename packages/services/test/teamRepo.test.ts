import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  TEAM_ROLES,
  TeamError,
  createAccountsStore,
  hasAtLeastTeamRole,
  isTeamRole,
  type AccountsStore,
} from "@luan/services/node";

/**
 * 多租户模型契约（PRD-Luan-Work.md FR-4.3，P0「Team → Project → Member/Role」）。
 *
 * 两件事最容易写错，且都不会报错：
 *   ① **两级权威混同**——把服务器管理员当成团队管理员，等于为了运维授予的账号权限
 *      顺带拿到全部团队数据；
 *   ② **owner 不唯一**——出现零个或多个 owner 后，「谁有权移交/解散」不再确定。
 *
 * 逐条钉住。
 */

const PASSWORD = "correct horse battery staple";

async function withStore<T>(run: (store: AccountsStore) => Promise<T> | T): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "luan-teams-"));
  const store = createAccountsStore({ path: join(directory, "accounts.db") });
  try {
    return await run(store);
  } finally {
    store.close();
    await rm(directory, { force: true, recursive: true });
  }
}

/** 建库 + 三个用户，返回常用 id。 */
async function withTeamFixture<T>(
  run: (fixture: {
    ada: string;
    bob: string;
    cleo: string;
    store: AccountsStore;
    teamId: string;
  }) => Promise<T> | T,
): Promise<T> {
  return withStore(async (store) => {
    const ada = await store.createUser({ password: PASSWORD, role: "admin", username: "ada" });
    const bob = await store.createUser({ password: PASSWORD, username: "bob" });
    const cleo = await store.createUser({ password: PASSWORD, username: "cleo" });
    const team = store.teams.createTeam({ createdBy: ada.userId, name: "Platform" });
    return await run({
      ada: ada.userId,
      bob: bob.userId,
      cleo: cleo.userId,
      store,
      teamId: team.teamId,
    });
  });
}

// -----------------------------------------------
// 角色集合与序
// -----------------------------------------------

test("角色集合就是 PRD 的四个，且顺序判定单调", () => {
  assert.deepEqual([...TEAM_ROLES], ["owner", "admin", "member", "viewer"]);
  assert.equal(isTeamRole("owner"), true);
  assert.equal(isTeamRole("superuser"), false);
  assert.equal(isTeamRole(undefined), false);

  // 单调性：高角色满足所有低要求，反之不成立。
  assert.equal(hasAtLeastTeamRole("owner", "viewer"), true);
  assert.equal(hasAtLeastTeamRole("admin", "member"), true);
  assert.equal(hasAtLeastTeamRole("member", "admin"), false);
  assert.equal(hasAtLeastTeamRole("viewer", "viewer"), true, "同角色必须满足");
  assert.equal(hasAtLeastTeamRole("viewer", "member"), false);
});

// -----------------------------------------------
// 两级权威必须分开
// -----------------------------------------------

test("服务器管理员不是任何团队的成员——两级权威分开", async () => {
  await withTeamFixture(async ({ ada, store, teamId }) => {
    // ada 是服务器管理员，也是这个团队的 owner（因为是她建的）。
    assert.equal(store.teams.resolveTeamRole({ teamId, userId: ada }), "owner");

    // 另建一个团队，owner 是别人；ada 的服务器管理员身份不应让她自动进入。
    const bobTeam = store.teams.createTeam({
      createdBy: (await store.createUser({ password: PASSWORD, username: "bob2" })).userId,
      name: "Other",
    });
    assert.equal(
      store.teams.resolveTeamRole({ teamId: bobTeam.teamId, userId: ada }),
      undefined,
      "服务器管理员不得自动成为其他团队的成员",
    );
    assert.equal(store.teams.listTeamsForUser(ada).length, 1, "只应看到她真正加入的团队");
  });
});

test("createTeam 让创建者成为 owner——引导问题不需要特例路径", async () => {
  await withTeamFixture(async ({ ada, store, teamId }) => {
    assert.equal(store.teams.resolveTeamRole({ teamId, userId: ada }), "owner");
    assert.equal(store.teams.listMembers(teamId).length, 1);
  });
});

// -----------------------------------------------
// 团队
// -----------------------------------------------

test("团队名唯一且大小写/空白不敏感", async () => {
  await withTeamFixture(async ({ ada, store }) => {
    assert.throws(
      () => store.teams.createTeam({ createdBy: ada, name: "  platform  " }),
      (error: TeamError) => {
        assert.equal(error.kind, "conflict");
        return true;
      },
    );
    assert.equal(store.teams.findTeamByName("PLATFORM")?.name, "Platform", "按规范化名可查到原名");
  });
});

test("团队名不能为空或纯空白", async () => {
  await withTeamFixture(async ({ ada, store }) => {
    for (const name of ["", "   "]) {
      assert.throws(
        () => store.teams.createTeam({ createdBy: ada, name }),
        (error: TeamError) => {
          assert.equal(error.kind, "invalid");
          return true;
        },
      );
    }
  });
});

// -----------------------------------------------
// 成员与角色
// -----------------------------------------------

test("加入成员：重复加入报冲突，且如实报告", async () => {
  await withTeamFixture(async ({ bob, store, teamId }) => {
    store.teams.addMember({ role: "member", teamId, userId: bob });
    assert.throws(
      () => store.teams.addMember({ role: "viewer", teamId, userId: bob }),
      (error: TeamError) => {
        assert.equal(error.kind, "conflict");
        return true;
      },
    );
    assert.equal(store.teams.listMembers(teamId).length, 2);
  });
});

test("加入成员：不存在的团队报 not_found", async () => {
  await withTeamFixture(async ({ bob, store }) => {
    assert.throws(
      () => store.teams.addMember({ role: "member", teamId: "missing", userId: bob }),
      /Team not found/,
    );
  });
});

test("不允许通过 addMember / setMemberRole 产生第二个 owner", async () => {
  await withTeamFixture(async ({ ada, bob, store, teamId }) => {
    // 第二个 owner 会让「谁有权移交/解散」变得不确定，必须走显式移交。
    assert.throws(
      () => store.teams.addMember({ role: "owner", teamId, userId: bob }),
      /transferOwnership/,
    );

    store.teams.addMember({ role: "member", teamId, userId: bob });
    assert.throws(
      () => store.teams.setMemberRole({ role: "owner", teamId, userId: bob }),
      /transferOwnership/,
    );
    assert.equal(store.teams.resolveTeamRole({ teamId, userId: ada }), "owner");
  });
});

test("不允许直接降级或移除 owner——必须先移交", async () => {
  await withTeamFixture(async ({ ada, store, teamId }) => {
    assert.throws(
      () => store.teams.setMemberRole({ role: "admin", teamId, userId: ada }),
      /Transfer ownership/,
    );
    assert.throws(() => store.teams.removeMember({ teamId, userId: ada }), /Transfer ownership/);
    // 失败后状态不变。
    assert.equal(store.teams.resolveTeamRole({ teamId, userId: ada }), "owner");
    assert.equal(store.teams.listMembers(teamId).length, 1);
  });
});

test("移交所有权：新 owner 生效、原 owner 降为 admin，且始终只有一个 owner", async () => {
  await withTeamFixture(async ({ ada, bob, store, teamId }) => {
    store.teams.addMember({ role: "member", teamId, userId: bob });
    store.teams.transferOwnership({ teamId, toUserId: bob });

    assert.equal(store.teams.resolveTeamRole({ teamId, userId: bob }), "owner");
    assert.equal(store.teams.resolveTeamRole({ teamId, userId: ada }), "admin");
    assert.equal(
      store.teams.listMembers(teamId).filter((member) => member.role === "owner").length,
      1,
      "owner 必须恰好一个",
    );

    // 移交后原 owner 可以被降级/移除了。
    assert.equal(store.teams.removeMember({ teamId, userId: ada }), true);
  });
});

test("移交所有权：目标必须是成员；非成员的团队报 not_found", async () => {
  await withTeamFixture(async ({ cleo, store, teamId }) => {
    assert.throws(() => store.teams.transferOwnership({ teamId, toUserId: cleo }), /not a member/);
    assert.throws(
      () => store.teams.transferOwnership({ teamId: "missing", toUserId: cleo }),
      /no owner/,
    );
  });
});

test("移除成员：不存在的成员返回 false 而不是抛错", async () => {
  await withTeamFixture(async ({ bob, store, teamId }) => {
    assert.equal(store.teams.removeMember({ teamId, userId: bob }), false);
  });
});

test("未知角色按最低权限处理，不猜", async () => {
  const directory = await mkdtemp(join(tmpdir(), "luan-teams-unknown-role-"));
  const path = join(directory, "accounts.db");
  const { createRequire } = await import("node:module");
  const { DatabaseSync } = createRequire(import.meta.url)(
    "node:sqlite",
  ) as typeof import("node:sqlite");

  const store = createAccountsStore({ path });
  try {
    const ada = await store.createUser({ password: PASSWORD, username: "ada" });
    const bob = await store.createUser({ password: PASSWORD, username: "bob" });
    const team = store.teams.createTeam({ createdBy: ada.userId, name: "Platform" });
    store.teams.addMember({ role: "member", teamId: team.teamId, userId: bob.userId });

    // 直接改库模拟人工写入或未来版本的角色值——读路径必须降级，而不是把未知值当权限用。
    const raw = new DatabaseSync(path);
    raw.prepare("UPDATE team_members SET role = 'superuser' WHERE user_id = ?").run(bob.userId);
    raw.close();

    assert.equal(
      store.teams.resolveTeamRole({ teamId: team.teamId, userId: bob.userId }),
      "viewer",
    );
    assert.equal(
      store.teams.listMembers(team.teamId).find((member) => member.userId === bob.userId)?.role,
      "viewer",
    );
  } finally {
    store.close();
    await rm(directory, { force: true, recursive: true });
  }
});

// -----------------------------------------------
// 项目与工作区归属
// -----------------------------------------------

test("项目挂在团队下，名称在团队内唯一", async () => {
  await withTeamFixture(async ({ ada, store, teamId }) => {
    const first = store.teams.createProject({ name: "Core", teamId, workspaceIdentity: "ws-1" });
    assert.equal(first.workspaceIdentity, "ws-1");
    assert.throws(
      () => store.teams.createProject({ name: "core", teamId }),
      (error: TeamError) => {
        assert.equal(error.kind, "conflict");
        return true;
      },
    );

    // 另一个团队可以有同名项目。
    const other = store.teams.createTeam({ createdBy: ada, name: "Other" });
    assert.equal(store.teams.createProject({ name: "core", teamId: other.teamId }).name, "core");
  });
});

test("项目不存在的团队：not_found；空名：invalid", async () => {
  await withTeamFixture(async ({ store, teamId }) => {
    assert.throws(
      () => store.teams.createProject({ name: "x", teamId: "missing" }),
      /Team not found/,
    );
    assert.throws(() => store.teams.createProject({ name: "  ", teamId }), /must not be empty/);
  });
});

test("按工作区身份反查项目——FR-4.4 的 ACL 入口", async () => {
  await withTeamFixture(async ({ store, teamId }) => {
    store.teams.createProject({ name: "Core", teamId, workspaceIdentity: "ws-1" });
    store.teams.createProject({ name: "Docs", teamId });

    assert.equal(store.teams.findProjectByWorkspace("ws-1")?.name, "Core");
    assert.equal(store.teams.findProjectByWorkspace("ws-unknown"), undefined);
    assert.equal(store.teams.listProjects(teamId).length, 2);
  });
});

test("项目角色继承团队角色", async () => {
  await withTeamFixture(async ({ ada, bob, cleo, store, teamId }) => {
    const project = store.teams.createProject({ name: "Core", teamId, workspaceIdentity: "ws-1" });
    store.teams.addMember({ role: "viewer", teamId, userId: bob });

    assert.equal(
      store.teams.resolveProjectRole({ projectId: project.projectId, userId: ada }),
      "owner",
    );
    assert.equal(
      store.teams.resolveProjectRole({ projectId: project.projectId, userId: bob }),
      "viewer",
    );
    assert.equal(
      store.teams.resolveProjectRole({ projectId: project.projectId, userId: cleo }),
      undefined,
      "非团队成员在项目上没有角色",
    );
    assert.equal(store.teams.resolveProjectRole({ projectId: "missing", userId: ada }), undefined);
  });
});

// -----------------------------------------------
// 持久化
// -----------------------------------------------

test("重启后团队/成员/项目都还在（schema v2 迁移可重复执行）", async () => {
  const directory = await mkdtemp(join(tmpdir(), "luan-teams-persist-"));
  const path = join(directory, "accounts.db");
  try {
    const first = createAccountsStore({ path });
    const ada = await first.createUser({ password: PASSWORD, username: "ada" });
    const bob = await first.createUser({ password: PASSWORD, username: "bob" });
    const team = first.teams.createTeam({ createdBy: ada.userId, name: "Platform" });
    first.teams.addMember({ role: "member", teamId: team.teamId, userId: bob.userId });
    first.teams.createProject({ name: "Core", teamId: team.teamId, workspaceIdentity: "ws-1" });
    first.close();

    // 再开两次，确认迁移是幂等的（CREATE TABLE IF NOT EXISTS + 逐版本累积）。
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const reopened = createAccountsStore({ path });
      try {
        assert.equal(reopened.teams.getTeam(team.teamId)?.name, "Platform");
        assert.equal(
          reopened.teams.resolveTeamRole({ teamId: team.teamId, userId: bob.userId }),
          "member",
        );
        assert.equal(reopened.teams.findProjectByWorkspace("ws-1")?.name, "Core");
        assert.equal(reopened.teams.listMembers(team.teamId).length, 2);
      } finally {
        reopened.close();
      }
    }
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});

test("删除用户会级联清掉其成员关系", async () => {
  await withTeamFixture(async ({ ada, bob, store, teamId }) => {
    store.teams.addMember({ role: "member", teamId, userId: bob });
    assert.equal(store.teams.listMembers(teamId).length, 2);

    store.deleteUser(bob);
    assert.equal(store.teams.listMembers(teamId).length, 1, "成员关系应随用户删除而清掉");
    assert.equal(store.teams.resolveTeamRole({ teamId, userId: bob }), undefined);
    assert.equal(store.teams.resolveTeamRole({ teamId, userId: ada }), "owner");
  });
});
