import { useCallback, useEffect, useRef, useState } from "react";
import type {
  AppUsageRange,
  AppUsageSnapshot,
  UsageStatsRange,
  UsageStatsSnapshot,
  QuinAccountAccess,
  QuinProviderAccountAccess,
} from "@quin/shared";
import { logger } from "@/logger.js";
import { useServices } from "@/hooks/useServices.js";
import { useStableAccountAccess } from "@/hooks/useStableAccountAccess.js";

interface UsageStatsState {
  snapshot: UsageStatsSnapshot | null;
  loading: boolean;
  error: string | null;
}

interface AppUsageStatsState {
  snapshot: AppUsageSnapshot | null;
  loading: boolean;
  error: string | null;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message || error.name || String(error);
  }
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) {
      return message;
    }
  }
  return String(error);
}

const INITIAL_STATE: UsageStatsState = {
  snapshot: null,
  loading: false,
  error: null,
};

/**
 * `usage_stats_unavailable` 是自托管实例的**确定性事实**（PRD FR-4.14 / D3：官方额度面已下线），
 * 不是可重试的失败——`getSnapshot` / `getCodingPlanUsageSnapshot` 抛这个码就是为了"别把空快照当查过"。
 * 把它继续当 error 渲染，界面会显示"稍后重试 / 检查网络和供应商配置"，把"本构建没有这条链路"
 * 说成用户侧故障；因此这里归成"没有数据"，交给各自面板既有的空态承接。
 */
function isUsageStatsUnavailableError(message: string): boolean {
  return message === "usage_stats_unavailable";
}

export function useUsageStats(
  range: UsageStatsRange,
  options: {
    dataSource?: "local" | "monitor";
    enabled?: boolean;
    preferredProviderId?: string;
    accountAccess?: QuinProviderAccountAccess | QuinAccountAccess;
    requirePreferredProvider?: boolean;
    allowEnvApiKey?: boolean;
  } = {},
) {
  const { usageStatsService } = useServices();
  const [state, setState] = useState<UsageStatsState>(INITIAL_STATE);
  const requestVersionRef = useRef(0);
  const dataSource = options.dataSource;
  const enabled = options.enabled ?? true;
  const preferredProviderId = options.preferredProviderId;
  const accountAccess = useStableAccountAccess(options.accountAccess);
  const requirePreferredProvider = options.requirePreferredProvider === true;
  const allowEnvApiKey = options.allowEnvApiKey;
  const requestScope = [
    dataSource ?? "",
    preferredProviderId ?? "",
    JSON.stringify(accountAccess ?? null),
    requirePreferredProvider ? "strict" : "relaxed",
    allowEnvApiKey === false ? "no-env" : "env",
  ].join("|");
  const lastRequestScopeRef = useRef(requestScope);

  const refresh = useCallback(async () => {
    if (!enabled) {
      return;
    }

    const requestVersion = requestVersionRef.current + 1;
    requestVersionRef.current = requestVersion;
    const keepPreviousSnapshot = lastRequestScopeRef.current === requestScope;
    lastRequestScopeRef.current = requestScope;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    setState((current) => ({
      // App Usage 与 Coding Plan 共用同一个 hook 实例。
      // 切 tab 后如果继续保留旧 snapshot，Coding Plan 请求期间或失败后会显示本地 App Usage 数据。
      snapshot: keepPreviousSnapshot ? current.snapshot : null,
      loading: true,
      error: null,
    }));

    try {
      const snapshot = await usageStatsService.getSnapshot({
        range,
        dataSource,
        preferredProviderId,
        accountAccess,
        requirePreferredProvider,
        allowEnvApiKey,
        timeZone,
      });
      if (requestVersionRef.current !== requestVersion) {
        return;
      }
      setState({
        snapshot,
        loading: false,
        error: null,
      });
    } catch (error) {
      if (requestVersionRef.current !== requestVersion) {
        return;
      }
      const message = getErrorMessage(error);
      // "本构建没有这条链路"是确定性事实，不是可恢复异常——按日志纪律用 debug，
      // 免得自托管部署每次打开用量页都刷一条 warn。
      logger[isUsageStatsUnavailableError(message) ? "debug" : "warn"](
        "[useUsageStats] 读取 usage 统计失败",
        {
          dataSource,
          range,
          preferredProviderId,
          timeZone,
          error: message,
        },
      );
      setState((current) => ({
        snapshot: lastRequestScopeRef.current === requestScope ? current.snapshot : null,
        loading: false,
        error: isUsageStatsUnavailableError(message) ? null : message,
      }));
    }
  }, [
    accountAccess,
    allowEnvApiKey,
    dataSource,
    enabled,
    preferredProviderId,
    range,
    requestScope,
    requirePreferredProvider,
    usageStatsService,
  ]);

  useEffect(() => {
    if (!enabled) {
      setState({
        // Coding Plan provider 被移除或禁用后，使用统计查询会被关闭。
        // 这里清空旧快照，避免设置页继续显示上一家账号的用量数据。
        snapshot: null,
        loading: false,
        error: null,
      });
      return;
    }

    void refresh();
  }, [enabled, refresh]);

  return {
    snapshot: state.snapshot,
    loading: state.loading,
    error: state.error,
    refresh,
  };
}

export interface AppUsageStatsOptions {
  /**
   * 成功快照在内存中保留的时长；默认 0 = 不缓存（设置页每次打开都取新数据）。
   * 状态栏等常驻组件可传 60_000，避免同一会话内反复拉全量统计。
   */
  cacheTtlMs?: number;
}

export interface AppUsageRefreshOptions {
  /**
   * 跳过缓存直接请求。跨午夜等「缓存键没变但数据语义已过期」的场景需要，
   * 否则刚缓存的昨日快照会被原样复用。
   */
  bypassCache?: boolean;
}

interface AppUsageCacheEntry {
  snapshot: AppUsageSnapshot;
  cachedAt: number;
}

/**
 * 按服务实例分桶的短期缓存：App Usage 是全局数据，但远端 workspace 的 service
 * 可能返回另一台 Host 的答案，因此不能跨 service 复用（WeakMap 不阻止回收）。
 */
const appUsageCacheByService = new WeakMap<object, Map<string, AppUsageCacheEntry>>();

function readCachedAppUsage(
  service: object,
  key: string,
  ttlMs: number,
): AppUsageSnapshot | null {
  if (ttlMs <= 0) return null;
  const entry = appUsageCacheByService.get(service)?.get(key);
  if (!entry) return null;
  return Date.now() - entry.cachedAt < ttlMs ? entry.snapshot : null;
}

function writeCachedAppUsage(service: object, key: string, snapshot: AppUsageSnapshot): void {
  const byKey = appUsageCacheByService.get(service) ?? new Map<string, AppUsageCacheEntry>();
  byKey.set(key, { snapshot, cachedAt: Date.now() });
  appUsageCacheByService.set(service, byKey);
}

export function useAppUsageStats(range: AppUsageRange, options: AppUsageStatsOptions = {}) {
  const { usageStatsService } = useServices();
  const cacheTtlMs = options.cacheTtlMs ?? 0;
  const [state, setState] = useState<AppUsageStatsState>({
    snapshot: null,
    loading: false,
    error: null,
  });
  const requestVersionRef = useRef(0);

  const refresh = useCallback(async (refreshOptions: AppUsageRefreshOptions = {}) => {
    const requestVersion = requestVersionRef.current + 1;
    requestVersionRef.current = requestVersion;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // 时区参与归桶，缓存键必须带上它：跨时区旅行后不能沿用旧日期序列。
    const cacheKey = `${range}|${timeZone}`;
    const cached = refreshOptions.bypassCache
      ? null
      : readCachedAppUsage(usageStatsService, cacheKey, cacheTtlMs);
    if (cached) {
      setState({ snapshot: cached, loading: false, error: null });
      return;
    }
    setState((current) => ({
      snapshot: current.snapshot,
      loading: true,
      error: null,
    }));
    try {
      const snapshot = await usageStatsService.getAppUsageSnapshot({
        range,
        timeZone,
      });
      if (requestVersionRef.current !== requestVersion) {
        return;
      }
      // 只有显式开启缓存（ttl > 0）才写入，避免默认设置页把「查一次」变成「留一份」。
      if (cacheTtlMs > 0) writeCachedAppUsage(usageStatsService, cacheKey, snapshot);
      setState({ snapshot, loading: false, error: null });
    } catch (error) {
      if (requestVersionRef.current !== requestVersion) {
        return;
      }
      const message = getErrorMessage(error);
      logger.warn("[useAppUsageStats] 读取本地使用统计失败", {
        range,
        timeZone,
        error: message,
      });
      setState((current) => ({
        snapshot: current.snapshot,
        loading: false,
        error: message,
      }));
    }
  }, [cacheTtlMs, range, usageStatsService]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return { ...state, refresh };
}
