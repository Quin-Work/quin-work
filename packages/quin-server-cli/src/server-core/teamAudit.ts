import { AuditEventClass, AuditOutcome, buildAuditEvent } from "@quin/services";
import { createServiceLogger, type AuditLog } from "@quin/services/node";

/**
 * 把团队与成员变更接入审计日志（FR-4.3 / FR-4.4 的变更 → FR-4.7 的存储）。
 *
 * 这是审计的第三个生产者。补齐它之前的状态很尴尬：账号侧的新建/禁用已经在发 `member_change`
 * （见 `accountAuthService`），而**改动权限本身的团队侧一条都没有**——`teamRoutes.ts` 里
 * 0 处审计调用。于是「谁把谁加进了哪个团队、谁移交了所有权」这类最该留痕的动作反而没有记录。
 *
 * 与分享事件同口径：只记**变更成功**与**安全相关的拒绝**（越权邀请），不记读端点。
 */

const log = createServiceLogger("server-core:team-audit");

export type CoreTeamAuditReason =
  | "team_created"
  | "member_added"
  | "member_role_changed"
  | "member_removed"
  | "ownership_transferred"
  | "invite_created"
  | "invite_revoked"
  | "invite_redeemed"
  | "project_created"
  /**
   * 团队的存续状态变更（FR-5.1「删除与归档」）。
   *
   * `team_deleted` 尤其不能漏：删完之后团队行就没了，**这条审计是「这里曾经有个团队、
   * 是谁在什么时候解散的」唯一剩下的记录**。三个原因都不带聚合值（成员数、项目数）——
   * 审计只回答「谁对谁做了什么」，规模由删除响应与归档前的列表回答，不在审计里
   * 再养一份会漂移的计数。
   */
  | "team_archived"
  | "team_restored"
  | "team_deleted"
  /**
   * 越权拒绝：请求的角色**高于**自己，或调用者已不是该团队成员。
   *
   * 当前 ACL 矩阵（只有 owner/admin 持有 `manage_members`）下这条分支不可达——
   * 详见 `teamRoutes.ts` 里那段说明。保留它是因为矩阵变化时它会立刻变成真实路径，
   * 而那一刻的拒绝必须留痕。同级邀请**不算**越权（admin 可以邀请 admin）。
   */
  | "invite_above_own_role";

export interface CoreTeamEvent {
  at: number;
  /** 主体：共享凭据 = `shared-root`，账号会话 = userId。 */
  actor: string;
  reason: CoreTeamAuditReason;
  teamId: string;
  /** 被作用的账号（加成员、改角色、移除、移交、兑换）。 */
  targetUserId?: string;
  role?: string;
  inviteId?: string;
  label?: string;
  projectId?: string;
}

export interface TeamAuditRecorder {
  /** 同步入队；实现内部异步落盘，不阻塞请求路径。 */
  record(event: CoreTeamEvent): void;
  /** 等待所有已入队的写入完成。关闭流程必须调用，否则最后几条事件会丢。 */
  flush(): Promise<void>;
}

export function createTeamAuditRecorder(
  auditLog: AuditLog,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append team audit event", error),
): TeamAuditRecorder {
  const inFlight = new Set<Promise<void>>();

  return {
    record(event) {
      const record = buildAuditEvent({
        actor: event.actor,
        class: AuditEventClass.MemberChange,
        detail: {
          // 只放标量：审计文件长期留存、供人翻阅，团队名与账号名这类自由文本不进 detail。
          reason: event.reason,
          team_id: event.teamId,
          ...(event.targetUserId === undefined ? {} : { target_user_id: event.targetUserId }),
          ...(event.role === undefined ? {} : { role: event.role }),
          ...(event.inviteId === undefined ? {} : { invite_id: event.inviteId }),
          ...(event.label === undefined ? {} : { label: event.label }),
          ...(event.projectId === undefined ? {} : { project_id: event.projectId }),
        },
        outcome:
          event.reason === "invite_above_own_role" ? AuditOutcome.Denied : AuditOutcome.Succeeded,
        // target 是「被作用对象」：优先具体的人/项目/邀请，没有就退回团队本身。
        target: event.targetUserId ?? event.projectId ?? event.inviteId ?? event.teamId,
      });
      const pending = auditLog
        .append(record)
        .then(
          () => undefined,
          (error: unknown) => {
            onFailure(error);
          },
        )
        .finally(() => {
          inFlight.delete(pending);
        });
      inFlight.add(pending);
    },

    async flush() {
      while (inFlight.size > 0) {
        await Promise.allSettled(inFlight);
      }
    },
  };
}

/**
 * 路由侧的薄封装。
 *
 * 与分享不同，这里的主体由**路由自己**解析（`resolveActor` 已经算过一次，再解析一遍
 * 既多余又可能不一致），所以 `emit` 的第一个参数就是主体串。
 */
export function createTeamAuditEmitters(options: {
  audit?: { record: (event: CoreTeamEvent) => void } | undefined;
}): { emit: (actor: string, event: Omit<CoreTeamEvent, "actor" | "at">) => void } {
  return {
    emit: (actor, event) => {
      options.audit?.record({ at: Date.now(), actor, ...event });
    },
  };
}
