import assert from "node:assert/strict";
import test from "node:test";
import {
  TEAM_ROLES,
  hasAtLeastTeamRole,
  isTeamRole,
  type TeamRole,
} from "../src/accounts/teamRoles.js";

/**
 * 团队角色强弱序（FR-4.3 / FR-5.2）。
 *
 * 这是**授权判定**的底座：`hasAtLeastTeamRole` 判错一个方向，就是"viewer 能干 admin 的事"。
 * 全部角色两两组合地断言，而不是挑几个例子——强弱序这类全序关系只有穷举才叫钉住。
 */

test("角色集合就是 PRD 的四个，且不含历史别名", () => {
  assert.deepEqual([...TEAM_ROLES], ["owner", "admin", "member", "viewer"]);
});

test("isTeamRole：只认白名单，其它一律拒绝（含大小写与空白变体）", () => {
  for (const role of TEAM_ROLES) {
    assert.equal(isTeamRole(role), true);
  }
  for (const value of ["Owner", "ADMIN", " member", "member ", "guest", "", null, 1, undefined]) {
    assert.equal(isTeamRole(value), false, `${String(value)} 不该被认成角色`);
  }
});

test("全序：owner > admin > member > viewer，两两组合都成立", () => {
  const rank: Record<TeamRole, number> = { admin: 2, member: 1, owner: 3, viewer: 0 };

  for (const actual of TEAM_ROLES) {
    for (const required of TEAM_ROLES) {
      assert.equal(
        hasAtLeastTeamRole(actual, required),
        rank[actual] >= rank[required],
        `${actual} 对 ${required} 的判定与强弱序不一致`,
      );
    }
  }
});

test("自反：任何角色都满足「至少是自己」", () => {
  for (const role of TEAM_ROLES) {
    assert.equal(hasAtLeastTeamRole(role, role), true);
  }
});

test("只有 owner 满足 owner；viewer 不满足任何更高要求", () => {
  assert.equal(hasAtLeastTeamRole("owner", "owner"), true);
  for (const role of ["admin", "member", "viewer"] as const) {
    assert.equal(hasAtLeastTeamRole(role, "owner"), false);
  }
  for (const role of ["owner", "admin", "member"] as const) {
    assert.equal(hasAtLeastTeamRole(role, "viewer"), true);
  }
});

test("admin 不是 owner：管理员不能顶替所有者（唯一性由 owner 约束保证）", () => {
  assert.equal(hasAtLeastTeamRole("admin", "owner"), false);
  assert.equal(hasAtLeastTeamRole("admin", "admin"), true);
});
