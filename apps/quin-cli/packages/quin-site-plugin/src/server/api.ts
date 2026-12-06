import type { SitesResult } from "../contract.ts";

/**
 * 自建部署服务配置（与 bootstrap 的 site 命令端点同一套变量语义）：
 * - `QUIN_SITE_BASE_URL`：服务基址 `http(s)://host[:port][/base]`，没有它即「未配置部署服务」；
 * - `QUIN_SITE_TOKEN`：可选凭证，有值时以 `Authorization: Bearer` 发送。
 */
export const SITE_BASE_URL_ENV_KEY = "QUIN_SITE_BASE_URL";
export const SITE_TOKEN_ENV_KEY = "QUIN_SITE_TOKEN";
/** 控制面要求的应用版本头；端点侧也用它，未设置时不发。 */
export const SITE_APP_VERSION_ENV_KEY = "QUIN_APP_VERSION";

export interface SitesServiceConfig {
  /** 规范化后的基址：去掉末尾斜杠，只保留 http(s)。 */
  origin: string;
  token?: string;
}

/**
 * 读部署服务配置。基址缺失或不是 http(s) 时返回 undefined，调用方按
 * `unconfigured` 降级——面板显示「未配置部署服务」，而不是一个含糊的连接失败。
 */
export function readSitesServiceConfig(
  env: Record<string, string | undefined> = process.env,
): SitesServiceConfig | undefined {
  const origin = normalizeOrigin(env[SITE_BASE_URL_ENV_KEY]);
  if (!origin) return undefined;
  const token = env[SITE_TOKEN_ENV_KEY]?.trim();
  return { origin, ...(token ? { token } : {}) };
}

function normalizeOrigin(raw: string | undefined): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
  return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}

export interface SitesApiOptions {
  /** 每次请求现读配置：改了环境变量后下一次轮询就生效，不缓存、不落盘。 */
  resolveConfig?: () => SitesServiceConfig | undefined;
  /** 控制面要求的 X-Quin-App-Version；缺失时不发这个头。 */
  appVersion?: string;
  fetch: typeof globalThis.fetch;
  timeoutMs: number;
}

export type SitesApi = (
  method: "GET" | "PATCH" | "DELETE",
  path: string,
  body?: Record<string, unknown>,
) => Promise<SitesResult>;

/**
 * 部署服务客户端。没有配置服务时直接返回 `unconfigured`，不发请求。
 * 401 不重试：凭证由环境配置，用户改完配置后下一轮轮询自然重试。
 * redirect 设为 manual，3xx 按坏响应处理，避免凭证被带到别的 origin。
 */
export function createSitesApi(options: SitesApiOptions): SitesApi {
  const resolveConfig = options.resolveConfig ?? (() => readSitesServiceConfig());
  return async (method, path, body) => {
    const config = resolveConfig();
    if (!config) return { error: { reason: "unconfigured" } };
    let response: Response;
    try {
      response = await options.fetch(config.origin + path, {
        method,
        headers: {
          Accept: "application/json",
          ...(options.appVersion ? { "X-Quin-App-Version": options.appVersion } : {}),
          ...(config.token ? { Authorization: `Bearer ${config.token}` } : {}),
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        redirect: "manual",
        signal: AbortSignal.timeout(options.timeoutMs),
      });
    } catch {
      return { error: { reason: "network" } };
    }
    if (response.status === 401) return { error: { reason: "unauthenticated" } };
    let envelope: unknown;
    try {
      envelope = await response.json();
    } catch {
      return { error: { reason: "bad_response" } };
    }
    if (!isRecord(envelope) || typeof envelope.code !== "number")
      return { error: { reason: "bad_response" } };
    const logid =
      typeof envelope.logid === "string" && envelope.logid ? envelope.logid : undefined;
    if (envelope.code !== 0)
      return { error: { code: envelope.code, ...(logid ? { logid } : {}) } };
    // deleteSite 成功时省略 data；统一成 null，免得 JSON 序列化后丢掉 data 键、页面认不出成功。
    return { data: envelope.data ?? null };
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
