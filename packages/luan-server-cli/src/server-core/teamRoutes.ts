import type { Hono } from "hono";
import { AclPermission, hasAtLeastTeamRole, roleGrantsPermission } from "@luan/services";
import { inviteStatus, type InviteRedemption, type TeamInvite } from "@luan/services/node";
import {
  actorOf as actorSubject,
  authorizeTeam,
  isTeamRoleValue,
  mapTeamError,
  readStringField,
  resolveActor,
  TEAM_ROUTE_PREFIX,
  type TeamRouteOptions,
} from "./teamRouteAccess.js";
import { registerTeamLifecycleRoutes } from "./teamLifecycleRoutes.js";
import { resolvePublicBaseUrl } from "./shareWire.js";
import { createTeamAuditEmitters } from "./teamAudit.js";

/**
 * 团队与项目管理路由（PRD-Luan-Work.md FR-4.3 / FR-4.4，P0）。
 *
 * **关于破窗凭据的权威范围——本轮把一个此前的说法纠正了**：
 * 上一轮我写的是「共享凭据能管账号，但看不见团队内容」。当时成立只是因为**还没有团队管理路由**。
 * 一旦有了「加成员 / 移交所有权」这类端点，持有共享凭据者就可以把自己加进任意团队，
 * 于是「看不见团队内容」只是假象。
 *
 * 所以现在的口径是明确的：**共享服务器凭据是 root**——它能做团队管理的任何事。
 * 这符合自托管部署的预期（运维必须能解锁任何团队），而它的门槛是**持有那个 0600 文件**，
 * 不是「权限小」。把这件事说清楚，比维持一个经不起推敲的边界更有价值。
 *
 * 与之相对的另一条边界仍然成立且可测：**`users.role = admin` 的账号不会因为自己是
 * 服务器管理员而获得任何团队的角色**——它必须和其他人一样被显式加进团队。
 */

export type { TeamRouteOptions } from "./teamRouteAccess.js";
export { TEAM_ROUTE_PREFIX };

/** 兑换邀请码的路径；它刻意不在 `/api/teams/:id/...` 下——受邀者还没加入任何团队。 */
export const INVITE_REDEEM_PATH = "/api/invites/redeem";

/**
 * 注册团队路由。与账号路由一样，**必须在闸门 middleware 之前注册**
 * ——它们各自做认证判断，靠闸门放行后再判会绕过 401/403 的区分。
 *
 * 归档/恢复/删除三个端点由 `teamLifecycleRoutes.ts` 注册（那边是团队**存续状态**，
 * 这边是团队**内部内容**）。把两次注册收在这一个入口里，调用方就**不可能只注册一半**
 * ——那三个端点是 FR-5.1 的一部分，漏注册的表现是「界面上的按钮永远 404」。
 */
export function registerTeamRoutes(app: Hono, options: TeamRouteOptions): void {
  registerTeamLifecycleRoutes(app, options);
  const { teamRepository } = options;
  const audit = createTeamAuditEmitters(options);
  /** 主体串：root 与账号各成一类，与分享侧的取值口径完全一致（见 authGate）。 */
  const actorOf = (context: Parameters<typeof actorSubject>[0]): string =>
    actorSubject(context, options);

  app.post(TEAM_ROUTE_PREFIX, async (context) => {
    const actor = resolveActor(context, options);
    if (!actor) return context.json({ error: "Unauthorized" }, 401);

    const body = await context.req.json().catch(() => undefined);
    const name = readStringField(body, "name");
    if (!name) return context.json({ error: "name is required" }, 400);

    // root 没有 userId，无法成为成员；创建团队必须落在某个真实账号名下，
    // 否则会出现一个「没有 owner」的团队。root 需要先有一个账号。
    if (!actor.userId) {
      return context.json(
        { error: "Creating a team requires an account session: the creator becomes its owner." },
        403,
      );
    }

    try {
      const team = teamRepository.createTeam({ createdBy: actor.userId, name });
      audit.emit(actorOf(context), { reason: "team_created", teamId: team.teamId });
      return context.json({ team }, 201);
    } catch (error) {
      if (
        error instanceof Error &&
        error.name === "TeamError" &&
        error.message.includes("already exists")
      ) {
        return context.json({ error: "A team with this name already exists" }, 409);
      }
      throw error;
    }
  });

  app.get(TEAM_ROUTE_PREFIX, (context) => {
    const actor = resolveActor(context, options);
    if (!actor) return context.json({ error: "Unauthorized" }, 401);
    // **默认排除已归档**（`listAllTeams` / `listTeamsForUser` 的默认判据）：
    // 归档的全部意义就是「默认看不见」。要拿完整视图必须显式索取——
    // 设置页的团队管理界面就是这么做的（它要显示「已归档」徽章与恢复/删除入口）。
    const includeArchived = context.req.query("includeArchived") === "true";
    // root 看到全部团队；普通账号只看到自己加入的。**不返回成员列表**——
    // 那需要逐个团队的 read_team，由下面的成员端点负责。
    if (actor.isRoot) {
      return context.json({ teams: teamRepository.listAllTeams({ includeArchived }) });
    }
    return context.json({
      teams: teamRepository
        .listTeamsForUser(actor.userId as string, { includeArchived })
        .filter(({ role }) => roleGrantsPermission(role, AclPermission.ReadTeam))
        .map(({ role, team }) => ({ role, team })),
    });
  });

  app.get(`${TEAM_ROUTE_PREFIX}/:teamId/members`, (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ReadTeam,
      teamId,
    });
    if (forbidden) return forbidden;
    return context.json({ members: teamRepository.listMembers(teamId) });
  });

  app.get(`${TEAM_ROUTE_PREFIX}/:teamId/projects`, (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ReadTeam,
      teamId,
    });
    if (forbidden) return forbidden;
    return context.json({ projects: teamRepository.listProjects(teamId) });
  });

  app.post(`${TEAM_ROUTE_PREFIX}/:teamId/members`, async (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ManageMembers,
      teamId,
    });
    if (forbidden) return forbidden;

    const body = await context.req.json().catch(() => undefined);
    const userId = readStringField(body, "userId");
    const role = (body as Record<string, unknown> | undefined)?.["role"];
    if (!userId) return context.json({ error: "userId is required" }, 400);
    // `owner` 只能经移交产生，不接受直接写入——否则会出现两个 owner。
    if (!isTeamRoleValue(role) || role === "owner") {
      return context.json({ error: "role must be admin, member or viewer" }, 400);
    }
    if (!options.accountAuth.listUsers().some((user) => user.userId === userId)) {
      return context.json({ error: "Unknown user" }, 404);
    }

    try {
      const member = teamRepository.addMember({ role, teamId, userId });
      audit.emit(actorOf(context), {
        reason: "member_added",
        role,
        targetUserId: userId,
        teamId,
      });
      return context.json({ member }, 201);
    } catch (error) {
      if (error instanceof Error && error.message.includes("already a member")) {
        return context.json({ error: "User is already a member of this team" }, 409);
      }
      // 归档团队不能加人、成员上限已满：都由仓库给出文案，统一映射成 409。
      const mapped = mapTeamError(context, error);
      if (mapped) return mapped;
      throw error;
    }
  });

  app.post(`${TEAM_ROUTE_PREFIX}/:teamId/members/:userId/role`, async (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ManageMembers,
      teamId,
    });
    if (forbidden) return forbidden;

    const body = await context.req.json().catch(() => undefined);
    const role = (body as Record<string, unknown> | undefined)?.["role"];
    if (!isTeamRoleValue(role) || role === "owner") {
      return context.json({ error: "role must be admin, member or viewer" }, 400);
    }

    const targetUserId = context.req.param("userId");
    try {
      const member = teamRepository.setMemberRole({ role, teamId, userId: targetUserId });
      audit.emit(actorOf(context), {
        reason: "member_role_changed",
        role,
        targetUserId,
        teamId,
      });
      return context.json({ member });
    } catch (error) {
      if (error instanceof Error && error.message.includes("Transfer ownership")) {
        // 拒绝降级 owner 是**业务规则**，不是调用方笔误，用 409 而不是 400。
        return context.json({ error: "Transfer ownership before changing the owner's role" }, 409);
      }
      if (error instanceof Error && error.message.includes("Member not found")) {
        return context.json({ error: "Not Found" }, 404);
      }
      throw error;
    }
  });

  app.post(`${TEAM_ROUTE_PREFIX}/:teamId/members/:userId/removal`, (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ManageMembers,
      teamId,
    });
    if (forbidden) return forbidden;

    try {
      const targetUserId = context.req.param("userId");
      const removed = teamRepository.removeMember({ teamId, userId: targetUserId });
      if (removed) {
        audit.emit(actorOf(context), { reason: "member_removed", targetUserId, teamId });
      }
      return removed ? context.json({ ok: true }) : context.json({ error: "Not Found" }, 404);
    } catch (error) {
      if (error instanceof Error && error.message.includes("Transfer ownership")) {
        return context.json({ error: "Transfer ownership before removing the owner" }, 409);
      }
      throw error;
    }
  });

  /** 移交所有权：属团队级设置，只有 owner（或 root）可以做。 */
  app.post(`${TEAM_ROUTE_PREFIX}/:teamId/owner`, async (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ManageTeam,
      teamId,
    });
    if (forbidden) return forbidden;

    const body = await context.req.json().catch(() => undefined);
    const toUserId = readStringField(body, "userId");
    if (!toUserId) return context.json({ error: "userId is required" }, 400);

    try {
      teamRepository.transferOwnership({ teamId, toUserId });
      audit.emit(actorOf(context), {
        reason: "ownership_transferred",
        targetUserId: toUserId,
        teamId,
      });
      return context.json({ ok: true });
    } catch (error) {
      if (error instanceof Error && error.message.includes("not a member")) {
        return context.json({ error: "Target user is not a member of this team" }, 400);
      }
      throw error;
    }
  });

  // -----------------------------------------------
  // 邀请码（FR-5.2）
  // -----------------------------------------------

  app.get(`${TEAM_ROUTE_PREFIX}/:teamId/invites`, (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ManageMembers,
      teamId,
    });
    if (forbidden) return forbidden;
    // 列表**不含**明文码，也**不含**邀请链接——库里本来也只有摘要，明文只在创建时返回一次；
    // 链接里带码，所以同样只能一次性交付。状态是派生值（见 `inviteStatus`），不是存的字段。
    const now = Date.now();
    return context.json({
      invites: teamRepository.invites
        .listInvites(teamId)
        .map((invite) => ({ ...invite, status: inviteStatus(invite, now) })),
    });
  });

  app.post(`${TEAM_ROUTE_PREFIX}/:teamId/invites`, async (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ManageMembers,
      teamId,
    });
    if (forbidden) return forbidden;

    const actor = resolveActor(context, options);
    const body = await context.req.json().catch(() => undefined);
    const role = (body as Record<string, unknown> | undefined)?.["role"];
    if (!isTeamRoleValue(role) || role === "owner") {
      return context.json({ error: "role must be admin, member or viewer" }, 400);
    }

    // **不得授出高于自己的角色**。
    //
    // 这一句此前写成「否则 admin 可以邀请出另一个 admin」——那个说法与实现和测试都不符：
    // 判据是 `hasAtLeastTeamRole`（「≥」），所以**同级是允许的**（admin 可以邀请 admin，
    // 见 server-core-invites.test.ts 的「同级允许」断言）；被拒的是越级，而 `owner`
    // 更早一步就被上面的角色校验按 400 拒掉。
    //
    // 分支本身在当前 ACL 矩阵下**不可达**（只有 owner 与 admin 持有 manage_members，
    // 而这两者相对于它们能请求的角色都满足 ≥）：它是留给矩阵变化的防线。命中时的拒绝要留痕，
    // 因为「谁想授出什么角色」在那一刻已经是一次提权尝试。
    if (!actor?.isRoot) {
      const actorRole = teamRepository.resolveTeamRole({
        teamId,
        userId: actor?.userId as string,
      });
      if (!actorRole || !hasAtLeastTeamRole(actorRole, role)) {
        audit.emit(actorOf(context), { reason: "invite_above_own_role", role, teamId });
        return context.json({ error: "Cannot invite for a role above your own" }, 403);
      }
    }

    const maxUses = (body as Record<string, unknown> | undefined)?.["maxUses"];
    if (
      maxUses !== undefined &&
      (typeof maxUses !== "number" || !Number.isInteger(maxUses) || maxUses <= 0)
    ) {
      return context.json({ error: "maxUses must be a positive integer" }, 400);
    }
    const expiresAt = (body as Record<string, unknown> | undefined)?.["expiresAt"];
    if (expiresAt !== undefined && (typeof expiresAt !== "number" || !Number.isFinite(expiresAt))) {
      return context.json({ error: "expiresAt must be a timestamp in milliseconds" }, 400);
    }
    const label = readStringField(body, "label");
    // 收件人邮箱可选；给了就绑定兑换者（见 inviteRepo.redeemInvite）。
    // 只做最低限度的形状校验：邮箱的完整语法判定交给正则的上游（账号注册同一口径）。
    const email = readStringField(body, "email")?.trim();
    if (email !== undefined && (email.length === 0 || !email.includes("@"))) {
      return context.json({ error: "email must be a valid address" }, 400);
    }

    let created: { code: string; invite: TeamInvite };
    try {
      created = teamRepository.invites.createInvite({
        createdBy: actor?.userId ?? "root",
        ...(email ? { email } : {}),
        ...(expiresAt === undefined ? {} : { expiresAt }),
        ...(label ? { label } : {}),
        ...(maxUses === undefined ? {} : { maxUses }),
        role,
        teamId,
      });
    } catch (error) {
      // 归档的团队不接受新邀请（409）：与加成员、建项目是同一条边界。
      const mapped = mapTeamError(context, error);
      if (mapped) return mapped;
      throw error;
    }
    audit.emit(actorOf(context), {
      reason: "invite_created",
      inviteId: created.invite.inviteId,
      ...(email ? { invitedEmail: email } : {}),
      role,
      ...(label ? { label } : {}),
      teamId,
    });
    // 明文码与邀请链接**只在这里出现一次**，之后库里只有摘要。把它交给调用方自行转达。
    return context.json(
      {
        code: created.code,
        invite: { ...created.invite, status: inviteStatus(created.invite, Date.now()) },
        // 链接指向客户端的加入页：它拿到码之后走同一个兑换端点。
        // 基址复用分享服务那份解析（同一个实例的对外地址，未配置时取请求的 origin）。
        invite_url: `${resolvePublicBaseUrl(context, options.env ?? process.env)}/join/${created.code}`,
      },
      201,
    );
  });

  app.post(`${TEAM_ROUTE_PREFIX}/:teamId/invites/:inviteId/revocation`, (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ManageMembers,
      teamId,
    });
    if (forbidden) return forbidden;
    const inviteId = context.req.param("inviteId");
    const revoked = teamRepository.invites.revokeInvite({ inviteId, teamId });
    if (revoked) audit.emit(actorOf(context), { reason: "invite_revoked", inviteId, teamId });
    return revoked ? context.json({ ok: true }) : context.json({ error: "Not Found" }, 404);
  });

  /**
   * 兑换邀请码。**不需要团队权限**——受邀者本来就不是成员；
   * 但需要已认证账号（否则无法确定「加入的是谁」）。
   */
  app.post(`${INVITE_REDEEM_PATH}`, async (context) => {
    const actor = resolveActor(context, options);
    if (!actor) return context.json({ error: "Unauthorized" }, 401);
    if (!actor.userId) {
      return context.json({ error: "Redeeming an invite requires an account session" }, 403);
    }

    const body = await context.req.json().catch(() => undefined);
    const code = readStringField(body, "code");
    if (!code) return context.json({ error: "code is required" }, 400);

    let redeemed: InviteRedemption;
    try {
      redeemed = teamRepository.invites.redeemInvite({
        code,
        ...(actor.email ? { userEmail: actor.email } : {}),
        userId: actor.userId,
      });
    } catch (error) {
      // 成员上限（`teamRepo` 的 `assertMemberCapacity`）是兑换路径上唯一会**抛**的拒绝。
      // 409 而不是 400：码没问题、请求也没问题，是团队的当前状态不允许。
      // 文案里带着上限与实际人数（由服务端生成），界面直接显示即可。
      const mapped = mapTeamError(context, error);
      if (mapped) return mapped;
      throw error;
    }
    if (redeemed.kind === "email_mismatch") {
      // 这条**可以**说清为什么：能走到这里说明对方拿着一个有效的码，
      // 而"码是活的"这件事他本来就能靠自己兑换得知（未绑定时）。含糊其辞只会让
      // 被邀请的人反复重试，还以为链接坏了。
      return context.json({ error: "This invite was sent to a different email address" }, 403);
    }
    if (redeemed.kind !== "ok") {
      // 不区分「码不存在 / 已撤销 / 已过期 / 已用尽 / 已是成员 / 团队已归档」：
      // 差异是给爆破者的反馈。
      return context.json({ error: "Invite is not usable" }, 400);
    }
    const member = teamRepository
      .listMembers(redeemed.invite.teamId)
      .find((entry) => entry.userId === actor.userId);
    audit.emit(actorOf(context), {
      reason: "invite_redeemed",
      inviteId: redeemed.invite.inviteId,
      role: redeemed.invite.role,
      targetUserId: actor.userId,
      teamId: redeemed.invite.teamId,
    });
    return context.json({ member, teamId: redeemed.invite.teamId });
  });

  app.post(`${TEAM_ROUTE_PREFIX}/:teamId/projects`, async (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeTeam(context, options, {
      permission: AclPermission.ManageTeam,
      teamId,
    });
    if (forbidden) return forbidden;

    const body = await context.req.json().catch(() => undefined);
    const name = readStringField(body, "name");
    if (!name) return context.json({ error: "name is required" }, 400);
    const workspaceIdentity = readStringField(body, "workspaceIdentity");
    // `workspacePath` 是 `ServerRemoteWorkspaceInfo.path` 的来源；没有它，这个项目
    // 不会出现在 `/api/server-info` 的工作区列表里（客户端也就无法打开它）。
    const workspacePath = readStringField(body, "workspacePath");

    try {
      const project = teamRepository.createProject({
        name,
        teamId,
        ...(workspaceIdentity ? { workspaceIdentity } : {}),
        ...(workspacePath ? { workspacePath } : {}),
      });
      audit.emit(actorOf(context), {
        projectId: project.projectId,
        reason: "project_created",
        teamId,
      });
      return context.json({ project }, 201);
    } catch (error) {
      if (error instanceof Error && error.message.includes("already exists")) {
        return context.json({ error: "A project with this name already exists in the team" }, 409);
      }
      // 归档团队不能建项目（409），项目名为空（400）——都由仓库的文案决定。
      const mapped = mapTeamError(context, error);
      if (mapped) return mapped;
      throw error;
    }
  });
}
