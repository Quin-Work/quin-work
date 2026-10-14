/**
 * 发现文档与 JWKS 的获取与缓存（PRD-Quin-Work.md FR-9.8）。
 *
 * 两个必须缓存的理由，加上两个必须能刷新的理由：
 *
 * **缓存**：① 每次登录都去拉一遍发现文档，等于把 IdP 的可用性接进我们的登录路径；
 * ② IdP 会对同一来源的高频拉取限流（Entra 尤其明显），限流一旦触发，表现是所有登录一起失败。
 *
 * **刷新**：① **密钥轮换**——IdP 换了签名密钥后，手里的 JWKS 会验不过任何新令牌，
 * 而"验签失败"与"令牌是伪造的"长得一模一样（见 `verifyIdToken` 的 reason），所以调用方
 * 要能在验签失败后**强制刷新一次**再重试；② 缓存不能永远用旧值。
 *
 * 并发去重（single-flight）不是优化而是正确性：冷启动后的并发登录不该打出 N 个请求。
 * 失败**不缓存**——缓存一次失败会让一次网络抖动变成一分钟的登录不可用。
 */

import type { OidcJwk } from "./idToken.js";
import { validateDiscoveryDocument, type OidcDiscoveryDocument } from "./oidcConfig.js";

export interface OidcFetchResponse {
  /** 惰性解析；只在 2xx 时被调用。 */
  json: () => Promise<unknown>;
  status: number;
}

export interface OidcFetch {
  (
    url: string,
    init: {
      readonly body?: string | undefined;
      readonly headers?: Record<string, string>;
      readonly method: string;
    },
  ): Promise<OidcFetchResponse>;
}

/** 发现文档的缓存时长。它变化很慢（端点基本不动），12 小时足够新。 */
export const OIDC_DISCOVERY_TTL_MS = 12 * 60 * 60 * 1000;
/** JWKS 的缓存时长。密钥会轮换，取 1 小时作为上限（轮换靠强制刷新兜底）。 */
export const OIDC_JWKS_TTL_MS = 60 * 60 * 1000;
/**
 * 强制刷新之间的最小间隔。
 *
 * 一个"认真伪造"的令牌会走到"验签失败 → 强制刷新 → 再验 → 还是失败"这条路径；没有这个下限，
 * 一串伪造令牌就能把我们变成对 IdP 的请求放大器。
 */
export const OIDC_MIN_FORCE_REFRESH_INTERVAL_MS = 30 * 1000;
/** 刷新失败后还能继续用旧值的时长上限：网络抖动能扛过去，长期故障必须暴露。 */
export const OIDC_STALE_GRACE_MS = 24 * 60 * 60 * 1000;

export type OidcMetadataResult =
  | { readonly discovery: OidcDiscoveryDocument; readonly ok: true; readonly stale: boolean }
  | { readonly ok: false; readonly reason: string };

export type OidcJwksResult =
  | { readonly keys: readonly OidcJwk[]; readonly ok: true; readonly refreshed: boolean; readonly stale: boolean }
  | { readonly ok: false; readonly reason: string };

export interface OidcDiagnostic {
  readonly level: "info" | "warn";
  readonly message: string;
}

export interface OidcMetadataCacheOptions {
  readonly discoveryTtlMs?: number | undefined;
  readonly fetch: OidcFetch;
  readonly issuer: string;
  readonly jwksTtlMs?: number | undefined;
  readonly minForceRefreshIntervalMs?: number | undefined;
  readonly now?: (() => number) | undefined;
  readonly onDiagnostic?: ((event: OidcDiagnostic) => void) | undefined;
  readonly staleGraceMs?: number | undefined;
  /** 覆盖发现文档地址（测试与私有部署用得上）。 */
  readonly discoveryUrl?: string | undefined;
}

export interface OidcMetadataCache {
  discovery(): Promise<OidcMetadataResult>;
  /**
   * 取 JWKS。`forceRefresh` 用来应对密钥轮换，受最小间隔保护；
   * 结果里的 `refreshed` 说明这次**是否真的**去了网络（调用方可据此决定要不要重试验签）。
   */
  jwks(options?: { readonly forceRefresh?: boolean }): Promise<OidcJwksResult>;
}

interface CacheEntry<T> {
  fetchedAt: number;
  value: T;
}

type ReadResult = { readonly ok: true; readonly value: unknown } | { readonly ok: false; readonly reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** 逐条过滤 JWKS 条目：结构不对的丢掉；一条都不剩时报错（不能"没有密钥"地继续跑）。 */
function readJwksKeys(raw: unknown): { readonly keys: readonly OidcJwk[] } | { readonly reason: string } {
  if (!isRecord(raw) || !Array.isArray(raw["keys"])) return { reason: "JWKS 响应缺少 keys 数组" };
  const keys: OidcJwk[] = [];
  for (const entry of raw["keys"]) {
    if (!isRecord(entry)) continue;
    const kty = entry["kty"];
    if (typeof kty !== "string") continue;
    const readString = (field: string) => (typeof entry[field] === "string" ? { [field]: entry[field] as string } : {});
    keys.push({
      kty,
      ...readString("alg"),
      ...readString("crv"),
      ...readString("e"),
      ...readString("kid"),
      ...readString("n"),
      ...readString("use"),
      ...readString("x"),
      ...readString("y"),
    });
  }
  return keys.length === 0 ? { reason: "JWKS 里没有可用的密钥" } : { keys };
}

export function createOidcMetadataCache(options: OidcMetadataCacheOptions): OidcMetadataCache {
  const now = options.now ?? Date.now;
  const discoveryTtlMs = options.discoveryTtlMs ?? OIDC_DISCOVERY_TTL_MS;
  const jwksTtlMs = options.jwksTtlMs ?? OIDC_JWKS_TTL_MS;
  const minForceRefreshIntervalMs = options.minForceRefreshIntervalMs ?? OIDC_MIN_FORCE_REFRESH_INTERVAL_MS;
  const staleGraceMs = options.staleGraceMs ?? OIDC_STALE_GRACE_MS;
  const discover = options.onDiagnostic ?? (() => undefined);

  let discoveryCache: CacheEntry<OidcDiscoveryDocument> | undefined;
  let jwksCache: CacheEntry<readonly OidcJwk[]> | undefined;
  let discoveryInFlight: Promise<OidcMetadataResult> | undefined;
  let jwksInFlight: Promise<OidcJwksResult> | undefined;

  const readJson = async (url: string): Promise<ReadResult> => {
    let response: OidcFetchResponse;
    try {
      response = await options.fetch(url, { headers: { accept: "application/json" }, method: "GET" });
    } catch (error) {
      return { ok: false, reason: `请求 ${url} 失败：${error instanceof Error ? error.message : String(error)}` };
    }
    if (response.status < 200 || response.status >= 300) {
      return { ok: false, reason: `请求 ${url} 返回 ${response.status}` };
    }
    try {
      return { ok: true, value: await response.json() };
    } catch (error) {
      return { ok: false, reason: `${url} 的响应不是合法 JSON：${error instanceof Error ? error.message : String(error)}` };
    }
  };

  const discoveryUrl = options.discoveryUrl ?? `${options.issuer}/.well-known/openid-configuration`;

  const loadDiscovery = async (): Promise<OidcMetadataResult> => {
    const read = await readJson(discoveryUrl);
    if (!read.ok) return read;
    const checked = validateDiscoveryDocument(read.value, options.issuer);
    if (!checked.ok) return { ok: false, reason: checked.reason };
    discoveryCache = { fetchedAt: now(), value: checked.discovery };
    return { discovery: checked.discovery, ok: true, stale: false };
  };

  const loadJwks = async (url: string): Promise<OidcJwksResult> => {
    const read = await readJson(url);
    if (!read.ok) return read;
    const keys = readJwksKeys(read.value);
    if ("reason" in keys) return { ok: false, reason: keys.reason };
    jwksCache = { fetchedAt: now(), value: keys.keys };
    return { keys: keys.keys, ok: true, refreshed: true, stale: false };
  };

  const readDiscovery = async (): Promise<OidcMetadataResult> => {
    const cached = discoveryCache;
    if (cached && now() - cached.fetchedAt < discoveryTtlMs) {
      return { discovery: cached.value, ok: true, stale: false };
    }
    discoveryInFlight ??= loadDiscovery()
      .catch((error: unknown): OidcMetadataResult => ({
        ok: false,
        reason: `发现文档获取异常：${error instanceof Error ? error.message : String(error)}`,
      }))
      .finally(() => {
        discoveryInFlight = undefined;
      });
    const result = await discoveryInFlight;
    if (result.ok) return result;
    // 拿不到新的就先用旧的（结果里标 stale），总比整段时间没人能登录好；
    // 但超过 staleGrace 必须暴露成失败——长期故障不能被掩盖。
    if (cached && now() - cached.fetchedAt < staleGraceMs) {
      discover({ level: "warn", message: `发现文档刷新失败，继续用缓存：${result.reason}` });
      return { discovery: cached.value, ok: true, stale: true };
    }
    return result;
  };

  const readJwks = async (jwksOptions: { readonly forceRefresh?: boolean } = {}): Promise<OidcJwksResult> => {
    const forceRefresh = jwksOptions.forceRefresh === true;
    const cached = jwksCache;
    const age = cached ? now() - cached.fetchedAt : Number.POSITIVE_INFINITY;
    // 强制刷新也受最小间隔约束（见上面那条说明）。
    const mayRefresh = forceRefresh ? age >= minForceRefreshIntervalMs : age >= jwksTtlMs;
    if (cached && !mayRefresh) {
      return { keys: cached.value, ok: true, refreshed: false, stale: age >= jwksTtlMs };
    }

    jwksInFlight ??= (async (): Promise<OidcJwksResult> => {
      const discovery = await readDiscovery();
      if (!discovery.ok) return { ok: false, reason: discovery.reason };
      return await loadJwks(discovery.discovery.jwks_uri);
    })()
      .catch((error: unknown): OidcJwksResult => ({
        ok: false,
        reason: `JWKS 获取异常：${error instanceof Error ? error.message : String(error)}`,
      }))
      .finally(() => {
        jwksInFlight = undefined;
      });
    const result = await jwksInFlight;
    if (result.ok) return result;
    if (cached && age < staleGraceMs) {
      discover({ level: "warn", message: `JWKS 刷新失败，继续用缓存：${result.reason}` });
      return { keys: cached.value, ok: true, refreshed: false, stale: true };
    }
    return result;
  };

  return { discovery: readDiscovery, jwks: readJwks };
}
