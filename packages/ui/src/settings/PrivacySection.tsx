import { useCallback, useEffect, useState } from "react";
import type { NetworkActivityEntry } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useNetworkActivityService } from "@/hooks/useNetworkActivityService.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";
import { logger } from "@/logger.js";
import { summarizeNetworkActivity } from "@/lib/networkActivityView.js";

/**
 * 设置页「隐私」分节（PRD-Quin-Work.md FR-3.9）。
 *
 * 它回答的是用户唯一真会问的那个问题：**这台机器刚才往哪儿发过东西、有没有被拦**。
 * 数据来自 Host 的进程内缓冲（只记主机名，不记路径/参数/内容），经服务面读过来；
 * 这里只做聚合与呈现，不缓存、不快照——缓存会让"刚被拦的那次"看起来没发生。
 *
 * 三种降级都要说清楚，不能让用户把"读不到"读成"没发过"：
 * service 缺席 = 当前连接不提供（远端 Host / Web）；读取抛错 = 读取失败；空数组才是"还没有记录"。
 */

type PrivacyLoadState =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "failed" }
  | { status: "ready"; entries: readonly NetworkActivityEntry[] };

export function PrivacySection() {
  const { intl } = useQuinIntl();
  const formatters = useLocaleFormatters();
  const service = useNetworkActivityService();
  const [state, setState] = useState<PrivacyLoadState>({ status: "loading" });

  const refresh = useCallback(async () => {
    if (!service) {
      setState({ status: "unavailable" });
      return;
    }
    try {
      setState({ entries: await service.snapshot(), status: "ready" });
    } catch (error) {
      logger.warn("[privacy] 读取 Host 出网记录失败", error);
      setState({ status: "failed" });
    }
  }, [service]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const clear = useCallback(async () => {
    if (!service) return;
    try {
      await service.clear();
      await refresh();
    } catch (error) {
      logger.warn("[privacy] 清空出网记录失败", error);
      setState({ status: "failed" });
    }
  }, [refresh, service]);

  const summary = summarizeNetworkActivity(state.status === "ready" ? state.entries : []);

  return (
    <Card data-privacy-section="true">
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "settings.privacy.title" })}</CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "settings.privacy.description" })}
          <br />
          {intl.formatMessage({ id: "settings.privacy.retention" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {state.status === "unavailable" ? (
          <p className="text-ui-base text-foreground-subtle">
            {intl.formatMessage({ id: "settings.privacy.unavailable" })}
          </p>
        ) : null}
        {state.status === "failed" ? (
          <p className="text-ui-base text-destructive">
            {intl.formatMessage({ id: "settings.privacy.failed" })}
          </p>
        ) : null}

        {state.status === "ready" ? (
          <>
            <p className="text-ui-base text-foreground-subtle" data-privacy-summary="true">
              {intl.formatMessage(
                { id: "settings.privacy.summary" },
                { blocked: summary.blockedCount, total: summary.total },
              )}
            </p>
            {summary.hosts.length === 0 ? (
              <p className="text-ui-base text-foreground-subtlest">
                {intl.formatMessage({ id: "settings.privacy.empty" })}
              </p>
            ) : (
              <div className="overflow-hidden rounded-lg border border-border">
                <table className="w-full border-collapse text-ui-base">
                  <thead className="bg-surface text-foreground-subtle">
                    <tr>
                      <th className="px-3 py-2 text-start font-medium">
                        {intl.formatMessage({ id: "settings.privacy.column.host" })}
                      </th>
                      <th className="px-3 py-2 text-end font-medium">
                        {intl.formatMessage({ id: "settings.privacy.column.count" })}
                      </th>
                      <th className="px-3 py-2 text-end font-medium">
                        {intl.formatMessage({ id: "settings.privacy.column.last" })}
                      </th>
                      <th className="px-3 py-2 text-start font-medium">
                        {intl.formatMessage({ id: "settings.privacy.column.reason" })}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.hosts.map((row) => (
                      <tr
                        key={row.host}
                        data-privacy-host={row.host}
                        data-privacy-blocked={row.blockedCount > 0}
                        className="border-t border-border"
                      >
                        <td className="px-3 py-2 font-mono text-ui-sm">{row.host}</td>
                        <td className="px-3 py-2 text-end tabular-nums">
                          {formatters.number(row.count)}
                          {row.blockedCount > 0 ? (
                            <span className="ms-2 text-destructive">
                              {intl.formatMessage(
                                { id: "settings.privacy.blockedCount" },
                                { count: row.blockedCount },
                              )}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-3 py-2 text-end text-foreground-subtle">
                          {formatters.time(row.lastAtMs)}
                        </td>
                        <td className="px-3 py-2 text-foreground-subtle">
                          {intl.formatMessage({ id: `settings.privacy.reason.${row.lastReason}` })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => void refresh()}>
                {intl.formatMessage({ id: "settings.privacy.refresh" })}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => void clear()}>
                {intl.formatMessage({ id: "settings.privacy.clear" })}
              </Button>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
