import type { AuditLog } from "./auditLog.js";
import {
  AUDIT_QUERY_DEFAULT_LIMIT,
  AUDIT_QUERY_MAX_LIMIT,
  type IAuditLogService,
} from "./auditLogService.js";

/**
 * 审计查看面的 Host 侧实现（FR-4.7）。
 *
 * 它是对**同一个** `AuditLog` 实例的只读包装——不另开目录、不缓存快照。
 * 快照会带来"刚发生的事看不到"，而"看不到刚发生的事"在审计场景里等同于"这件事没发生过"。
 *
 * 条数上限在这里夹取（而不是交给存储层）：`read()` 的语义是"导出用的全量升序"，
 * 给它加 limit 会改变导出的契约；查看面自己截断，职责就不混。
 */
export function createAuditLogService(options: { log: AuditLog }): IAuditLogService {
  const { log } = options;

  return {
    async query({ actor, classes, limit, since, until } = {}) {
      const requested = limit ?? AUDIT_QUERY_DEFAULT_LIMIT;
      const effectiveLimit = Number.isFinite(requested)
        ? Math.max(1, Math.min(Math.floor(requested), AUDIT_QUERY_MAX_LIMIT))
        : AUDIT_QUERY_DEFAULT_LIMIT;

      const events = await log.read({
        ...(actor === undefined ? {} : { actor }),
        ...(classes === undefined ? {} : { classes }),
        ...(since === undefined ? {} : { since }),
        ...(until === undefined ? {} : { until }),
      });

      // 存储层给的是时间升序；取最后 N 条（最近）再翻转，避免先把整份日志排一遍倒序。
      return events.slice(-effectiveLimit).reverse();
    },
  };
}
