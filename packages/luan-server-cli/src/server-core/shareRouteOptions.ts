import type { Context } from "hono";
import type { CoreShareEvent } from "./shareAudit.js";
import type { ConversationShareLimits, ConversationShareStore, StoredShare } from "./shareStore.js";
import { ERROR_CODES, failure } from "./shareWire.js";
import {
  createShareReadThrottle,
  type ShareReadThrottle,
  type ShareReadThrottleLimits,
} from "./shareReadThrottle.js";

/**
 * 分享路由的公共选项与两条边界判定（FR-4.8）。
 *
 * 拆出这个模块的原因是**读写两侧都要用**：写侧（`shareRoutes.ts`）需要知道"谁在发布"
 * 才能记住归属，读侧（`shareReadRoutes.ts`）需要知道"谁在读"才能放行 private 分享。
 * 两份实现必然漂移，而漂移的表现是"发得出去但拉不回来"。
 */

/** 调用者身份：与闸门、审计同源的三个字段，够回答分享侧的全部授权问题。 */
export interface ShareCaller {
  /** 归属与审计口径（`shared-root` / userId / `anonymous`）。 */
  actor: string;
  /** 账号管理员（`role === "admin"`）。 */
  isAdmin: boolean;
  /** 共享凭据 = 服务器级破窗路径。 */
  isRoot: boolean;
}

export interface ConversationShareRoutesOptions {
  store: ConversationShareStore;
  limits?: ConversationShareLimits;
  /** 与仓内 ServiceLogger 同形（traceId 在首位），避免调用点各自包一层。 */
  logger: { warn: (traceId: string | undefined, ...args: unknown[]) => void };
  env?: NodeJS.ProcessEnv;
  /** 审计生产者（FR-4.7）。缺省时完全不记录，便于单测与嵌入场景。 */
  audit?: { record: (event: CoreShareEvent) => void };
  /** 审计里的主体口径；缺省 `anonymous`。由 server 侧用调用者身份解析（见 authGate）。 */
  actorFor?: (context: Context) => string;
  /**
   * 调用者身份。缺省时按匿名处理——**private 分享因此读不到**（失败关闭），
   * 这正是嵌入与单测场景想要的默认值。
   */
  callerFor?: (context: Context) => ShareCaller;
  /** 限流键的来源地址（FR-4.5 的信任边界解析结果）。缺省时按对端地址。 */
  resolveSource?: (context: Context) => string;
  /** 读端点限流。缺省用默认值；传 `false` 关闭（单测与嵌入场景）。 */
  readThrottle?: ShareReadThrottleLimits | false;
}

/**
 * 分享的「主人或运维」判定：发布者本人、账号管理员、共享凭据。
 *
 * 一条判定服务两处——private 的读取与撤销。**必须是同一份**：否则会出现
 * "能撤销但读不了"这类自相矛盾的边界。
 *
 * 为什么不是"按工作区"：发布请求里没有工作区字段，按工作区判需要先改客户端契约。
 * 按发布者判不需要新字段，且语义清楚——private 就是"只有我和运维能看"。
 * 老记录可能没有 `createdBy`（见 `StoredPreparation.createdBy`），此时只有管理员与共享凭据能过。
 */
export function mayManageShare(share: StoredShare, caller: ShareCaller | undefined): boolean {
  if (!caller) return false;
  if (caller.isRoot || caller.isAdmin) return true;
  return share.createdBy !== undefined && share.createdBy === caller.actor;
}

export interface ShareReadGate {
  /** 放行返回 undefined；被拒返回现成的响应（429）。 */
  check(context: Context): Response | undefined;
}

/**
 * 读端点的限流闸。**这里没有调用者身份的概念**——读端点对匿名访客合法，
 * 所以键只能是来源地址；取不到来源时退化成单一键，宁可紧不可松。
 */
export function createShareReadGate(options: ConversationShareRoutesOptions): ShareReadGate {
  if (options.readThrottle === false) {
    return { check: () => undefined };
  }
  const throttle: ShareReadThrottle = createShareReadThrottle(options.readThrottle);
  const sourceOf = (context: Context): string =>
    options.resolveSource?.(context) || context.req.header("x-forwarded-for") || "unknown";

  return {
    check(context) {
      const decision = throttle.check(sourceOf(context));
      if (decision.allowed) return undefined;
      const retryAfterSeconds = Math.max(1, Math.ceil((decision.retryAfterMs ?? 1000) / 1000));
      context.header("Retry-After", String(retryAfterSeconds));
      return failure(context, 429, ERROR_CODES.rate_limited, "Too Many Requests");
    },
  };
}
