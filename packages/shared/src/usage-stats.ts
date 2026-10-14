/* eslint-disable max-lines -- Usage、Entitlement 与 Reset 的跨进程协议需要共享同一组 Account Access 字段和运行时 schema，暂时集中维护。 */
import { z } from "zod";

// 额度类型拆在 usage-quota.ts，见该文件头部说明；这里 re-export 保持既有 import 路径不变。
export * from "./usage-quota.js";
import type { UsageMcpQuotaSnapshot, UsageQuotaSnapshot } from "./usage-quota.js";
import type { QuinAccountAccess, QuinProviderAccountAccess } from "./quin-protocol/index.js";

export const ESTIMATED_TOKEN_CHAR_DIVISOR = 3;

export type UsageStatsRange = "all" | "7d" | "30d";
export type CodingPlanUsageRange = "today" | "7d" | "30d" | "custom";
export type CodingPlanUsageGranularity = "hour" | "day";
export type CodingPlanUsageDetailMetric = "credits" | "usage";
export type CodingPlanUsageDetailSubject = "model" | "tool";

export interface UsageStatsRequest {
  range: UsageStatsRange;
  /** 使用统计数据源。App Usage 显式使用本地 session 聚合,Coding Plan 显式使用 monitor 接口。 */
  dataSource?: "local" | "monitor";
  /** 设置页可传入用户当前选中的 Z.AI / BigModel 来源，避免两边都配置时只隐式读取第一家。 */
  preferredProviderId?: string;
  /** Registry 静态访问类别，或调用边界已解析的动态账号访问上下文。 */
  accountAccess?: QuinProviderAccountAccess | QuinAccountAccess;
  /** 指定来源的场景必须命中 preferredProviderId,否则不允许回退到其它 provider 或本地聚合。 */
  requirePreferredProvider?: boolean;
  /** 是否允许 host 环境变量覆盖 provider key。默认允许,显式 provider 场景可关闭。 */
  allowEnvApiKey?: boolean;
  /**
   * 统计按调用端时区归桶。
   * UI 默认传入浏览器当前时区；缺省时 host 侧回退到系统时区。
   */
  timeZone?: string;
}

export interface CodingPlanUsageRequest {
  range: CodingPlanUsageRange;
  /** 自定义日期范围。仅 range=custom 时生效，按调用端自然日解释，最大 30 天。 */
  customStartDate?: string | null;
  customEndDate?: string | null;
  preferredProviderId: string;
  /** Registry 静态访问类别，或本次 Team 查询绑定的动态账号访问上下文。 */
  accountAccess: QuinProviderAccountAccess | QuinAccountAccess;
  timeZone?: string;
}

/** Highspeed 只读取普通 Pro/Max decode TPS，不触发完整 Coding Plan 用量聚合。 */
export interface CodingPlanRegularTpsRequest {
  preferredProviderId: string;
  /**
   * Registry 静态访问类别，或调用边界已解析的动态账号访问上下文。
   *
   * Bug 原因：此前该请求只带 organizationId/projectId，请求期鉴权靠 host 自行按 provider
   * 猜测账号。Provider 重构后 Coding Plan 授权统一由 accountAccess 解析（Team scope 也内含
   * 其中），缺失时 resolveAuthorization 必定返回 null，节省时间会静默不展示。
   */
  accountAccess: QuinProviderAccountAccess | QuinAccountAccess;
  timeZone?: string;
}

export interface UsageEntitlementRequest {
  /** 购买或领取完成后，使对应 Start Plan balance 短期缓存失效。 */
  invalidateBalanceCache?: boolean;
  /** 兼容旧调用方的提示；Coding Plan 权益必须查询订阅并返回摘要，不再允许仅用额度推断权益。 */
  includeSubscription?: boolean;
  /** 聊天输入区可传入当前选中的内置供应商,确保 BigModel/Z.AI 用量跟随模型选择。 */
  preferredProviderId?: string;
  /** 指定 Account Provider 的静态访问类别，或调用边界已解析的动态账号访问上下文。 */
  accountAccess?: QuinProviderAccountAccess | QuinAccountAccess;
  /** 当前模型已明确选中该内置供应商时，即使供应商列表里被隐藏也允许读取其 key。 */
  allowDisabledPreferredProvider?: boolean;
  /** 指定来源的场景必须命中 preferredProviderId,否则不允许回退到其它 provider。 */
  requirePreferredProvider?: boolean;
  /** 是否允许 host 环境变量覆盖 provider key。默认允许,显式 provider 场景可关闭。 */
  allowEnvApiKey?: boolean;
}

export interface UsageEntitlementSnapshot {
  generatedAt: number;
  /** 当前额度响应的服务端时间（毫秒）；与本地快照生成时间 generatedAt 分离。 */
  serverTime?: number;
  authenticated: boolean;
  unavailableReason?: "not_authenticated" | "not_configured" | "no_plan" | "unavailable";
  /** 无可用 Start Plan 时，保留明确过期原因用于展示。 */
  startPlanExpired?: boolean;
  /** 团队订阅明确失效的原因，仅与 no_plan 一起返回。 */
  teamPlanUnavailableReason?: "expired" | "unassigned";
  /** 当前 entitlement 查询对应的个人 / 团队上下文，用于设置页连接方式主判定。 */
  context?: UsageEntitlementContext | null;
  /** 当前用于查询 quota 的模型供应商信息。 */
  provider: UsageEntitlementProviderInfo | null;
  remaining: UsageEntitlementRemaining | null;
  subscription: UsageEntitlementSubscription | null;
  quota: UsageQuotaSnapshot | null;
  /**
   * Quin 官方 Server MCP 的调用额度（`/api/v1/mcp/usage`）。
   * 与 quota 同一份快照下发，是为了继承 entitlement 已有的缓存 / in-flight 合并 / TTL 策略；
   * 拉取失败、未开通 Coding Plan、或该额度不属于本次查询的连接时一律为 null（可选数据面）。
   */
  mcpQuota?: UsageMcpQuotaSnapshot | null;
}

export interface UsageEntitlementContext {
  scope: "personal" | "team";
  organizationId?: string | null;
  projectId?: string | null;
  displayName?: string | null;
  productId?: string | null;
}

export type PlanIdentityStatus = "coding_plan" | "start_plan" | "no_plan" | "unknown";

export interface PlanIdentitySnapshot {
  generatedAt: number;
  planStatus: PlanIdentityStatus;
  planProductId: string;
}

export interface UsageEntitlementRemaining {
  count: number;
  isShow: boolean;
  percentage?: number;
  nextResetTime?: number | null;
}

export interface UsageEntitlementProviderInfo {
  id: string;
  name: string;
}

export interface UsageEntitlementSubscription {
  identityType: "email" | "phoneNumber" | "unknown";
  identityMasked: string | null;
  details: UsageEntitlementSubscriptionDetail[];
}

export interface UsageEntitlementSubscriptionDetail {
  productId: string;
  productName: string;
  purchaseTime: string | null;
  beginTime: string | null;
  billingCycle?: string | null;
  renewTime?: string | null;
  expireTime: string | null;
  /** Start Plan balance 套餐下的权益生效时间；其他订阅类型可不提供。 */
  entitlements?: Array<{
    entitlementId: string;
    /** 服务端 entitlement show_name，用于待生效提示。 */
    showName?: string | null;
    effectiveTime: string | null;
  }>;
}

export interface UsageStatsSnapshot {
  range: UsageStatsRange;
  generatedAt: number;
  timeZone: string;
  estimatedTokenCharDivisor: number;
  summary: UsageStatsSummary;
  /** 按日期连续补齐后的日序列，空白日期会补 0，供趋势图直接使用。 */
  daily: UsageStatsDaySummary[];
  heatmap: UsageStatsHeatmap;
  models: UsageStatsModelUsage[];
  /**
   * 数据来源标识：用于 UI 识别供应商 monitor 接口或本地 session 聚合数据。
   * App Usage 显式读取本地 session 聚合；Coding Plan 显式读取当前 provider monitor。
   */
  source?: "bigmodel-monitor" | "local";
  /** 远端用量来源供应商，用于 UI 展示 BigModel / Z.AI 等来源。 */
  sourceProvider?: UsageEntitlementProviderInfo | null;
  /** 工具调用维度（仅 BigModel tool-usage 接口可用，本地聚合不填）。 */
  tools?: UsageStatsToolUsage[];
}

// ── App Usage（agent 数据库真实统计）────────────────────────────────
export const APP_USAGE_RANGES = ["all", "7d", "30d"] as const;
export type AppUsageRange = (typeof APP_USAGE_RANGES)[number];

export const appUsageFavoriteModelSchema = z.object({
  modelId: z.string().nullable(),
  totalTokens: z.number(),
  share: z.number(),
});

export const appUsageSummarySchema = z.object({
  totalTokens: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  reasoningTokens: z.number(),
  cacheCreationTokens: z.number(),
  cacheReadTokens: z.number(),
  cacheHitRate: z.number(),
  totalSessions: z.number(),
  totalTurns: z.number(),
  toolCallCount: z.number(),
  toolErrorRate: z.number(),
  modelErrorRate: z.number(),
  avgTimeToFirstTokenMs: z.number().nullable(),
  avgTurnDurationMs: z.number().nullable(),
  activeDays: z.number(),
  currentStreakDays: z.number(),
  longestSessionMs: z.number(),
  longestStreakDays: z.number(),
  peakDayTokens: z.number(),
  favoriteModel: appUsageFavoriteModelSchema.nullable(),
  /**
   * 已计算出的工具成本之和（FR-10.12）。`null` = **一次都没算出成本**，与 0（免费）不同。
   * 展示时必须连同 `toolCostUnknownCount` 一起给出，否则"部分未计算"会被读成"就花了这么多"。
   */
  toolCostAmount: z.number().nullable(),
  /**
   * 文本成本合计（FR-10.5）。`null` = 一次都没算出来，不是 0：
   * "没配价格"与"免费"对用户意义相反，界面要分开显示。
   */
  modelCostTotal: z.number().nullable().optional(),
  /** 有成本语义（记过 token）却没算出资的行数：界面要能说"其中 N 次未计价"。 */
  modelCostUnknownCount: z.number().optional(),
  /** 有成本语义、但没算出成本的调用次数（没配价 / 时长未知）。 */
  toolCostUnknownCount: z.number(),
});

export const appUsageHeatmapCellSchema = z.object({
  date: z.string(),
  level: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  totalTokens: z.number(),
  turnCount: z.number(),
  toolCallCount: z.number(),
});

export const appUsageHeatmapWeekSchema = z.object({
  weekIndex: z.number(),
  days: z.array(appUsageHeatmapCellSchema.nullable()),
});

export const appUsageHeatmapSchema = z.object({
  startDate: z.string().nullable(),
  endDate: z.string().nullable(),
  maxTokens: z.number(),
  weeks: z.array(appUsageHeatmapWeekSchema),
});

export const appUsageDailyModelItemSchema = z.object({
  modelId: z.string().nullable(),
  totalTokens: z.number(),
});

export const appUsageDailyModelUsageSchema = z.object({
  date: z.string(),
  models: z.array(appUsageDailyModelItemSchema),
  /**
   * 当天文本成本合计（FR-10.6 的日/月预算要用"今天的钱"，所以成本必须按日可见）。
   *
   * `null` = 当天一次都没算出来（不是 0）；**optional 兼容旧 host**——
   * 与 `models[].costTotal` 同一条纪律：字段缺失不该让整个快照解析失败。
   */
  costTotal: z.number().nullable().optional(),
  /** 当天"记过 token 但没算出价"的行数；旧 host 缺席时按 0 处理。 */
  costUnknownCount: z.number().optional(),
});

export const appUsageModelUsageSchema = z.object({
  modelId: z.string().nullable(),
  totalTokens: z.number(),
  inputTokens: z.number(),
  outputTokens: z.number(),
  requestCount: z.number(),
  share: z.number(),
  /**
   * 该模型的文本成本合计；`null` = 都没算出来。
   *
   * **optional 兼容旧 host**：这三个成本字段是本次新加的，旧版 agent 的 payload 里没有它们；
   * 必填会让整个用量快照解析失败——一个字段缺失不该让面板整块打不开。
   */
  costTotal: z.number().nullable().optional(),
  /** 该模型里记过 token 却没算出价的行数；旧 host 缺席时按 0 处理。 */
  costUnknownCount: z.number().optional(),
});

export const appUsageToolUsageSchema = z.object({
  toolName: z.string(),
  callCount: z.number(),
  errorCount: z.number(),
  errorRate: z.number(),
  avgDurationMs: z.number().nullable(),
});

/**
 * 媒体用量汇总（FR-10.12）：**一行一个 (capability, unit)**。
 *
 * 为什么不合成一个总数：文本按 token、图像按张、视频按秒、语音按分钟或千字符——
 * 跨单位相加得到的数字没有意义。界面要展示的是"3 张图 / 42 秒视频"这样的分列，
 * 而不是一个混合的和。
 */
export const appUsageMediaUsageSchema = z.object({
  capability: z.string(),
  unit: z.string(),
  quantity: z.number(),
  /** 该组已算出成本的金额之和；`null` = 该组一次都没算出成本。 */
  costAmount: z.number().nullable(),
  /** 该组里没算出成本的调用次数。 */
  costUnknownCount: z.number(),
  callCount: z.number(),
});

export const appUsageSnapshotSchema = z.object({
  range: z.enum(APP_USAGE_RANGES),
  generatedAt: z.number(),
  timeZone: z.string(),
  source: z.literal("agent-db"),
  summary: appUsageSummarySchema,
  heatmap: appUsageHeatmapSchema,
  dailyModelUsage: z.array(appUsageDailyModelUsageSchema),
  models: z.array(appUsageModelUsageSchema),
  tools: z.array(appUsageToolUsageSchema),
  /** 媒体用量与成本按 (能力, 单位) 分组；没有媒体调用时是空数组。 */
  media: z.array(appUsageMediaUsageSchema),
});

export type AppUsageSummary = z.infer<typeof appUsageSummarySchema>;
export type AppUsageHeatmapCell = z.infer<typeof appUsageHeatmapCellSchema>;
export type AppUsageHeatmapWeek = z.infer<typeof appUsageHeatmapWeekSchema>;
export type AppUsageHeatmap = z.infer<typeof appUsageHeatmapSchema>;
export type AppUsageDailyModelItem = z.infer<typeof appUsageDailyModelItemSchema>;
export type AppUsageDailyModelUsage = z.infer<typeof appUsageDailyModelUsageSchema>;
export type AppUsageModelUsage = z.infer<typeof appUsageModelUsageSchema>;
export type AppUsageToolUsage = z.infer<typeof appUsageToolUsageSchema>;
export type AppUsageMediaUsage = z.infer<typeof appUsageMediaUsageSchema>;
export type AppUsageFavoriteModel = z.infer<typeof appUsageFavoriteModelSchema>;
export type AppUsageSnapshot = z.infer<typeof appUsageSnapshotSchema>;

export interface AppUsageRequest {
  range: AppUsageRange;
  timeZone?: string;
}

/**
 * 历史成本重算的请求（PRD-Quin-Work.md FR-10.4）。
 *
 * `apply` 缺省 false：**缺省只出计划**。重算会改写历史金额（不可逆），
 * 因此"要不要写"必须由调用方显式说，而不是由缺省值替他决定。
 */
export interface AppUsageCostRecostRequest {
  apply?: boolean;
  /** 只重算这段时间之后开始的行（unix ms）。 */
  since?: number;
  /** 只重算这段时间之前开始的行（unix ms）。 */
  until?: number;
  /** 本次最多处理多少行；缺省由 CLI 侧取 10000。 */
  limit?: number;
}

/**
 * 重算结果：`updated` 是"待写/已写"的行数，其余三个计数说明**为什么没动**。
 *
 * `skippedNoPricing > 0` 的含义是"这些行在当前价格表里找不到价"——
 * 界面必须把它显式说出来，否则用户会把"重算没效果"当成 bug，
 * 而真正的原因是价格没填。
 */
export interface AppUsageCostRecostResult {
  applied: boolean;
  scanned: number;
  updated: number;
  unchanged: number;
  skippedNoPricing: number;
  skippedNoUsage: number;
}

export interface CodingPlanUsageSnapshot {
  range: CodingPlanUsageRange;
  rangeStartDate: string;
  rangeEndDate: string;
  generatedAt: number;
  sourceProvider: UsageEntitlementProviderInfo;
  quota: UsageQuotaSnapshot | null;
  activity: CodingPlanActivitySnapshot;
  detail: CodingPlanUsageDetailSnapshot;
  modelUsage: CodingPlanModelUsageSnapshot;
  toolUsage: CodingPlanToolUsageSnapshot;
  health: CodingPlanHealthSnapshot;
}

export interface CodingPlanActivitySnapshot {
  summary: CodingPlanActivitySummary;
  heatmap: AppUsageHeatmap;
}

export interface CodingPlanActivitySummary {
  totalTokens: number;
  peakDailyTokens: number;
  peakDailyTokensDate: string | null;
  totalUsageDurationMs: number;
  currentStreakDays: number;
  longestStreakDays: number;
  favoriteModelName: string | null;
}

export interface CodingPlanUsageDetailSnapshot {
  model: CodingPlanUsageDetailSummary;
  tool: CodingPlanUsageDetailSummary;
}

export interface CodingPlanUsageDetailSummary {
  cacheHitRate: number | null;
  cacheHitRateTrend: number | null;
  totalCredits: number;
  totalCreditsTrend: number | null;
  averageDailyCredits: number;
  averageDailyCreditsTrend: number | null;
}

export interface CodingPlanModelUsageSnapshot {
  xTime: string[];
  granularity: CodingPlanUsageGranularity;
  totalModelCallCount: number;
  totalTokensUsage: number;
  modelDataList: CodingPlanModelData[];
  modelSummaryList: CodingPlanModelSummary[];
}

export interface CodingPlanModelData {
  modelName: string;
  sortOrder: number;
  tokensUsage: number[];
  creditsUsage?: number[];
  cachedInputTokensUsage?: number[];
  uncachedInputTokensUsage?: number[];
  outputTokensUsage?: number[];
  cachedInputCreditsUsage?: number[];
  uncachedInputCreditsUsage?: number[];
  outputCreditsUsage?: number[];
  totalTokens: number;
  totalCredits?: number;
}

export interface CodingPlanModelSummary {
  modelName: string;
  totalTokens: number;
  totalCredits?: number;
  sortOrder: number;
}

export interface CodingPlanToolUsageSnapshot {
  xTime: string[];
  granularity: CodingPlanUsageGranularity;
  toolDataList: CodingPlanToolData[];
  toolSummaryList: CodingPlanToolSummary[];
}

export interface CodingPlanToolData {
  toolCode: string;
  toolName: string;
  sortOrder: number;
  usageCount: number[];
  creditsUsage?: number[];
  totalUsageCount: number;
  totalCredits?: number;
}

export interface CodingPlanToolSummary {
  toolCode: string;
  toolName: string;
  totalUsageCount: number;
  totalCredits?: number;
  sortOrder: number;
}

export interface CodingPlanHealthSnapshot {
  xTime: string[];
  proMaxDecodeSpeed: number[];
  liteDecodeSpeed: number[];
}

export interface UsageStatsToolUsage {
  /** 工具内部代号：search-prime / web-reader / zread / search-mcp 等。 */
  toolCode: string;
  /** 用于展示的人类可读名称。 */
  displayName: string;
  totalCalls: number;
  /** 与 daily 同长度的按天调用次数，便于绘制趋势。 */
  dailyCalls: number[];
}

export interface UsageStatsSummary {
  totalSessions: number;
  totalMessages: number;
  totalCharacters: number;
  totalEstimatedTokens: number;
  activeDays: number;
  mostActiveDay: UsageStatsDaySummary | null;
  favoriteModel: UsageStatsFavoriteModel | null;
  longestSessionMs: number;
  longestStreakDays: number;
  currentStreakDays: number;
  firstActivityDate: string | null;
  lastActivityDate: string | null;
  peakHour: UsageStatsPeakHour | null;
}

export interface UsageStatsPeakHour {
  hour: number;
  totalEstimatedTokens: number;
  messageCount: number;
}

export interface UsageStatsFavoriteModel {
  modelId: string | null;
  totalCharacters: number;
  totalEstimatedTokens: number;
  share: number;
}

export interface UsageStatsDaySummary {
  date: string;
  label: string;
  totalCharacters: number;
  totalEstimatedTokens: number;
  sessionCount: number;
  messageCount: number;
  activityScore: number;
}

export interface UsageStatsHeatmap {
  startDate: string | null;
  endDate: string | null;
  maxActivityScore: number;
  weeks: UsageStatsHeatmapWeek[];
  monthLabels: UsageStatsHeatmapMonthLabel[];
}

export interface UsageStatsHeatmapWeek {
  weekIndex: number;
  days: Array<UsageStatsHeatmapCell | null>;
}

export interface UsageStatsHeatmapMonthLabel {
  weekIndex: number;
  date: string;
}

export interface UsageStatsHeatmapCell {
  date: string;
  level: 0 | 1 | 2 | 3 | 4;
  totalCharacters: number;
  totalEstimatedTokens: number;
  sessionCount: number;
  messageCount: number;
  activityScore: number;
}

export interface UsageStatsModelUsage {
  modelId: string | null;
  totalCharacters: number;
  totalEstimatedTokens: number;
  inputCharacters: number;
  inputEstimatedTokens: number;
  outputCharacters: number;
  outputEstimatedTokens: number;
  sessionCount: number;
  messageCount: number;
  share: number;
}

/**
 * 成本明细导出的请求（PRD-Quin-Work.md FR-10.11）。
 *
 * 与 CLI 的 `quin usage export` 是同一个动作，区别只在**上限由谁定**：
 * 界面走协议，受单帧大小限制（见 `USAGE_EXPORT_UI_MAX_ROWS`），
 * 所以这里不暴露"导多少行"给调用方，服务端按协议上限裁定。
 */
export interface AppUsageCostExportRequest {
  format: "csv" | "json";
  /** 哪一份明细：缺省 `text`（模型账本）；`media` 是媒体用量（单位各不相同，单独一份）。 */
  kind?: "text" | "media";
  /** 只导出这段时间之后开始的行（unix ms）。 */
  since?: number;
  /** 只导出这段时间之前开始的行（unix ms）。 */
  until?: number;
}

/** 导出结果：内容有界，`truncated` 表示"可能还有更早的记录没导出"。 */
export interface AppUsageCostExportResult {
  content: string;
  format: "csv" | "json";
  kind: "text" | "media";
  rowCount: number;
  truncated: boolean;
}
