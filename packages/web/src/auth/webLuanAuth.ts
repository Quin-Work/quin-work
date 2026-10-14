import { DEFAULT_LUAN_ENDPOINT_ORIGIN } from "@luan/shared";
import { SESSION_LOGIN_PATHS } from "./sessionLogin.js";

/**
 * 自托管部署的 Web 登录入口与地址解析（PRD-Luan-Work.md FR-4.15：官方 OAuth → 自托管账号 + OIDC）。
 *
 * 浏览器端有**三种运行形态**：同源部署（web 由自托管实例自己发）、独立实例（另配
 * `VITE_LUAN_BASE_URL`）、Vite dev（页面在一个 origin、实例在另一个）。三者的差别只有
 * origin 一处，所以把它收敛在这里；登录逻辑（`webAuthService`）不必再分叉。
 *
 * 端点路径**不在这里重复**：`sessionLogin.ts` 是唯一一张路径表，这里只负责把 baseUrl 接上去。
 * 两份路径表迟早会漂成"登录页能登、分享页登不了"。
 */

export interface WebLuanAuthConfig {
  /** 自托管实例 origin；同源部署时等于页面 origin。 */
  baseUrl: string;
  /** dev 下允许把登录回调送回私有网段的页面（Vite dev server 与实例通常不同源）。 */
  allowDevReturnToRedirect: boolean;
  /** dev 页面的 origin；没有则是 undefined。 */
  devOrigin?: string;
}

interface WebAuthImportMetaEnv {
  VITE_DEV_ORIGIN?: string;
  VITE_LUAN_BASE_URL?: string;
  VITE_LUAN_ENDPOINT_ORIGIN?: string;
  VITE_WEB_REMOTE_ALLOW_DEV_RETURN_TO?: string;
}

/** 登录后要回到的站内路径在 sessionStorage 里的键（跨整页跳转，内存变量撑不住）。 */
export const WEB_AUTH_RETURN_TARGET_KEY = "luan:web:auth:return_target";

/**
 * 分享页登录卡片上的两个入口：实例账号（口令）与实例接的企业身份提供方。
 *
 * 保留**两个**入口不是装饰：有的部署只开了 OIDC（目录托管、口令被禁用），有的还没接 IdP；
 * 只给一个入口时，另一种部署上的用户会被自己的分享挡在外面。
 */
export type WebLoginEntry = "account" | "sso";

const PRIVATE_HOST_PATTERN =
  /^(?:localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|192\.168\.\d+\.\d+)$/;

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/u, "");
}

/** 把配置值规范化成 origin；非法值一律回退到页面 origin，而不是抛错——登录页不该因为一个环境变量打不开。 */
export function resolveWebAuthBaseUrl(env: WebAuthImportMetaEnv = {}, pageOrigin = ""): string {
  const candidates = [env.VITE_LUAN_BASE_URL, env.VITE_LUAN_ENDPOINT_ORIGIN];
  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (!trimmed) continue;
    try {
      return new URL(trimmed).origin;
    } catch {
      continue;
    }
  }
  return pageOrigin.trim() ? trimTrailingSlash(pageOrigin.trim()) : DEFAULT_LUAN_ENDPOINT_ORIGIN;
}

export function createWebLuanAuthConfig(
  env: WebAuthImportMetaEnv = {},
  pageOrigin = "",
): WebLuanAuthConfig {
  const devOrigin = env.VITE_DEV_ORIGIN?.trim().replace(/\/+$/u, "");
  return {
    baseUrl: resolveWebAuthBaseUrl(env, pageOrigin),
    allowDevReturnToRedirect: env.VITE_WEB_REMOTE_ALLOW_DEV_RETURN_TO === "true",
    ...(devOrigin ? { devOrigin } : {}),
  };
}

const env = ((import.meta as ImportMeta & { env?: WebAuthImportMetaEnv }).env ??
  {}) as WebAuthImportMetaEnv;

export const WEB_LUAN_AUTH_CONFIG: WebLuanAuthConfig = createWebLuanAuthConfig(
  env,
  typeof window === "undefined" ? "" : window.location.origin,
);

/** 把实例上的相对端点拼成绝对地址（同源部署下就是相对地址，浏览器照样发得出去）。 */
export function webAuthEndpointUrl(config: WebLuanAuthConfig, path: string): string {
  return `${trimTrailingSlash(config.baseUrl)}${path}`;
}

export function buildSessionUrl(config: WebLuanAuthConfig): string {
  return webAuthEndpointUrl(config, SESSION_LOGIN_PATHS.session);
}

export function buildLogoutUrl(config: WebLuanAuthConfig): string {
  return webAuthEndpointUrl(config, SESSION_LOGIN_PATHS.logout);
}

export function buildSsoStartUrl(config: WebLuanAuthConfig, next?: string): string {
  const base = webAuthEndpointUrl(config, SESSION_LOGIN_PATHS.oidcStart);
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
}

/**
 * 登录后要回到哪里：只认**站内路径**，或（dev 下）私有网段的 http(s) 页面。
 *
 * 这是开放重定向的唯一一道闸门：服务端还会再校验一次，但客户端先拒掉能避免把用户带出去再回来。
 */
export function sanitizeWebReturnTarget(
  value: string | undefined,
  options: { allowDevOrigin?: string; currentOrigin?: string } = {},
): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return undefined;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;

  // 同源绝对地址降级成路径：反代/多域名部署下页面可能从另一个主机名被打开。
  if (options.currentOrigin !== undefined && parsed.origin === options.currentOrigin) {
    return `${parsed.pathname}${parsed.search}`;
  }
  // dev 跨 origin 只能去**私有网段**：这条口子是给 Vite dev server 与实例不同源用的，
  // 配错一个 devOrigin 就能把它变成"跳去任意站点"。
  if (
    options.allowDevOrigin !== undefined &&
    parsed.origin === options.allowDevOrigin &&
    PRIVATE_HOST_PATTERN.test(parsed.hostname)
  ) {
    return parsed.toString();
  }
  return undefined;
}

interface ReturnTargetStorage {
  getItem: (key: string) => string | null;
  removeItem: (key: string) => void;
  setItem: (key: string, value: string) => void;
}

export type { ReturnTargetStorage };

function defaultStorage(): ReturnTargetStorage | null {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    // 隐私模式下访问 sessionStorage 会抛：记不住返回位置是可接受的降级，不该让登录失败。
    return null;
  }
}

export function rememberReturnTarget(
  target: string | undefined,
  storage: ReturnTargetStorage | null = defaultStorage(),
): void {
  const sanitized = sanitizeWebReturnTarget(target);
  if (!sanitized || !storage) return;
  try {
    storage.setItem(WEB_AUTH_RETURN_TARGET_KEY, sanitized);
  } catch {
    // 配额满或被禁用：同上，降级即可。
  }
}

export function takeReturnTarget(
  storage: ReturnTargetStorage | null = defaultStorage(),
): string | undefined {
  if (!storage) return undefined;
  try {
    const stored = storage.getItem(WEB_AUTH_RETURN_TARGET_KEY) ?? undefined;
    storage.removeItem(WEB_AUTH_RETURN_TARGET_KEY);
    return sanitizeWebReturnTarget(stored);
  } catch {
    return undefined;
  }
}
