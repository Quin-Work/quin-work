import {
  AclPermission,
  roleGrantsPermission,
  type TeamInviteStatus,
  type TeamInviteView,
  type TeamRole,
  type TeamView,
  type TeamWritableRole,
} from "@quin/services";

/**
 * 团队设置页的**判定与草稿解析**（FR-5.1 / FR-5.2 客户端一半的纯逻辑部分）。
 *
 * 为什么权限判定要进这个文件而不是写在组件里：它是"界面给不给按钮"与"服务端答不答应"
 * 之间的唯一接缝。这里**直接调服务端那一份 ACL**（`roleGrantsPermission`），
 * 而不是在界面里重抄一张角色表——抄一份的结果是权限矩阵一变，
 * 界面仍然给着按钮、服务端却开始回 404，而两侧各自"自测通过"。
 */

/** 可授出的角色。服务端拒收 `owner`：所有权只能经移交产生，否则会出现两个 owner。 */
export const TEAM_WRITABLE_ROLES: readonly TeamWritableRole[] = ["admin", "member", "viewer"];

export type { TeamWritableRole };

/** 邀请有效期上限（天）。约束只是防手滑输入 999999999 把日期算到几千年后。 */
export const MAX_INVITE_EXPIRY_DAYS = 365;

/** 邀请可用次数上限。 */
export const MAX_INVITE_USES = 1000;

export function teamRoleMessageId(role: TeamRole): string {
  return `settings.teams.role.${role}`;
}

export function teamInviteStatusMessageId(status: TeamInviteStatus): string {
  return `settings.teams.inviteStatus.${status}`;
}

/**
 * 界面要不要显示"管理成员"这一类动作（加成员 / 改角色 / 移除 / 邀请）。
 *
 * `role === undefined` 表示**服务端没回带角色**（持共享服务器凭据时的列表就是这样）：
 * 这里不据此禁用——凭据本身在服务端就是 root。真正说了算的始终是服务端，
 * 这个函数只决定"要不要把按钮画出来"。
 */
export function canManageMembers(role: TeamRole | undefined): boolean {
  return role === undefined || roleGrantsPermission(role, AclPermission.ManageMembers);
}

/** 移交所有权需要 `manage_team`（只有 owner 与 root 有）。 */
export function canManageTeam(role: TeamRole | undefined): boolean {
  return role === undefined || roleGrantsPermission(role, AclPermission.ManageTeam);
}

/** 这个邀请是不是还"待接受"。缺状态（旧实例）时按待接受处理，由服务端给出最终判定。 */
export function isInvitePending(status: TeamInviteStatus | undefined): boolean {
  return status === undefined || status === "pending";
}

/**
 * 团队是不是已归档。
 *
 * **缺 `archivedAt` 就是「没归档」**——包括两种情形：真的在用，以及对面是 v6 之前的实例
 * （那个字段压根不存在）。两种都该当「在用」处理：旧实例上没有任何团队是归档态。
 */
export function isTeamArchived(team: { archivedAt?: number } | undefined): boolean {
  return team?.archivedAt !== undefined;
}

/**
 * 团队行上显示的「人数/上限」。
 *
 * 任一侧缺字段（服务端比客户端旧）就返回 `undefined`，界面因此**不显示这一项**，
 * 而不是画一个「0/0」——把一个未知值画成 0 是假信息，而用户会据此判断"这个团队是空的"。
 */
export function teamMemberUsage(
  team: TeamView,
): { memberCount: number; memberLimit: number } | undefined {
  if (team.memberCount === undefined || team.memberLimit === undefined) return undefined;
  return { memberCount: team.memberCount, memberLimit: team.memberLimit };
}

/**
 * 还能不能再加人。**只用于把按钮置灰**，不是判据——服务端每次都会自己判（回 409）。
 * 两侧都缺信息时按「还能加」处理：不确定就不该阻止用户尝试。
 */
export function teamHasMemberRoom(team: TeamView | undefined): boolean {
  const usage = team === undefined ? undefined : teamMemberUsage(team);
  return usage === undefined || usage.memberCount < usage.memberLimit;
}

/** 剩余可用次数；任一侧缺字段（旧实例）时返回 `undefined`，界面就不显示这一项。 */
export function inviteRemainingUses(invite: TeamInviteView): number | undefined {
  if (invite.maxUses === undefined || invite.usedCount === undefined) return undefined;
  return Math.max(0, invite.maxUses - invite.usedCount);
}

/** 列表里那一行显示什么：备注 → 绑定邮箱 → 邀请 id（服务端三者的可用性依次递减）。 */
export function inviteDisplayName(invite: TeamInviteView): string {
  const label = invite.label?.trim();
  if (label) return label;
  const email = invite.email?.trim();
  if (email) return email;
  return invite.inviteId;
}

export type InviteExpiryDraft =
  /** 没填 = 不指定有效期（由服务端的默认值决定）。 */
  | { readonly kind: "unset" }
  | { readonly kind: "invalid" }
  | { readonly kind: "value"; readonly expiresAt: number };

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * "多少天后过期" → 绝对毫秒时间戳（服务端要的就是时间戳）。
 *
 * 非法输入返回 `invalid` 而不是"猜一个"：把 3.5 天当作 3 天，用户拿到的邀请会比他说的早半天失效。
 */
export function resolveInviteExpiryDraft(input: string, now: number): InviteExpiryDraft {
  const trimmed = input.trim();
  if (trimmed === "") return { kind: "unset" };
  if (!/^\d+$/u.test(trimmed)) return { kind: "invalid" };
  const days = Number(trimmed);
  if (!Number.isSafeInteger(days) || days <= 0 || days > MAX_INVITE_EXPIRY_DAYS) {
    return { kind: "invalid" };
  }
  return { expiresAt: now + days * DAY_MS, kind: "value" };
}

export type InviteMaxUsesDraft =
  | { readonly kind: "unset" }
  | { readonly kind: "invalid" }
  | { readonly kind: "value"; readonly maxUses: number };

export function resolveInviteMaxUsesDraft(input: string): InviteMaxUsesDraft {
  const trimmed = input.trim();
  if (trimmed === "") return { kind: "unset" };
  if (!/^\d+$/u.test(trimmed)) return { kind: "invalid" };
  const maxUses = Number(trimmed);
  if (!Number.isSafeInteger(maxUses) || maxUses <= 0 || maxUses > MAX_INVITE_USES) {
    return { kind: "invalid" };
  }
  return { kind: "value", maxUses };
}
