import { useEffect, useMemo, useRef, useState } from "react";
import { USAGE_STATS_INVALIDATED_CHANNEL } from "@quin/shared";
import { useAppUsageStats } from "@/hooks/useUsageStats.js";
import { useOptionalServices } from "@/hooks/useServices.js";
import { sumTodayUsage } from "./computeToday.js";
import { formatTokens } from "./formatUsage.js";

/**
 * 状态栏「今日」格与设置面板共用同一条 App Usage 链路；60s 内复用内存快照，
 * 避免切换对话/重挂载时反复拉统计（设置页手动刷新仍取新数据）。
 */
const TODAY_USAGE_CACHE_TTL_MS = 60_000;

/**
 * 宿主会在 agent 用量库写入后广播失效通知（debounce 300ms + 限频 1.5s）。
 * 多窗口/多 Host 可能对同一次写入各发一条，界面按同一限频窗口合并，避免并发重取。
 */
const INVALIDATION_DEDUPE_MS = 1_500;

/** 协议未提供对应分项时的占位：缺失不补 0。 */
const UNKNOWN = "—";

export interface TodayUsage {
  /** 已格式化的 token 文案；无数据时为本地零值「0」。 */
  text: string;
  /** 今日输入 token 文案；数据源未提供时为 —。 */
  inputText: string;
  /** 今日输出 token 文案；数据源未提供时为 —。 */
  outputText: string;
  /** 今日请求数文案；数据源未提供时为 —。 */
  requestsText: string;
  /** 是否已拿到 App Usage 快照；false 表示仍是占位零值。 */
  ready: boolean;
  /** 最近一次请求失败：沿用上次值（无则 0），界面可据此标注「数据可能过期」。 */
  stale: boolean;
}

/**
 * 读取「今日」token 合计。
 *
 * 取 `7d` 而不是 `all`：agent 侧只扫最近 7 天三张表，且构建器一定补齐今天这一行，
 * 足以覆盖当天合计；全历史聚合会让请求随使用年限线性变慢。
 *
 * 刷新语义：
 * - `refreshKey`（调用方传最近一个已完成 turn 的 endedAt/startedAt）变化时重取，
 *   仍走 60s 缓存，避免每轮结束都打满请求；
 * - 宿主广播 `state:usage-stats-invalidated`（任意会话写库后 ≤2s）时绕过缓存重取，
 *   这是「今日」跟手的主路径；页面不可见时只记待办，恢复可见后补取一次，不做轮询；
 * - 常驻跨午夜：到本地下一个 00:00 主动重取（绕过缓存，确保拿到新一天的行），
 *   并重排下一次；卸载时清理定时器。
 *
 * 失败时 `useAppUsageStats` 会保留上一次成功快照，本钩子据此返回上次的值并标记 stale，
 * 不清零——把「这轮没查成」误显示成「今日 0」会误导用户。
 */
export function useTodayUsage(locale: string, refreshKey?: number): TodayUsage {
  const { snapshot, error, refresh } = useAppUsageStats("7d", {
    cacheTtlMs: TODAY_USAGE_CACHE_TTL_MS,
  });
  const services = useOptionalServices();
  const broadcastService = services?.broadcastService;
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
  // 快照引用可能命中缓存而保持不变，跨午夜/外部刷新时靠这个 tick 强制重算「今天」。
  const [nowTick, setNowTick] = useState(0);

  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  const lastInvalidationAtRef = useRef(0);
  const pendingInvalidationRef = useRef(false);

  // 宿主写入监听 → 广播 → 失效重取。旧宿主没有该广播时只是一个永不触发的订阅，不影响取数。
  useEffect(() => {
    if (!broadcastService) return;
    const subscription = broadcastService.onMessage((message) => {
      if (message.channel !== USAGE_STATS_INVALIDATED_CHANNEL) return;
      // 多窗口各发一条：同一限频窗口内只处理第一条。
      const now = Date.now();
      if (now - lastInvalidationAtRef.current < INVALIDATION_DEDUPE_MS) return;
      lastInvalidationAtRef.current = now;
      // 不可见时不做请求，等恢复可见再补；期间宿主可能连续写入，只保留最后一次。
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        pendingInvalidationRef.current = true;
        return;
      }
      setNowTick((tick) => tick + 1);
      void refreshRef.current({ bypassCache: true });
    });
    return () => subscription.dispose();
  }, [broadcastService]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible" || !pendingInvalidationRef.current) return;
      pendingInvalidationRef.current = false;
      lastInvalidationAtRef.current = Date.now();
      setNowTick((tick) => tick + 1);
      void refreshRef.current({ bypassCache: true });
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  const lastRefreshKeyRef = useRef(refreshKey);
  useEffect(() => {
    if (lastRefreshKeyRef.current === refreshKey) return;
    lastRefreshKeyRef.current = refreshKey;
    setNowTick((tick) => tick + 1);
    void refresh();
  }, [refresh, refreshKey]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const scheduleNextMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(
        () => {
          setNowTick((tick) => tick + 1);
          // 跨日必须取新数据：缓存里的快照还是昨天的日期序列。
          void refresh({ bypassCache: true });
          scheduleNextMidnight();
        },
        nextMidnight.getTime() - now.getTime(),
      );
    };
    scheduleNextMidnight();
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [refresh]);

  return useMemo(() => {
    const now = Date.now();
    if (!snapshot) {
      return {
        text: formatTokens(0, locale),
        inputText: UNKNOWN,
        outputText: UNKNOWN,
        requestsText: UNKNOWN,
        ready: false,
        stale: error !== null,
      };
    }
    const totals = sumTodayUsage(snapshot.dailyModelUsage, { timeZone, now });
    return {
      text: formatTokens(totals.totalTokens, locale),
      // 分项在协议里可能缺席：只有真拿到才格式化，否则保持 —。
      inputText:
        totals.inputTokens === undefined ? UNKNOWN : formatTokens(totals.inputTokens, locale),
      outputText:
        totals.outputTokens === undefined ? UNKNOWN : formatTokens(totals.outputTokens, locale),
      requestsText: totals.requestCount === undefined ? UNKNOWN : `${totals.requestCount}`,
      ready: true,
      stale: error !== null,
    };
    // nowTick 仅用于跨午夜/外部刷新时强制重算，快照引用可能因缓存而复用。
  }, [error, locale, nowTick, snapshot, timeZone]);
}
