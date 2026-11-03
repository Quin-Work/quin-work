import type { UsageBalanceAdapter, UsageBalanceSnapshot } from "../types.js";
import { parseAmount, reasonFromFetchError } from "./shared.js";

/** OpenRouter 官方 credits 查询端点（需要 Management API Key）。 */
const ENDPOINT = "https://openrouter.ai/api/v1/credits";

/** 组装快照：公共字段由适配器统一填充，差异部分通过 patch 传入。 */
function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "openrouter", kind: "balance", fetchedAt: Date.now(), ...patch };
}

/**
 * OpenRouter credits 适配器：使用独立 Management API Key。
 * 剩余额度 = total_credits - total_usage（USD，保留两位小数，负数不夹取）。
 * 任一字段缺失、空串或非数字 → parse_error。
 * 仅 fetchJson 调用包 try：401/403 → auth_failed，其余异常 → network；
 * 解析异常则向上抛出，交由上层运行器记录，不伪造 network。
 */
export const openrouterAdapter: UsageBalanceAdapter = {
  id: "openrouter",
  label: "OpenRouter",
  credential: "dedicated",
  credentialFields: ["apiKey"],
  matches: ({ providerId, baseUrl }) => {
    if (providerId.startsWith("account:")) return false;
    try {
      return new URL(baseUrl ?? "").hostname === "openrouter.ai";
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

    const payload = body as { data?: { total_credits?: unknown; total_usage?: unknown } } | null;
    const total = parseAmount(payload?.data?.total_credits);
    const used = parseAmount(payload?.data?.total_usage);
    if (total === null || used === null) {
      return result(providerId, { unavailableReason: "parse_error" });
    }
    return result(providerId, { balance: { amount: Math.round((total - used) * 100) / 100, currency: "USD" } });
  },
};
