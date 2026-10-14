import type { Context, Hono } from "hono";
import { AclPermission } from "@luan/services";
import type { TeamError } from "@luan/services/node";
import {
  actorOf,
  authorizeTeam,
  resolveActor,
  TEAM_ROUTE_PREFIX,
  type TeamRouteOptions,
} from "./teamRouteAccess.js";
import { createTeamAuditEmitters } from "./teamAudit.js";

/**
 * 团队的**归档 / 恢复 / 删除**路由（PRD-Luan-Work.md FR-5.1「删除与归档」）。
 *
 * 与 `teamRoutes.ts` 分开成文件的理由是行数（那边贴着本仓库自己的 400 行上限），
 * 但边界也站得住：这三个端点改的是**整个团队的存续状态**，而那边改的是团队内部的
 * 成员、邀请与项目。两者共用的是 `teamRouteAccess.ts` 那一份授权判定——**不复制**。
 *
 * 权限一律 `manage_team`（即只有 owner 与 root）。**非成员回 404 而不是 403**：
 * 与「不存在」同码，否则可以靠状态码枚举出哪些 teamId 是真的。
 */
export function registerTeamLifecycleRoutes(app: Hono, options: TeamRouteOptions): void {
  const { teamRepository } = options;
  const audit = createTeamAuditEmitters(options);

  /** 归档/恢复/删除的授权：三个端点共用同一份判定，权限一律 `manage_team`。 */
  const authorizeLifecycle = (context: Context, teamId: string): Response | undefined =>
    authorizeTeam(context, options, { permission: AclPermission.ManageTeam, teamId });

  app.post(`${TEAM_ROUTE_PREFIX}/:teamId/archival`, (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeLifecycle(context, teamId);
    if (forbidden) return forbidden;

    // `actorUserId` **从会话解析，不从请求体读**：请求体里放一个 userId 就等于
    // 让调用方自称是谁。root 没有账号身份，于是这一层前置校验对它自然跳过。
    const actorUserId = resolveActor(context, options)?.userId;
    try {
      const team = teamRepository.archiveTeam({
        ...(actorUserId === undefined ? {} : { actorUserId }),
        teamId,
      });
      audit.emit(actorOf(context, options), { reason: "team_archived", teamId });
      return context.json({ team });
    } catch (error) {
      const rejection = lifecycleRejection(context, error);
      if (rejection) return rejection;
      throw error;
    }
  });

  app.post(`${TEAM_ROUTE_PREFIX}/:teamId/restoration`, (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeLifecycle(context, teamId);
    if (forbidden) return forbidden;

    try {
      const team = teamRepository.restoreTeam({ teamId });
      audit.emit(actorOf(context, options), { reason: "team_restored", teamId });
      return context.json({ team });
    } catch (error) {
      const rejection = lifecycleRejection(context, error);
      if (rejection) return rejection;
      throw error;
    }
  });

  /**
   * 解散团队。**只接受已归档的团队**：未归档回 409 并指向「先归档」——
   * 409 而不是 400，因为这是**当前状态不允许**，不是请求写错了。
   *
   * 两段式的价值全在这一条上：删除不可逆，而归档是唯一一个「团队已从所有人视野里
   * 消失、但还能反悔」的状态。少了它，一次误点就是永久数据丢失。
   */
  app.delete(`${TEAM_ROUTE_PREFIX}/:teamId`, (context) => {
    const teamId = context.req.param("teamId");
    const forbidden = authorizeLifecycle(context, teamId);
    if (forbidden) return forbidden;

    try {
      const deleted = teamRepository.deleteTeam({ teamId });
      audit.emit(actorOf(context, options), { reason: "team_deleted", teamId });
      return context.json({ deleted, ok: true });
    } catch (error) {
      // 未归档（`invalid`）与不存在（`not_found`）都由下面那张表回答：
      // 前者回 409 并把服务端那句「先归档」原样带出去，客户端不必自己猜该先做什么。
      const rejection = lifecycleRejection(context, error);
      if (rejection) return rejection;
      throw error;
    }
  });
}

/** 按 `name` 判而不是 `instanceof`：与 `teamRoutes.ts` 既有写法一致（同一份口径）。 */
function toTeamError(error: unknown): TeamError | undefined {
  return error instanceof Error && error.name === "TeamError" ? (error as TeamError) : undefined;
}

/**
 * 归档 / 恢复 / 删除的失败兜底。**三个端点共用一张表**，因为它们的失败面本来就小：
 * 只有「团队不存在」「actor 不是成员」（都回 404，两者的差别属于信息泄露——可用来枚举
 * teamId）与「当前状态不允许」（回 409，文案由仓库给出，它就是唯一知道原因的地方）。
 */
function lifecycleRejection(context: Context, error: unknown): Response | undefined {
  const teamError = toTeamError(error);
  if (!teamError) return undefined;
  if (teamError.kind === "not_found") return context.json({ error: "Not Found" }, 404);
  return context.json({ error: teamError.message }, 409);
}
