import type {
  AppUsageRequest,
  AppUsageSnapshot,
  CodingPlanRegularTpsRequest,
  CodingPlanResetOpportunityRequest,
  CodingPlanResetOpportunityResult,
  CodingPlanResetScopeRequest,
  CodingPlanResetStatusSnapshot,
  CodingPlanResetUseRequest,
  CodingPlanResetUseResult,
  UsageEntitlementRequest,
  UsageEntitlementSnapshot,
  UsageCredentialField,
  UsageStatsRequest,
  UsageStatsSnapshot,
} from "@quin/shared";
import { ServiceChannels } from "@quin/shared";
import type { V4UsageSessionDetailResult } from "@quin/shared/quin-protocol-v4";
import { createServiceDescriptor } from "../descriptors.js";
import type { UsageBalanceSnapshot } from "./providers/types.js";

/**
 * 会话用量明细的查询入参（状态栏「会话」格）。
 *
 * `sessionId` 是唯一必需字段；`workspace*` 可选，用于把查询发到该会话所属 client
 * （远端 workspace 的库彼此独立）。缺省时由 Host 在已连接 client 中按会话归属查找。
 */
export interface SessionUsageDetailRequest {
  sessionId: string;
  workspacePath?: string;
  workspaceIdentity?: string;
  remoteSessionId?: string;
}

export interface IUsageStatsService {
  getAppUsageSnapshot(request: AppUsageRequest): Promise<AppUsageSnapshot>;
  /**
   * 单会话用量明细（方案 B，只读）。
   *
   * 会话不存在、或旧 CLI 不认识该方法时返回 `null`，界面据此降级为 `—`。
   */
  getSessionUsageDetail(request: SessionUsageDetailRequest): Promise<V4UsageSessionDetailResult>;
  getCodingPlanRegularTps?(request: CodingPlanRegularTpsRequest): Promise<number | undefined>;
  getCodingPlanResetStatus(
    request: CodingPlanResetScopeRequest,
  ): Promise<CodingPlanResetStatusSnapshot>;
  requestCodingPlanResetOpportunity(
    request: CodingPlanResetOpportunityRequest,
  ): Promise<CodingPlanResetOpportunityResult>;
  useCodingPlanReset(request: CodingPlanResetUseRequest): Promise<CodingPlanResetUseResult>;
  markCodingPlanResetHistoryRead(request: CodingPlanResetScopeRequest): Promise<void>;
  getSnapshot(request: UsageStatsRequest): Promise<UsageStatsSnapshot>;
  getEntitlementSnapshot(request?: UsageEntitlementRequest): Promise<UsageEntitlementSnapshot>;
  /**
   * 保存额度查询凭据；空值等价于删除。凭据经 ICredentialService 加密落盘。
   * `templateId` 用于自定义 provider 命中内置模板（如 providerId 任意但模板是 openrouter）。
   */
  saveUsageQueryCredential(input: {
    providerId: string;
    templateId?: string;
    field: UsageCredentialField;
    value: string;
  }): Promise<void>;
  /** 该 provider 是否已配置全部额度查询凭据。只返回布尔，绝不回传凭据值。 */
  hasUsageQueryCredential(input: { providerId: string; templateId?: string }): Promise<boolean>;
  /** 删除该 provider 的全部额度查询凭据。 */
  clearUsageQueryCredentials(input: { providerId: string; templateId?: string }): Promise<void>;
  /**
   * 查询该 provider 的剩余额度快照；未命中额度适配器时返回 null。
   *
   * renderer 只传 `providerId`：凭据由服务端从 provider 配置 / 凭据库读取，绝不经过 RPC 边界。
   * 远端 workspace 未装配额度链路时抛 `usage_stats_unavailable`——调用方不能靠「方法是否存在」
   * 判断能力（RPC 代理对任意通道方法名都返回函数），只能靠调用结果 / 错误码区分。
   */
  getUsageBalance(input: {
    providerId: string;
    /** 自定义 provider 靠 templateId 命中内置适配器；缺省由服务端从 effectiveConfig 读取。 */
    templateId?: string;
  }): Promise<UsageBalanceSnapshot | null>;
}

export const IUsageStatsService = createServiceDescriptor<IUsageStatsService>(
  ServiceChannels.UsageStats,
);
