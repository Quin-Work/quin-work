/**
 * 桌面端登录的"交接码"（PRD-Luan-Work.md FR-4.15：OAuth 回调 → `luan://oauth/callback`）。
 *
 * 桌面端拿不到 cookie：它的请求来自主进程，不是那个完成 IdP 授权的浏览器。所以回调必须把
 * **一个凭据**交给应用，而交付方式是这里唯一需要想清楚的地方：
 *
 *   - **不把会话令牌放进深链接**。深链接会经过浏览器历史、系统日志、其它注册了同协议的
 *     应用，令牌一旦漏进任何一处就是可用的身份；而且它无法被"用掉"。
 *   - **放一次性交接码**。码本身没有授权能力——没有交换请求它什么也不是；交换一次即作废，
 *     寿命 120 秒，超时或重放都会失败。这是 OAuth 授权码那一套在本地应用上的同构做法。
 *
 * 与登录握手（`services/src/sso/loginFlow.ts`）保持同样的三件纪律：**进程内**（不落盘）、
 * **一次性**（先删后校验）、**有上限**（`/start` 匿名可达，无限上限等于把内存交给爬虫）。
 */

import { randomBytes } from "node:crypto";

/** 桌面端回调地址：固定值，不接受请求方指定（否则就是把码交给任意应用）。 */
export const DESKTOP_AUTH_REDIRECT_URI = "luan://oauth/callback";

/** 交接码寿命：够应用被唤起并完成一次本地交换，又不至于让人慢慢来。 */
export const DESKTOP_AUTH_CODE_TTL_MS = 120_000;

/** 同时挂起的交接码上限，超限淘汰最早的。 */
export const DESKTOP_AUTH_CODE_MAX_PENDING = 64;

/**
 * 桌面端自己的路由键（回调里原样带回）。
 *
 * 桌面端多窗口时要知道"这次回调该投给哪个窗口"，而它生成的那个值我们不该解释——只负责
 * **原样送回**。所以校验只做"它不会破坏 URL"这一件事：可见 ASCII、长度 8..128。
 * 不合法就丢掉（回调里没有 state，桌面端会当作无法路由的回调忽略），而不是把它塞进 URL。
 */
export function sanitizeDesktopState(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.length < 8 || trimmed.length > 128) return undefined;
  return /^[!-~]+$/u.test(trimmed) ? trimmed : undefined;
}

/** 交出去的身份信息：与 `POST /api/auth/login` 的 `user` 同形状，前端不必分两套解析。 */
export interface DesktopAuthUser {
  readonly displayName: string;
  readonly role: string;
  readonly userId: string;
  readonly username: string;
}

export interface DesktopAuthHandoff {
  readonly code: string;
  readonly createdAt: number;
  readonly expiresAt: number;
  /** 会话令牌；只在内存里活到被交换或过期。 */
  readonly sessionToken: string;
  readonly user: DesktopAuthUser;
}

export interface DesktopAuthHandoffStore {
  /** 发一个码给桌面端（服务端自己拼深链接）。 */
  issue(input: {
    readonly expiresAt: number;
    readonly sessionToken: string;
    readonly user: DesktopAuthUser;
  }): DesktopAuthHandoff;
  /** 按码取回并**立刻删除**；过期或未知返回 `undefined`。 */
  consume(code: string): DesktopAuthHandoff | undefined;
  /** 当前挂起数（仅用于测试与诊断）。 */
  pending(): number;
}

export interface DesktopAuthHandoffStoreOptions {
  readonly now?: (() => number) | undefined;
  readonly ttlMs?: number | undefined;
  readonly maxPending?: number | undefined;
}

export function createDesktopAuthHandoffStore(
  options: DesktopAuthHandoffStoreOptions = {},
): DesktopAuthHandoffStore {
  const now = options.now ?? Date.now;
  const ttlMs = options.ttlMs ?? DESKTOP_AUTH_CODE_TTL_MS;
  const maxPending = options.maxPending ?? DESKTOP_AUTH_CODE_MAX_PENDING;
  const handoffs = new Map<string, DesktopAuthHandoff>();

  const prune = (at: number): void => {
    for (const [code, handoff] of handoffs) {
      if (at - handoff.createdAt >= ttlMs) handoffs.delete(code);
    }
  };

  return {
    issue(input) {
      const createdAt = now();
      prune(createdAt);
      while (handoffs.size >= maxPending) {
        const oldest = handoffs.keys().next();
        if (oldest.done === true) break;
        handoffs.delete(oldest.value);
      }

      const handoff: DesktopAuthHandoff = {
        code: randomBytes(32).toString("base64url"),
        createdAt,
        expiresAt: input.expiresAt,
        sessionToken: input.sessionToken,
        user: input.user,
      };
      handoffs.set(handoff.code, handoff);
      return handoff;
    },

    consume(code) {
      const at = now();
      prune(at);
      const handoff = handoffs.get(code);
      // 先删再看：即使后面发现已过期，这个码也不能被使用第二次。
      handoffs.delete(code);
      if (!handoff) return undefined;
      return at - handoff.createdAt >= ttlMs ? undefined : handoff;
    },

    pending: () => handoffs.size,
  };
}
