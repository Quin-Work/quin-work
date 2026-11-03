import { useEffect, useRef, useState } from "react";
import { logger } from "@/logger.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import type { SessionUsageDetail } from "./resolveUsageStatusModel.js";

/**
 * 状态栏「会话」格的明细取数：单会话请求数 / 起止时间 / 按模型聚合 / 最近一轮精确速度。
 *
 * 刷新语义与 `useTodayUsage` 对齐：
 * - 挂载取一次；`sessionId` 变化换会话重取；`refreshKey`（本会话最近一轮起止）变化时
 *   绕过缓存重取，保证一轮结束后明细能跟上；
 * - 成功结果按 `(service, sessionId)` 在内存里缓存 60s，切会话 / 重挂载时不重复打查询；
 * - 旧 CLI 不认识该方法时服务层返回 `null`，这里同样返回 `null`（界面保持 `—`）；
 * - 其它失败保留上次成功值，不清空——把「这轮没查成」误显示成「没有数据」会误导用户。
 */

/** 成功结果的内存缓存时长：轮次结束时 refreshKey 会主动重取，缓存只用于去重。 */
const SESSION_USAGE_CACHE_TTL_MS = 60_000;

interface SessionUsageCacheEntry {
  detail: SessionUsageDetail;
  cachedAt: number;
}

/**
 * 按服务实例分桶：远端 workspace 的 service 可能返回另一台 Host 的答案，
 * 不能跨 service 复用同一份会话明细（与 useUsageStats 的 App Usage 缓存同款约束）。
 */
const cacheByService = new WeakMap<object, Map<string, SessionUsageCacheEntry>>();

function readCachedSessionUsage(
  service: object,
  sessionId: string,
  ttlMs: number,
): SessionUsageDetail | undefined {
  const entry = cacheByService.get(service)?.get(sessionId);
  if (!entry) return undefined;
  return Date.now() - entry.cachedAt < ttlMs ? entry.detail : undefined;
}

function writeCachedSessionUsage(
  service: object,
  sessionId: string,
  detail: SessionUsageDetail,
): void {
  const bySession = cacheByService.get(service) ?? new Map<string, SessionUsageCacheEntry>();
  bySession.set(sessionId, { detail, cachedAt: Date.now() });
  cacheByService.set(service, bySession);
}

export interface UseSessionUsageDetailInput {
  /** 当前会话 id；草稿态为 null，此时不查询。 */
  sessionId: string | null;
  /** 刷新信号（最近一轮 endedAt/startedAt）：变化时绕过缓存重取。 */
  refreshKey?: number;
}

export function useSessionUsageDetail(input: UseSessionUsageDetailInput): SessionUsageDetail | null {
  const { sessionId, refreshKey } = input;
  const services = useOptionalServices();
  const service = services?.usageStatsService ?? null;
  const [state, setState] = useState<{
    sessionId: string | null;
    detail: SessionUsageDetail | null;
  }>({ sessionId: null, detail: null });
  const requestVersionRef = useRef(0);
  /** 上一次的刷新信号：只有它变化才视为「需要重取」，首次挂载允许命中缓存。 */
  const lastRefreshKeyRef = useRef<number | undefined>(refreshKey);
  /** 上一次的会话 id：切换会话时先清掉旧值，避免闪出另一个会话的数字。 */
  const lastSessionIdRef = useRef<string | null>(null);

  useEffect(() => {
    const refreshChanged = lastRefreshKeyRef.current !== refreshKey;
    lastRefreshKeyRef.current = refreshKey;

    if (!service || !sessionId) {
      requestVersionRef.current += 1;
      lastSessionIdRef.current = null;
      setState({ sessionId: null, detail: null });
      return;
    }

    const sessionChanged = lastSessionIdRef.current !== sessionId;
    lastSessionIdRef.current = sessionId;
    if (sessionChanged) {
      setState({ sessionId, detail: null });
    }

    const requestVersion = requestVersionRef.current + 1;
    requestVersionRef.current = requestVersion;

    // refreshKey 变化 = 本轮刚结束，必须拿新数据；其它情况先看 60s 缓存。
    const cached = refreshChanged
      ? undefined
      : readCachedSessionUsage(service, sessionId, SESSION_USAGE_CACHE_TTL_MS);
    if (cached !== undefined) {
      setState({ sessionId, detail: cached });
      return;
    }

    const fetchDetail = service.getSessionUsageDetail;
    // 旧宿主可能未装配该入口（RPC 代理对任意方法名都返回函数，只能靠调用结果区分）。
    if (typeof fetchDetail !== "function") {
      setState({ sessionId, detail: null });
      return;
    }

    void fetchDetail.call(service, { sessionId }).then(
      (detail) => {
        if (requestVersionRef.current !== requestVersion) return;
        // 旧 CLI / 会话不存在：整体视为未知，不拿旧值冒充。
        if (detail === null) {
          setState({ sessionId, detail: null });
          return;
        }
        writeCachedSessionUsage(service, sessionId, detail);
        setState({ sessionId, detail });
      },
      (error: unknown) => {
        if (requestVersionRef.current !== requestVersion) return;
        // 失败保留上次值：同一会话的旧明细仍比「—」更有解释力。
        logger.warn("[useSessionUsageDetail] 读取会话用量明细失败", {
          sessionId,
          error: error instanceof Error ? error.message : String(error),
        });
      },
    );

    return () => {
      // 依赖变化 / 卸载后丢弃迟到的响应。
      requestVersionRef.current += 1;
    };
  }, [refreshKey, service, sessionId]);

  // 切换会话的同一帧里 state 还可能是上一个会话的值：按 sessionId 校验后才交给 UI。
  return state.sessionId === sessionId ? state.detail : null;
}
