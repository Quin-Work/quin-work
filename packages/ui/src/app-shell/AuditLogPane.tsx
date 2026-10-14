import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";
import { useAuditLogService } from "@/hooks/useAuditLogService.js";
import { logger } from "@/logger.js";
import {
  AUDIT_CLASS_FILTER_OPTIONS,
  auditDetailPairs,
  auditEventRowKey,
  filterAuditEventsByClass,
  resolveAuditEmptyMessageId,
  type AuditClassFilter,
} from "@/app-shell/auditLogPresentation.js";
import type { AuditEvent } from "@luan/services";

/**
 * 审计日志查看器（PRD-Luan-Work.md FR-4.7；PRD 2237 行指定它由 Side Pane 承载）。
 *
 * 四条刻意的边界：
 *
 * 1. **不做高频轮询**。底层 `read()` 会把所有分段读进内存再排序（导出语义需要），
 *    所以这里是"打开读一次 + 手动刷新"，而不是画布那种 5 秒轮询。审计是**事后翻阅**的东西，
 *    不会有人在等它实时跳。
 * 2. **"不提供"与"还没有"分开说**。拿不到 channel 时说"这次连接不提供审计"，
 *    拿得到但是空列表时说"还没有审计事件"——把前者显示成后者，
 *    等于告诉用户"系统里什么都没发生过"，那是错的。
 * 3. **损坏的日志绝不静默**。存储层遇到不可解析的行会抛错（而不是跳过）——审计出现空洞最坏的结果
 *    是没人知道有空洞。这里把失败原样呈现为"读取失败"，并保留上一份列表（清空会被读成"日志没了"）。
 * 4. **只读**。没有任何删除/编辑入口，因为存储层就没有这些动词（见 `auditLog.ts` 第①条性质）。
 *
 * 类别筛选在**本地**做（一次查询取回上限条数再过滤），而不是每切一次类别就重查一遍磁盘：
 * 单次查询本来就有条数上限，反复读整份日志换来的只是更慢的同一个答案。
 */

export interface AuditLogPaneProps {
  /** 面板可见且是该 tab 时才读——不可见时读盘纯属浪费，还会让日志看起来"自己动过"。 */
  enabled: boolean;
}

type AuditLoadState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; events: readonly AuditEvent[] }
  | { status: "failed" };

export function AuditLogPane({ enabled }: AuditLogPaneProps) {
  const { intl } = useLuanIntl();
  const formatters = useLocaleFormatters();
  const service = useAuditLogService();
  const [state, setState] = useState<AuditLoadState>({ status: "idle" });
  const [classFilter, setClassFilter] = useState<AuditClassFilter>("all");
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    if (!service) return;
    setState((current) => (current.status === "ready" ? current : { status: "loading" }));
    try {
      const events = await service.query();
      if (!mountedRef.current) return;
      setState({ status: "ready", events });
    } catch (error) {
      if (!mountedRef.current) return;
      // 保留上一份列表：清空会被读成"日志没了"，而真实情况是"这次没读到"。
      setState((current) => (current.status === "ready" ? current : { status: "failed" }));
      logger.warn("[audit] 读取审计事件失败", error);
    }
  }, [service]);

  useEffect(() => {
    if (!enabled) return;
    void load();
  }, [enabled, load]);

  const visibleEvents = useMemo(
    () => (state.status === "ready" ? filterAuditEventsByClass(state.events, classFilter) : []),
    [classFilter, state],
  );
  const emptyMessageId = useMemo(
    () =>
      state.status === "ready"
        ? resolveAuditEmptyMessageId({
            totalEvents: state.events.length,
            visibleEvents: visibleEvents.length,
          })
        : null,
    [state, visibleEvents.length],
  );

  if (!service) {
    return (
      <div data-audit-pane="unsupported" className="p-3 text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "audit.unsupported" })}
      </div>
    );
  }

  return (
    <div data-audit-pane="root" className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b border-border px-2 py-1.5">
        <Select
          value={classFilter}
          onValueChange={(value) => setClassFilter(value as AuditClassFilter)}
        >
          <SelectTrigger
            aria-label={intl.formatMessage({ id: "audit.filter.class" })}
            className="min-w-0 flex-1 justify-between"
            data-audit-class-filter="true"
            size="sm"
            variant="outline"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start">
            <SelectItem value="all">{intl.formatMessage({ id: "audit.filter.all" })}</SelectItem>
            {AUDIT_CLASS_FILTER_OPTIONS.map((auditClass) => (
              <SelectItem key={auditClass} value={auditClass}>
                {intl.formatMessage({ id: `audit.class.${auditClass}` })}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="sm"
          data-audit-refresh="true"
          disabled={state.status === "loading"}
          onClick={() => void load()}
        >
          {intl.formatMessage({ id: "audit.refresh" })}
        </Button>
      </div>

      {state.status === "failed" ? (
        <div data-audit-error="true" className="p-3 text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "audit.readFailed" })}
        </div>
      ) : null}

      {emptyMessageId ? (
        <div data-audit-empty="true" className="p-3 text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: emptyMessageId })}
        </div>
      ) : null}

      <ul className="min-h-0 flex-1 overflow-auto" data-audit-list={visibleEvents.length}>
        {visibleEvents.map((event, index) => (
          <AuditRow
            key={auditEventRowKey(event, index)}
            event={event}
            formattedAt={formatters.preciseDateTime(new Date(event.at))}
            classLabel={intl.formatMessage({ id: `audit.class.${event.class}` })}
            outcomeLabel={intl.formatMessage({ id: `audit.outcome.${event.outcome}` })}
          />
        ))}
      </ul>
    </div>
  );
}

function AuditRow({
  event,
  formattedAt,
  classLabel,
  outcomeLabel,
}: {
  event: AuditEvent;
  formattedAt: string;
  classLabel: string;
  outcomeLabel: string;
}) {
  const details = auditDetailPairs(event);
  return (
    <li
      data-audit-row={event.class}
      className="border-b border-border/60 px-2 py-1.5 text-ui-sm last:border-b-0"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="min-w-0 truncate font-medium">{classLabel}</span>
        <span className="shrink-0 text-foreground-subtle">{formattedAt}</span>
      </div>
      <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-foreground-subtle">
        <span data-audit-outcome={event.outcome}>{outcomeLabel}</span>
        {event.actor ? <span>{event.actor}</span> : null}
        {event.target ? (
          <span className="min-w-0 truncate" title={event.target}>
            {event.target}
          </span>
        ) : null}
      </div>
      {details.length > 0 ? (
        <div className="mt-0.5 truncate text-foreground-subtlest" title={details.join(" ")}>
          {details.join(" · ")}
        </div>
      ) : null}
    </li>
  );
}
