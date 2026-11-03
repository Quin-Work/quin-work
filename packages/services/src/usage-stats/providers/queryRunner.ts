import { createHash } from "node:crypto";
import type { UsageBalanceAdapter, UsageBalanceSnapshot, UsageQueryCredential } from "./types.js";

/** 套餐额度（account-oauth）缓存 10 分钟；余额缓存 15 分钟。 */
const PLAN_TTL_MS = 10 * 60 * 1000;
const BALANCE_TTL_MS = 15 * 60 * 1000;

/** 连续失败退避：30 秒 / 2 分钟 / 10 分钟，之后维持 10 分钟。 */
const BACKOFF_MS = [30_000, 120_000, 600_000] as const;

/** 同时最多向厂商发起的请求数。 */
const MAX_CONCURRENT = 2;

/** 单次请求超时。 */
const FETCH_TIMEOUT_MS = 10_000;

/** 响应体字符数上限，防止异常大响应拖垮进程。 */
const MAX_BODY_CHARS = 256 * 1024;

type FetchInit = { method?: "GET" | "POST"; headers: Record<string, string>; body?: string };
type FetchJson = (url: string, init: FetchInit) => Promise<unknown>;

interface CacheEntry {
  at: number;
  fingerprint: string;
  snapshot: UsageBalanceSnapshot;
}

interface FailureEntry {
  count: number;
  at: number;
  /** 触发失败的凭据指纹：退避只对同一凭据生效。 */
  fingerprint: string;
}

/**
 * 计算凭据指纹（sha256 前 16 位）。
 * token 与附加凭据（按 key 排序）一并纳入，任一变化都会触发立即重查。
 */
export function fingerprintOf(credential: UsageQueryCredential): string {
  const extras = credential.extras ?? {};
  const pairs = Object.keys(extras)
    .sort()
    .map((key) => [key, extras[key]]);
  return createHash("sha256").update(JSON.stringify([credential.token, pairs])).digest("hex").slice(0, 16);
}

/**
 * 默认 HTTP 实现，遵守 UsageFetchError 约定：
 * - 10s 超时、禁止跟随重定向；
 * - 收到非 2xx 响应时抛带数字 `status` 的错误；
 * - 传输层失败（超时/连接/DNS）保持原始错误，不带 status；
 * - 响应体先做长度守卫再 JSON.parse。
 */
export async function defaultFetchJson(url: string, init: FetchInit): Promise<unknown> {
  const response = await fetch(url, {
    method: init.method ?? "GET",
    headers: init.headers,
    body: init.body,
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    redirect: "error",
  });
  if (!response.ok) {
    throw Object.assign(new Error(`http ${response.status}`), { status: response.status });
  }
  const text = await response.text();
  if (text.length > MAX_BODY_CHARS) {
    throw new Error("response body too large");
  }
  return JSON.parse(text);
}

/** 按连续失败次数取退避时长，超出表长后维持最长档。 */
function backoffMs(count: number): number {
  return BACKOFF_MS[Math.min(count - 1, BACKOFF_MS.length - 1)] ?? BACKOFF_MS[BACKOFF_MS.length - 1]!;
}

/** 查询运行器对外接口：服务层按需注入 fake，测试不必真发 HTTP。 */
export interface UsageBalanceRunner {
  query(input: QueryInput): Promise<UsageBalanceSnapshot>;
}

export function createUsageBalanceRunner(
  options: { now?: () => number; fetchJson?: FetchJson } = {},
): UsageBalanceRunner {
  const now = options.now ?? (() => Date.now());
  const fetchJson = options.fetchJson ?? defaultFetchJson;
  const cache = new Map<string, CacheEntry>();
  const failures = new Map<string, FailureEntry>();
  const inflight = new Map<string, Promise<UsageBalanceSnapshot>>();
  /** 每个 key 最近一次发起请求的指纹，用于丢弃慢返回的旧凭据结果（M1）。 */
  const latestFingerprint = new Map<string, string>();

  // 简易信号量：槽位在 release 时直接转交，避免唤醒竞态导致超限。
  let active = 0;
  const waiters: Array<() => void> = [];

  async function acquire(): Promise<void> {
    if (active < MAX_CONCURRENT) {
      active += 1;
      return;
    }
    await new Promise<void>((resolve) => waiters.push(resolve));
  }

  function release(): void {
    const next = waiters.shift();
    if (next) next();
    else active -= 1;
  }

  /** 不可用快照：没有可用缓存时的兜底结果，kind 跟随适配器的凭据模式。 */
  function unavailable(input: QueryInput): UsageBalanceSnapshot {
    return {
      providerId: input.providerId,
      adapterId: input.adapter.id,
      kind: input.adapter.credential === "account-oauth" ? "plan" : "balance",
      fetchedAt: now(),
      unavailableReason: "network",
    };
  }

  /** 记录一次失败（按凭据指纹），供退避判定使用。 */
  function recordFailure(key: string, fingerprint: string): void {
    const previous = failures.get(key);
    // 换凭据后从 1 重新计数，避免新凭据继承旧凭据的退避档位
    const count = previous && previous.fingerprint === fingerprint ? previous.count + 1 : 1;
    failures.set(key, { count, at: now(), fingerprint });
  }

  /** 真正发起查询并维护缓存/失败计数；异常一律吞掉，按 network 兜底。 */
  async function execute(input: QueryInput, key: string, fingerprint: string): Promise<UsageBalanceSnapshot> {
    latestFingerprint.set(key, fingerprint);
    await acquire();
    try {
      const snapshot = await input.adapter.query({
        providerId: input.providerId,
        baseUrl: input.baseUrl,
        credential: input.credential,
        fetchJson,
      });
      // 慢返回且凭据已被换掉：不回写缓存/失败表，避免旧结果覆盖新凭据结果（M1）。
      if (latestFingerprint.get(key) !== fingerprint) return snapshot;
      // 适配器以「返回快照」表达失败（Tasks 8-10 契约）：不缓存、不动成功余额，只记失败。
      if (snapshot.unavailableReason !== undefined) {
        recordFailure(key, fingerprint);
        const cached = cache.get(key);
        return cached && cached.fingerprint === fingerprint
          ? { ...cached.snapshot, stale: true }
          : snapshot;
      }
      cache.set(key, { at: now(), fingerprint, snapshot });
      failures.delete(key);
      return snapshot;
    } catch {
      if (latestFingerprint.get(key) === fingerprint) recordFailure(key, fingerprint);
      // 抛错路径同样回退到同指纹的上次成功快照（标记 stale），避免丢失可用数据。
      const cached = cache.get(key);
      return cached && cached.fingerprint === fingerprint
        ? { ...cached.snapshot, stale: true }
        : unavailable(input);
    } finally {
      release();
    }
  }

  async function query(input: QueryInput): Promise<UsageBalanceSnapshot> {
    const key = `${input.adapter.id}:${input.providerId}`;
    const fingerprint = fingerprintOf(input.credential);
    const cached = cache.get(key);
    const ttl = input.adapter.credential === "account-oauth" ? PLAN_TTL_MS : BALANCE_TTL_MS;

    // 同凭据且在 TTL 内 → 直接命中缓存。
    if (cached && cached.fingerprint === fingerprint && now() - cached.at < ttl) {
      return cached.snapshot;
    }

    // 退避期内不请求：有同凭据快照则标记 stale 返回，否则返回 network 占位。
    // 只比较失败记录自身的指纹：换凭据立即重查，同凭据连续失败必走退避（I1）。
    const failure = failures.get(key);
    if (failure && failure.fingerprint === fingerprint && now() - failure.at < backoffMs(failure.count)) {
      return cached && cached.fingerprint === fingerprint
        ? { ...cached.snapshot, stale: true }
        : unavailable(input);
    }

    // 同一 key + 凭据的并发请求合流，避免重复打厂商接口。
    const inflightKey = `${key}:${fingerprint}`;
    const pending = inflight.get(inflightKey);
    if (pending) return pending;

    const task = execute(input, key, fingerprint).finally(() => {
      inflight.delete(inflightKey);
    });
    inflight.set(inflightKey, task);
    return task;
  }

  return { query };
}

/** 运行器查询入参。 */
interface QueryInput {
  adapter: UsageBalanceAdapter;
  providerId: string;
  baseUrl?: string;
  credential: UsageQueryCredential;
}
