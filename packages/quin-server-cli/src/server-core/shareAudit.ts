import { AuditEventClass, AuditOutcome, buildAuditEvent } from "@quin/services";
import { createServiceLogger, type AuditLog } from "@quin/services/node";
import type { Context } from "hono";

/**
 * 把自托管分享服务的事件接入审计日志（FR-4.8 的分享 → FR-4.7 的存储）。
 *
 * 这是审计日志的第二个真实生产者（第一个是 FR-4.6 的凭据事件，见 `authAudit.ts`）。
 * PRD 列的第八类正是「分享」，而它此前一直卡在 FR-4.8 没有服务端；现在两端都在，
 * 接法就是这一层小映射——存储与查询不动。
 *
 * **只记写侧与拒绝**，不记匿名读：读端点是给「拿到链接的人」用的，逐次记录会把审计文件
 * 变成访问流水（体积与隐私都不划算），而访问范围本身已经由 `access_mode` 与 TTL 决定。
 * 拒绝类事件反而是安全相关的（有人拿不一致的摘要来发布、或试图上传白名单外的类型）。
 */

const log = createServiceLogger("server-core:share-audit");

/**
 * 事件原因。写进 `detail.reason`，让「谁在什么时候发了什么」与「谁试过但被拒」都能聚合。
 * `created` 之外一律是拒绝：它们对应 shareRoutes 里返回 3204 / 3208 / 3209 / 3210 的那几条分支。
 */
export type CoreShareAuditReason =
  | "created"
  | "artifact_not_allowed"
  | "artifact_digest_mismatch"
  | "integrity_mismatch"
  | "upload_incomplete"
  | "limit_exceeded"
  /** 撤销成功（FR-4.8 的撤销端点）。 */
  | "revoked"
  /** 撤销被拒：调用者不是发布者、管理员或共享凭据。 */
  | "revoke_denied"
  /** 恢复已撤销的分享（Q7）。 */
  | "restored"
  | "restore_denied"
  /** 永久删除分享（Q7）。 */
  | "deleted"
  | "delete_denied";

export interface CoreShareEvent {
  at: number;
  /** 主体：共享凭据 = `shared-root`，账号会话 = userId，未认证 = `anonymous`。 */
  actor: string;
  accessMode?: string;
  artifactCount?: number;
  expiresAt?: number;
  preparationId: string;
  reason: CoreShareAuditReason;
  rowCount?: number;
  /** 成功发布后有分享码；失败时只有 preparation id。 */
  shareCode?: string;
}

export interface ShareAuditRecorder {
  /** 同步入队；实现内部异步落盘，不阻塞请求路径。 */
  record(event: CoreShareEvent): void;
  /** 等待所有已入队的写入完成。关闭流程必须调用，否则最后几条事件会丢。 */
  flush(): Promise<void>;
}

/**
 * 路由侧用的两个薄封装。放在这里而不是 `shareRoutes.ts`：路由文件有 `max-lines` 约束，
 * 而这两个函数的语义（「记一条成功」「记一条拒绝」）本来就属于审计模块。
 */
export function createShareAuditEmitters(options: {
  audit?: { record: (event: CoreShareEvent) => void } | undefined;
  actorFor?: ((context: Context) => string) | undefined;
}): {
  share: (context: Context, event: Omit<CoreShareEvent, "actor" | "at">) => void;
  rejection: (context: Context, preparationId: string, reason: CoreShareAuditReason) => void;
} {
  const share = (context: Context, event: Omit<CoreShareEvent, "actor" | "at">): void => {
    options.audit?.record({
      at: Date.now(),
      actor: options.actorFor?.(context) ?? "anonymous",
      ...event,
    });
  };
  return {
    share,
    // 拒绝路径走同一个出口，保证「拒了但没留痕」的分支不会悄悄长出来。
    rejection: (context, preparationId, reason) => share(context, { preparationId, reason }),
  };
}

export function createShareAuditRecorder(
  auditLog: AuditLog,
  onFailure: (error: unknown) => void = (error) =>
    log.error(undefined, "Failed to append share audit event", error),
): ShareAuditRecorder {
  const inFlight = new Set<Promise<void>>();

  return {
    record(event) {
      const record = buildAuditEvent({
        actor: event.actor,
        class: AuditEventClass.Share,
        detail: {
          // 只放标量。分享**内容**与制品字节一律不进审计：这份文件长期留存、供人翻阅。
          reason: event.reason,
          ...(event.accessMode === undefined ? {} : { access_mode: event.accessMode }),
          ...(event.artifactCount === undefined ? {} : { artifact_count: event.artifactCount }),
          ...(event.rowCount === undefined ? {} : { row_count: event.rowCount }),
          ...(event.expiresAt === undefined ? {} : { expires_at: event.expiresAt }),
          preparation_id: event.preparationId,
        },
        outcome: event.reason === "created" ? AuditOutcome.Succeeded : AuditOutcome.Denied,
        // target 用分享码（发布成功）或 preparation id（失败），两者都能在库里检索到对象。
        target: event.shareCode ?? event.preparationId,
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
