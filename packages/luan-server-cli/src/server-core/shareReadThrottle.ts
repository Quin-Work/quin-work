/**
 * 分享读端点的按来源限流（FR-4.8）。
 *
 * 读端点对**持码的匿名访客**开放（这就是分享的语义），所以它是本服务唯一一条
 * 不需要凭据就能打的路径：没有限流，一个分享码就能被拿来当暴力扫描器或放大器用。
 *
 * 与登录限流的差别是有意的：登录要数「连续失败」（成功要清零），而读端点只需要
 * 「单位时间内的请求数」——成功与失败一样占配额，否则拿一堆不存在的码就能绕过。
 *
 * 窗口是**固定窗口**而不是滑动窗口：口径简单、可解释，代价只是窗口边界处的瞬时
 * 2 倍突刺，对这个场景足够。内存实现，进程重启即清零——限流是抗滥用手段，
 * 不是账本，不值得为它引持久化。
 */

export interface ShareReadThrottleLimits {
  /** 窗口内允许的请求数。 */
  maxRequests: number;
  /** 窗口长度（毫秒）。 */
  windowMs: number;
}

export const DEFAULT_SHARE_READ_THROTTLE: ShareReadThrottleLimits = {
  maxRequests: 120,
  windowMs: 60_000,
};

export interface ShareReadThrottleDecision {
  allowed: boolean;
  /** 被拒时：还要等多少毫秒（用于 `Retry-After`）。 */
  retryAfterMs?: number;
}

export interface ShareReadThrottle {
  check(key: string): ShareReadThrottleDecision;
}

export function createShareReadThrottle(
  limits: ShareReadThrottleLimits = DEFAULT_SHARE_READ_THROTTLE,
  now: () => number = () => Date.now(),
): ShareReadThrottle {
  const windows = new Map<string, { count: number; resetAt: number }>();

  return {
    check(key) {
      const at = now();
      const window = windows.get(key);
      if (!window || window.resetAt <= at) {
        windows.set(key, { count: 1, resetAt: at + limits.windowMs });
        return { allowed: true };
      }
      if (window.count >= limits.maxRequests) {
        return { allowed: false, retryAfterMs: Math.max(1, window.resetAt - at) };
      }
      window.count += 1;
      return { allowed: true };
    },
  };
}
