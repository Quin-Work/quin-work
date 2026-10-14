import assert from "node:assert/strict";
import test from "node:test";
import type { TeamRepository } from "@quin/services";
import type { CoreCallerIdentity } from "../src/server-core/authGate.js";
import {
  resolveConnectionWorkspaceScope,
  workspaceScopeKey,
} from "../src/server-core/wsWorkspaceScope.js";

/**
 * `/ws` 的工作区授权范围（FR-4.4）：**范围解析**那一半。
 *
 * 缺口背景：`/ws` 此前对任何过了闸门的连接暴露整个服务集合，于是任何账号都能列出
 * 全部团队的工作区与会话。这组测试钉住三件事：
 * 1) 范围解析失败时**关闭**（宁可空，不可误判成不受限）；
 * 2) 受限连接拿不到别人的工作区数据，也写不进去；
 * 3) 共享凭据路径**零改动**（原样返回服务对象）。
 *
 * 第 2、3 条的执行侧（按连接过滤的 task service）在
 * `server-core-ws-workspace-scope-filter.test.ts`。
 */

function fakeRepository(
  projectsByTeam: Record<string, Array<{ workspacePath: string }>>,
  memberships: Record<string, Array<{ teamId: string; role: string }>> = {},
) {
  return {
    listAllTeams: () => Object.keys(projectsByTeam).map((teamId) => ({ teamId })),
    listProjects: (teamId: string) =>
      (projectsByTeam[teamId] ?? []).map((project) => ({
        name: `project-${project.workspacePath}`,
        workspacePath: project.workspacePath,
      })),
    // ACL 的入口就是它：先按用户查团队与角色，再看角色是否含 ReadTeam。
    listTeamsForUser: (userId: string) =>
      (memberships[userId] ?? []).map((membership) => ({
        role: membership.role,
        team: { teamId: membership.teamId },
      })),
  } as unknown as TeamRepository;
}

function accountIdentity(userId: string): CoreCallerIdentity {
  return {
    kind: "account",
    user: { userId, username: userId, role: "member" } as never,
  };
}

test("共享凭据 = 不受限", () => {
  const scope = resolveConnectionWorkspaceScope({
    identity: { kind: "shared-root" },
    repository: fakeRepository({ teamA: [{ workspacePath: "/a" }] }),
  });

  assert.equal(scope.kind, "all");
});

test("未认证 / 未接账号体系 / 无团队数据源一律失败关闭", () => {
  const repository = fakeRepository({ teamA: [{ workspacePath: "/a" }] });

  for (const params of [
    { identity: { kind: "none" } as CoreCallerIdentity, repository },
    { identity: accountIdentity("user-1"), repository: undefined },
  ]) {
    const scope = resolveConnectionWorkspaceScope(params);
    assert.equal(scope.kind, "restricted");
    assert.equal(scope.kind === "restricted" ? scope.keys.size : -1, 0);
  }
});

test("账号取自己团队项目的工作区键；不属于任何团队则取不到", () => {
  const repository = fakeRepository(
    { teamA: [{ workspacePath: "/a" }, { workspacePath: "/b" }] },
    { "member-1": [{ role: "member", teamId: "teamA" }] },
  );

  const mine = resolveConnectionWorkspaceScope({
    identity: accountIdentity("member-1"),
    repository,
  });
  assert.equal(mine.kind, "restricted");
  const keys = mine.kind === "restricted" ? mine.keys : new Set<string>();
  assert.equal(keys.has("/a"), true);
  assert.equal(keys.has("/b"), true);

  // 没有团队归属 = 看不到任何工作区（账号的 role: "admin" 不带来任何团队角色）。
  const outsider = resolveConnectionWorkspaceScope({
    identity: accountIdentity("member-2"),
    repository,
  });
  assert.equal(outsider.kind === "restricted" ? outsider.keys.size : -1, 0);
});

test("viewer 角色也含 ReadTeam，因此能读到（能不能写是另一回事）", () => {
  const repository = fakeRepository(
    { teamA: [{ workspacePath: "/a" }] },
    { "viewer-1": [{ role: "viewer", teamId: "teamA" }] },
  );

  const scope = resolveConnectionWorkspaceScope({
    identity: accountIdentity("viewer-1"),
    repository,
  });

  assert.equal(scope.kind === "restricted" ? scope.keys.has("/a") : false, true);
});

test("身份 key 遵循统一规则：identity 优先于路径", () => {
  assert.equal(workspaceScopeKey("/a", "remote-1"), "remote-1");
  assert.equal(workspaceScopeKey("/a", "  "), "/a");
  assert.equal(workspaceScopeKey("/a", undefined), "/a");
});
