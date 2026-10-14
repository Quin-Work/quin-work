import type { Context } from "hono";
import { AclPermission, roleGrantsPermission, type TeamRole } from "@quin/services";
import type { AccountAuthService, TeamRepository } from "@quin/services/node";
import { auditActorForCaller } from "./authGate.js";
import { readSessionToken } from "./authRoutes.js";
import type { CoreTeamEvent } from "./teamAudit.js";

/**
 * 团队路由的**认证与授权**（FR-4.3 / FR-4.4 的请求路径入口）。
 *
 * 从 `teamRoutes.ts` 拆出来的原因有两层：
 *   ① `teamRoutes.ts` 已贴近 400 行上限（本仓库自己的 `max-lines`），而归档/删除还要往里加；
 *   ② 更要紧的是「判定只有一处」——归档、恢复、删除三个新端点必须与既有端点**用同一份**
 *      `authorizeTeam`。复制一份 `authorizeTeam` 的话，权限矩阵一变，两份里漏改的那份
 *      不会报错，只会开始放行。
 */

export const TEAM_ROUTE_PREFIX = "/api/teams";

export interface TeamRouteOptions {
  accountAuth: AccountAuthService;
  teamRepository: TeamRepository;
  /** 对外基址的来源（邀请链接要用）；缺省取请求的 origin。 */
  env?: NodeJS.ProcessEnv;
  /** 是否持有共享服务器凭据；命中即视为 root。 */
  isServerCredential?: (context: Context) => boolean;
  /** 审计生产者（FR-4.7）：团队与成员的每次变更都留痕。缺省时不记录。 */
  audit?: { record: (event: CoreTeamEvent) => void };
}

export interface Actor {
  /** 已认证账号的邮箱：邮箱绑定的邀请要靠它校验（root 没有账号邮箱）。 */
  email?: string;
  /** 破窗凭据：跳过一切团队级判定。 */
  isRoot: boolean;
  userId?: string;
}

/**
 * 解析请求主体。
 *
 * 未认证返回 `undefined`（由调用方回 401）；已认证但不是 root 时带上 userId 供角色判定。
 */
export function resolveActor(context: Context, options: TeamRouteOptions): Actor | undefined {
  if (options.isServerCredential?.(context)) return { isRoot: true };
  const token = readSessionToken(context);
  const resolved = token ? options.accountAuth.resolveSession(token) : undefined;
  return resolved
    ? {
        ...(resolved.user.email ? { email: resolved.user.email } : {}),
        isRoot: false,
        userId: resolved.user.userId,
      }
    : undefined;
}

/**
 * 判定「能否对某团队执行某权限」。返回 `undefined` 表示通过，否则返回响应。
 *
 * 401 与 403 必须分开：前者让客户端去登录，后者告诉它权限不足。
 */
export function authorizeTeam(
  context: Context,
  options: TeamRouteOptions,
  input: { permission: AclPermission; teamId: string },
): Response | undefined {
  const actor = resolveActor(context, options);
  if (!actor) return context.json({ error: "Unauthorized" }, 401);
  if (actor.isRoot) return undefined;
  if (!options.teamRepository.getTeam(input.teamId)) {
    // 对不存在与无权访问返回**同一个 404**：两者的差异本身就是信息泄露
    // （可用它枚举哪些团队 id 存在）。而 404 也比 403 更不容易被用来探测。
    return context.json({ error: "Not Found" }, 404);
  }

  const role = options.teamRepository.resolveTeamRole({
    teamId: input.teamId,
    userId: actor.userId as string,
  });
  if (!role || !roleGrantsPermission(role, input.permission)) {
    return context.json({ error: "Not Found" }, 404);
  }
  return undefined;
}

/** 主体串：root 与账号各成一类，与分享侧的取值口径完全一致（见 authGate）。 */
export function actorOf(context: Context, options: TeamRouteOptions): string {
  return auditActorForCaller(resolveActor(context, options) ?? { isRoot: false });
}

export function readStringField(body: unknown, field: string): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const value = (body as Record<string, unknown>)[field];
  return typeof value === "string" ? value : undefined;
}

export const isTeamRoleValue = (value: unknown): value is TeamRole =>
  value === "owner" || value === "admin" || value === "member" || value === "viewer";

/**
 * 团队仓库的业务错误 → HTTP 响应。**这张映射表只有一处**。
 *
 * 存在的理由是一次真实的踩坑：仓库层新加的判据（归档团队不能加人、成员上限已满、
 * 名字为空）如果没人接，Hono 会把它当成未捕获异常回 500——客户端看到的是
 * 「实例故障」，而事实是「当前状态不允许」。若每个端点各写一份 catch，
 * 新判据一定会漏掉其中一个，而漏掉的那个只会表现成 500。
 *
 * `conflict` 与 `invalid` 都用仓库给的文案：它比路由层重新措辞更准确，
 * 因为只有仓库知道「是上限满了，还是团队已归档」。`not_found` 例外——统一回
 * `Not Found`，不把「谁不存在」说细（与 `authorizeTeam` 的 404 同一口径）。
 */
export function mapTeamError(context: Context, error: unknown): Response | undefined {
  const teamError =
    error instanceof Error && error.name === "TeamError"
      ? (error as { kind?: unknown; message: string })
      : undefined;
  if (!teamError) return undefined;
  if (teamError.kind === "not_found") return context.json({ error: "Not Found" }, 404);
  if (teamError.kind === "conflict") return context.json({ error: teamError.message }, 409);
  if (teamError.kind === "invalid") return context.json({ error: teamError.message }, 400);
  return undefined;
}
