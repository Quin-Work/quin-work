import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { isTeamRole, type TeamRole } from "./teamRoles.js";

/**
 * 邀请码仓库（PRD-Luan-Work.md FR-5.2，P0）。
 *
 * **只存码的哈希**，与账号会话令牌同一口径：库被读走时，拿到的摘要不能直接用来加团队。
 * 明文只在创建时返回一次，由管理员自行转达——邮件发送依赖部署方的邮件服务，
 * PRD 未指定提供方，不适合在这里臆造。
 *
 * 单独成文件的原因很直接：团队仓库加上邀请后超过 400 行（本仓库自己的行数上限）。
 * 拆分的边界是「团队与成员关系」vs「邀请」，两者共用的只有几条访问器，通过参数注入。
 */

export const DEFAULT_INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1_000;
export const DEFAULT_INVITE_MAX_USES = 1;

/** 邀请码明文长度：与账号会话令牌同量级，足以抵御在线猜测。 */
const INVITE_CODE_BYTES = 16;

export interface TeamInvite {
  createdAt: number;
  createdBy: string;
  /**
   * 收件人邮箱（可选）。设了就**绑定**：只有该邮箱的账号能兑换（见 `redeemInvite`）。
   * 不设则沿用旧行为——任何已认证账号都能兑换。
   */
  email?: string;
  expiresAt: number;
  inviteId: string;
  label?: string;
  maxUses: number;
  revoked: boolean;
  role: TeamRole;
  teamId: string;
  usedCount: number;
}

/**
 * 邀请的**对外状态**（FR-5.2 的「待接受」）。
 *
 * 它是**派生值**而不是库里的字段：状态由「已撤销 / 已过期 / 用尽」三个既存事实决定，
 * 再存一份必然与那三者漂移（漂移的表现是"列表说待接受、兑换却被拒"）。
 */
export type TeamInviteStatus = "accepted" | "expired" | "pending" | "revoked";

export function inviteStatus(invite: TeamInvite, now: number): TeamInviteStatus {
  if (invite.revoked) return "revoked";
  if (invite.usedCount >= invite.maxUses) return "accepted";
  if (invite.expiresAt <= now) return "expired";
  return "pending";
}

/**
 * 兑换结果。**分开三种**而不是一个 `undefined`：
 *
 * - `unusable`：不存在 / 撤销 / 过期 / 用尽 / 已是成员——合并是给爆破者的反馈；
 * - `email_mismatch`：**在拿到一个有效码之后**才可能出现，此时"码是活的"这件事
 *   对方本来就能靠自己兑换得知（未绑定时），所以这条消息不额外泄露什么，
 *   却能让被邀请的人看懂"这个链接是发给别人的邮箱"。
 */
export type InviteRedemption =
  | { invite: TeamInvite; kind: "ok" }
  | { kind: "email_mismatch" }
  | { kind: "unusable" };

export interface InviteRepositoryDeps {
  /**
   * 成员上限判据（`TEAM_MEMBER_LIMIT`）。**抛 `TeamError("conflict")`**，
   * 由 `teamRepo` 注入——上限只有一处实现，两条加人路径因此不可能各判一套。
   */
  assertMemberCapacity(teamId: string): void;
  /** 归档的团队不接受新邀请（抛 `TeamError("conflict")`）。 */
  assertTeamActive(teamId: string): void;
  /** 团队成员记录是否存在（用于拒绝「已是成员」的重复兑换）。 */
  findMember(teamId: string, userId: string): boolean;
  /** 直接插入成员记录。不走 `addMember`，因为邀请本身已保证不授出 owner。 */
  insertMember(input: { role: TeamRole; teamId: string; userId: string }): void;
  /**
   * 团队是否已归档。兑换路径用它**返回 `unusable` 而不是抛错**：
   * 「这个码现在没用」和其余五种不可用原因是同一类回答，不该给出更细的差别。
   */
  isTeamArchived(teamId: string): boolean;
  isTeamKnown(teamId: string): boolean;
  touchTeam(teamId: string): void;
}

export interface InviteRepository {
  createInvite(input: {
    createdBy: string;
    /** 收件人邮箱；设了就绑定兑换者身份。 */
    email?: string;
    expiresAt?: number;
    label?: string;
    maxUses?: number;
    role: TeamRole;
    teamId: string;
  }): { code: string; invite: TeamInvite };
  listInvites(teamId: string): TeamInvite[];
  /**
   * 兑换。`userEmail` 用于邮箱绑定校验——没有邮箱的账号在**绑定型**邀请前一律不通过
   * （不能因为"拿不到邮箱"就放行，那等于绑定可以被绕过）。
   */
  redeemInvite(input: {
    code: string;
    userEmail?: string | undefined;
    userId: string;
  }): InviteRedemption;
  revokeInvite(input: { inviteId: string; teamId: string }): boolean;
}

interface InviteRow {
  code_hash: string;
  created_at: number;
  created_by: string;
  email: string | null;
  expires_at: number;
  invite_id: string;
  label: string | null;
  max_uses: number;
  revoked_at: number | null;
  role: string;
  team_id: string;
  used_count: number;
}

function hashInviteCode(code: string): string {
  return createHash("sha256").update(code, "utf8").digest("hex");
}

function toInvite(row: InviteRow): TeamInvite {
  return {
    createdAt: row.created_at,
    createdBy: row.created_by,
    ...(row.email ? { email: row.email } : {}),
    expiresAt: row.expires_at,
    inviteId: row.invite_id,
    ...(row.label ? { label: row.label } : {}),
    maxUses: row.max_uses,
    revoked: row.revoked_at !== null,
    role: isTeamRole(row.role) ? row.role : "viewer",
    teamId: row.team_id,
    usedCount: row.used_count,
  };
}

/** 邮箱比较：与账号库同一口径（大小写不敏感、去空白），否则"答对邮箱"会变成猜大小写。 */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export class InviteError extends Error {
  readonly kind: "invalid" | "not_found";

  constructor(kind: "invalid" | "not_found", message: string) {
    super(message);
    this.name = "InviteError";
    this.kind = kind;
  }
}

export function createInviteRepository(
  db: DatabaseSync,
  now: () => number,
  deps: InviteRepositoryDeps,
): InviteRepository {
  const insertInvite = db.prepare(
    "INSERT INTO team_invites (invite_id, team_id, code_hash, role, created_by, created_at, expires_at, max_uses, label, email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const selectInviteById = db.prepare(
    "SELECT * FROM team_invites WHERE invite_id = ? AND team_id = ?",
  );
  const selectInviteByCode = db.prepare("SELECT * FROM team_invites WHERE code_hash = ?");
  const selectInvites = db.prepare(
    "SELECT * FROM team_invites WHERE team_id = ? ORDER BY created_at DESC",
  );
  const revokeInviteStmt = db.prepare(
    "UPDATE team_invites SET revoked_at = ? WHERE invite_id = ? AND team_id = ? AND revoked_at IS NULL",
  );
  const incrementInviteUse = db.prepare(
    "UPDATE team_invites SET used_count = used_count + 1 WHERE invite_id = ?",
  );

  return {
    createInvite(input) {
      if (!deps.isTeamKnown(input.teamId)) throw new InviteError("not_found", "Team not found.");
      if (input.role === "owner") {
        // 与 addMember 同一口径：owner 只能经移交产生。否则邀请码会变成提权工具。
        throw new InviteError("invalid", "Use transferOwnership to change the team owner.");
      }
      // 归档的团队不再接受新邀请：邀请是"让团队变大"的动作之一，
      // 与 addMember / createProject 同一条边界（理由见 teamRepo 的 assertTeamActive）。
      deps.assertTeamActive(input.teamId);
      const maxUses = input.maxUses ?? DEFAULT_INVITE_MAX_USES;
      if (!Number.isInteger(maxUses) || maxUses <= 0) {
        throw new InviteError("invalid", "maxUses must be a positive integer.");
      }

      const at = now();
      const code = randomBytes(INVITE_CODE_BYTES).toString("base64url");
      const inviteId = randomUUID();
      insertInvite.run(
        inviteId,
        input.teamId,
        hashInviteCode(code),
        input.role,
        input.createdBy,
        at,
        input.expiresAt ?? at + DEFAULT_INVITE_TTL_MS,
        maxUses,
        input.label ?? null,
        input.email ?? null,
      );
      const created = selectInviteById.get(inviteId, input.teamId) as unknown as
        | InviteRow
        | undefined;
      if (!created) throw new InviteError("invalid", "Invite insert did not persist.");
      return { code, invite: toInvite(created) };
    },

    listInvites(teamId) {
      const rows = selectInvites.all(teamId) as unknown as InviteRow[];
      return rows.map(toInvite);
    },

    revokeInvite(input) {
      return Number(revokeInviteStmt.run(now(), input.inviteId, input.teamId).changes) > 0;
    },

    redeemInvite(input) {
      const row = selectInviteByCode.get(hashInviteCode(input.code)) as unknown as
        | InviteRow
        | undefined;
      if (!row) return { kind: "unusable" };
      const invite = toInvite(row);
      const at = now();
      // 六种拒绝情形合并成一个 unusable：调用方（以及最终用户）不需要、
      // 也不应该知道「码不存在」与「码已用尽」的区别——那是在给爆破者反馈。
      if (invite.revoked) return { kind: "unusable" };
      if (invite.expiresAt <= at) return { kind: "unusable" };
      if (invite.usedCount >= invite.maxUses) return { kind: "unusable" };
      if (!deps.isTeamKnown(invite.teamId)) return { kind: "unusable" };
      if (deps.isTeamArchived(invite.teamId)) return { kind: "unusable" };
      if (deps.findMember(invite.teamId, input.userId)) return { kind: "unusable" };
      // 邮箱绑定：邀请上写了邮箱就必须对上。拿不到兑换者邮箱时同样不通过——
      // 「不知道你的邮箱」不能成为绕过绑定的理由。
      if (invite.email) {
        const candidate = input.userEmail?.trim();
        if (!candidate || normalizeEmail(candidate) !== normalizeEmail(invite.email)) {
          return { kind: "email_mismatch" };
        }
      }

      // 成员上限**排在最后**：走到这里的人已经被确认「拿着一个发给自己的有效邀请」，
      // 此时告诉他"团队满了"不泄露任何东西，而含糊其辞只会让他反复重试、以为码坏了。
      // 抛的是 `TeamError("conflict")`（由 teamRepo 注入），路由据此回 409。
      deps.assertMemberCapacity(invite.teamId);

      deps.insertMember({ role: invite.role, teamId: invite.teamId, userId: input.userId });
      incrementInviteUse.run(invite.inviteId);
      deps.touchTeam(invite.teamId);
      return { invite, kind: "ok" };
    },
  };
}
