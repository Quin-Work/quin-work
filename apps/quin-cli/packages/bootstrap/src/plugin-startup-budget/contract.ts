import type { PluginLoadOutcome } from "@quin/contracts";

/** 进程拥有的插件等待预算；超时降级只能由新进程解除。 */
export interface PluginStartupBudget {
  readonly degraded: boolean;
  resolvePlugins(resolve: () => Promise<PluginLoadOutcome>): Promise<PluginLoadOutcome>;
  dispose(reason: unknown): void;
}

export interface PluginStartupBudgetOptions {
  timeoutMs: number;
  onTimeout(reason: Error): void;
}

/**
 * 插件准备 owner：在预算之上补一个取消信号，供 seed 与发现链路在超时后停止后续 IO。
 *
 * 上游把预算挂在 `createOfficialPluginPreparation` 上，由它同时持有 seed 状态与取消信号。
 * Quin 不复制那套准备状态机，只保留「预算 + 取消信号」这层最小契约；信号由调用方下传给
 * 官方插件 seed（`resolveOfficialPluginRoots`）与 discovery，两者在每个让出点复查它。
 */
export interface PluginStartupPreparation {
  readonly degraded: boolean;
  readonly signal: AbortSignal;
  resolvePlugins(resolve: () => Promise<PluginLoadOutcome>): Promise<PluginLoadOutcome>;
  dispose(reason?: unknown): void;
}

export interface PluginStartupPreparationOptions {
  timeoutMs: number;
  /**
   * 超时回调。回调执行时信号已 abort，宿主可在此记录日志或发布用户可见提示；
   * 回调抛错不会改变已确定的降级结果。
   */
  onTimeout?(reason: Error): void;
}
