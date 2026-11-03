// 端点为「参考项目夹具验证，未经真实账号验证」（zcode-token-usage-statusbar/quota-client.cjs 744-820）。
// Kimi Code 订阅走 api.kimi.com 的 usages 端点；订阅 key 不可用时回落 moonshot 按量余额（CNY）。
import type { UsageBalanceAdapter, UsageBalanceSnapshot, UsageBalanceWindow } from "../types.js";
import { parseAmount, reasonFromFetchError } from "./shared.js";
import { clampPercent, isRecord, resetAtMs } from "./windowUtils.js";

/** 订阅用量端点：先试 usages，再试单数形式；均为参考项目实测过的路径。 */
const SUBSCRIPTION_BASE = "https://api.kimi.com";
const SUBSCRIPTION_PATHS = ["/coding/v1/usages", "/coding/v1/usage"] as const;

/** 按量付费余额（人民币分）。仅在订阅端点明确拒绝或没有可展示窗口时回落。 */
const PAYG_ENDPOINT = "https://api.moonshot.cn/v1/users/me/balance";

/** 命中域名：Kimi Code / Moonshot 官方 API。 */
const KIMI_HOSTS: ReadonlySet<string> = new Set(["api.kimi.com", "api.moonshot.cn"]);

/** baseUrl 主机名是否在官方域白名单内；无法解析视为不命中。 */
function matchesOfficialHost(baseUrl: string | undefined): boolean {
  try {
    return KIMI_HOSTS.has(new URL(baseUrl ?? "").hostname.toLowerCase());
  } catch {
    return false;
  }
}

/** 订阅端点要求的 UA：参考项目固定发送 KimiCLI/1.6。 */
const SUBSCRIPTION_USER_AGENT = "KimiCLI/1.6";

/** 组装快照：公共字段统一填充，差异部分通过 patch 传入。 */
function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "moonshot-kimi", kind: "plan", fetchedAt: Date.now(), ...patch };
}

/** 已用百分比：limit > 0 且 remaining 合法时计算，否则跳过该行。 */
function usedPctOf(limit: number, remaining: number): number {
  return clampPercent(((limit - remaining) / limit) * 100);
}

/**
 * 订阅响应 → 窗口列表。
 * - `limits` 各行均属 5 小时窗（cc-switch 语义），只取首条有效行；
 * - `usage` 是周窗口；
 * - 兼容 detail 直挂（cc-switch）与 window + detail 两层（dsh）两种形状。
 */
function windowsFromSubscription(body: unknown): UsageBalanceWindow[] {
  const payload = isRecord(body) ? body : null;
  const windows: UsageBalanceWindow[] = [];

  const limits = payload && Array.isArray(payload["limits"]) ? payload["limits"] : [];
  for (const entry of limits) {
    if (!isRecord(entry)) continue;
    const detail = isRecord(entry["detail"]) ? entry["detail"] : entry;
    const limit = parseAmount(detail["limit"]);
    const remaining = parseAmount(detail["remaining"]);
    if (limit === null || remaining === null || limit <= 0) continue;
    const resetAt = resetAtMs(detail["resetTime"]);
    windows.push({
      label: "5h",
      usedPct: usedPctOf(limit, remaining),
      ...(resetAt === undefined ? {} : { resetAt }),
    });
    break;
  }

  const usage = payload && isRecord(payload["usage"]) ? payload["usage"] : null;
  if (usage) {
    const limit = parseAmount(usage["limit"]);
    const remaining = parseAmount(usage["remaining"]);
    if (limit !== null && limit > 0 && remaining !== null) {
      const resetAt = resetAtMs(usage["resetTime"]);
      windows.push({
        label: "week",
        usedPct: usedPctOf(limit, remaining),
        ...(resetAt === undefined ? {} : { resetAt }),
      });
    }
  }
  return windows;
}

/**
 * moonshot 余额 → CNY 金额。
 * 字段逐级判 null（零余额合法，不能用 `||` 短路）：顶层 available_balance / balance，
 * 再退到 data.*。金额 ≥ 100 视为「分」，换算成元。
 */
function paygBalance(body: unknown): { amount: number; currency: string } | null {
  const payload = isRecord(body) ? body : null;
  const data = payload && isRecord(payload["data"]) ? payload["data"] : null;
  const raw =
    payload?.["available_balance"] ??
    payload?.["balance"] ??
    data?.["available_balance"] ??
    data?.["balance"];
  const value = parseAmount(raw);
  if (value === null) return null;
  const yuan = value >= 100 ? value / 100 : value;
  return { amount: Math.round(yuan * 100) / 100, currency: "CNY" };
}

/** fetchJson 的 401/403 视为「该 key 非订阅 key」，需要回落 PAYG。 */
function isAuthFailure(error: unknown): boolean {
  return reasonFromFetchError(error) === "auth_failed";
}

/**
 * Kimi / Moonshot 适配器：使用专用 apiKey。
 * - 订阅端点返回 5 小时 + 周窗口；没有可展示窗口时回落按量余额；
 * - 订阅两个端点都瞬时失败（网络/解析）时不拿 PAYG 冒充套餐，按最后错误返回；
 * - 仅 fetchJson 调用包 try：401/403 → auth_failed，其余异常 → network。
 */
export const moonshotKimiAdapter: UsageBalanceAdapter = {
  id: "moonshot-kimi",
  label: "Moonshot Kimi",
  credential: "dedicated",
  credentialFields: ["apiKey"],
  // key 只发其声明域：有 baseUrl 时以域名为准（中转站直接不命中），缺失时才按模板兜底。
  matches: ({ providerId, templateId, baseUrl }) => {
    if (providerId.startsWith("account:")) return false;
    if (baseUrl) return matchesOfficialHost(baseUrl);
    return templateId === "moonshot-kimi" || providerId === "moonshot-kimi";
  },
  async query({ providerId, credential, fetchJson }) {
    const subscriptionHeaders = {
      authorization: `Bearer ${credential.token}`,
      "user-agent": SUBSCRIPTION_USER_AGENT,
    };

    let body: unknown = null;
    let authFailed = false;
    let lastError: unknown = null;
    for (const path of SUBSCRIPTION_PATHS) {
      try {
        body = await fetchJson(`${SUBSCRIPTION_BASE}${path}`, {
          method: "GET",
          headers: subscriptionHeaders,
        });
        break;
      } catch (error) {
        if (isAuthFailure(error)) {
          authFailed = true;
          break;
        }
        lastError = error;
      }
    }

    if (!authFailed && body !== null) {
      const windows = windowsFromSubscription(body);
      if (windows.length > 0) return result(providerId, { windows });
    }
    // 两个订阅端点都瞬时失败：按最后错误走常规退避，不能把 PAYG 数据冒充成套餐。
    if (!authFailed && body === null) {
      return result(providerId, { unavailableReason: reasonFromFetchError(lastError) });
    }

    let balanceBody: unknown;
    try {
      balanceBody = await fetchJson(PAYG_ENDPOINT, {
        method: "GET",
        headers: { authorization: `Bearer ${credential.token}` },
      });
    } catch (error) {
      return result(providerId, { unavailableReason: reasonFromFetchError(error) });
    }
    const balance = paygBalance(balanceBody);
    if (!balance) return result(providerId, { unavailableReason: "parse_error" });
    return result(providerId, { kind: "balance", balance });
  },
};
