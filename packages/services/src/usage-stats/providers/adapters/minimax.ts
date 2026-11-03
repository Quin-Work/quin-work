// 端点为「参考项目夹具验证，未经真实账号验证」（zcode-token-usage-statusbar/quota-client.cjs 687-743）。
// 额度接口复用推理 key（Bearer）；响应是「剩余百分比」，需换算成已用百分比。
import type { UsageBalanceAdapter, UsageBalanceSnapshot, UsageBalanceWindow } from "../types.js";
import { parseAmount, reasonFromFetchError } from "./shared.js";
import { clampPercent, isRecord, resetAtMs } from "./windowUtils.js";

/** 官方查询域：minimaxi.com（默认）与 minimax.io 两套。 */
const DOMAIN_CN = "https://api.minimaxi.com";
const DOMAIN_IO = "https://api.minimax.io";

/** 主端点（coding_plan/remains）与旧端点（token_plan/remains）兜底。 */
const PRIMARY_PATH = "/v1/api/openplatform/coding_plan/remains";
const FALLBACK_PATH_CN = "https://www.minimaxi.com/v1/token_plan/remains";
const FALLBACK_PATH_IO = "https://www.minimax.io/v1/token_plan/remains";

/** 命中域名：MiniMax 国内外官方 API（含 dsh 旧端点用到的 www 域）。 */
const MINIMAX_HOSTS: ReadonlySet<string> = new Set([
  "api.minimaxi.com",
  "api.minimax.cn",
  "api.minimax.io",
  "www.minimaxi.com",
  "www.minimax.io",
]);

/** baseUrl 主机名是否在官方域白名单内；无法解析视为不命中。 */
function matchesOfficialHost(baseUrl: string | undefined): boolean {
  try {
    return MINIMAX_HOSTS.has(new URL(baseUrl ?? "").hostname.toLowerCase());
  } catch {
    return false;
  }
}

/** 组装快照：公共字段统一填充，差异部分通过 patch 传入。 */
function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "minimax", kind: "plan", fetchedAt: Date.now(), ...patch };
}

/** 依据 provider baseUrl 选择查询域；非 .io 一律走 minimaxi.com。 */
function endpointsFor(baseUrl: string | undefined): { primary: string; fallback: string } {
  let host = "";
  try {
    host = new URL(baseUrl ?? "").hostname;
  } catch {
    host = "";
  }
  return host.endsWith(".minimax.io")
    ? { primary: DOMAIN_IO + PRIMARY_PATH, fallback: FALLBACK_PATH_IO }
    : { primary: DOMAIN_CN + PRIMARY_PATH, fallback: FALLBACK_PATH_CN };
}

/** 旧端点兜底只在非「限流 / 服务端故障」时进行：429 与 5xx 直接按原错误返回。 */
function shouldTryLegacy(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  if (typeof status !== "number") return true; // 传输层失败（DNS/超时/中断）仍兜底
  if (status === 429) return false;
  return status < 500;
}

/** 行内是否带任一剩余百分比字段，用于兜底挑选。 */
function hasRemainingPercent(row: Record<string, unknown>): boolean {
  return (
    parseAmount(row["current_interval_remaining_percent"]) !== null ||
    parseAmount(row["current_weekly_remaining_percent"]) !== null
  );
}

/**
 * 从 model_remains 中选行：优先 general，其次 minimax-m*，最后任意带百分比的行。
 * 兼容旧端点把列表包在 data.model_remains 里的形状。
 */
function pickRow(body: unknown): Record<string, unknown> | null {
  const payload = isRecord(body) ? body : null;
  const nested = payload && isRecord(payload["data"]) ? payload["data"] : null;
  const rows = Array.isArray(payload?.["model_remains"])
    ? payload["model_remains"]
    : Array.isArray(nested?.["model_remains"])
      ? nested["model_remains"]
      : [];
  const records = rows.filter(isRecord);
  return (
    records.find((row) => String(row["model_name"] ?? "").toLowerCase() === "general") ??
    records.find((row) => /^minimax-m/i.test(String(row["model_name"] ?? ""))) ??
    records.find(hasRemainingPercent) ??
    null
  );
}

/**
 * 行 → 窗口列表。
 * - 5 小时窗：current_interval_remaining_percent 是「剩余」，已用 = 100 - 剩余；
 * - 周窗：仅 current_weekly_status === 1 时存在（==3 表示套餐无周限额，必须跳过）。
 */
function windowsFromRow(row: Record<string, unknown>): UsageBalanceWindow[] {
  const windows: UsageBalanceWindow[] = [];
  const fiveHourRemaining = parseAmount(row["current_interval_remaining_percent"]);
  if (fiveHourRemaining !== null) {
    const resetAt = resetAtMs(row["end_time"]);
    windows.push({
      label: "5h",
      usedPct: clampPercent(100 - fiveHourRemaining),
      ...(resetAt === undefined ? {} : { resetAt }),
    });
  }
  if (parseAmount(row["current_weekly_status"]) === 1) {
    const weeklyRemaining = parseAmount(row["current_weekly_remaining_percent"]);
    if (weeklyRemaining !== null) {
      const resetAt = resetAtMs(row["weekly_end_time"]);
      windows.push({
        label: "week",
        usedPct: clampPercent(100 - weeklyRemaining),
        ...(resetAt === undefined ? {} : { resetAt }),
      });
    }
  }
  return windows;
}

/**
 * MiniMax Token Plan 适配器：复用推理 key。
 * - 业务信封 base_resp.status_code 非 0：401/403 → auth_failed，其余 → parse_error；
 * - 主端点失败（非鉴权）时回落旧端点；
 * - 找不到可识别行或没有任何窗口 → parse_error；
 * - 仅 fetchJson 调用包 try：401/403 → auth_failed，其余异常 → network。
 */
export const minimaxAdapter: UsageBalanceAdapter = {
  id: "minimax",
  label: "MiniMax",
  credential: "reuse-api-key",
  // key 只发其声明域：有 baseUrl 时以域名为准（中转站直接不命中），缺失时才按模板兜底。
  matches: ({ providerId, templateId, baseUrl }) => {
    if (providerId.startsWith("account:")) return false;
    if (baseUrl) return matchesOfficialHost(baseUrl);
    return templateId === "minimax" || providerId === "minimax";
  },
  async query({ providerId, baseUrl, credential, fetchJson }) {
    const headers = { authorization: `Bearer ${credential.token}` };
    const { primary, fallback } = endpointsFor(baseUrl);

    let body: unknown;
    try {
      body = await fetchJson(primary, { method: "GET", headers });
    } catch (error) {
      // 鉴权失败不再打旧端点；429/5xx 也不重试旧端点（限流与故障对旧端点同样成立）。
      if (reasonFromFetchError(error) === "auth_failed") {
        return result(providerId, { unavailableReason: "auth_failed" });
      }
      if (!shouldTryLegacy(error)) {
        return result(providerId, { unavailableReason: reasonFromFetchError(error) });
      }
      try {
        body = await fetchJson(fallback, { method: "GET", headers });
      } catch (fallbackError) {
        return result(providerId, { unavailableReason: reasonFromFetchError(fallbackError) });
      }
    }

    const payload = isRecord(body) ? body : null;
    const baseResp = payload && isRecord(payload["base_resp"]) ? payload["base_resp"] : null;
    if (baseResp) {
      // status_code 缺失（null）也视为异常信封，与参考项目一致。
      const statusCode = parseAmount(baseResp["status_code"]);
      if (statusCode !== 0) {
        const reason =
          statusCode === 401 || statusCode === 403 ? "auth_failed" : "parse_error";
        return result(providerId, { unavailableReason: reason });
      }
    }

    const row = pickRow(body);
    if (!row) return result(providerId, { unavailableReason: "parse_error" });
    const windows = windowsFromRow(row);
    if (windows.length === 0) return result(providerId, { unavailableReason: "parse_error" });
    return result(providerId, { windows });
  },
};
