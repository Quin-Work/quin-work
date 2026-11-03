// 端点为待真账号验证的候选实现；若 404，改用 codingPlanProviderAvailability.ts 中已验证券商可用性端点，并同步本文件与测试。
// 若切换到 https://open.bigmodel.cn/api/monitor/usage/quota/limit：鉴权是「原始 API key、无 Bearer」
//（见 docs/bigmodel-coding-plan-usage-quota.md:21-22），届时需同步修改下方请求 header。
import type { UsageBalanceAdapter, UsageBalanceSnapshot, UsageBalanceWindow } from "../types.js";
import { parseAmount, reasonFromFetchError } from "./shared.js";

/** 候选的 Coding Plan 用量端点，返回 data.limits 窗口列表。 */
const USAGE_ENDPOINT = "https://zcode.z.ai/api/v1/coding-plan/usage";

const ACCOUNT_PREFIX = "account:";

/** account:* 只认这两族的 provider id（account:<family>-<plan>）。 */
const ACCOUNT_FAMILIES = ["bigmodel", "zai"] as const;

/**
 * 标准 API（按量付费）模板：与 Coding Plan 共用主域名，但不是套餐额度。
 * 命中名同 hostname 也不能走本适配器，否则会把按量付费误报成套餐。
 */
const NON_PLAN_TEMPLATE_IDS = new Set(["bigmodel-standard-api", "zai-standard-api"]);

/** 套餐窗口按 unit 映射：3 = 5 小时窗口，6 = 周窗口；其他 unit 不是窗口额度。 */
const UNIT_LABELS: Readonly<Record<number, string>> = { 3: "5h", 6: "week" };

/**
 * 额度条目 type 的等价集合。
 *
 * zai 业务后端 Team Plan 用 `CREDIT_LIMIT`，bigmodel 业务后端用 `TOKENS_LIMIT`，
 * 两者 unit/number 语义一致（见 packages/ui/src/lib/codingPlanQuotaPresentation.ts）。
 */
const PLAN_LIMIT_TYPES = new Set(["TOKENS_LIMIT", "CREDIT_LIMIT"]);

/** 毫秒时间戳阈值：小于它且为正数的按秒处理，避免上游给秒时显示到 1970 年。 */
const MILLISECONDS_THRESHOLD = 1e12;

/** 组装快照：公共字段由适配器统一填充，差异部分通过 patch 传入。 */
function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "bigmodel-zai", kind: "plan", fetchedAt: Date.now(), ...patch };
}

/** 仅 zai / bigmodel 家族的账号 provider 命中，避免误吞其他账号套餐。 */
function matchesAccountFamily(providerId: string): boolean {
  const key = providerId.slice(ACCOUNT_PREFIX.length).toLowerCase();
  return ACCOUNT_FAMILIES.some((family) => key === family || key.startsWith(`${family}-`));
}

/** 非账号 provider 按官方主机名命中；自定义中转域名不命中。 */
function matchesHostname(baseUrl: string | undefined): boolean {
  try {
    const host = new URL(baseUrl ?? "").hostname;
    return host === "open.bigmodel.cn" || host === "api.z.ai";
  } catch {
    return false;
  }
}

/**
 * 夹取到 0–100 并保留一位小数。
 * 直接相除会带浮点噪声（14/100*100 → 14.000000000000002），状态栏无需该精度。
 */
function clampPercent(value: number): number {
  const clamped = Math.min(100, Math.max(0, value));
  return Math.round(clamped * 10) / 10;
}

/** 旧协议兜底：已用百分比 = currentValue / usage * 100；金额非法或 usage 非正时返回 undefined。 */
function percentFromUsage(limit: Record<string, unknown>): number | undefined {
  const usage = parseAmount(limit["usage"]);
  const current = parseAmount(limit["currentValue"]);
  if (usage === null || current === null || usage <= 0) return undefined;
  return clampPercent((current / usage) * 100);
}

/**
 * 已用百分比：monitor 端点的 `percentage` 已是「已用」口径，优先采用；
 * 缺失时回退到旧协议的 currentValue / usage。两者都没有时返回 undefined。
 */
function usedPercentOf(limit: Record<string, unknown>): number | undefined {
  const percentage = parseAmount(limit["percentage"]);
  return percentage === null ? percentFromUsage(limit) : clampPercent(percentage);
}

/** 重置时间归一化：毫秒原样返回；正数秒级时间戳乘以 1000。 */
function resetAtOf(limit: Record<string, unknown>): number | undefined {
  const raw = parseAmount(limit["nextResetTime"]);
  if (raw === null) return undefined;
  return raw > 0 && raw < MILLISECONDS_THRESHOLD ? raw * 1000 : raw;
}

/** 单个 limits 条目转窗口；非套餐类型或未知 unit 返回 null（不伪造标签）。 */
function windowFromLimit(limit: Record<string, unknown>): UsageBalanceWindow | null {
  if (!PLAN_LIMIT_TYPES.has(String(limit["type"]).toUpperCase())) return null;
  const unit = parseAmount(limit["unit"]);
  const label = unit === null ? undefined : UNIT_LABELS[unit];
  if (label === undefined) return null;
  const usedPct = usedPercentOf(limit);
  const resetAt = resetAtOf(limit);
  return {
    label,
    ...(usedPct === undefined ? {} : { usedPct }),
    ...(resetAt === undefined ? {} : { resetAt }),
  };
}

/**
 * BigModel / Z.ai 套餐额度适配器：使用账号 OAuth 凭据，解析 data.limits 的 5 小时与周窗口。
 * - success === false 时按 msg 判定：含 "plan" → no_plan（未订阅），否则 network。
 * - 业务信封 code 非 0/200：401/403 → auth_failed，其余 → network。
 * - 缺 data.limits、或没有任何可识别的 TOKENS_LIMIT / CREDIT_LIMIT 窗口 → parse_error。
 * - 仅 fetchJson 调用包 try：401/403 → auth_failed，其余异常 → network（复用共享映射）。
 */
export const bigmodelZaiAdapter: UsageBalanceAdapter = {
  id: "bigmodel-zai",
  label: "BigModel / Z.ai",
  credential: "account-oauth",
  matches: ({ providerId, templateId, baseUrl }) => {
    if (providerId.startsWith(ACCOUNT_PREFIX)) return matchesAccountFamily(providerId);
    // 标准 API（按量付费）与 Coding Plan 共用 hostname，必须按模板排除。
    if (NON_PLAN_TEMPLATE_IDS.has(templateId ?? "") || NON_PLAN_TEMPLATE_IDS.has(providerId)) return false;
    return matchesHostname(baseUrl);
  },
  async query({ providerId, credential, fetchJson }) {
    // 账号业务接口要求裸 Authorization；只有显式 bearer（或未指定）时才加 Bearer 前缀。
    const authorization =
      credential.scheme === "raw" ? credential.token : `Bearer ${credential.token}`;
    let body: unknown;
    try {
      body = await fetchJson(USAGE_ENDPOINT, {
        method: "GET",
        headers: { authorization },
      });
    } catch (error) {
      return result(providerId, { unavailableReason: reasonFromFetchError(error) });
    }

    const payload = body as
      | { success?: unknown; code?: unknown; msg?: unknown; data?: { limits?: unknown } }
      | null;
    if (payload?.success === false) {
      const message = typeof payload.msg === "string" ? payload.msg.toLowerCase() : "";
      return result(providerId, {
        unavailableReason: message.includes("plan") ? "no_plan" : "network",
      });
    }
    // HTTP 200 也可能是业务信封错误（如 { code: 401, msg } 且无 success），按 code 归类。
    const code = parseAmount(payload?.code);
    if (code !== null && code !== 0 && code !== 200) {
      return result(providerId, {
        unavailableReason: code === 401 || code === 403 ? "auth_failed" : "network",
      });
    }
    const limits = payload?.data?.limits;
    if (!Array.isArray(limits)) return result(providerId, { unavailableReason: "parse_error" });

    const windows: UsageBalanceWindow[] = [];
    for (const entry of limits) {
      if (!entry || typeof entry !== "object") continue;
      const window = windowFromLimit(entry as Record<string, unknown>);
      if (window) windows.push(window);
    }
    if (windows.length === 0) return result(providerId, { unavailableReason: "parse_error" });
    return result(providerId, { windows });
  },
};
