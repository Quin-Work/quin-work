/**
 * 凭据校验的限流（PRD-Quin-Work.md FR-4.6，P0）。
 *
 * FR-4.1 打开非回环监听之后，`/api/*`、`/ws/*` 就暴露在网络上，凭据校验点成了
 * 唯一可被反复尝试的入口。单个凭据是 32 字节随机（base64url 43 字符），离线穷举
 * 本身不可行；限流防的是**在线**的持续尝试与连接资源消耗，并且给攻击留下可观测痕迹。
 *
 * 语义：按来源地址记「连续失败次数」，达到阈值后进入冷却；退避随失败次数指数增长，
 * 有上限。**一次成功立即清零**——运维打错一次密码不该被记很久。
 *
 * 已知边界：反向代理后所有请求的来源地址是代理的地址，会退化成全局限流。
 * FR-4.5（TLS / 声明式信任反代）落地后，这里需要改为按 `X-Forwarded-For` 中
 * **受信**跳数的地址取值。在那之前宁可粗一点，也不能信任可伪造的头。
 */

export const DEFAULT_MAX_CONSECUTIVE_FAILURES = 10;
export const DEFAULT_BASE_COOLDOWN_MS = 1_000;
export const DEFAULT_MAX_COOLDOWN_MS = 60_000;
/** 单进程最多跟踪多少个来源地址；超出后淘汰最早的，避免海量来源把内存吃满。 */
export const DEFAULT_MAX_TRACKED_SOURCES = 1_024;

export interface AuthThrottle {
  /** 处于冷却期时返回剩余毫秒数，否则返回 0。 */
  retryAfterMs(key: string): number;
  recordFailure(key: string): void;
  recordSuccess(key: string): void;
}

export interface AuthThrottleOptions {
  baseCooldownMs?: number;
  maxCooldownMs?: number;
  maxConsecutiveFailures?: number;
  maxTrackedSources?: number;
  now?: () => number;
}

interface SourceState {
  blockedUntilMs: number;
  failures: number;
}

export function createAuthThrottle(options: AuthThrottleOptions = {}): AuthThrottle {
  const baseCooldownMs = options.baseCooldownMs ?? DEFAULT_BASE_COOLDOWN_MS;
  const maxCooldownMs = options.maxCooldownMs ?? DEFAULT_MAX_COOLDOWN_MS;
  const maxConsecutiveFailures = options.maxConsecutiveFailures ?? DEFAULT_MAX_CONSECUTIVE_FAILURES;
  const maxTrackedSources = options.maxTrackedSources ?? DEFAULT_MAX_TRACKED_SOURCES;
  const now = options.now ?? Date.now;
  // Map 保持插入顺序，配合「命中即删除再插入」实现廉价 LRU。
  const states = new Map<string, SourceState>();

  const touch = (key: string, state: SourceState): void => {
    states.delete(key);
    states.set(key, state);
    while (states.size > maxTrackedSources) {
      const oldest = states.keys().next();
      if (oldest.done) break;
      states.delete(oldest.value);
    }
  };

  return {
    retryAfterMs(key) {
      const state = states.get(key);
      if (!state) return 0;
      const remaining = state.blockedUntilMs - now();
      if (remaining <= 0) return 0;
      touch(key, state);
      return remaining;
    },
    recordFailure(key) {
      const at = now();
      const previous = states.get(key);
      const failures = (previous?.failures ?? 0) + 1;
      const overThreshold = failures - maxConsecutiveFailures;
      // 阈值内不惩罚——正常打错一次不该被延迟。
      const cooldown =
        overThreshold < 0
          ? 0
          : Math.min(baseCooldownMs * 2 ** Math.min(overThreshold, 32), maxCooldownMs);
      touch(key, { blockedUntilMs: cooldown > 0 ? at + cooldown : 0, failures });
    },
    recordSuccess(key) {
      states.delete(key);
    },
  };
}
