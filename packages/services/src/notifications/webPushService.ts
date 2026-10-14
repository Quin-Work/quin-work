/**
 * 推送服务端编排（PRD-Luan-Work.md FR-8 的推送部分）：把"订阅列表 + VAPID 密钥 + 发送器"
 * 拼成一个宿主可直接用的能力。
 *
 * 它只做三件业务决策，其余全部委托给下层（规范实现都在 `webPushEncryption` / `webPushVapid` /
 * `webPushSender`）：
 *
 * 1. **公钥对外只给 base64url 字符串**（浏览器 `applicationServerKey` 要的就是它）；
 *    私钥永远不离开这个模块。
 * 2. **发送后按结果维护订阅**：`expired-subscription`（410/404）必须**立刻删掉**，
 *    否则每次通知都会对一条死订阅重试；其它失败保留订阅（推送服务抖动不该丢用户的通知渠道）。
 * 3. **串行发送，不并发**：推送服务对单发件人有速率限制（429），并发只会把 429 提前触发；
 *    而这条路径的频率是"agent 事件"级，不是热路径。
 *
 * 本模块不做重试（`webPushSender` 已经给出 `retryable` 与 `Retry-After`，策略属于调用方），
 * 也不生成通知文案（那是上层的事）。
 */

import { encodeBase64Url } from "./webPushEncryption.js";
import { sendWebPush, type WebPushRequest, type WebPushUrgency } from "./webPushSender.js";
import type { WebPushStore } from "./webPushState.js";
import type { VapidKeys } from "./webPushVapid.js";

export interface WebPushSendSummary {
  /** 真正被推送服务接收的条数（HTTP 2xx）。 */
  readonly delivered: number;
  /** 因为订阅失效而被删除的条数。 */
  readonly droppedExpired: number;
  /** 其它失败（限流/服务端错误/网络），订阅被保留。 */
  readonly failed: number;
  /** 因为超过 `expiresAt` 而没发的条数（传了 `expiresAt` 时才会非零）。 */
  readonly skippedExpired: number;
}

export interface WebPushService {
  /** 订阅数量（诊断/设置页用）。 */
  subscriptionCount(): number;
  /** 浏览器 `applicationServerKey` 需要的值：base64url 的未压缩点。 */
  publicKey(): string;
  register(subscription: { readonly endpoint: string; readonly keys: { readonly auth: string; readonly p256dh: string } }): void;
  unregister(endpoint: string): void;
  send(input: {
    readonly payload: string;
    /** 通知超过这个时刻就没必要再发（Unix 毫秒）；用于"审批请求过期后别再打扰"。 */
    readonly expiresAtMs?: number | undefined;
    /** VAPID `sub`：`mailto:` 或 `https:`。 */
    readonly subject?: string | undefined;
    readonly ttlSeconds?: number | undefined;
    readonly urgency?: WebPushUrgency | undefined;
  }): Promise<WebPushSendSummary>;
}

export interface CreateWebPushServiceInput {
  readonly keys: VapidKeys;
  readonly now?: (() => number) | undefined;
  readonly request: WebPushRequest;
  readonly store: WebPushStore;
}

export function createWebPushService(input: CreateWebPushServiceInput): WebPushService {
  const now = input.now ?? Date.now;

  return {
    publicKey: () => encodeBase64Url(input.keys.publicKey),
    register: (subscription) => {
      input.store.upsert(subscription);
    },
    subscriptionCount: () => input.store.list().length,
    unregister: (endpoint) => {
      input.store.remove(endpoint);
    },
    async send(sendInput) {
      const summary: Record<keyof WebPushSendSummary, number> = {
        delivered: 0,
        droppedExpired: 0,
        failed: 0,
        skippedExpired: 0,
      };
      if (sendInput.expiresAtMs !== undefined && sendInput.expiresAtMs <= now()) {
        // 通知已经过期：一条都不发（"过期的审批请求"比没有通知更糟）。
        return { ...summary, skippedExpired: input.store.list().length };
      }

      for (const subscription of input.store.list()) {
        const result = await sendWebPush({
          payload: sendInput.payload,
          request: input.request,
          subscription,
          vapid: {
            keys: input.keys,
            ...(sendInput.subject === undefined ? {} : { subject: sendInput.subject }),
          },
          ...(sendInput.ttlSeconds === undefined ? {} : { ttlSeconds: sendInput.ttlSeconds }),
          ...(sendInput.urgency === undefined ? {} : { urgency: sendInput.urgency }),
        });
        if (result.ok) {
          summary.delivered += 1;
          continue;
        }
        if (result.reason === "expired-subscription") {
          // 死订阅必须当场清掉，否则每次通知都对它白试一次。
          input.store.remove(subscription.endpoint);
          summary.droppedExpired += 1;
          continue;
        }
        summary.failed += 1;
      }
      return summary;
    },
  };
}
