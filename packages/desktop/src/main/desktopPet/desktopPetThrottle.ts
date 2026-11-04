/** 可注入的定时器接口，便于单测不依赖真实时间。 */
export interface TrailingThrottleTimers {
  set: (callback: () => void, delayMs: number) => unknown;
  clear: (handle: unknown) => void;
}

export interface TrailingThrottle<T> {
  /** 记录最新值并重置计时；只有静默 delayMs 后的最后一次调用会执行。 */
  schedule(value: T): void;
  /**
   * 取消待执行回调，并返回尚未应用的值（没有待执行值时为 null）。
   * 调用方可在窗口销毁前把该值同步到运行时状态，避免重新创建窗口后沿用旧尺寸。
   */
  cancel(): T | null;
}

const defaultTimers: TrailingThrottleTimers = {
  set: (callback, delayMs) => setTimeout(callback, delayMs),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/**
 * 创建尾随节流器：连续 schedule 时不断重置计时，最终只执行最后一次的值。
 * 用于把滑块拖动产生的高频倍率更新合并成一次窗口重排。
 */
export function createTrailingThrottle<T>(
  delayMs: number,
  run: (value: T) => void,
  timers: TrailingThrottleTimers = defaultTimers,
): TrailingThrottle<T> {
  let handle: unknown = null;
  let pending: { value: T } | null = null;

  const clearTimer = () => {
    if (handle !== null) {
      timers.clear(handle);
      handle = null;
    }
  };

  return {
    schedule(value) {
      pending = { value };
      clearTimer();
      handle = timers.set(() => {
        handle = null;
        const next = pending;
        pending = null;
        if (next) run(next.value);
      }, delayMs);
    },
    cancel() {
      clearTimer();
      const next = pending;
      pending = null;
      return next ? next.value : null;
    },
  };
}
