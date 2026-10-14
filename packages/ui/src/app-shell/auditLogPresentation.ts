import type { AuditEvent, AuditEventClass } from "@quin/services";

/**
 * 审计查看器的纯逻辑（PRD-Quin-Work.md FR-4.7 的展示面）。
 *
 * 抽出来的理由与画布那边一致：这几条判断最容易写错，而它们完全不需要 DOM 就能断言。
 * 尤其"空态说哪句话"——把"读不到"说成"没有事件"，等于告诉用户"系统里什么都没发生过"。
 */

/** 筛选下拉里的类别顺序：与 `AuditEventClass` 的声明顺序一致，避免两处各排一次。 */
export const AUDIT_CLASS_FILTER_OPTIONS: readonly AuditEventClass[] = [
  "credential",
  "destructive_tool",
  "login",
  "member_change",
  "permission_grant",
  "sandbox_denial",
  "share",
  "bot_approval",
  "bot_turn",
];

export type AuditClassFilter = AuditEventClass | "all";

/**
 * 按类别过滤。
 *
 * 之所以在本地过滤而不是每切一次类别就重查一遍磁盘：单次查询本来就有条数上限
 *（`AUDIT_QUERY_MAX_LIMIT`），反复把整份日志读进内存换来的只是更慢的同一个答案。
 */
export function filterAuditEventsByClass(
  events: readonly AuditEvent[],
  filter: AuditClassFilter,
): readonly AuditEvent[] {
  return filter === "all" ? events : events.filter((event) => event.class === filter);
}

/**
 * 空态文案的 message id；**没有可显示的行**时才该调用它。
 *
 * 两种"空"必须分开：一条事件都没有（`audit.empty`，说明这套系统还没发生过审计事件）
 * 与"这个类别下没有"（`audit.emptyForFilter`，说明筛选条件太窄）。
 * 合并成一句会让用户以为筛选坏了，或者以为系统什么都没记录。
 */
export function resolveAuditEmptyMessageId(params: {
  totalEvents: number;
  visibleEvents: number;
}): "audit.empty" | "audit.emptyForFilter" | null {
  if (params.visibleEvents > 0) return null;
  return params.totalEvents === 0 ? "audit.empty" : "audit.emptyForFilter";
}

/** 事件详情的展示对：只保留标量，且保持写入时的键顺序（存储层已收敛过，这里不再加工）。 */
export function auditDetailPairs(event: AuditEvent): readonly string[] {
  if (!event.detail) return [];
  return Object.entries(event.detail).map(([key, value]) => `${key}=${String(value)}`);
}

/**
 * 列表 key。
 *
 * 不能只用 `at`：同一毫秒内多条事件很常见（一次批量成员变更），
 * 复用 key 会让 React 把行错认成同一行、渲染出串行的内容。
 * 位置索引兜底，保证同一份清单内 key 唯一。
 */
export function auditEventRowKey(event: AuditEvent, index: number): string {
  return `${event.at}|${event.class}|${event.outcome}|${event.actor ?? ""}|${event.target ?? ""}|${index}`;
}
