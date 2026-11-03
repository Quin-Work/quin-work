// 端点为「参考项目夹具验证，未经真实账号验证」（zcode-token-usage-statusbar/quota-client.cjs 1082-1148）。
// MiMo 控制台接口只认 Cookie，且 Cookie 必须同时带 userId 与 serviceToken；
// 本仓库把三者拆成独立凭据字段，缺任一字段都不发网络请求（fail-closed）。
import type { UsageBalanceAdapter, UsageBalanceSnapshot, UsageBalanceWindow } from "../types.js";
import { parseAmount, reasonFromFetchError } from "./shared.js";
import { clampPercent, isRecord } from "./windowUtils.js";

/** 小米 MiMo 控制台 API 基址。 */
const BASE = "https://platform.xiaomimimo.com/api/v1";

/** 套餐用量 / 周期详情 / 余额三个端点。 */
const USAGE_ENDPOINT = `${BASE}/tokenPlan/usage`;
const DETAIL_ENDPOINT = `${BASE}/tokenPlan/detail`;
const BALANCE_ENDPOINT = `${BASE}/balance`;

/** 命中的内置模板 id。 */
const TEMPLATE_IDS: ReadonlySet<string> = new Set(["xiaomi-mimo", "xiaomi-mimo-token-plan"]);

/** 控制台域名（自定义 provider 指到控制台时也按主机名命中）。 */
const CONSOLE_HOST = "platform.xiaomimimo.com";

/** 月度额度条目名：不同控制台版本给过两种命名。 */
const MONTHLY_ITEM_NAMES = ["month_total_token", "plan_total_token"] as const;

/** 补偿额度条目名。 */
const COMPENSATION_ITEM_NAMES = ["compensation_total_token"] as const;

/** 组装快照：公共字段统一填充，差异部分通过 patch 传入。 */
function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "xiaomi-mimo", kind: "plan", fetchedAt: Date.now(), ...patch };
}

/**
 * 把三段凭据拼成 Cookie 头（参考项目 normalizeMimoCookie 口径）：
 * 去 `Cookie:` 前缀、去首尾引号、换行折叠为 `"; "`、折叠 `;;` 空段、去首尾 `;`。
 * 已含的 userId / serviceToken（含 `api-platform_serviceToken` 命名）不再重复追加。
 */
export function composeMimoCookie(cookie: string, userId: string, serviceToken: string): string {
  const value = cookie
    .trim()
    .replace(/^cookie:\s*/i, "")
    .replace(/^["']|["']$/g, "")
    .replace(/\s*\n\s*/g, "; ")
    .replace(/;\s*;+/g, ";")
    .replace(/^;+|;+$/g, "")
    .trim();
  const parts = value ? [value] : [];
  if (!/(?:^|;\s*)userId=/.test(value)) parts.push(`userId=${userId}`);
  if (!/(?:^|;\s*)(?:api-platform_)?serviceToken=/.test(value)) {
    parts.push(`serviceToken=${serviceToken}`);
  }
  return parts.join("; ");
}

/** 条目 → 已用百分比：优先 used/limit，缺省回退控制台给的 percent。 */
function usedPctOf(item: Record<string, unknown>): number | null {
  const used = parseAmount(item["used"]);
  const limit = parseAmount(item["limit"]);
  const derived = used !== null && limit !== null && limit > 0 ? (used / limit) * 100 : null;
  const pct = derived ?? parseAmount(item["percent"]);
  if (pct === null || pct < 0) return null;
  return clampPercent(pct);
}

/** 在 monthUsage.items 中按名称组挑选首个可解析条目。 */
function pickItem(
  items: readonly Record<string, unknown>[],
  names: readonly string[],
  label: string,
): UsageBalanceWindow | null {
  for (const item of items) {
    if (!names.includes(String(item["name"] ?? ""))) continue;
    const usedPct = usedPctOf(item);
    if (usedPct === null) continue;
    return { label, usedPct };
  }
  return null;
}

/** usage 响应 → 月度 / 补偿窗口。 */
function windowsFromUsage(body: unknown): UsageBalanceWindow[] {
  const payload = isRecord(body) ? body : null;
  const data = payload && isRecord(payload["data"]) ? payload["data"] : null;
  const monthUsage = data && isRecord(data["monthUsage"]) ? data["monthUsage"] : null;
  const rawItems = monthUsage && Array.isArray(monthUsage["items"]) ? monthUsage["items"] : [];
  const items = rawItems.filter(isRecord);
  const windows: UsageBalanceWindow[] = [];
  const monthly = pickItem(items, MONTHLY_ITEM_NAMES, "monthly");
  if (monthly) windows.push(monthly);
  const compensation = pickItem(items, COMPENSATION_ITEM_NAMES, "compensation");
  if (compensation) windows.push(compensation);
  return windows;
}

/**
 * 把 detail.currentPeriodEnd（`YYYY-MM-DD HH:mm`，+08:00）写进月度窗口的重置时间。
 * 控制台不给时区，按北京时间解释；解析失败则保持原窗口不变。
 */
function applyPeriodEnd(windows: UsageBalanceWindow[], body: unknown): void {
  const index = windows.findIndex((window) => window.label === "monthly");
  if (index < 0) return;
  const payload = isRecord(body) ? body : null;
  const data = payload && isRecord(payload["data"]) ? payload["data"] : null;
  const end = data && typeof data["currentPeriodEnd"] === "string" ? data["currentPeriodEnd"] : "";
  const match = end.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
  if (!match) return;
  const parsed = Date.parse(`${match[1]}T${match[2]}:00+08:00`);
  if (!Number.isFinite(parsed)) return;
  const monthly = windows[index]!;
  windows[index] = { ...monthly, resetAt: parsed };
}

/** 金额字段：数字直接使用；`CNY 12.50` / `¥12.50` 这类字符串按币种前缀解析。 */
function currencyAmount(
  value: unknown,
  hint: string,
): { amount: number; currency: string } | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return { amount: value, currency: hint };
  }
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^([A-Z]{3}|¥|\$)?\s*([\d,]+(?:\.\d+)?)$/);
  if (!match) return null;
  const currency = match[1] === "¥" ? "CNY" : match[1] === "$" ? "USD" : match[1] || hint;
  const amount = Number(match[2]!.replace(/,/g, ""));
  return Number.isFinite(amount) ? { amount, currency } : null;
}

/** balance 响应 → 余额快照。 */
function balanceFromBody(body: unknown): { amount: number; currency: string } | null {
  const payload = isRecord(body) ? body : null;
  const data = payload && isRecord(payload["data"]) ? payload["data"] : null;
  if (!data) return null;
  const hint = typeof data["currency"] === "string" && data["currency"].trim().length > 0
    ? data["currency"].trim()
    : "CNY";
  const parsed = currencyAmount(data["balance"] ?? data["cashBalance"], hint);
  if (!parsed) return null;
  return { amount: Math.round(parsed.amount * 100) / 100, currency: parsed.currency || "CNY" };
}

/** 最佳努力调用：失败静默返回 null（周期 / 余额不影响主用量结果）。 */
async function bestEffort(
  fetchJson: Parameters<UsageBalanceAdapter["query"]>[0]["fetchJson"],
  url: string,
  headers: Record<string, string>,
): Promise<unknown> {
  try {
    return await fetchJson(url, { method: "GET", headers });
  } catch {
    return null;
  }
}

/**
 * 小米 MiMo Token Plan 适配器：专用 Cookie + userId + serviceToken。
 * - 三者缺一 → auth_failed，且不发起任何网络请求；
 * - tokenPlan/usage 是主查询；detail 补周期截止、balance 补余额，二者失败静默降级；
 * - 既无窗口又无余额 → parse_error；
 * - 仅 fetchJson 调用包 try：主查询 401/403 → auth_failed，其余异常 → network。
 */
export const xiaomiMimoAdapter: UsageBalanceAdapter = {
  id: "xiaomi-mimo",
  label: "Xiaomi MiMo",
  credential: "dedicated",
  credentialFields: ["cookie", "userId", "serviceToken"],
  matches: ({ providerId, templateId, baseUrl }) => {
    if (providerId.startsWith("account:")) return false;
    if (TEMPLATE_IDS.has(templateId ?? "") || TEMPLATE_IDS.has(providerId)) return true;
    try {
      return new URL(baseUrl ?? "").hostname === CONSOLE_HOST;
    } catch {
      return false;
    }
  },
  async query({ providerId, credential, fetchJson }) {
    const extras = credential.extras ?? {};
    const cookie = typeof credential.token === "string" ? credential.token.trim() : "";
    const userId = extras["userId"]?.trim() ?? "";
    const serviceToken = extras["serviceToken"]?.trim() ?? "";
    if (!cookie || !userId || !serviceToken) {
      return result(providerId, { unavailableReason: "auth_failed" });
    }
    const headers = { cookie: composeMimoCookie(cookie, userId, serviceToken) };

    let usageBody: unknown;
    try {
      usageBody = await fetchJson(USAGE_ENDPOINT, { method: "GET", headers });
    } catch (error) {
      return result(providerId, { unavailableReason: reasonFromFetchError(error) });
    }

    const windows = windowsFromUsage(usageBody);
    // detail 与 balance 互不依赖，并行请求（均 bestEffort，失败静默降级）。
    const [detailBody, balanceBody] = await Promise.all([
      bestEffort(fetchJson, DETAIL_ENDPOINT, headers),
      bestEffort(fetchJson, BALANCE_ENDPOINT, headers),
    ]);
    applyPeriodEnd(windows, detailBody);
    const balance = balanceFromBody(balanceBody);

    if (windows.length === 0 && !balance) {
      return result(providerId, { unavailableReason: "parse_error" });
    }
    return result(providerId, {
      ...(windows.length > 0 ? { windows } : {}),
      ...(balance ? { balance } : {}),
      kind: windows.length > 0 ? "plan" : "balance",
    });
  },
};
