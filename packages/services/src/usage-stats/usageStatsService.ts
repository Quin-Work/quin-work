import type {
  AppUsageCostExportRequest,
  AppUsageCostExportResult,
  AppUsageCostRecostRequest,
  AppUsageCostRecostResult,
  AppUsageRequest,
  AppUsageSnapshot,
  CodingPlanUsageSnapshot,
  CodingPlanResetOpportunityResult,
  CodingPlanResetStatusSnapshot,
  CodingPlanResetUseResult,
  UsageEntitlementSnapshot,
  UsageStatsSnapshot,
} from "@luan/shared";
import type { ILuanAgentService } from "../agent-runtime/luanAgent.js";
import type { IUsageStatsService } from "./usageStats.js";

interface UsageStatsServiceDependencies {
  /** App Usage 经 Luan Protocol 读取 agent 数据库真实统计。 */
  luanAgentService: Pick<
    ILuanAgentService,
    "exportAppUsageStats" | "getAppUsageStats" | "recostAppUsageStats"
  >;
}

/**
 * 官方额度面不可用时的稳定错误码（PRD FR-4.14 / D3）。
 *
 * 自托管实例彻底不再连官方服务，因此 `UsageStatsSnapshot` / `CodingPlanUsageSnapshot`
 * 这两条只由官方 monitor 生产的快照**没有**本地来源：类型里也没有"不可用"变体
 * （`UsageStatsSnapshot.source` 只有 `bigmodel-monitor` / `local`），
 * 返回一个空快照等于伪造"查过但没数据"，所以必须显式报错。
 */
const USAGE_STATS_UNAVAILABLE = "usage_stats_unavailable";

export function createUsageStatsService(
  dependencies: UsageStatsServiceDependencies,
): IUsageStatsService {
  return {
    async getAppUsageSnapshot(request: AppUsageRequest): Promise<AppUsageSnapshot> {
      // App Usage 现读取 agent 数据库真实统计（model_usage/turn_usage/tool_usage），
      // 经 Luan Protocol usage/stats 取回。不再读本地 session JSON 估算。
      return dependencies.luanAgentService.getAppUsageStats({
        range: request.range,
        timeZone: request.timeZone,
      });
    },
    async exportAppUsageCost(
      request: AppUsageCostExportRequest,
    ): Promise<AppUsageCostExportResult> {
      // 只读导出与重算同源（agent 账本），Host 侧不留副本、不做二次序列化。
      return dependencies.luanAgentService.exportAppUsageStats({
        format: request.format,
        ...(request.kind === undefined ? {} : { kind: request.kind }),
        ...(request.since === undefined ? {} : { since: request.since }),
        ...(request.until === undefined ? {} : { until: request.until }),
      });
    },
    async recostAppUsageCost(
      request: AppUsageCostRecostRequest,
    ): Promise<AppUsageCostRecostResult> {
      // 重算走同一份 agent 账本（事实源在 CLI 的 usage store），Host 侧不留副本、不做估算：
      // 一次重算的结果必须与 `luan usage recost` 完全一致。
      return dependencies.luanAgentService.recostAppUsageStats({
        ...(request.apply === undefined ? {} : { apply: request.apply }),
        ...(request.limit === undefined ? {} : { limit: request.limit }),
        ...(request.since === undefined ? {} : { since: request.since }),
        ...(request.until === undefined ? {} : { until: request.until }),
      });
    },
    async getCodingPlanUsageSnapshot(): Promise<CodingPlanUsageSnapshot> {
      // Coding Plan 用量只有官方 monitor 一条来源，本地账本不生产这个形状。
      throw new Error(USAGE_STATS_UNAVAILABLE);
    },
    async getCodingPlanResetStatus(): Promise<CodingPlanResetStatusSnapshot> {
      // "没有可用重置"是自然空值，不是错误：调用方据此保持空态即可，
      // 不要为了报错把轮询/状态展示打成故障。
      return {
        availableFiveHourResets: [],
        availableWeekResets: [],
        latestFiveHourResetHistory: null,
        latestWeekResetHistory: null,
        hasUnreadHistory: false,
      };
    },
    async requestCodingPlanResetOpportunity(): Promise<CodingPlanResetOpportunityResult> {
      // 不发放，也没有服务端给出的下次可试时间（nextTryAt 为 null 表示"无可奉告"）。
      return { granted: false, nextTryAt: null };
    },
    async useCodingPlanReset(): Promise<CodingPlanResetUseResult> {
      // `CodingPlanResetUseResult` 只有 `{ used: true }` 一种形状，没有"未获准"的自然结果，
      // 编一个 `{ used: true }` 会让界面显示"重置已生效"——这是伪造事实，只能报错。
      throw new Error(USAGE_STATS_UNAVAILABLE);
    },
    async markCodingPlanResetHistoryRead(): Promise<void> {
      // 没有官方历史游标可清，静默成功即可（no-op）。
    },
    async getSnapshot(): Promise<UsageStatsSnapshot> {
      // 该快照原仅服务 Coding Plan monitor 链路。返回空的 `source: "local"` 是错的：
      // 那会让人以为"本地统计查过，结果是零"，而本地统计有独立的 getAppUsageSnapshot。
      throw new Error(USAGE_STATS_UNAVAILABLE);
    },
    async getEntitlementSnapshot(): Promise<UsageEntitlementSnapshot> {
      // 自托管实例不提供官方额度面：不说"未登录/未配置/没套餐"（那是把自托管说成用户配置问题），
      // 而是如实给出 authenticated:false + unavailable 的**类型化**不可用快照，
      // 让消费方走各自的"无官方权益"空态，而不是把 null 当成查询失败去重试。
      return {
        generatedAt: Date.now(),
        authenticated: false,
        unavailableReason: "unavailable",
        provider: null,
        remaining: null,
        subscription: null,
        quota: null,
      };
    },
  };
}
