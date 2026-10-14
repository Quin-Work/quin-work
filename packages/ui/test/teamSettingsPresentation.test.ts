import assert from "node:assert/strict";
import test from "node:test";
import enUS from "../src/i18n/locales/en-US.js";
import zhCN from "../src/i18n/locales/zh-CN.js";
import {
  MAX_INVITE_EXPIRY_DAYS,
  MAX_INVITE_USES,
  TEAM_WRITABLE_ROLES,
  canManageMembers,
  canManageTeam,
  inviteDisplayName,
  inviteRemainingUses,
  isInvitePending,
  isTeamArchived,
  resolveInviteExpiryDraft,
  resolveInviteMaxUsesDraft,
  teamHasMemberRoom,
  teamInviteStatusMessageId,
  teamMemberUsage,
  teamRoleMessageId,
} from "../src/settings/teamSettingsPresentation.js";

/**
 * 团队设置页的判定与草稿解析（FR-5.1 / FR-5.2 客户端一半的纯逻辑）。
 *
 * 这组用例钉住三件容易"看起来对、其实错"的事：
 *   ① 界面给不给按钮必须**与服务端同一份 ACL**一致（否则会出现"点得动但永远 404"）；
 *   ② 次数/天数这类输入不能"猜一个"（3.5 天被当成 3 天，用户拿到的邀请会提前失效）；
 *   ③ 生成的每个文案键都**真的在两套语言里**（键名拼错在界面上只会露出一串 id）。
 */

const CATALOGS: Record<string, Record<string, string>> = { "en-US": enUS, "zh-CN": zhCN };

function expectKeyInBothLocales(key: string): void {
  for (const [locale, catalog] of Object.entries(CATALOGS)) {
    assert.ok(
      typeof catalog[key] === "string" && (catalog[key] as string).trim() !== "",
      `${locale} 缺少 ${key}`,
    );
  }
}

test("角色文案键：四个角色都有，且两套语言都写了", () => {
  for (const role of ["owner", "admin", "member", "viewer"]) {
    expectKeyInBothLocales(teamRoleMessageId(role as never));
  }
  for (const status of ["accepted", "expired", "pending", "revoked"]) {
    expectKeyInBothLocales(teamInviteStatusMessageId(status as never));
  }
});

test("可授出的角色与服务端一致：没有 owner（它只能经移交产生）", () => {
  assert.deepEqual([...TEAM_WRITABLE_ROLES], ["admin", "member", "viewer"]);
});

test("权限判定与服务端 ACL 对得上：manage_members 是 owner+admin，manage_team 只有 owner", () => {
  assert.deepEqual(
    (["owner", "admin", "member", "viewer"] as const).map((role) => [
      role,
      canManageMembers(role),
      canManageTeam(role),
    ]),
    [
      ["owner", true, true],
      ["admin", true, false],
      ["member", false, false],
      ["viewer", false, false],
    ],
  );
  // 服务端没回带角色（持共享凭据时的列表就是这样）：不据此禁用，由服务端逐次判定。
  assert.equal(canManageMembers(undefined), true);
  assert.equal(canManageTeam(undefined), true);
});

test("剩余次数：不会出现负数，字段缺失就不显示这一项", () => {
  assert.equal(inviteRemainingUses({ inviteId: "i", maxUses: 3, role: "member", usedCount: 1 }), 2);
  // 用完的邀请：0 而不是 -2
  assert.equal(inviteRemainingUses({ inviteId: "i", maxUses: 1, role: "member", usedCount: 3 }), 0);
  assert.equal(inviteRemainingUses({ inviteId: "i", role: "member" }), undefined);
  assert.equal(inviteRemainingUses({ inviteId: "i", maxUses: 3, role: "member" }), undefined);
});

test("邀请显示名：备注 → 绑定邮箱 → 邀请 id，空串不算填过", () => {
  assert.equal(inviteDisplayName({ inviteId: "i1", label: " 设计组 ", role: "member" }), "设计组");
  assert.equal(inviteDisplayName({ email: "a@b.com", inviteId: "i1", role: "member" }), "a@b.com");
  assert.equal(inviteDisplayName({ email: "   ", inviteId: "i1", role: "member" }), "i1");
  assert.equal(inviteDisplayName({ inviteId: "i1", role: "member" }), "i1");
});

test("待接受判定：缺状态按待接受处理，其余状态都不给撤销按钮", () => {
  assert.equal(isInvitePending("pending"), true);
  assert.equal(isInvitePending(undefined), true);
  assert.equal(isInvitePending("accepted"), false);
  assert.equal(isInvitePending("expired"), false);
  assert.equal(isInvitePending("revoked"), false);
});

test("可用次数草稿：留空=用默认值，非正整数与超上限一律判非法", () => {
  assert.deepEqual(resolveInviteMaxUsesDraft(""), { kind: "unset" });
  assert.deepEqual(resolveInviteMaxUsesDraft(" 3 "), { kind: "value", maxUses: 3 });
  for (const input of ["0", "-1", "2.5", "abc", "1e3", String(MAX_INVITE_USES + 1)]) {
    assert.equal(resolveInviteMaxUsesDraft(input).kind, "invalid", `"${input}" 应判非法`);
  }
});

test("有效天数草稿：留空=用默认值，其余算成绝对时间戳（服务端要的就是时间戳）", () => {
  const now = 1_700_000_000_000;
  assert.deepEqual(resolveInviteExpiryDraft("", now), { kind: "unset" });
  assert.deepEqual(resolveInviteExpiryDraft("7", now), {
    expiresAt: now + 7 * 24 * 60 * 60 * 1000,
    kind: "value",
  });
  // "3.5 天"不能当成 3 天：那会让邀请比用户说的早半天失效。
  for (const input of ["0", "-3", "3.5", "七天", String(MAX_INVITE_EXPIRY_DAYS + 1)]) {
    assert.equal(resolveInviteExpiryDraft(input, now).kind, "invalid", `"${input}" 应判非法`);
  }
});

// -----------------------------------------------
// 归档态（FR-5.1 的「删除与归档」）
// -----------------------------------------------

test("归档判定：有 archivedAt 才是已归档；缺字段（旧实例或未归档）一律当「在用」", () => {
  assert.equal(isTeamArchived({ archivedAt: 1_700_000_000_000, name: "x", teamId: "t1" }), true);
  assert.equal(isTeamArchived({ name: "x", teamId: "t1" }), false, "v6 之前的实例没有这个字段");
  assert.equal(isTeamArchived(undefined), false, "没选中任何团队时不该被当成归档");
});

test("人数/上限：两侧都有才显示；缺一侧返回 undefined，而不是画成 0 人", () => {
  assert.deepEqual(teamMemberUsage({ memberCount: 3, memberLimit: 100, name: "x", teamId: "t1" }), {
    memberCount: 3,
    memberLimit: 100,
  });
  // 旧实例：字段缺失。界面上应当**不显示**这一项——把未知画成 0 是假信息。
  assert.equal(teamMemberUsage({ name: "x", teamId: "t1" }), undefined);
  assert.equal(teamMemberUsage({ memberCount: 3, name: "x", teamId: "t1" }), undefined);
  assert.equal(teamMemberUsage({ memberLimit: 100, name: "x", teamId: "t1" }), undefined);
});

test("还能不能加人：到顶就是顶；信息不全时不预先阻止（服务端会判）", () => {
  const team = (memberCount?: number, memberLimit?: number) => ({
    ...(memberCount === undefined ? {} : { memberCount }),
    ...(memberLimit === undefined ? {} : { memberLimit }),
    name: "x",
    teamId: "t1",
  });
  assert.equal(teamHasMemberRoom(team(99, 100)), true);
  assert.equal(teamHasMemberRoom(team(100, 100)), false);
  assert.equal(teamHasMemberRoom(team(101, 100)), false, "库被人工改过时同样不该放行");
  assert.equal(teamHasMemberRoom(team()), true, "不知道就别拦");
  assert.equal(teamHasMemberRoom(undefined), true);
});

test("归档 / 恢复 / 删除的文案键在两套语言里都存在（拼错只会露出一串 id）", () => {
  for (const key of [
    "settings.teams.archived.badge",
    "settings.teams.archived.notice",
    "settings.teams.archived.noticeTitle",
    "settings.teams.archive.action",
    "settings.teams.archive.confirmAction",
    "settings.teams.archive.confirmDescription",
    "settings.teams.archive.confirmTitle",
    "settings.teams.delete.action",
    "settings.teams.delete.confirmAction",
    "settings.teams.delete.confirmDescription",
    "settings.teams.delete.confirmTitle",
    "settings.teams.members.usage",
    "settings.teams.restore.action",
    "settings.teams.restore.confirmAction",
    "settings.teams.restore.confirmDescription",
    "settings.teams.restore.confirmTitle",
  ]) {
    expectKeyInBothLocales(key);
  }
});

test("删除的确认文案必须**自己写明不可撤销**——那是界面里唯一回不去的动作", () => {
  const zh = zhCN["settings.teams.delete.confirmDescription"];
  const en = enUS["settings.teams.delete.confirmDescription"];
  assert.match(zh, /不可撤销/);
  assert.match(en, /cannot be undone/);
  // 也要点出会一起消失的东西：用户真正在决定的是「这些要不要一起没」。
  assert.match(zh, /成员关系|成员/);
  assert.match(en, /memberships/i);
  // 归档是可撤销的，文案就不该用同一套恐吓词——否则用户不敢点，而它本来随时能撤销。
  assert.doesNotMatch(zhCN["settings.teams.archive.confirmDescription"], /不可撤销/);
  assert.doesNotMatch(enUS["settings.teams.archive.confirmDescription"], /cannot be undone/);
});
