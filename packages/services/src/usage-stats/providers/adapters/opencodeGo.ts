// 端点为「参考项目夹具验证，未经真实账号验证」（zcode-token-usage-statusbar/quota-client.cjs 1325-1387）。
// 用量端点第一方未文档化：只认 Authorization: Bearer，响应只给已用百分比，不回金额。
// 仅 /zen/go 两档订阅命中；Zen 按量版 /zen/v1 没有用量 API（参考项目实测 404），刻意不命中。
import type { UsageBalanceAdapter, UsageBalanceSnapshot, UsageBalanceWindow } from "../types.js";
import { parseAmount, reasonFromFetchError } from "./shared.js";
import { clampPercent, isRecord, resetAtMs } from "./windowUtils.js";

/** OpenCode Go 用量端点。 */
const ENDPOINT = "https://opencode.ai/zen/go/v1/usage";

/** 命中的内置模板 id（chat / messages / responses 三种协议预设）。 */
const TEMPLATE_IDS: ReadonlySet<string> = new Set([
  "opencode-go-chat",
  "opencode-go-messages",
  "opencode-go-responses",
]);

/** 响应字段 → 窗口标签。 */
const WINDOW_LABELS = [
  ["rolling", "5h"],
  ["weekly", "week"],
  ["monthly", "monthly"],
] as const;

/** 组装快照：公共字段统一填充，差异部分通过 patch 传入。 */
function result(providerId: string, patch: Partial<UsageBalanceSnapshot>): UsageBalanceSnapshot {
  return { providerId, adapterId: "opencode-go", kind: "plan", fetchedAt: Date.now(), ...patch };
}

/**
 * 响应 → 窗口列表：percent 已是「已用」口径（0-100）。
 * - 坏窗（缺 percent / 负数）跳过，不整体失败；
 * - percent 为 0 时 resetsAt 只是「now + 窗长」的占位值，丢弃。
 */
function windowsFromBody(body: unknown): UsageBalanceWindow[] {
  const payload = isRecord(body) ? body : null;
  const usage = payload && isRecord(payload["usage"]) ? payload["usage"] : null;
  if (!usage) return [];
  const windows: UsageBalanceWindow[] = [];
  for (const [key, label] of WINDOW_LABELS) {
    const window = isRecord(usage[key]) ? usage[key] : null;
    const percent = window ? parseAmount(window["percent"]) : null;
    if (percent === null || percent < 0) continue;
    const resetAt = percent > 0 ? resetAtMs(window?.["resetsAt"]) : undefined;
    windows.push({
      label,
      usedPct: clampPercent(percent),
      ...(resetAt === undefined ? {} : { resetAt }),
    });
  }
  return windows;
}

/** baseUrl 是否指向 /zen/go 或其子路径（两档订阅预设）。 */
function matchesGoBaseUrl(baseUrl: string | undefined): boolean {
  try {
    const url = new URL(baseUrl ?? "");
    if (url.protocol !== "https:" || url.hostname.toLowerCase() !== "opencode.ai") return false;
    const path = url.pathname.toLowerCase().replace(/\/+$/, "");
    return path === "/zen/go" || path.startsWith("/zen/go/");
  } catch {
    return false;
  }
}

/**
 * OpenCode Go 适配器：复用推理 key。
 * - 403 表示 key 有效但无 Go 订阅 → no_plan（与 401 认证失败分开）；
 * - 401/其他请求异常 → auth_failed / network；
 * - 响应缺 usage 或没有任何可用窗口 → parse_error。
 */
export const opencodeGoAdapter: UsageBalanceAdapter = {
  id: "opencode-go",
  label: "OpenCode Go",
  credential: "reuse-api-key",
  // key 只发其声明域：有 baseUrl 时以域名+路径为准（中转站直接不命中），缺失时才按模板兜底。
  matches: ({ providerId, templateId, baseUrl }) => {
    if (providerId.startsWith("account:")) return false;
    if (baseUrl) return matchesGoBaseUrl(baseUrl);
    return TEMPLATE_IDS.has(templateId ?? "") || TEMPLATE_IDS.has(providerId);
  },
  async query({ providerId, credential, fetchJson }) {
    let body: unknown;
    try {
      body = await fetchJson(ENDPOINT, {
        method: "GET",
        headers: { authorization: `Bearer ${credential.token}` },
      });
    } catch (error) {
      // key 本身有效（Zen/Go 共用 workspace key）但无 Go 订阅时返回 403。
      const status = (error as { status?: unknown } | null)?.status;
      return result(providerId, {
        unavailableReason: status === 403 ? "no_plan" : reasonFromFetchError(error),
      });
    }

    const windows = windowsFromBody(body);
    if (windows.length === 0) return result(providerId, { unavailableReason: "parse_error" });
    return result(providerId, { windows });
  },
};
