import {
  createCapabilityLatencyLedger,
  type CapabilityLatencyLedger,
  type CapabilityLatencySample,
} from "./capability-latency.js";

/**
 * 能力延迟账本的落盘与恢复（PRD-Luan-Work.md FR-10.7 的 `fastest`）。
 *
 * 为什么需要它：账本原本只活在进程内，重启即空——而 `fastest` 要攒够样本（默认 3 条）
 * 才敢下结论，于是**每次重启都要重新冷启动**，用户体感就是"这个策略时灵时不灵"。
 *
 * 三条口径：
 *
 * 1. **过期即丢**。延迟是时效性很强的事实：一台机器换网络、provider 扩容、模型换代，
 *    三个月前的样本已不代表现在。默认保留 7 天（`maxAgeMs`），超龄条目在**读取时**丢弃，
 *    而不是靠写入端清理——写入端可能很久没跑。
 * 2. **坏数据只丢那一条**。文件被截断、某条目形状不对、某个耗时是负数：跳过它继续读别的，
 *    绝不因为一条坏数据把整份历史丢掉（那是"一个坏样本毁掉全部经验"）。
 * 3. **版本不认识就整份放弃**。格式将来会变，遇到不认识的 `version` 就当没有历史——
 *    猜一个旧格式只会把错误的数据喂进路由。
 *
 * 序列化格式保持**人能读**（JSON + 数字数组），因为这个文件会被写进用户数据目录，
 * 出问题时用户/支持人员要能直接看懂里面是什么。
 */

export const CAPABILITY_LATENCY_LEDGER_FILE = "capability-latency.json";

/** 默认保留 7 天：够跨重启用，又不至于让三个月前的样本影响今天的路由。 */
export const CAPABILITY_LATENCY_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const FORMAT_VERSION = 1;

interface PersistedLedger {
  readonly entries: readonly {
    readonly capability: string;
    readonly providerId: string;
    readonly samples: readonly { readonly at: number; readonly durationMs: number }[];
  }[];
  readonly savedAt: number;
  readonly version: number;
}

export function serializeCapabilityLatencyLedger(
  ledger: CapabilityLatencyLedger,
  now: number = Date.now(),
): string {
  const grouped = new Map<string, { capability: string; providerId: string; samples: CapabilityLatencySample[] }>();
  for (const sample of ledger.exportSamples()) {
    const key = `${sample.capability}\0${sample.providerId}`;
    const bucket = grouped.get(key) ?? {
      capability: sample.capability,
      providerId: sample.providerId,
      samples: [],
    };
    bucket.samples.push(sample);
    grouped.set(key, bucket);
  }
  const payload: PersistedLedger = {
    entries: [...grouped.values()].map((entry) => ({
      capability: entry.capability,
      providerId: entry.providerId,
      samples: entry.samples.map((sample) => ({
        at: sample.observedAt,
        durationMs: sample.durationMs,
      })),
    })),
    savedAt: now,
    version: FORMAT_VERSION,
  };
  return JSON.stringify(payload);
}

export interface RestoreCapabilityLatencyLedgerOptions {
  /** 恢复出来的账本参数；默认与新建账本一致。传进来才能保证"换回的账本"与"被换掉的"同口径。 */
  readonly ledgerOptions?: Parameters<typeof createCapabilityLatencyLedger>[0];
  /** 注入时间与阈值，便于测试过期与坏数据两条路径。 */
  readonly maxAgeMs?: number | undefined;
  readonly now?: number | undefined;
}
/**
 * 从落盘内容恢复账本。**任何**解析失败都返回一个空账本（并让调用方照常工作）——
 * 延迟数据是"锦上添花"，它坏了不该影响任何别的东西。
 */
export function restoreCapabilityLatencyLedger(
  raw: string,
  options: RestoreCapabilityLatencyLedgerOptions = {},
): { ledger: CapabilityLatencyLedger; restoredSamples: number; skipped: "expired" | "invalid" | "none" } {
  const ledger = createCapabilityLatencyLedger(options.ledgerOptions);
  const now = options.now ?? Date.now();
  const maxAgeMs = options.maxAgeMs ?? CAPABILITY_LATENCY_MAX_AGE_MS;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ledger, restoredSamples: 0, skipped: "invalid" };
  }
  if (!isRecord(parsed) || parsed["version"] !== FORMAT_VERSION) {
    return { ledger, restoredSamples: 0, skipped: "invalid" };
  }
  const entries = Array.isArray(parsed["entries"]) ? parsed["entries"] : [];
  let restored = 0;
  let sawExpired = false;
  for (const entry of entries) {
    if (!isRecord(entry)) continue;
    const capability = entry["capability"];
    const providerId = entry["providerId"];
    if (typeof capability !== "string" || typeof providerId !== "string") continue;
    const samples = Array.isArray(entry["samples"]) ? entry["samples"] : [];
    for (const sample of samples) {
      if (!isRecord(sample)) continue;
      const durationMs = sample["durationMs"];
      const at = sample["at"];
      if (typeof durationMs !== "number" || typeof at !== "number") continue;
      // 过期样本丢弃：陈旧事实会把路由钉在历史上的快家身上。
      if (now - at > maxAgeMs) {
        sawExpired = true;
        continue;
      }
      // 账本自己会拒绝非法耗时（负值/NaN），这里只统计成功的条数。
      const before = ledger.sampleCount(capability as never, providerId as never);
      ledger.record({
        capability: capability as never,
        durationMs,
        observedAt: at,
        providerId: providerId as never,
      });
      if (ledger.sampleCount(capability as never, providerId as never) > before) restored += 1;
    }
  }
  return {
    ledger,
    restoredSamples: restored,
    skipped: restored > 0 ? "none" : sawExpired ? "expired" : "invalid",
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * 启动时恢复账本（同步、best-effort）。读不到/读坏了都返回空账本——延迟数据不该阻塞启动。
 *
 * IO 用注入而不是这里 `import fs`：这个包同时被浏览器侧（provider 的纯逻辑消费者）引用，
 * 引入 Node 文件系统会把整棵依赖树拖进渲染进程。
 */
export function loadCapabilityLatencyLedgerSync(input: {
  readFile: (filePath: string) => string | undefined;
  filePath: string;
  maxAgeMs?: number | undefined;
  now?: number | undefined;
}): { ledger: CapabilityLatencyLedger; restoredSamples: number; skipped: "expired" | "invalid" | "none" } {
  const raw = (() => {
    try {
      return input.readFile(input.filePath);
    } catch {
      return undefined;
    }
  })();
  if (raw === undefined) {
    return { ledger: createCapabilityLatencyLedger(), restoredSamples: 0, skipped: "none" };
  }
  return restoreCapabilityLatencyLedger(raw, {
    ...(input.maxAgeMs === undefined ? {} : { maxAgeMs: input.maxAgeMs }),
    ...(input.now === undefined ? {} : { now: input.now }),
  });
}

/**
 * 定期落盘器（FR-10.7）。
 *
 * 为什么是"定期"而不是"每次记录都写"：样本来自每一次模型请求，逐条落盘会把磁盘写放大到
 * 不可接受；而延迟数据的价值可以容忍几秒延迟。`flush()` 留给关闭路径——退出前不写一次，
 * 最近几秒的样本就白攒了。
 *
 * 写失败只留痕（`onFailure`），绝不抛出：持久化是"锦上添花"，不该让一次磁盘错误影响路由。
 */
export function createCapabilityLatencyLedgerPersister(input: {
  filePath: string;
  ledger: CapabilityLatencyLedger;
  writeFile: (filePath: string, contents: string) => void;
  intervalMs?: number | undefined;
  now?: (() => number) | undefined;
  onFailure?: ((error: unknown) => void) | undefined;
  /** 定时器注入（默认 `setTimeout`）；测试用它验证"到点才写"。 */
  schedule?: ((callback: () => void, delayMs: number) => unknown) | undefined;
}): { flush(): void; schedule(): void } {
  const intervalMs = input.intervalMs ?? 5_000;
  const now = input.now ?? Date.now;
  const scheduleFn =
    input.schedule ??
    ((callback, delayMs) => {
      const timer = setTimeout(callback, delayMs);
      // 不要因为这个定时器把进程钉住（Node 里 timer 默认会）。
      (timer as { unref?: () => void }).unref?.();
      return timer;
    });
  let pending = false;

  const write = (): void => {
    pending = false;
    try {
      input.writeFile(input.filePath, serializeCapabilityLatencyLedger(input.ledger, now()));
    } catch (error) {
      input.onFailure?.(error);
    }
  };

  return {
    flush() {
      if (!pending) return;
      write();
    },
    schedule() {
      if (pending) return;
      pending = true;
      // 定时器句柄不保留：一次挂起只需要一个回调，`pending` 已经表达了"已经排过队"。
      scheduleFn(write, intervalMs);
    },
  };
}
