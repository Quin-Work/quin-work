import type {
  AppUsageRequest,
  AppUsageSnapshot,
  CodingPlanResetOpportunityResult,
  CodingPlanResetStatusSnapshot,
  CodingPlanResetUseResult,
  UsageCredentialField,
  UsageEntitlementSnapshot,
  UsageStatsSnapshot,
} from "@quin/shared";
import type { V4UsageSessionDetailResult } from "@quin/shared/quin-protocol-v4";
import type { IQuinAgentService } from "../agent-runtime/quinAgent.js";
import type { ICredentialService } from "../credential/credential.js";
import type {
  IProviderSettingsService,
  ProviderSettingsView,
} from "../model-provider/providerFacadeServices.js";
import type { IUsageStatsService, SessionUsageDetailRequest } from "./usageStats.js";
import type {
  UsageAuthScheme,
  UsageBalanceAdapter,
  UsageBalanceSnapshot,
  UsageCredentialMode,
  UsageQueryCredential,
} from "./providers/types.js";
import { BUILTIN_ADAPTERS } from "./providers/builtins.js";
import { createUsageBalanceRunner, type UsageBalanceRunner } from "./providers/queryRunner.js";
import { resolveUsageBalanceAdapter } from "./providers/registry.js";
import {
  createUsageQueryCredentialStore,
  resolveUsageQueryCredentialTarget,
  type UsageQueryCredentialStore,
} from "./usageQueryCredentialStore.js";

/** provider 视图里的 effectiveConfig（只读投影）。 */
type EffectiveProviderConfig = ProviderSettingsView["providers"][number]["effectiveConfig"];

interface UsageStatsServiceDependencies {
  /**
   * App Usage 经 Quin Protocol 读取 agent 数据库真实统计。
   *
   * `getSessionUsageDetail` 是方案 B 新增的只读入口；保持可选，避免既有调用方
   * （只装配 App Usage 的测试/嵌入场景）被迫实现新方法。
   */
  quinAgentService: Pick<IQuinAgentService, "getAppUsageStats"> &
    Partial<Pick<IQuinAgentService, "getSessionUsageDetail">>;
  /** 额度查询凭据的加密读写（AES-256-GCM，落 credentials.json）。 */
  credentialService: Pick<ICredentialService, "load" | "save" | "delete">;
  /**
   * 可选注入的额度查询凭据存储。缺省按 `credentialService` 构造（本地路径行为不变）；
   * 远端 workspace 可注入一个「禁用」实现，只屏蔽凭据读写，不影响 App Usage / 账单快照。
   */
  usageQueryCredentialStore?: UsageQueryCredentialStore;
  /**
   * 读取 provider effectiveConfig 的既有服务（`IProviderSettingsService`）。
   *
   * 缺省表示当前 Environment 没装配额度查询链路（远端 workspace）：`getUsageBalance`
   * 会抛 `usage_stats_unavailable`，而不是假装“没有适配器”返回 null。
   */
  providerSettings?: Pick<IProviderSettingsService, "getView">;
  /** 查询运行器（TTL / 退避 / 合流）；测试可注入 fake，默认真发布 HTTP。 */
  usageBalanceRunner?: UsageBalanceRunner;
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

/** 仅看开关位的配置投影（ProviderSettingsView 的 usageQuery 已满足该结构）。 */
interface UsageQueryToggleConfig {
  enabled?: boolean;
}

/**
 * 是否应查询额度余额（纯函数，便于单测）。
 *
 * 策略：
 * - 显式 `enabled: false` → 关闭；
 * - 显式 `enabled: true` → 查询；
 * - 未配置开关时按适配器凭据模式给默认值：`reuse-api-key` / `account-oauth`
 *   直接复用已配凭据，零配置即可查询；`dedicated` 需要用户先填专用凭据，默认关闭。
 */
export function shouldQueryUsageBalance(input: {
  usageQuery?: UsageQueryToggleConfig | null;
  credential: UsageCredentialMode;
}): boolean {
  const enabled = input.usageQuery?.enabled;
  if (enabled !== undefined) return enabled;
  return input.credential === "reuse-api-key" || input.credential === "account-oauth";
}

/**
 * 推导账号 OAuth 令牌所属的家族（纯函数，便于单测）。
 *
 * `account:*` 账号套餐直接从 providerId 前缀判定；但 `bigmodelZai` 适配器也会按
 * hostname 命中普通个人 provider（`zai-api` / `bigmodel-api`），它们的 access 可能是
 * `zhipu-account`（带 accountType）也可能是 api-key，因此再按 templateId 前缀与
 * accountType 兜底，避免这类 provider 永远 `auth_failed`。
 */
export function resolveOAuthFamily(input: {
  providerId: string;
  templateId?: string;
  accountType?: string;
}): "zai" | "bigmodel" | null {
  const id = input.providerId.toLowerCase();
  if (id.startsWith("account:zai-")) return "zai";
  if (id.startsWith("account:bigmodel-")) return "bigmodel";
  const template = (input.templateId ?? id).toLowerCase();
  if (template.startsWith("zai-")) return "zai";
  if (template.startsWith("bigmodel-")) return "bigmodel";
  const accountType = input.accountType?.toLowerCase();
  if (accountType === "zai") return "zai";
  if (accountType === "bigmodel") return "bigmodel";
  return null;
}

export function createUsageStatsService(
  dependencies: UsageStatsServiceDependencies,
): IUsageStatsService {
  const usageQueryCredentialStore =
    dependencies.usageQueryCredentialStore ??
    createUsageQueryCredentialStore(dependencies.credentialService);
  const usageBalanceRunner = dependencies.usageBalanceRunner ?? createUsageBalanceRunner();

  return {
    async getAppUsageSnapshot(request: AppUsageRequest): Promise<AppUsageSnapshot> {
      // App Usage 现读取 agent 数据库真实统计（model_usage/turn_usage/tool_usage），
      // 经 Quin Protocol usage/stats 取回。不再读本地 session JSON 估算。
      return dependencies.quinAgentService.getAppUsageStats({
        range: request.range,
        timeZone: request.timeZone,
      });
    },
    async getSessionUsageDetail(
      request: SessionUsageDetailRequest,
    ): Promise<V4UsageSessionDetailResult> {
      const agent = dependencies.quinAgentService;
      // 旧宿主未装配该入口：与旧 CLI「未知方法」同义，按未知降级，不抛错。
      if (!agent.getSessionUsageDetail) return null;
      const { sessionId, workspacePath, workspaceIdentity, remoteSessionId } = request;
      try {
        return await agent.getSessionUsageDetail({
          sessionId,
          ...(workspacePath ? { workspacePath } : {}),
          ...(workspaceIdentity ? { workspaceIdentity } : {}),
          ...(remoteSessionId ? { remoteSessionId } : {}),
        });
      } catch (error) {
        // 旧 CLI 对新方法回 JSON-RPC -32601；其它错误继续上抛，区分故障与未知。
        if (isProtocolMethodNotFoundError(error)) return null;
        throw error;
      }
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
    async saveUsageQueryCredential({ providerId, templateId, field, value }): Promise<void> {
      // 三个 RPC 都用同一套解析结果：自定义 provider 靠 templateId 命中内置模板。
      const target = resolveUsageQueryCredentialTarget({ providerId, templateId });
      await usageQueryCredentialStore.save(target, field, value);
    },
    async hasUsageQueryCredential({ providerId, templateId }): Promise<boolean> {
      // 只回传布尔：renderer 不回显凭据，绝不把值带过 RPC 边界。
      const target = resolveUsageQueryCredentialTarget({ providerId, templateId });
      return usageQueryCredentialStore.has(target);
    },
    async clearUsageQueryCredentials({ providerId, templateId }): Promise<void> {
      const target = resolveUsageQueryCredentialTarget({ providerId, templateId });
      await usageQueryCredentialStore.clear(target);
    },
    async getUsageBalance(input: {
      providerId: string;
      templateId?: string;
    }): Promise<UsageBalanceSnapshot | null> {
      // 没有 provider 配置读取器 = 当前 Environment 未装配额度链路（远端 workspace）。
      // 抛稳定错误码，调用方按「能力不可用」隐藏，而不是把 null 当成“无适配器”。
      if (!dependencies.providerSettings) {
        throw new Error(USAGE_STATS_UNAVAILABLE);
      }

      const settings = await dependencies.providerSettings.getView();
      const provider = settings.providers.find((item) => item.providerId === input.providerId);
      // account:* 账号套餐不在设置视图里，provider 也可能已删除：两者都只靠
      // providerId / templateId / baseUrl 解析适配器，不因缺少配置项而提前放弃。
      const config = provider?.effectiveConfig;

      const baseUrl = config?.api?.baseUrl ?? undefined;
      const templateId = input.templateId ?? provider?.templateId ?? undefined;
      const adapter = resolveUsageBalanceAdapter(
        { providerId: input.providerId, templateId, baseUrl },
        BUILTIN_ADAPTERS,
      );
      // 命中不了内置适配器（如 Anthropic / OpenAI）→ 不展示额度格。
      if (!adapter) return null;

      // adapterId 仅作配置自检，识别以 matches 为准：配置里记录的适配器与当前命中的
      // 不一致说明配置已过期（模板/端点改过），按未配置处理，不拿旧配置去查新厂商。
      if (config?.usageQuery?.adapterId && config.usageQuery.adapterId !== adapter.id) {
        return null;
      }

      // 显式关闭优先；未配置时按凭据模式默认开启（复用 key / 账号登录态无需配置）。
      if (
        !shouldQueryUsageBalance({
          usageQuery: config?.usageQuery,
          credential: adapter.credential,
        })
      ) {
        return null;
      }

      // 主凭据字段：适配器声明字段集的第一个（OpenRouter 的 apiKey、MiMo 的 cookie），
      // 未声明时退回 apiKey。附加凭据是其余字段，避免主凭据被重复塞进 extras。
      const primaryField: UsageCredentialField = adapter.credentialFields?.[0] ?? "apiKey";
      const resolved = await resolveUsageQueryToken({
        credentials: dependencies.credentialService,
        store: usageQueryCredentialStore,
        adapter,
        providerId: input.providerId,
        templateId,
        primaryField,
        access: config?.access,
      });

      // 凭据缺失不请求厂商接口：直接给出类型化不可用快照，状态栏显示「—」。
      if (!resolved) {
        return {
          providerId: input.providerId,
          adapterId: adapter.id,
          kind: adapter.credential === "account-oauth" ? "plan" : "balance",
          fetchedAt: Date.now(),
          unavailableReason: "auth_failed",
        };
      }

      // extras 只在主凭据存在后才读：缺主凭据时多字段适配器不必做无谓的存储 I/O。
      const extraFields = (adapter.credentialFields ?? []).filter((field) => field !== primaryField);
      const extras = extraFields.length
        ? await loadCredentialExtras(usageQueryCredentialStore, input.providerId, extraFields)
        : undefined;

      const credential: UsageQueryCredential = {
        token: resolved.token,
        ...(extras ? { extras } : {}),
        ...(resolved.scheme ? { scheme: resolved.scheme } : {}),
      };
      return usageBalanceRunner.query({
        adapter,
        providerId: input.providerId,
        baseUrl,
        credential,
      });
    },
  };
}

/** 复用推理 key 的适配器：从 serialized effectiveConfig 的 access 段取 API Key。 */
function providerApiKey(
  access: EffectiveProviderConfig["access"] | undefined,
): string | undefined {
  if (!access || !("apiKey" in access)) return undefined;
  const apiKey = access.apiKey;
  return typeof apiKey === "string" && apiKey.trim().length > 0 ? apiKey.trim() : undefined;
}

/** 主凭据解析结果：令牌 + 该厂商要求的 Authorization 组装方式。 */
interface ResolvedUsageQueryToken {
  token: string;
  scheme?: UsageAuthScheme;
}

/**
 * 按适配器的凭据模式解析主令牌（三分支）：
 * - `reuse-api-key`：复用 provider 推理 API Key（走 Bearer）；
 * - `account-oauth`：读账号登录镜像 `oauth:<family>:access_token`，业务接口用裸 Authorization；
 * - `dedicated`：读额度查询凭据存储的主字段（走 Bearer）。
 *
 * 解析不到时返回 null，调用方据此返回 `auth_failed`，不发起网络请求。
 */
async function resolveUsageQueryToken(input: {
  credentials: Pick<ICredentialService, "load">;
  store: UsageQueryCredentialStore;
  adapter: UsageBalanceAdapter;
  providerId: string;
  templateId?: string;
  primaryField: UsageCredentialField;
  access: EffectiveProviderConfig["access"] | undefined;
}): Promise<ResolvedUsageQueryToken | null> {
  if (input.adapter.credential === "reuse-api-key") {
    const token = providerApiKey(input.access);
    return token ? { token } : null;
  }
  if (input.adapter.credential === "account-oauth") {
    const token = await loadAccountOAuthToken(input.credentials, input.providerId, {
      templateId: input.templateId,
      accountType: accessAccountType(input.access),
    });
    return token ? { token, scheme: "raw" } : null;
  }
  const token = await input.store.load(input.providerId, input.primaryField);
  return token ? { token } : null;
}

/**
 * 从 access 段取账号家族类型：只有 `zhipu-account` 才有 accountType，
 * 其余访问方式（api-key / local）没有该字段。
 */
function accessAccountType(
  access: EffectiveProviderConfig["access"] | undefined,
): string | undefined {
  if (access?.type !== "zhipu-account") return undefined;
  return access.accountType ?? undefined;
}

/**
 * 账号 OAuth 令牌的事实源：登录链路写入的 `oauth:<family>:access_token`
 * （见 `oauth/repo/oauthCredentialRepo.ts`）。`usage-query:*` 键只由设置页为
 * dedicated 适配器写入，账号套餐从不写它，不能作为令牌来源。
 */
async function loadAccountOAuthToken(
  credentials: Pick<ICredentialService, "load">,
  providerId: string,
  fallback: { templateId?: string; accountType?: string } = {},
): Promise<string | null> {
  const family = resolveOAuthFamily({ providerId, ...fallback });
  if (!family) return null;
  const value = await credentials.load(`oauth:${family}:access_token`);
  const token = typeof value === "string" ? value.trim() : "";
  return token.length > 0 ? token : null;
}

/** 读取适配器声明的附加凭据；缺失字段不进入 extras，由适配器自己判定失败。 */
async function loadCredentialExtras(
  store: UsageQueryCredentialStore,
  providerId: string,
  fields: readonly UsageCredentialField[],
): Promise<Record<string, string> | undefined> {
  const entries = await Promise.all(
    fields.map(async (field) => [field, await store.load(providerId, field)] as const),
  );
  const filled = entries.filter(
    (entry): entry is readonly [UsageCredentialField, string] => entry[1] !== null,
  );
  return filled.length > 0 ? Object.fromEntries(filled) : undefined;
}

/** 旧 CLI 对新方法回 -32601；只有这个码能证明「能力不存在」，其它故障必须上抛。 */
function isProtocolMethodNotFoundError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) return false;
  return (error as { code?: unknown }).code === -32601;
}

