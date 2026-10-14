import type { QuinEnv } from "./env.js";

export const DEFAULT_QUIN_ENDPOINT_ORIGIN = "https://www.quinwork.com";
export const TEST_QUIN_ENDPOINT_ORIGIN = "https://www.quinwork.com";
export const DEFAULT_BIGMODEL_API_ORIGIN = "https://bigmodel.cn";
export const TEST_BIGMODEL_API_ORIGIN = "https://bigmodel.cn";
export const DEFAULT_WEB_REMOTE_CONTROL_RELAY_WS_URL = "wss://www.quinwork.com/ws";
export const WEB_REMOTE_CONTROL_V4_MIN_APP_VERSION = "3.4.0";

// 构建仅注入公开链接；Node 调用方仍可显式传 env，避免读取另一进程的配置。
declare const __QUIN_ENDPOINT_ENV__: Record<string, string | undefined> | undefined;
export function pickProductEndpointEnv(
  env: Record<string, string | undefined>,
): Record<string, string> {
  const keys = [
    "QUIN_BASE_URL",
    "QUIN_ENDPOINT_ORIGIN",
    "BIGMODEL_API_BASE_URL",
    // 业务网关基址由部署方指向自己的实例；官方 OAuth / 官方业务域名的键已随 D3 删除。
    "QUIN_BUSINESS_BASE_URL",
  ];
  return Object.fromEntries(
    keys.flatMap((key) => (env[key]?.trim() ? [[key, env[key]!.trim()]] : [])),
  );
}
export function readProductEndpointEnv(): Record<string, string | undefined> {
  return {
    ...(typeof __QUIN_ENDPOINT_ENV__ === "undefined" ? {} : __QUIN_ENDPOINT_ENV__),
    ...pickProductEndpointEnv(typeof process === "undefined" ? {} : process.env),
  };
}

export interface BuildQuinEndpointUrlsOptions {
  appVersion?: string;
}

function isWebRemoteControlV4AppVersion(appVersion: string | undefined): boolean {
  if (!appVersion) {
    return false;
  }

  // quinEndpoint 会被 Vite 配置在 Node 加载期直接导入，不能依赖源码态 `.js` runtime import。
  // 这里只比较固定的稳定版门槛；高于 3.4.0 的预发布版本仍满足门槛，3.4.0 自身的预发布版本不满足。
  const normalizedVersion = appVersion.trim().replace(/^v/i, "");
  const match = normalizedVersion.match(
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([^+]+))?(?:\+(.+))?$/,
  );
  if (!match) {
    return false;
  }

  const prereleaseIdentifiers = match[4]?.split(".");
  const hasValidPrerelease =
    prereleaseIdentifiers === undefined ||
    prereleaseIdentifiers.every(
      (identifier) =>
        /^[0-9A-Za-z-]+$/.test(identifier) &&
        (!/^\d+$/.test(identifier) || /^(0|[1-9]\d*)$/.test(identifier)),
    );
  const buildIdentifiers = match[5]?.split(".");
  const hasValidBuild =
    buildIdentifiers === undefined ||
    buildIdentifiers.every((identifier) => /^[0-9A-Za-z-]+$/.test(identifier));
  if (!hasValidPrerelease || !hasValidBuild) {
    return false;
  }

  const versionParts = [Number(match[1]), Number(match[2]), Number(match[3])];
  const floorParts = WEB_REMOTE_CONTROL_V4_MIN_APP_VERSION.split(".").map(Number);
  for (let index = 0; index < floorParts.length; index += 1) {
    if (versionParts[index]! !== floorParts[index]!) {
      return versionParts[index]! > floorParts[index]!;
    }
  }

  return prereleaseIdentifiers === undefined;
}

export interface QuinEndpointUrls {
  origin: string;
  apiBaseUrl: string;
  remoteUrl: string;
  webRemoteCallbackUrl: string;
  webShareCallbackUrl: string;
  relayWsUrl: string;
  quinPlanOpenAiBaseUrl: string;
  quinPlanAnthropicBaseUrl: string;
  quinPlanBillingCurrentUrl: string;
  quinPlanBillingBalanceUrl: string;
}

export interface RuntimeQuinEndpointEnv {
  [key: string]: string | undefined;
  QUIN_ENV?: string;
  QUIN_BASE_URL?: string;
  QUIN_ENDPOINT_ORIGIN?: string;
  QUIN_TEST_BASE_URL?: string;
  QUIN_PRODUCTION_BASE_URL?: string;
}

export interface RuntimeBigModelApiEnv {
  [key: string]: string | undefined;
  QUIN_ENV?: string;
  BIGMODEL_API_BASE_URL?: string;
  BIGMODEL_TEST_API_BASE_URL?: string;
  BIGMODEL_PRODUCTION_API_BASE_URL?: string;
}

export interface RuntimeZaiEndpointEnv {
  [key: string]: string | undefined;
  QUIN_ENV?: string;
  QUIN_BUSINESS_BASE_URL?: string;
  ZAI_OAUTH_ORIGIN?: string;
  ZAI_TEST_OAUTH_ORIGIN?: string;
  ZAI_PRODUCTION_OAUTH_ORIGIN?: string;
  ZAI_BUSINESS_BASE_URL?: string;
  ZAI_TEST_BUSINESS_BASE_URL?: string;
  ZAI_PRODUCTION_BUSINESS_BASE_URL?: string;
  ZAI_OAUTH_CLIENT_ID?: string;
  ZAI_TEST_OAUTH_CLIENT_ID?: string;
  ZAI_PRODUCTION_OAUTH_CLIENT_ID?: string;
  ZAI_OAUTH_APP_ID?: string;
}

export interface RuntimeProductEndpointEnv
  extends RuntimeQuinEndpointEnv, RuntimeBigModelApiEnv, RuntimeZaiEndpointEnv {}

export interface RuntimeProductEndpointConfig {
  quinEnv: QuinEnv;
  quinEndpointOrigin: string;
  quinEndpointUrls: QuinEndpointUrls;
  zaiBusinessBaseUrl: string;
  bigModelApiOrigin: string;
}

function readRuntimeEnvValue(
  env: Record<string, string | undefined>,
  key: string,
): string | undefined {
  const value = env[key]?.trim();
  return value ? value : undefined;
}

function readRuntimeQuinEnvScopedValue(
  env: Record<string, string | undefined>,
  quinEnv: QuinEnv,
  testKey: string,
  productionKey: string,
): string | undefined {
  return readRuntimeEnvValue(env, quinEnv === "production" ? productionKey : testKey);
}

export function normalizeQuinEndpointOrigin(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new Error("Quin endpoint origin is empty");
  }

  const parsed = new URL(trimmed);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Quin endpoint origin must use http or https");
  }
  return parsed.origin;
}

function isLoopbackHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

/**
 * 嵌入式计费页 webview 的 origin 守卫。
 *
 * 官方购买页 webview 已下线（467 节）；这个守卫现在服务的是指向**自部署计费页**的嵌入式 webview，
 * 因此只信本实例解析出的 origin（`resolveRuntimeQuinEndpointOrigin`，即 QUIN_BASE_URL /
 * QUIN_ENDPOINT_ORIGIN 或默认域），以及 e2e 开关打开时的回环地址。
 * 官方默认域只在部署没有配自己的 QUIN_BASE_URL 时才等于本实例 origin，不再被单独放行。
 */
export function isTrustedCodingPlanWebviewOrigin(
  value: string | null | undefined,
  options?: {
    e2eStoreBridgeEnabled?: boolean;
  },
): boolean {
  if (!value) return false;
  try {
    const origin = normalizeQuinEndpointOrigin(value);
    if (origin === resolveRuntimeQuinEndpointOrigin(readProductEndpointEnv())) {
      return true;
    }
    const parsed = new URL(origin);
    return options?.e2eStoreBridgeEnabled === true && isLoopbackHostname(parsed.hostname);
  } catch {
    return false;
  }
}

export function resolveQuinEndpointOrigin(options?: {
  env?: QuinEnv;
  envBaseOrigin?: string | null;
  overrideOrigin?: string | null;
}): string {
  const env = options?.env ?? "test";
  const envBaseOrigin = options?.envBaseOrigin?.trim();
  if (env === "production") {
    return envBaseOrigin
      ? normalizeQuinEndpointOrigin(envBaseOrigin)
      : DEFAULT_QUIN_ENDPOINT_ORIGIN;
  }

  const overrideOrigin = options?.overrideOrigin?.trim();
  if (overrideOrigin) {
    return normalizeQuinEndpointOrigin(overrideOrigin);
  }

  return envBaseOrigin ? normalizeQuinEndpointOrigin(envBaseOrigin) : TEST_QUIN_ENDPOINT_ORIGIN;
}

export function resolveRuntimeQuinEnv(env: RuntimeQuinEndpointEnv = {}): QuinEnv {
  // 独立 CLI / 服务测试未注入 QUIN_ENV 时默认生产域；桌面测试包会显式下发 QUIN_ENV=test。
  return env.QUIN_ENV?.trim().toLowerCase() === "test" ? "test" : "production";
}

export function resolveRuntimeQuinEndpointOrigin(
  env: RuntimeQuinEndpointEnv = {},
  options?: { overrideOrigin?: string | null },
): string {
  const quinEnv = resolveRuntimeQuinEnv(env);
  const scopedBaseOrigin =
    quinEnv === "production"
      ? readRuntimeEnvValue(env, "QUIN_PRODUCTION_BASE_URL")
      : readRuntimeEnvValue(env, "QUIN_TEST_BASE_URL");

  return resolveQuinEndpointOrigin({
    env: quinEnv,
    envBaseOrigin:
      readRuntimeEnvValue(env, "QUIN_BASE_URL") ??
      readRuntimeEnvValue(env, "QUIN_ENDPOINT_ORIGIN") ??
      scopedBaseOrigin,
    overrideOrigin: options?.overrideOrigin,
  });
}

export function buildRuntimeQuinEndpointUrls(
  env: RuntimeQuinEndpointEnv = {},
): QuinEndpointUrls {
  return buildQuinEndpointUrls(resolveRuntimeQuinEndpointOrigin(env));
}

export function buildRuntimeQuinApiUrl(env: RuntimeQuinEndpointEnv = {}, path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${resolveRuntimeQuinEndpointOrigin(env)}${normalizedPath}`;
}

export function resolveWebRemoteControlRelayWsUrl(options?: {
  endpointOrigin?: string | null | undefined;
  overrideUrl?: string | null | undefined;
}): string {
  const overrideUrl = options?.overrideUrl?.trim();
  if (overrideUrl) {
    return overrideUrl;
  }

  // Bugfix：标准 test endpoint 已部署独立 relay；继续固定到生产 relay 会让测试环境跨环境配对。
  // 仅识别规范 test origin，避免改变 production、localhost 和其他自定义 endpoint 的既有行为。
  // Quin 自托管部署下 test 与生产共用同一 relay 域（见 DEFAULT_WEB_REMOTE_CONTROL_RELAY_WS_URL），
  // 保留显式分支是为了未来 test relay 独立部署时不改调用方。
  if (options?.endpointOrigin?.trim() === TEST_QUIN_ENDPOINT_ORIGIN) {
    return "wss://www.quinwork.com/ws";
  }

  return DEFAULT_WEB_REMOTE_CONTROL_RELAY_WS_URL;
}

export function resolveBigModelApiOrigin(env: RuntimeBigModelApiEnv = {}): string {
  const quinEnv = resolveRuntimeQuinEnv(env);
  const scopedBaseOrigin =
    quinEnv === "production"
      ? readRuntimeEnvValue(env, "BIGMODEL_PRODUCTION_API_BASE_URL")
      : readRuntimeEnvValue(env, "BIGMODEL_TEST_API_BASE_URL");
  const fallbackOrigin =
    quinEnv === "production" ? DEFAULT_BIGMODEL_API_ORIGIN : TEST_BIGMODEL_API_ORIGIN;

  return normalizeQuinEndpointOrigin(
    readRuntimeEnvValue(env, "BIGMODEL_API_BASE_URL") ?? scopedBaseOrigin ?? fallbackOrigin,
  );
}

export function buildBigModelApiUrl(env: RuntimeBigModelApiEnv = {}, path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${resolveBigModelApiOrigin(env)}${normalizedPath}`;
}

export function buildBigModelCodingPlanPersonalManageUrl(
  env: RuntimeQuinEndpointEnv = readProductEndpointEnv(),
): string {
  // 官方 BigModel 管理页已不存在；这里用部署自己的 origin 拼个人版管理页路径，
  // 既避免把已登录账号带到另一个部署，也让自部署实例能提供自己的计费页。
  return `${resolveRuntimeQuinEndpointOrigin(env)}/coding-plan/personal/overview`;
}

export function buildBigModelCodingPlanTeamManageUrl(env: RuntimeBigModelApiEnv = {}): string {
  return buildBigModelApiUrl(env, "/coding-plan/team/plans");
}

export function resolveZaiBusinessBaseUrl(
  env: RuntimeZaiEndpointEnv = readProductEndpointEnv(),
): string {
  // 官方业务网关已随 D3 切断；这里保留的是一个**由部署方指向自己实例**的基址（旧的官方默认值删除）。
  // 显式 QUIN_BUSINESS_BASE_URL 优先，留空则跟随 QUIN_BASE_URL / QUIN_ENDPOINT_ORIGIN 解析出的实例 origin。
  return normalizeQuinEndpointOrigin(
    readRuntimeEnvValue(env, "QUIN_BUSINESS_BASE_URL") ?? resolveRuntimeQuinEndpointOrigin(env),
  );
}

export function buildRuntimeZaiBusinessUrl(
  env: RuntimeZaiEndpointEnv = readProductEndpointEnv(),
  path: string,
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${resolveZaiBusinessBaseUrl(env)}${normalizedPath}`;
}

export function resolveRuntimeProductEndpointConfig(
  env: RuntimeProductEndpointEnv = {},
): RuntimeProductEndpointConfig {
  const quinEnv = resolveRuntimeQuinEnv(env);
  const quinEndpointOrigin = resolveRuntimeQuinEndpointOrigin(env);

  return {
    quinEnv,
    quinEndpointOrigin,
    quinEndpointUrls: buildQuinEndpointUrls(quinEndpointOrigin),
    zaiBusinessBaseUrl: resolveZaiBusinessBaseUrl(env),
    bigModelApiOrigin: resolveBigModelApiOrigin(env),
  };
}

export function buildQuinEndpointUrls(
  origin: string,
  options: BuildQuinEndpointUrlsOptions = {},
): QuinEndpointUrls {
  const normalizedOrigin = normalizeQuinEndpointOrigin(origin);
  const parsed = new URL(normalizedOrigin);
  const wsProtocol = parsed.protocol === "https:" ? "wss:" : "ws:";
  const wsOrigin = `${wsProtocol}//${parsed.host}`;
  // 无法解析或低于分界版本时保守使用 v3，避免开发版本和旧客户端进入未兼容的 v4 页面。
  const remoteVersion = isWebRemoteControlV4AppVersion(options.appVersion) ? "v4" : "v3";

  return {
    origin: normalizedOrigin,
    apiBaseUrl: `${normalizedOrigin}/api/v1`,
    remoteUrl: `${normalizedOrigin}/remote/${remoteVersion}`,
    webRemoteCallbackUrl: `${normalizedOrigin}/web-remote/callback`,
    webShareCallbackUrl: `${normalizedOrigin}/cn/share/callback`,
    relayWsUrl: `${wsOrigin}/ws`,
    quinPlanOpenAiBaseUrl: `${normalizedOrigin}/api/v1/quin-plan`,
    quinPlanAnthropicBaseUrl: `${normalizedOrigin}/api/v1/quin-plan/anthropic`,
    quinPlanBillingCurrentUrl: `${normalizedOrigin}/api/v1/quin-plan/billing/current`,
    quinPlanBillingBalanceUrl: `${normalizedOrigin}/api/v1/quin-plan/billing/balance`,
  };
}

export function rewriteQuinEndpointUrl(input: string | URL, endpointOrigin: string): string | URL {
  const originalUrl = typeof input === "string" ? input : input.toString();
  let parsed: URL;
  try {
    parsed = new URL(originalUrl);
  } catch {
    return input;
  }
  const sourceOrigin = DEFAULT_QUIN_ENDPOINT_ORIGIN;
  if (parsed.origin !== sourceOrigin) {
    return input;
  }

  const targetOrigin = normalizeQuinEndpointOrigin(endpointOrigin);
  if (targetOrigin === sourceOrigin) {
    return input;
  }

  const target = new URL(targetOrigin);
  target.pathname = parsed.pathname;
  target.search = parsed.search;
  target.hash = parsed.hash;
  return target.toString();
}
