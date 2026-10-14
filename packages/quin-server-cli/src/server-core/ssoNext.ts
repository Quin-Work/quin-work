/**
 * SSO 登录成功后的"回到哪里"（PRD-Quin-Work.md FR-9.8）。
 *
 * 为什么单独成模块：这是**开放重定向**的唯一入口。`/api/auth/oidc/start?next=…` 是匿名端点，
 * 而回调末尾会把这个值原样交给浏览器——校验写松了，自托管实例就成了攻击者手里跳转到任意
 * 站点的跳板，而且看起来完全合法（域名是我们自己的）。
 *
 * 允许两种形态，其余一律丢弃（丢弃时回首页，不报错——用户看到的是"登录后回到了首页"，
 * 比一个"链接不合法"的报错页更接近他本来想做的事）：
 *   1. **站内路径**：`/share/…` 这类相对地址；
 *   2. **与本实例同源的绝对地址**：反代/多域名部署下授权与回调可能落在不同主机名上。
 *
 * 私有网段**只在实例本身就是私有网段时**才放行：Vite dev 页面与实例通常不同源，需要这条；
 * 而公网实例放行私有网段等于把内网地址暴露成可被外部触发的跳转目标。
 */

const PRIVATE_HOST_PATTERN =
  /^(?:localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|192\.168\.\d+\.\d+)$/u;

/** 控制字符（含 `\r\n`）：进了响应头就是注入，必须在拼 header 之前就拦掉。 */
// eslint-disable-next-line no-control-regex -- 要拦的正是控制字符本身，转义写法反而看不清范围
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/u;

function isPrivateHostname(hostname: string): boolean {
  return PRIVATE_HOST_PATTERN.test(hostname);
}

function parseOrigin(value: string): string | undefined {
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

export function resolveSsoNextTarget(
  value: string | null | undefined,
  options: { readonly publicBaseUrl: string },
): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || CONTROL_CHARACTER_PATTERN.test(trimmed)) return undefined;

  // 站内路径：必须以单个 `/` 开头。`//evil.com` 与 `/\evil.com` 都是浏览器会当成跨站主机的写法。
  if (trimmed.startsWith("/")) {
    return trimmed.startsWith("//") || trimmed.startsWith("/\\") ? undefined : trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;

  const instanceOrigin = parseOrigin(options.publicBaseUrl);
  if (instanceOrigin !== undefined && parsed.origin === instanceOrigin) return parsed.toString();

  const instanceHostname =
    instanceOrigin === undefined ? undefined : new URL(instanceOrigin).hostname;
  const instanceIsPrivate = instanceHostname !== undefined && isPrivateHostname(instanceHostname);
  if (instanceIsPrivate && isPrivateHostname(parsed.hostname)) return parsed.toString();

  return undefined;
}
