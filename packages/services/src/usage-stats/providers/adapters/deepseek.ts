import type { UsageBalanceAdapter, UsageBalanceSnapshot } from "../types.js";
import { parseAmount, reasonFromFetchError } from "./shared.js";

/** DeepSeek 官方余额查询端点。 */
const ENDPOINT = "https://api.deepseek.com/user/balance";

/** 组装快照：公共字段由适配器统一填充，差异部分通过 patch 传入。 */
function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "deepseek", kind: "balance", fetchedAt: Date.now(), ...patch };
}

/** 从 balance_infos 中挑出可用条目，并按余额降序排列。 */
function parseBalances(infos: readonly Record<string, unknown>[]): Array<{ total: number; currency: string }> {
  const parsed: Array<{ total: number; currency: string }> = [];
  for (const info of infos) {
    const total = parseAmount(info["total_balance"]);
    if (total === null) continue;
    const rawCurrency = info["currency"];
    // 纯空白字符串不是合法货币代码，回退 CNY。
    const currency = typeof rawCurrency === "string" && rawCurrency.trim().length > 0 ? rawCurrency.trim() : "CNY";
    parsed.push({ total, currency });
  }
  return parsed.sort((a, b) => b.total - a.total);
}

/**
 * DeepSeek 余额适配器：复用 API Key，取 balance_infos 中余额最大的条目。
 * - is_available === false 且无条目时，视为合法的零余额（而非解析失败）。
 * - 返回形状不符或条目金额全部非法 → parse_error。
 * - 仅 fetchJson 调用包 try：401/403 → auth_failed，其余异常 → network；
 *   解析异常则向上抛出，交由上层运行器记录，不伪造 network。
 */
export const deepseekAdapter: UsageBalanceAdapter = {
  id: "deepseek",
  label: "DeepSeek",
  credential: "reuse-api-key",
  matches: ({ providerId, baseUrl }) => {
    if (providerId.startsWith("account:")) return false;
    try {
      return new URL(baseUrl ?? "").hostname === "api.deepseek.com";
    } catch {
      return false;
    }
  },
  async query({ providerId, credential, fetchJson }) {
    let body: unknown;
    try {
      body = await fetchJson(ENDPOINT, {
        method: "GET",
        headers: { authorization: `Bearer ${credential.token}` },
      });
    } catch (error) {
      return result(providerId, { unavailableReason: reasonFromFetchError(error) });
    }

    const payload = body as { is_available?: unknown; balance_infos?: unknown } | null;
    const infos = Array.isArray(payload?.balance_infos) ? (payload.balance_infos as Array<Record<string, unknown>>) : [];
    if (infos.length === 0) {
      if (payload?.is_available === false) {
        return result(providerId, { balance: { amount: 0, currency: "CNY" } });
      }
      return result(providerId, { unavailableReason: "parse_error" });
    }
    const balances = parseBalances(infos);
    const best = balances[0];
    if (!best) return result(providerId, { unavailableReason: "parse_error" });
    return result(providerId, { balance: { amount: best.total, currency: best.currency } });
  },
};
