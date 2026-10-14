import ipaddr from "ipaddr.js";

/**
 * 客户端地址与请求协议的解析（PRD-Luan-Work.md FR-4.5，P0「声明式信任反代」）。
 *
 * 这件事的全部复杂度都在**一个安全判断**上：`X-Forwarded-*` 是客户端可以随意伪造的头。
 * 只有当我们确实知道「请求经过了哪些自己人」时，才允许相信它里面的一部分。
 *
 * 因此本模块的默认行为是**完全不看转发头**——必须由部署方显式声明信任关系
 * （`trustedProxies` 固定地址/CIDR，或 `trustedHops` 跳数），否则一律回落到 socket 对端地址。
 * 这条默认让「忘记配置」的后果是「限流退化成全局」，而不是「攻击者用一个头伪造身份」。
 *
 * 依赖 `ipaddr.js@1.9.1`：与 `@luan/core` 用的是同一个已固定在 lockfile 里的版本，
 * 没有引入新的供应链条目。自己写 IPv6 的 CIDR 比较是这类代码最常见的出错点。
 */

export interface TrustedProxyConfig {
  /** 可信代理的地址或 CIDR（如 `10.0.0.0/8`、`::1`、`::ffff:127.0.0.1`）。 */
  trustedProxies?: readonly string[];
  /**
   * 信任最靠近的 N 跳，用于代理地址不固定（云 LB、Pod IP 变化）的场景。
   * 与 `trustedProxies` 是**或**的关系：任一条命中即认为该跳可信。
   */
  trustedHops?: number;
}

export const FORWARDED_FOR_HEADER = "x-forwarded-for";
export const FORWARDED_PROTO_HEADER = "x-forwarded-proto";

/** 单跳格式：可选端口、可选方括号（IPv6）。 */
function parseAddress(value: string): ipaddr.IPv4 | ipaddr.IPv6 | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) return undefined;

  let candidate = trimmed;
  // `[::1]:443` 与 `192.0.2.1:443` 两种写法都要能剥掉端口。
  const bracketed = /^\[(.+)\](?::\d+)?$/.exec(candidate);
  if (bracketed?.[1]) {
    candidate = bracketed[1];
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    candidate = candidate.slice(0, candidate.lastIndexOf(":"));
  } else if (/^[0-9a-f:]+:\d+$/i.test(candidate) && candidate.split(":").length === 2) {
    // `::1:443` 这类只有一段冒号结尾的写法按 host:port 处理。
    candidate = candidate.slice(0, candidate.lastIndexOf(":"));
  }

  try {
    return canonicalize(ipaddr.parse(candidate));
  } catch {
    return undefined;
  }
}

/**
 * 按家族收窄。
 *
 * 不能靠 `address.kind() === "ipv4"` 直接做判别式收窄：`kind` 在类型声明里是**方法**
 * 而不是字面量属性，TypeScript 不会把它当成 discriminated union 的判别字段。
 */
function isIpv4Address(address: ipaddr.IPv4 | ipaddr.IPv6): address is ipaddr.IPv4 {
  return address.kind() === "ipv4";
}

/**
 * 把「IPv4-mapped IPv6」（`::ffff:10.0.0.1`）还原成 IPv4。
 *
 * 双栈 socket 上 Node 就用这种形式报告对端地址。不统一的话，
 * 同一个地址会因为写法不同而匹配不上 `10.0.0.0/8` 这类配置——
 * 表现为「明明配了可信代理却始终不生效」，且没有任何报错。
 */
function canonicalize(address: ipaddr.IPv4 | ipaddr.IPv6): ipaddr.IPv4 | ipaddr.IPv6 {
  return isIpv4Address(address) || !address.isIPv4MappedAddress()
    ? address
    : address.toIPv4Address();
}

/**
 * 对外返回地址时使用的写法。
 *
 * 比较必须用 `toNormalizedString()`（全展开，可逐段匹配），但**返回给调用方**要用
 * `toString()`：IPv6 的压缩写法（`2001:db8::1`）才是通行形式。
 * 返回值会直接进入审计记录与限流键，全展开形式又长又不像用户认识的地址。
 */
function displayAddress(address: ipaddr.IPv4 | ipaddr.IPv6): string {
  return address.toString();
}

/**
 * 判断地址是否落在某个范围里。
 *
 * 必须按家族分别处理：`match` 在 IPv4 与 IPv6 上是两套重载，
 * 直接传联合类型无法选出重载；而两者家族不同时本来也不该做位匹配。
 */
function addressMatchesRange(
  address: ipaddr.IPv4 | ipaddr.IPv6,
  range: ipaddr.IPv4 | ipaddr.IPv6,
  bits: number,
): boolean {
  if (isIpv4Address(address) && isIpv4Address(range)) return address.match(range, bits);
  if (!isIpv4Address(address) && !isIpv4Address(range)) return address.match(range, bits);
  // 家族不同：只可能通过「规范化字符串完全相等」成立（等价于 /32 或 /128）。
  return address.toNormalizedString() === range.toNormalizedString();
}

function isTrustedAddress(
  address: ipaddr.IPv4 | ipaddr.IPv6,
  entry: string,
): boolean {
  const trimmed = entry.trim();
  if (trimmed.length === 0) return false;

  try {
    if (trimmed.includes("/")) {
      const [range, bits] = ipaddr.parseCIDR(trimmed);
      return addressMatchesRange(address, canonicalize(range), bits as number);
    }
    const parsed = parseAddress(trimmed);
    if (!parsed) return false;
    return parsed.toNormalizedString() === address.toNormalizedString();
  } catch {
    return false;
  }
}

/**
 * 解析真实客户端地址。
 *
 * `X-Forwarded-For` 的语义是**追加**：`client, proxy1, proxy2`。所以从右往左数才是可信的
 * ——最右侧是最靠近我们的那一跳。**从左往右取第一个值是典型的伪造漏洞**：
 * 客户端自己塞一个 `X-Forwarded-For: 1.2.3.4` 就能冒充任意地址。
 */
export function resolveClientAddress(input: {
  forwardedFor?: string | undefined;
  remoteAddress?: string | undefined;
  trust?: TrustedProxyConfig | undefined;
}): string | undefined {
  const peer = input.remoteAddress ? parseAddress(input.remoteAddress) : undefined;
  const trust = input.trust;
  const hasTrust =
    trust !== undefined &&
    ((trust.trustedProxies?.length ?? 0) > 0 || (trust.trustedHops ?? 0) > 0);

  // 未声明信任：完全不看转发头。这是默认路径，也是唯一安全的默认。
  if (!hasTrust || !peer) return peer ? displayAddress(peer) : input.remoteAddress;

  const forwarded = (input.forwardedFor ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  let hopsTrusted = 0;
  let current: ipaddr.IPv4 | ipaddr.IPv6 | undefined = peer;

  const isTrusted = (address: ipaddr.IPv4 | ipaddr.IPv6): boolean => {
    if (trust.trustedProxies?.some((entry) => isTrustedAddress(address, entry))) return true;
    // 跳数信任只对「还剩余的跳数」生效，不能把已经用完的额度重复使用。
    return (trust.trustedHops ?? 0) > hopsTrusted;
  };

  // 从最靠近我们的一跳开始向左走，直到遇到第一个不可信地址——那就是客户端。
  while (current && isTrusted(current)) {
    hopsTrusted += 1;
    const nextEntry = forwarded.pop();
    if (nextEntry === undefined) break;
    const parsed = parseAddress(nextEntry);
    // 中间出现无法解析的条目时**就此停下**：继续向左会把伪造值当成结论，
    // 而当前位置本身就是最后一个可验证的结果。
    if (!parsed) return displayAddress(current);
    current = parsed;
  }

  return current ? displayAddress(current) : undefined;
}

/**
 * 解析对外协议。用于生成分享链接等绝对 URL。
 *
 * 同样只在信任成立时采信 `X-Forwarded-Proto`；且只接受 `http` / `https` 两个值，
 * 其他内容一律回落到 socket 是否加密——这个头会被直接写进用户看到的链接里。
 */
export function resolveRequestProtocol(input: {
  forwardedProto?: string | undefined;
  remoteAddress?: string | undefined;
  secure?: boolean | undefined;
  trust?: TrustedProxyConfig | undefined;
}): "http" | "https" {
  const trust = input.trust;
  const hasTrust =
    trust !== undefined &&
    ((trust.trustedProxies?.length ?? 0) > 0 || (trust.trustedHops ?? 0) > 0);
  // socket 本身加密时无需任何转发头，也不应被转发头降级。
  if (input.secure === true) return "https";
  if (!hasTrust) return "http";

  const peer = input.remoteAddress ? parseAddress(input.remoteAddress) : undefined;
  const peerTrusted =
    peer !== undefined &&
    ((trust.trustedProxies?.some((entry) => isTrustedAddress(peer, entry)) ?? false) ||
      (trust.trustedHops ?? 0) > 0);
  if (!peerTrusted) return "http";

  const candidate = input.forwardedProto?.split(",")[0]?.trim().toLowerCase();
  return candidate === "https" ? "https" : "http";
}
