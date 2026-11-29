import type { PluginLoadOutcome } from "@quin/contracts";
import type {
  PluginStartupBudget,
  PluginStartupBudgetOptions,
  PluginStartupPreparation,
  PluginStartupPreparationOptions,
} from "./contract.js";

/** 降级结果：一份空插件集 + 一条稳定诊断，调用方据此照常继续（只是没有插件）。 */
function fallback(): PluginLoadOutcome {
  return {
    commandRoots: [],
    diagnostics: [
      {
        code: "plugin_startup_timeout",
        severity: "warning",
        message: "Plugin startup timed out. Plugins are unavailable until the Agent restarts.",
      },
    ],
    hooks: {},
    mcpServers: {},
    plugins: [],
    skillRoots: [],
  };
}

export function createPluginStartupBudget(
  options: PluginStartupBudgetOptions,
): PluginStartupBudget {
  let degraded = false;
  let disposed = false;
  let closeReason: unknown;
  let budget:
    | {
        deadlineAt: number;
        expired: ReturnType<typeof Promise.withResolvers<void>>;
        timer: ReturnType<typeof setTimeout>;
        pending: number;
      }
    | undefined;
  function expire() {
    if (degraded || disposed) return;
    degraded = true;
    budget?.expired.resolve();
    options.onTimeout(
      Object.assign(new Error("Plugin startup timed out"), {
        code: "QUIN_PLUGIN_STARTUP_TIMEOUT",
      }),
    );
  }
  return {
    get degraded() {
      return degraded;
    },
    async resolvePlugins(resolve) {
      if (disposed) throw closeReason;
      if (degraded) return fallback();
      if (!budget) {
        budget = {
          deadlineAt: performance.now() + options.timeoutMs,
          expired: Promise.withResolvers<void>(),
          timer: setTimeout(expire, options.timeoutMs),
          pending: 0,
        };
      }
      const active = budget;
      active.pending += 1;
      try {
        const result = await Promise.race([resolve(), active.expired.promise.then(fallback)]);
        // 同步摘要计算可能推迟定时器；完成时仍检查预算，不能接受超期结果。
        if (performance.now() >= active.deadlineAt) expire();
        return degraded ? fallback() : result;
      } catch (error) {
        if (performance.now() >= active.deadlineAt) expire();
        if (degraded && !disposed) return fallback();
        throw error;
      } finally {
        active.pending -= 1;
        if (active.pending === 0) {
          clearTimeout(active.timer);
          if (budget === active) budget = undefined;
        }
      }
    },
    dispose(reason) {
      disposed = true;
      closeReason = reason;
      if (budget) {
        clearTimeout(budget.timer);
        budget.expired.reject(reason);
      }
    },
  };
}

/**
 * 创建插件准备 owner：预算 + 取消信号。
 *
 * 超时顺序与上游一致：先 abort 信号（发现链在候选之间复查它，停止后续 IO），
 * 再让 `resolvePlugins` 落到既有降级结果。宿主可传 `onTimeout` 记录日志或发布可见提示。
 */
export function createPluginStartupPreparation(
  // 与上游一致：不传 options 就不建预算（上游 `createOfficialPluginPreparation()` 无参调用
  // 即无超时）。生产入口默认不启用预算——Windows 冷 seed 在 3s 内跑不完会导致首启无插件。
  options?: PluginStartupPreparationOptions,
): PluginStartupPreparation {
  const controller = new AbortController();
  const budget = options
    ? createPluginStartupBudget({
        timeoutMs: options.timeoutMs,
        onTimeout(reason) {
          controller.abort(reason);
          options.onTimeout?.(reason);
        },
      })
    : undefined;
  return {
    get degraded() {
      return budget?.degraded ?? false;
    },
    signal: controller.signal,
    resolvePlugins: (resolve) => (budget ? budget.resolvePlugins(resolve) : resolve()),
    dispose(reason) {
      // 未完成的等待会以这个原因拒绝，不能是 undefined，否则调用方拿不到可识别的关闭原因。
      const closeReason =
        reason ?? Object.assign(new Error("Plugin preparation disposed"), { name: "AbortError" });
      controller.abort(closeReason);
      budget?.dispose(closeReason);
    },
  };
}
