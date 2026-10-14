import { ServiceChannels } from "@luan/shared";
import { createServiceDescriptor } from "../descriptors.js";
import type { AuditEvent, AuditEventClass } from "./events.js";

/**
 * 审计日志的**查看面**（PRD-Luan-Work.md FR-4.7，P0；PRD 2237 行要求它是 Side Pane tab）。
 *
 * 三条刻意的边界：
 *
 * 1. **只读且只有一个动词**。审计日志本身没有 update / delete（见 `auditLog.ts` 的第①条性质），
 *    查看面更不该开写入口——写只有 Host 侧那一个 `appendAudit`，多一条写路径就等于多一个
 *    可能绕过"不可修改"的地方。
 * 2. **返回新→旧**。存储层 `read()` 是时间升序（导出用），而人翻日志永远从最近一次开始，
 *    所以翻转这件事放在这里做一次，而不是让每个调用方各自 `reverse()`。
 * 3. **结果条数有硬上限**。底层 `read()` 会把所有分段读进内存再排序（导出语义需要），
 *    所以查看面必须给调用方一个"最多多少条"的口径，否则一次查询可能把整份日志搬进渲染层。
 *    也正因如此，界面**不要拿它做高频轮询**：按打开 / 手动刷新读一次就够。
 */
export interface IAuditLogService {
  /** 按条件查询审计事件（新→旧）。没有匹配时返回空数组，不报错。 */
  query(params?: {
    actor?: string;
    classes?: readonly AuditEventClass[];
    /** 含边界；ISO 8601 字符串或 Date。 */
    since?: string | Date;
    /** 含边界。 */
    until?: string | Date;
    limit?: number;
  }): Promise<readonly AuditEvent[]>;
}

/** 单次查询的默认与硬上限（条数）。 */
export const AUDIT_QUERY_DEFAULT_LIMIT = 200;
export const AUDIT_QUERY_MAX_LIMIT = 1000;

export const IAuditLogService = createServiceDescriptor<IAuditLogService>(
  ServiceChannels.AuditLog,
);
