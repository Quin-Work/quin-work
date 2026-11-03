import type { UsageBalanceUnavailableReason } from "../types.js";

/**
 * 把 fetchJson 抛出的异常映射为额度不可用原因。
 *
 * fetchJson 的约定：收到 HTTP 响应时异常带数字 `status`；传输层失败（DNS/超时/中断）不带。
 * 只有 401/403 视为鉴权失败，429/5xx 仍按网络问题处理。
 */
export function reasonFromFetchError(error: unknown): UsageBalanceUnavailableReason {
  const status = (error as { status?: unknown } | null)?.status;
  return status === 401 || status === 403 ? "auth_failed" : "network";
}

/**
 * 把额度字段解析为数字。
 *
 * - 数字：仅接受有限值。
 * - 字符串：先排除空串与纯空白（`Number("") === 0` 会把缺失当 0），再转换。
 * - 其他类型（null / undefined / 布尔 / 对象）一律返回 null。
 */
export function parseAmount(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}
