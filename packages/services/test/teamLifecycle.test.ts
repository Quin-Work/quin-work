import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  TEAM_MEMBER_LIMIT,
  TeamError,
  createAccountsStore,
  type AccountsStore,
} from "@quin/services/node";

const require = createRequire(import.meta.url);

/**
 * 团队的归档 / 恢复 / 删除与成员上限（PRD-Quin-Work.md FR-5.1，P0）。
 *
 * 三件最容易写错、且都不会报错的事：
 *   ① **两段式被绕过**——直接删掉未归档的团队，误操作就不可逆了；
 *   ② **归档只是"看不见"**——归档后还能往里加人、加项目，等于没归档；
 *   ③ **上限只在一条路径上生效**——「直接加人」挡住了，「兑换邀请」没挡，
 *      于是邀请码成了绕过上限的后门。
 *
 * 逐条钉住。
 */

const PASSWORD = "correct horse battery staple";

async function withStore<T>(
  run: (store: AccountsStore, path: string) => Promise<T> | T,
): Promise<T> {
  const directory = await mkdtemp(join(tmpdir(), "quin-team-lifecycle-"));
  const path = join(directory, "accounts.db");
  const store = createAccountsStore({ path });
  try {
    return await run(store, path);
  } finally {
    store.close();
    await rm(directory, { force: true, recursive: true });
  }
}

/** 建库 + 用户 + 一个团队（owner=ada），预置项目与一条邀请。 */
async function withTeamFixture<T>(
  run: (fixture: {
    ada: string;
    bob: string;
    path: string;
    store: AccountsStore;
    teamId: string;
  }) => Promise<T> | T,
): Promise<T> {
  return withStore(async (store, path) => {
    const ada = await store.createUser({ password: PASSWORD, username: "ada" });
    const bob = await store.createUser({ password: PASSWORD, username: "bob" });
    const team = store.teams.createTeam({ createdBy: ada.userId, name: "Platform" });
    return await run({ ada: ada.userId, bob: bob.userId, path, store, teamId: team.teamId });
  });
}

const isTeamError = (kind: TeamError["kind"]) => (error: TeamError) => {
  assert.equal(error.kind, kind);
  return true;
};

// -----------------------------------------------
// 归档：默认看不见，显式索取看得见
// -----------------------------------------------

test("归档后默认列表不再出现，includeArchived 能拿到", async () => {
  await withTeamFixture(async ({ ada, store, teamId }) => {
    assert.equal(store.teams.listAllTeams().length, 1);
    assert.equal(store.teams.listTeamsForUser(ada).length, 1);

    store.teams.archiveTeam({ actorUserId: ada, teamId });

    // 默认视图：两条路都看不见。
    assert.deepEqual(store.teams.listAllTeams(), []);
    assert.deepEqual(store.teams.listTeamsForUser(ada), []);
    // 显式视图：两条路都拿得到，且带着归档时间。
    const [all] = store.teams.listAllTeams({ includeArchived: true });
    assert.equal(all?.teamId, teamId);
    assert.equal(typeof all?.archivedAt, "number");
    assert.equal(store.teams.listTeamsForUser(ada, { includeArchived: true }).length, 1);
    assert.equal(store.teams.isTeamArchived(teamId), true);
  });
});

test("归档是幂等的：再归档一次不报错，且保留最初的归档时间", async () => {
  let clock = 1_000;
  const directory = await mkdtemp(join(tmpdir(), "quin-team-archive-idempotent-"));
  const store = createAccountsStore({ path: join(directory, "accounts.db"), now: () => clock });
  try {
    const ada = await store.createUser({ password: PASSWORD, username: "ada" });
    const team = store.teams.createTeam({ createdBy: ada.userId, name: "Platform" });

    clock = 2_000;
    const first = store.teams.archiveTeam({ teamId: team.teamId });
    assert.equal(first.archivedAt, 2_000);

    // 重放：归档可撤销、不丢数据，第二次不该失败，也不该把时间戳往后推
    // （那会让「归档了多久」这个判断随着点击次数漂移）。
    clock = 3_000;
    assert.equal(store.teams.archiveTeam({ teamId: team.teamId }).archivedAt, 2_000);
  } finally {
    store.close();
    await rm(directory, { force: true, recursive: true });
  }
});

test("归档的团队不能被改动名册或资产，恢复后又能了", async () => {
  await withTeamFixture(async ({ ada, bob, store, teamId }) => {
    store.teams.archiveTeam({ teamId });

    assert.throws(
      () => store.teams.addMember({ role: "member", teamId, userId: bob }),
      isTeamError("conflict"),
    );
    assert.throws(
      () => store.teams.createProject({ name: "Core", teamId }),
      isTeamError("conflict"),
    );
    assert.throws(
      () => store.teams.invites.createInvite({ createdBy: ada, role: "member", teamId }),
      isTeamError("conflict"),
    );
    // 失败后状态不变：名册与项目一个都没多出来。
    assert.equal(store.teams.listMembers(teamId).length, 1);
    assert.equal(store.teams.listProjects(teamId).length, 0);

    store.teams.restoreTeam({ teamId });
    assert.equal(store.teams.isTeamArchived(teamId), false);
    store.teams.addMember({ role: "member", teamId, userId: bob });
    store.teams.createProject({ name: "Core", teamId });
    assert.equal(store.teams.listMembers(teamId).length, 2);
    assert.equal(store.teams.listTeamsForUser(ada).length, 1, "恢复后回到默认列表");
  });
});

test("归档的团队兑换不了邀请——归档是让团队停下，不是只藏起来", async () => {
  await withTeamFixture(async ({ ada, bob, store, teamId }) => {
    const { code } = store.teams.invites.createInvite({ createdBy: ada, role: "member", teamId });
    store.teams.archiveTeam({ teamId });

    assert.equal(
      store.teams.invites.redeemInvite({ code, userId: bob }).kind,
      "unusable",
      "归档团队的邀请不可兑换",
    );
    store.teams.restoreTeam({ teamId });
    assert.equal(store.teams.invites.redeemInvite({ code, userId: bob }).kind, "ok");
  });
});

test("归档的团队可以被移除成员——只冻结「增长」，不冻结「收缩」", async () => {
  await withTeamFixture(async ({ bob, store, teamId }) => {
    store.teams.addMember({ role: "member", teamId, userId: bob });
    store.teams.archiveTeam({ teamId });

    // 若连移除都禁掉，管理员想「先清干净再删除」就得先恢复一次——那一步不带来任何安全收益。
    assert.equal(store.teams.removeMember({ teamId, userId: bob }), true);
    assert.equal(store.teams.listMembers(teamId).length, 1);
  });
});

test("归档 / 恢复 / 删除一个不存在的团队：not_found", async () => {
  await withTeamFixture(async ({ store }) => {
    assert.throws(() => store.teams.archiveTeam({ teamId: "missing" }), isTeamError("not_found"));
    assert.throws(() => store.teams.restoreTeam({ teamId: "missing" }), isTeamError("not_found"));
    assert.throws(() => store.teams.deleteTeam({ teamId: "missing" }), isTeamError("not_found"));
  });
});

test("archiveTeam 的 actorUserId 是前置校验：非成员报 not_found，给了成员才通过", async () => {
  await withTeamFixture(async ({ ada, bob, store, teamId }) => {
    assert.throws(
      () => store.teams.archiveTeam({ actorUserId: bob, teamId }),
      isTeamError("not_found"),
      "调用者说自己是这个团队的人，就必须真是",
    );
    assert.equal(store.teams.isTeamArchived(teamId), false, "校验失败时不得改动状态");
    assert.equal(
      store.teams.archiveTeam({ actorUserId: ada, teamId }).archivedAt !== undefined,
      true,
    );
  });
});

// -----------------------------------------------
// 删除：两段式
// -----------------------------------------------

test("未归档不能删除：invalid 且文案指向「先归档」", async () => {
  await withTeamFixture(async ({ store, teamId }) => {
    assert.throws(
      () => store.teams.deleteTeam({ teamId }),
      (error: TeamError) => {
        assert.equal(error.kind, "invalid");
        assert.match(error.message, /not archived/i);
        assert.match(error.message, /archive it before deleting/i);
        assert.match(error.message, /cannot be undone/i);
        return true;
      },
    );
    // 团队还在，什么都没被删掉。
    assert.equal(store.teams.listAllTeams({ includeArchived: true }).length, 1);
    assert.equal(store.teams.listMembers(teamId).length, 1);
  });
});

test("删除已归档的团队：级联清掉成员 / 项目 / 邀请，并如实报数", async () => {
  await withTeamFixture(async ({ ada, bob, store, teamId }) => {
    store.teams.addMember({ role: "member", teamId, userId: bob });
    store.teams.createProject({ name: "Core", teamId, workspaceIdentity: "ws-1" });
    store.teams.createProject({ name: "Docs", teamId });
    store.teams.invites.createInvite({ createdBy: ada, role: "viewer", teamId });
    store.teams.archiveTeam({ teamId });

    const deleted = store.teams.deleteTeam({ teamId });
    assert.deepEqual(deleted, { invites: 1, members: 2, projects: 2 });

    // 团队没了，且**没有任何孤儿行**留在子表里（读路径会把孤儿静默丢掉，所以必须直接查）。
    assert.equal(store.teams.getTeam(teamId), undefined);
    assert.deepEqual(store.teams.listAllTeams({ includeArchived: true }), []);
    assert.deepEqual(store.teams.listTeamsForUser(ada, { includeArchived: true }), []);
    assert.deepEqual(store.teams.listMembers(teamId), []);
    assert.deepEqual(store.teams.listProjects(teamId), []);
    assert.deepEqual(store.teams.invites.listInvites(teamId), []);
    assert.equal(store.teams.findProjectByWorkspace("ws-1"), undefined);
    assert.equal(store.teams.resolveTeamRole({ teamId, userId: ada }), undefined);
  });
});

test("删除不影响别的团队：同名的项目/邀请可以另有一个团队有", async () => {
  await withTeamFixture(async ({ ada, store, teamId }) => {
    const other = store.teams.createTeam({ createdBy: ada, name: "Other" });
    store.teams.createProject({ name: "Core", teamId });
    store.teams.createProject({ name: "Core", teamId: other.teamId });
    store.teams.invites.createInvite({ createdBy: ada, role: "member", teamId: other.teamId });

    store.teams.archiveTeam({ teamId });
    store.teams.deleteTeam({ teamId });

    const survivors = store.teams.listAllTeams();
    assert.deepEqual(
      survivors.map((team) => team.teamId),
      [other.teamId],
      "只删掉指定的那个团队",
    );
    assert.equal(store.teams.listProjects(other.teamId).length, 1);
    assert.equal(store.teams.invites.listInvites(other.teamId).length, 1);
  });
});

test("团队名在删除后才释放：归档的团队仍然占着名字", async () => {
  await withTeamFixture(async ({ ada, store, teamId }) => {
    store.teams.archiveTeam({ teamId });
    // 归档不释放名字：恢复要能回到原来的名字，重名会让恢复产生歧义。
    assert.throws(
      () => store.teams.createTeam({ createdBy: ada, name: "Platform" }),
      isTeamError("conflict"),
    );
    store.teams.deleteTeam({ teamId });
    assert.equal(store.teams.createTeam({ createdBy: ada, name: "Platform" }).name, "Platform");
  });
});

// -----------------------------------------------
// 成员上限
// -----------------------------------------------

/**
 * 把团队填到 `count` 人（owner 已占一个）。
 *
 * 用户行**直接写库**而不是走 `store.createUser`：口令哈希是 scrypt，100 个账号要算
 * 两秒多，而这条路径根本不关心口令——它只需要 `users` 里有满足外键的行。
 * 成员关系仍然走 `addMember`，因为上限正是要在这里被测到。
 */
function fillTeam(path: string, store: AccountsStore, teamId: string, count: number): void {
  const { DatabaseSync } = require("node:sqlite") as typeof import("node:sqlite");
  const raw = new DatabaseSync(path);
  const at = Date.now();
  let filled = store.teams.listMembers(teamId).length;
  let index = 0;
  try {
    while (filled < count) {
      index += 1;
      const userId = `filler-${index}`;
      raw
        .prepare(
          `INSERT INTO users (user_id, username, username_normalized, password_hash, display_name, role, disabled, created_at, updated_at, password_updated_at)
           VALUES (?, ?, ?, 'scrypt$filler', '', 'member', 0, ?, ?, ?)`,
        )
        .run(userId, `filler-${index}`, `filler-${index}`, at, at, at);
      store.teams.addMember({ role: "member", teamId, userId });
      filled += 1;
    }
  } finally {
    raw.close();
  }
}

test("成员上限：直接加人到顶后再加，报 conflict 且文案带上限与实际人数", async () => {
  await withTeamFixture(async ({ path, store, teamId }) => {
    fillTeam(path, store, teamId, TEAM_MEMBER_LIMIT);
    assert.equal(store.teams.listMembers(teamId).length, TEAM_MEMBER_LIMIT);

    const extra = await store.createUser({ password: PASSWORD, username: "one-too-many" });
    assert.throws(
      () => store.teams.addMember({ role: "viewer", teamId, userId: extra.userId }),
      (error: TeamError) => {
        assert.equal(error.kind, "conflict");
        assert.match(error.message, new RegExp(String(TEAM_MEMBER_LIMIT)));
        assert.match(error.message, new RegExp(String(TEAM_MEMBER_LIMIT)), "文案要带上限");
        assert.match(error.message, /already has/);
        return true;
      },
    );
    assert.equal(
      store.teams.listMembers(teamId).length,
      TEAM_MEMBER_LIMIT,
      "上限挡住的加人不得写进去",
    );
    // 团队对象也如实报数：界面上的「人数/上限」直接读它。
    const team = store.teams.getTeam(teamId);
    assert.equal(team?.memberCount, TEAM_MEMBER_LIMIT);
    assert.equal(team?.memberLimit, TEAM_MEMBER_LIMIT);
  });
});

test("成员上限在兑换邀请这条路上同样生效（邀请码不是绕过上限的后门）", async () => {
  await withTeamFixture(async ({ ada, path, store, teamId }) => {
    // 邀请**先建**、团队**后填满**：这正是最容易被漏掉的顺序——
    // 建邀请时还有位置，兑换时才满。
    const { code } = store.teams.invites.createInvite({
      createdBy: ada,
      maxUses: 5,
      role: "member",
      teamId,
    });
    fillTeam(path, store, teamId, TEAM_MEMBER_LIMIT);
    const latecomer = await store.createUser({ password: PASSWORD, username: "latecomer" });

    assert.throws(
      () => store.teams.invites.redeemInvite({ code, userId: latecomer.userId }),
      (error: TeamError) => {
        assert.equal(error.kind, "conflict");
        assert.match(error.message, new RegExp(String(TEAM_MEMBER_LIMIT)));
        return true;
      },
    );
    assert.equal(
      store.teams.resolveTeamRole({ teamId, userId: latecomer.userId }),
      undefined,
      "兑换被上限拒绝后不得留下成员关系",
    );
    // 邀请的用量也**不能**被这次失败的兑换消耗掉：否则一位受邀者白丢一次机会。
    assert.equal(store.teams.invites.listInvites(teamId)[0]?.usedCount, 0);

    // 腾出一个位置后同一个码仍然可用（没有因为一次失败而作废）。
    const member = store.teams.listMembers(teamId).find((entry) => entry.role !== "owner");
    assert.ok(member);
    store.teams.removeMember({ teamId, userId: member.userId });
    assert.equal(store.teams.invites.redeemInvite({ code, userId: latecomer.userId }).kind, "ok");
  });
});

test("上限是全局默认：每个团队各自计数，不是全实例共享一个额度", async () => {
  await withTeamFixture(async ({ ada, path, store, teamId }) => {
    const other = store.teams.createTeam({ createdBy: ada, name: "Other" });
    fillTeam(path, store, teamId, TEAM_MEMBER_LIMIT);
    // 另一个团队不受影响：额度是按团队算的。
    const otherUser = await store.createUser({ password: PASSWORD, username: "elsewhere" });
    store.teams.addMember({ role: "member", teamId: other.teamId, userId: otherUser.userId });
    assert.equal(store.teams.listMembers(other.teamId).length, 2);
  });
});

test("恢复计数用的是库里的行数，不是内存状态：重启后仍然挡住第 101 个人", async () => {
  const directory = await mkdtemp(join(tmpdir(), "quin-team-limit-persist-"));
  const path = join(directory, "accounts.db");
  try {
    const first = createAccountsStore({ path });
    const ada = await first.createUser({ password: PASSWORD, username: "ada" });
    const team = first.teams.createTeam({ createdBy: ada.userId, name: "Platform" });
    fillTeam(path, first, team.teamId, TEAM_MEMBER_LIMIT);
    first.close();

    const reopened = createAccountsStore({ path });
    try {
      const extra = await reopened.createUser({ password: PASSWORD, username: "extra" });
      assert.throws(
        () =>
          reopened.teams.addMember({ role: "member", teamId: team.teamId, userId: extra.userId }),
        isTeamError("conflict"),
      );
    } finally {
      reopened.close();
    }
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});
