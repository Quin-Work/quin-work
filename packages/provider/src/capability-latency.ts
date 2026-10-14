import type { ProviderCapability } from "./config/provider-data-schema.js";
import type { ProviderId } from "./config/ids.js";
import type { CapabilityAttemptResult } from "./capability-fallback.js";

/**
 * 能力级实测延迟账本（PRD-Quin-Work.md FR-10.7 的 `fastest` 策略）。
 *
 * ## 为什么需要它
 *
 * 路由策略里 `cheapest` 有价格表可查，`fastest` 在此之前**没有任何延迟事实**——
 * 于是代码里干脆没有这个策略（宁可少一个，也不编一个假排序）。本模块把那份事实补上：
 * 每次真实的出网尝试成功之后记一条耗时，路由按**中位数**取用。
 *
 * ## 四条口径（都是取舍，不是巧合）
 *
 * 1. **只记成功**。失败很快，但它快的原因是没有真的干活；把失败当"快"会把用户路由到
 *    一个总是失败、偶尔成功的 provider 上。"失败之后换谁"是 FR-10.8 降级链的事，
 *    延迟账本不替它做决定。
 * 2. **中位数，不是平均**。一次网络抖动能把平均值拉到几倍，而中位数对离群值不敏感——
 *    路由要的是"这家平时多快"。
 * 3. **样本不足就不给数**。少于 `minSamples`（默认 3）条时返回 `undefined`，
 *    路由把"未知"排在已知之后（与"未知不是便宜"同一条规则：**未知也不是快**）。
 *    一条样本就下结论，等于让用户的默认 provider 由一次抖动决定。
 * 4. **不落盘，进程内**。这一版只在内存里滚（每个键保留最后 `maxSamplesPerKey` 条）。
 *    冷启动没有样本 → 全部"未知" → 退回用户顺序，行为是安全且可解释的；
 *    跨重启的持久化要另配一份"历史延迟"的存储与过期策略，属于后续工作，
 *    现在做会把"进程内事实"与"磁盘上的旧结论"混成同一份真相。
 *
 * 键是 (能力, provider) 而不是 (能力, 模型)：路由的粒度是 provider 链，
 * 而"哪家快"在一次会话里跨模型也是稳定信号（同一家的网关与配额）。
 */

/** 每个 (能力, provider) 保留的样本数上限：够算中位数，也不会无界增长。 */
export const CAPABILITY_LATENCY_MAX_SAMPLES = 20;

/** 少于这么多条成功样本时不下结论（见文件头口径 3）。 */
export const CAPABILITY_LATENCY_MIN_SAMPLES = 3;

export interface CapabilityLatencySample {
  readonly capability: ProviderCapability;
  readonly durationMs: number;
  readonly observedAt: number;
  readonly providerId: ProviderId;
}

export interface CapabilityLatencySnapshotEntry {
  readonly capability: ProviderCapability;
  readonly medianMs: number | undefined;
  readonly providerId: ProviderId;
  readonly sampleCount: number;
}

export interface CapabilityLatencyLedger {
  /** 记录一次**成功**尝试的耗时；非有限值或非正值被忽略（那是测量错误，不是"极快"）。 */
  record(input: {
    capability: ProviderCapability;
    durationMs: number;
    providerId: ProviderId;
    observedAt?: number | undefined;
  }): void;
  /** 现存的样本条数（未满 `minSamples` 时路由仍不会用它们）。 */
  sampleCount(capability: ProviderCapability, providerId: ProviderId): number;
  /** 中位耗时；样本不足或没有样本时 `undefined`（= 未知，路由排在已知之后）。 */
  medianMs(capability: ProviderCapability, providerId: ProviderId): number | undefined;
  /** 直接注入 `createCapabilityRouting` 的 `fastestLatencyOf`；**绑定过 this**，可自由传递。 */
  readonly lookup: (providerId: ProviderId, capability: ProviderCapability) => number | undefined;
  /** 全部已知键的快照（诊断与后续"延迟明细"界面用），按样本时间稳定输出。 */
  snapshot(): readonly CapabilityLatencySnapshotEntry[];
  /**
   * 导出**原始样本**（落盘用）。
   *
   * 与 `snapshot()` 分开：那个给界面看（中位数 + 条数），这个给持久化用（每条的原始耗时与
   * 观测时间）——过期清理必须按**每条样本**的时间做，只有中位数就无从判断"这条结论有多旧"。
   */
  exportSamples(): readonly CapabilityLatencySample[];
}

/** 中位数：偶数条取中间两个的均值。只接受已过滤过的有效样本。 */
function medianOf(values: readonly number[]): number | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle];
  return (sorted[middle - 1]! + sorted[middle]!) / 2;
}

function keyOf(capability: ProviderCapability, providerId: ProviderId): string {
  // 能力枚举与 provider id 都不含 `\0`，用它比 `:` 更稳（provider id 可能带 `:`，如 URL 形态）。
  return `${capability}\0${providerId}`;
}

export function createCapabilityLatencyLedger(options?: {
  maxSamplesPerKey?: number | undefined;
  minSamples?: number | undefined;
}): CapabilityLatencyLedger {
  const maxSamples = options?.maxSamplesPerKey ?? CAPABILITY_LATENCY_MAX_SAMPLES;
  const minSamples = options?.minSamples ?? CAPABILITY_LATENCY_MIN_SAMPLES;
  const samples = new Map<string, CapabilityLatencySample[]>();

  const medianMs = (capability: ProviderCapability, providerId: ProviderId): number | undefined => {
    const bucket = samples.get(keyOf(capability, providerId));
    if (!bucket || bucket.length < minSamples) return undefined;
    return medianOf(bucket.map((sample) => sample.durationMs));
  };

  return {
    lookup: (providerId, capability) => medianMs(capability, providerId),
    medianMs,
    record(input) {
      if (!Number.isFinite(input.durationMs) || input.durationMs <= 0) return;
      const key = keyOf(input.capability, input.providerId);
      const bucket = samples.get(key) ?? [];
      bucket.push({
        capability: input.capability,
        durationMs: input.durationMs,
        observedAt: input.observedAt ?? Date.now(),
        providerId: input.providerId,
      });
      // 环形保留：超出上限丢最旧的，避免长会话下无界增长。
      if (bucket.length > maxSamples) bucket.splice(0, bucket.length - maxSamples);
      samples.set(key, bucket);
    },
    sampleCount(capability, providerId) {
      return samples.get(keyOf(capability, providerId))?.length ?? 0;
    },
    exportSamples() {
      return [...samples.values()].flat();
    },
    snapshot() {
      const entries: CapabilityLatencySnapshotEntry[] = [];
      for (const [key, bucket] of samples) {
        const latest = bucket[bucket.length - 1];
        if (!latest) continue;
        const [capability, providerId] = key.split("\0") as [ProviderCapability, ProviderId];
        entries.push({
          capability,
          medianMs: medianOf(bucket.map((sample) => sample.durationMs)),
          providerId,
          sampleCount: bucket.length,
        });
      }
      return entries;
    },
  };
}

/**
 * 从宿主收到的 TTFT 事实里取一条"这家 provider 这次首字多快"的样本（FR-10.7 的文本轴）。
 *
 * 为什么取 `outputAt - requestAt`：这是 UI 侧同一个口径（`localTtftRecord` 里的
 * `model_request` 区间）——即"请求发出到产出第一个 token"。用别的差（比如含排队）会把
 * "这家模型快不快"和"本机忙不忙"混在一起，而路由问的是前者。
 *
 * 四种情况**不采样**，每一种都有明确理由：
 * - `excluded` 有值（busy/retry/unsupported/failed/capacity）：这几个标记的存在意义就是
 *   "这次不算数"，样本会污染中位数；
 * - `clockInvalid`：两个时刻不可比，减出来的差值没有意义；
 * - 缺 provider / 缺任一时刻：算不出"哪家多快"；
 * - 差值非正或非有限：测量异常，不是"极快"。
 */
export function textLatencySampleFromFacts(facts: {
  clockInvalid?: boolean | undefined;
  excluded?: string | undefined;
  outputAt?: number | undefined;
  provider?: string | undefined;
  requestAt?: number | undefined;
}): { durationMs: number; providerId: string } | undefined {
  if (facts.excluded !== undefined) return undefined;
  if (facts.clockInvalid === true) return undefined;
  const providerId = facts.provider?.trim();
  if (!providerId) return undefined;
  const { requestAt, outputAt } = facts;
  if (requestAt === undefined || outputAt === undefined) return undefined;
  if (!Number.isFinite(requestAt) || !Number.isFinite(outputAt)) return undefined;
  const durationMs = outputAt - requestAt;
  if (!Number.isFinite(durationMs) || durationMs <= 0) return undefined;
  return { durationMs, providerId };
}

/**
 * 计时一次尝试并把**成功**样本记进账本（见文件头口径 1）。
 *
 * 包装在 `runWithCapabilityFallback` 的 `attempt` 外面而不是里面：端口各自的 `attempt`
 * 里有本地准入判断（有没有端点、声明没声明这个能力），它们不是"这家有多快"的测量，
 * 但它们也不成功、不会被记。真正要量的那一次出网/轮询在 `attempt` 内，耗时的主体就是它。
 *
 * `ledger` 缺省（没有装配账本的宿主，如纯 CLI 的部分装配）时原样转发，不做任何计时——
 * 少一个观测点不影响出网行为，这也让端口不必到处写 `if (deps.latency)`。
 *
 * 时钟可注入（默认 `performance.now()`）：测试要能给出确定的耗时，而不是靠 sleep。
 */
export async function recordCapabilityAttempt<T>(input: {
  attempt: () => Promise<CapabilityAttemptResult<T>>;
  capability: ProviderCapability;
  ledger: CapabilityLatencyLedger | undefined;
  now?: (() => number) | undefined;
  providerId: ProviderId;
}): Promise<CapabilityAttemptResult<T>> {
  if (!input.ledger) return input.attempt();
  const ledger = input.ledger;
  const now = input.now ?? (() => performance.now());
  const startedAt = now();
  const result = await input.attempt();
  if (result.ok) {
    ledger.record({
      capability: input.capability,
      durationMs: now() - startedAt,
      providerId: input.providerId,
    });
  }
  return result;
}
