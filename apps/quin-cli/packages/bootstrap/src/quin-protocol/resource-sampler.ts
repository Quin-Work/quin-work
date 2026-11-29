// 协议侧进程资源采样：60s 节拍上同时做资源上报、驻留会话兜底回收与本地内存诊断日志。
//
// Quin 差异（fail-closed）：上游直接从 `@zcode/adapters/memory-diagnostics` 与
// `../process-resource-sampler.js` 取实现；Quin 还没有这两个模块，`@quin/shared` 也还没收录
// `process/resourceSample` 通知词。因此这里把两项宿主能力做成可注入依赖：
// - 注入 `createProcessResourceSampler` 才启动节拍（缺席即整段不启动，不自建定时器）；
// - 注入 `startMemoryDiagnostics` 才开 inspector 堆采样（缺席只丢诊断日志，不影响其它）。
// 两者都缺席时函数返回 undefined，与上游「初始化失败不改变 Agent 启动结果」同一语义。
import type { Logger } from "@quin/contracts";
import {
  createMemorySampleWriteGate,
  memoryUsageToSampleFields,
  type MemorySample,
  type QuinProtocolNotification,
} from "@quin/shared";
import type { QuinProtocolAgentServer } from "./server.js";

/**
 * 上游 `zcodeProtocolNotifications.processResourceSample` 的同名通知词。
 * Quin 的 `quinProtocolNotifications` 还没收录它（App 侧也没有消费方），所以先在本模块内持有；
 * 宿主没注入采样器时这条通知永远不会发出。
 */
const PROCESS_RESOURCE_SAMPLE_NOTIFICATION = "process/resourceSample";

/** 本进程内存快照；与 Node `process.memoryUsage()` 同形。 */
export interface ProcessMemoryUsageSnapshot {
  rss: number;
  heapTotal: number;
  heapUsed: number;
  external: number;
  arrayBuffers: number;
}

/** 进程资源采样器句柄（上游 `ZCodeProcessResourceSampler`）。 */
export interface ProcessResourceSamplerHandle {
  start(): void;
  stop(): void;
}

/** 资源采样器的宿主注入点；两项都可缺席。 */
export interface ProtocolResourceSamplerHost {
  /**
   * 60s 节拍来源（上游 `createZCodeProcessResourceSampler`）。样本本体只被原样转发给连接，
   * 因此这里不约束它的字段，第二参数才是本进程需要的内存快照。
   */
  createProcessResourceSampler?(options: {
    onSample(sample: unknown, memoryUsage: ProcessMemoryUsageSnapshot): void;
  }): ProcessResourceSamplerHandle;
  /** 本地内存诊断（inspector 堆采样，上游 `startCliMemoryDiagnostics`）。 */
  startMemoryDiagnostics?(collect: () => Record<string, number>): { stop(): void };
}

export function startProtocolResourceSampler(
  server: QuinProtocolAgentServer,
  send: (message: QuinProtocolNotification) => void,
  logger: Logger,
  host: ProtocolResourceSamplerHost = {},
): ProcessResourceSamplerHandle | undefined {
  if (!host.createProcessResourceSampler) return undefined;
  try {
    // 本地内存诊断日志：复用同一 60s 节拍，
    // 变化/心跳门控后才写一行，避免与消息流同频刷盘。
    const memoryDiagnosticsGate = createMemorySampleWriteGate();
    const sampler = host.createProcessResourceSampler({
      onSample: (sample, memoryUsage) => {
        send({
          method: PROCESS_RESOURCE_SAMPLE_NOTIFICATION,
          params: sample,
        });
        // resident session TTL / 水位收敛借用资源采样节拍（60s）作兜底，不新增定时器；
        // sampler 对 onSample 已有异常兜底，单次 rebalance 失败不影响遥测上报。
        server.rebalanceResidentSessions();
        try {
          // 同一节拍先做瞬态事件时间兜底淘汰，再采样，日志里的 eventRows 反映淘汰后的驻留量。
          server.pruneSessionEventStores();
          server.pruneDetachedChildPublishers();
        } catch {
          // 兜底淘汰失败不影响资源上报与诊断日志。
        }
        try {
          const memorySample: MemorySample = {
            role: "agent_node",
            ...memoryUsageToSampleFields(memoryUsage),
            counters: server.collectMemoryDiagnostics(),
          };
          const reason = memoryDiagnosticsGate.evaluate(memorySample, Date.now());
          if (reason) {
            const { role: _role, counters, ...memoryFields } = memorySample;
            logger.info("Process memory sample", {
              event: "quin_protocol.process.memory_sample",
              reason,
              ...memoryFields,
              counters,
            });
          }
        } catch {
          // 诊断日志失败只丢当前样本，不影响资源上报与 rebalance。
        }
      },
    });
    sampler.start();
    let diagnostics: { stop(): void } | undefined;
    try {
      diagnostics = host.startMemoryDiagnostics?.(() => server.collectMemoryDiagnostics());
    } catch {
      // inspector 不可用时不能影响协议握手和既有资源采样。
    }
    return {
      start: () => sampler.start(),
      stop: () => {
        diagnostics?.stop();
        sampler.stop();
      },
    };
  } catch {
    // 资源遥测是 best effort，初始化失败不能改变 Agent 启动结果。
    return undefined;
  }
}
