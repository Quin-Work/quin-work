/**
 * 离线模式与出网白名单（PRD-Quin-Work.md FR-3.5）。
 *
 * 「一键禁止所有出网，仅允许 loopback + 显式白名单，在网络层拦截并返回可读错误」
 * —— 判定收在这里，**拦截**发生在各家 HTTP 出口（Node 侧的 `createHostApiNetworkTransport`）。
 * 之所以不把判定写进出网点：那样每加一个出口就要重抄一遍规则，而抄漏的那一次
 * 恰好会表现为"开了离线模式还能出网"，且不会报错。
 *
 * 只做 URL 层判定，不解析 DNS：解析后再判会引入 TOCTOU（判定与连接之间目标可能变），
 * 而"主机名是不是白名单里的那个"这件事本来就该按**用户填的名字**判。
 */

export const OFFLINE_BLOCKED_ERROR_CODE = "offline_mode_blocked";

export interface NetworkPolicyOptions {
  /** 允许出网的主机名（大小写不敏感、按后缀匹配子域）。 */
  allowlist?: readonly string[] | undefined;
  /** 离线模式开关。 */
  offline?: boolean | undefined;
}

export interface NetworkDecision {
  allowed: boolean;
  /** 被拒时给出**可读**原因（含目标主机），直接给用户看。 */
  message?: string;
  reason?: "loopback" | "allowlisted" | "offline_blocked";
}

/**
 * 出网点只关心这三件事（`offline` / `networkAllowlist` 来自环境或设置）。
 * 定义在这里而不是让每个出网点自己拼 `NetworkPolicyOptions`：字段名不一致造成的
 * "白名单静默失效"是这类开关最典型的坏法（本仓库刚踩过一次）。
 */
export interface HostApiNetworkPolicyOptions {
  readonly networkAllowlist?: readonly string[] | undefined;
  readonly offline?: boolean | undefined;
}

export interface NetworkPolicy {
  /** 判定一个 URL 是否允许出网。非 http(s)（file:/data:）一律放行：它们不出网。 */
  decide(url: string | URL): NetworkDecision;
  /** 供 UI 显示当前策略。 */
  describe(): { allowlist: readonly string[]; offline: boolean };
}

/** loopback 的多种写法：`localhost`、`*.localhost`、任意 `127.x.x.x`、IPv6 `::1`。 */
export function isLoopbackHostname(hostname: string): boolean {
  const host = hostname
    .trim()
    .toLowerCase()
    .replace(/^\[|\]$/gu, "");
  if (host === "localhost" || host.endsWith(".localhost")) return true;
  if (host === "::1") return true;
  // IPv4 loopback 整段 127.0.0.0/8，不只是 127.0.0.1——`127.0.0.2` 之类的绑定同样只在本机。
  if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/u.test(host)) return true;
  // `0.0.0.0` 作为**目标**在多数系统上等价于本机（它不是可路由的远端地址）。
  return host === "0.0.0.0";
}

function matchesAllowlist(hostname: string, allowlist: readonly string[]): boolean {
  const host = hostname.trim().toLowerCase();
  return allowlist.some((raw) => {
    const rule = raw.trim().toLowerCase().replace(/^\*\./u, "");
    if (!rule) return false;
    return host === rule || host.endsWith(`.${rule}`);
  });
}

/** 从逗号/空白分隔的一串里解析主机白名单（env 与设置页共用同一套解析）。 */
export function parseNetworkAllowlist(value: string | undefined | null): string[] {
  return (value ?? "")
    .split(/[\s,]+/u)
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0);
}

/** `QUIN_OFFLINE` 的真值判定：`1` / `true` / `yes` / `on` 都算开。 */
export function parseOfflineFlag(value: string | undefined | null): boolean {
  const normalized = (value ?? "").trim().toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes" || normalized === "on";
}

export function createNetworkPolicy(options: NetworkPolicyOptions = {}): NetworkPolicy {
  const offline = options.offline === true;
  const allowlist = [...(options.allowlist ?? [])].map((entry) => entry.trim().toLowerCase());

  return {
    decide(input) {
      let url: URL;
      try {
        url = typeof input === "string" ? new URL(input) : input;
      } catch {
        // 解析不了的地址不该被当成"放行"：它可能正是某个拼接错的出网点。
        return {
          allowed: !offline,
          ...(offline ? { message: `离线模式：无法解析的目标地址已被阻止：${String(input)}` } : {}),
          ...(offline ? { reason: "offline_blocked" as const } : {}),
        };
      }

      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return { allowed: true };
      }
      if (isLoopbackHostname(url.hostname)) {
        return { allowed: true, reason: "loopback" };
      }
      if (!offline) {
        return { allowed: true };
      }
      if (matchesAllowlist(url.hostname, allowlist)) {
        return { allowed: true, reason: "allowlisted" };
      }
      return {
        allowed: false,
        message:
          `离线模式已开启：已阻止对 ${url.hostname} 的请求。` +
          `仅允许本机（localhost / 127.x / ::1）与白名单里的主机。`,
        reason: "offline_blocked",
      };
    },
    describe() {
      return { allowlist: [...allowlist], offline };
    },
  };
}

/** 出网被拒时的错误：带稳定 code，调用方据此显示引导而不是"网络错误"。 */
export class OfflineBlockedError extends Error {
  readonly code = OFFLINE_BLOCKED_ERROR_CODE;

  constructor(message: string) {
    super(message);
    this.name = "OfflineBlockedError";
  }
}
