import ipaddr from "ipaddr.js";
import type { TrustedProxyConfig } from "./clientAddress.js";

/**
 * 可信代理配置的解析（PRD-Luan-Work.md FR-4.5，P0「声明式信任反代」）。
 *
 * **为什么必须在这里报错而不是忽略**：一个写错的 CIDR（`10.0.0.0/33`、`10.0.0.256`、
 * 把 IPv6 写成 `::1/129`）如果被静默跳过，表现就是「按文档配了可信代理，但来源地址
 * 始终是代理地址」——限流退化成全局，而日志里一条错误都没有。这类「配置了但不生效」
 * 的故障最难排查，所以解析阶段一律 fail loud。
 *
 * 允许的输入：
 * - `trustedProxies`：逗号分隔的地址或 CIDR，如 `10.0.0.0/8, 192.168.0.0/16, ::1`
 * - `trustedHops`：非负整数，用于代理地址不固定（云 LB、Pod IP 变化）的场景
 *
 * 两者是**或**的关系，解析后交给 `resolveClientAddress` 判定。
 */

export interface ParseTrustedProxyConfigInput {
  trustedProxies?: string | undefined;
  trustedHops?: string | number | undefined;
}

export const TRUSTED_PROXIES_ENV = "LUAN_SERVER_TRUSTED_PROXIES";
export const TRUSTED_PROXY_HOPS_ENV = "LUAN_SERVER_TRUSTED_PROXY_HOPS";

function isUsableEntry(entry: string): boolean {
  try {
    if (entry.includes("/")) {
      const [range, bits] = ipaddr.parseCIDR(entry);
      const maxBits = range.kind() === "ipv6" ? 128 : 32;
      return bits >= 0 && bits <= maxBits;
    }
    // 复用库的严格解析：`10.0.0.256`、`::1::2` 这类都要判否。
    ipaddr.parse(entry);
    return true;
  } catch {
    return false;
  }
}

export function parseTrustedProxyConfig(
  input: ParseTrustedProxyConfigInput,
): TrustedProxyConfig | undefined {
  const entries = (input.trustedProxies ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  const invalid = entries.filter((entry) => !isUsableEntry(entry));
  if (invalid.length > 0) {
    throw new Error(
      `Invalid trusted proxy entries: ${invalid.join(", ")}. ` +
        "Use an IP address or CIDR (e.g. 10.0.0.0/8, 192.168.0.0/16, ::1).",
    );
  }

  let hops: number | undefined;
  const rawHops = input.trustedHops;
  if (rawHops !== undefined && rawHops !== "") {
    const parsed = typeof rawHops === "number" ? rawHops : Number(String(rawHops).trim());
    if (!Number.isInteger(parsed) || parsed < 0) {
      throw new Error(
        `Invalid trusted proxy hop count: ${String(rawHops)}. Expected a non-negative integer.`,
      );
    }
    hops = parsed;
  }

  if (entries.length === 0 && (hops === undefined || hops === 0)) return undefined;
  return {
    ...(entries.length > 0 ? { trustedProxies: entries } : {}),
    ...(hops === undefined || hops === 0 ? {} : { trustedHops: hops }),
  };
}
