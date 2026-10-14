/**
 * Web 端的推送接线（PRD-Quin-Work.md FR-8 的推送部分）：
 * 把「浏览器订阅流程」与「服务端两个端点」接起来，供设置页的通知开关调用。
 *
 * 三件被刻意收在这里的事：
 *
 * 1. **凭据口径**：`/api/*` 的共享凭据走 **cookie** 或 `?token=`，**不认**
 *    `Authorization: Bearer`（那是分享写端点专有的传送方式）。所以这里用
 *    `credentials: "same-origin"` 让浏览器带上 cookie，而不是自己拼一个 Bearer 头——
 *    拼错了会得到 401，而症状看起来像"服务端没实现"。
 * 2. **公钥要先取**：`applicationServerKey` 由服务端给（`GET /api/push/public-key`）；
 *    取不到就**别去弹权限**——先弹权限再失败会让用户以为"我拒绝了"，而实际是服务端不可用。
 * 3. **注销是两件事**：取消浏览器订阅 + 通知服务端删掉记录。只做前一件会让服务端继续发
 *    （用户已关，仍在发），只做后一件会让浏览器留着一条没人用的订阅。
 */

import {
  WEB_PUSH_NOTIFY_PATH,
  WEB_PUSH_PUBLIC_KEY_PATH,
  WEB_PUSH_SUBSCRIPTIONS_PATH,
} from "@quin/shared";
import {
  createBrowserWebPushEnvironment,
  isWebPushSupported,
  subscribeToWebPush,
  unsubscribeFromWebPush,
  type WebPushEnvironment,
  type WebPushSubscribeResult,
} from "./webPush.js";

export interface WebPushWiring {
  /** 当前环境是否具备 Web Push 能力（ServiceWorker + Notification）。 */
  supported(): boolean;
  /** 浏览器当前是否已有一条订阅（用于开关的初始状态）。 */
  isEnabled(): Promise<boolean>;
  enable(): Promise<WebPushSubscribeResult>;
  disable(): Promise<WebPushSubscribeResult>;
  /**
   * 把已判定好的通知交给同源服务端扇出到**所有已登记订阅**（其它设备）。失败只记日志。
   *
   * 为什么由浏览器发起：服务端今天没有会话/任务终态的观察点；渲染层已经有判据与成品文案。
   * 页面完全关闭时无人触发——那是这个方案的已知边界。
   */
  notify(input: { readonly body: string; readonly tag?: string | undefined; readonly title: string }): Promise<void>;
}

export interface CreateWebPushWiringInput {
  readonly fetchImpl?: ((url: string, init: RequestInit) => Promise<Response>) | undefined;
  readonly getRegistration?: (() => Promise<ServiceWorkerRegistration>) | undefined;
}

/** 取服务端公钥；失败按"公钥不可用"返回，**不**继续下去。 */
async function fetchPublicKey(
  fetchImpl: (url: string, init: RequestInit) => Promise<Response>,
): Promise<{ ok: true; publicKey: string } | { ok: false; error: string }> {
  try {
    const response = await fetchImpl(WEB_PUSH_PUBLIC_KEY_PATH, {
      // `/api/*` 认 cookie（不认 Bearer，见文件头）。
      credentials: "same-origin",
      method: "GET",
    });
    if (!response.ok) return { error: `HTTP ${response.status}`, ok: false };
    const body = (await response.json()) as { publicKey?: unknown };
    if (typeof body.publicKey !== "string" || body.publicKey.length === 0) {
      return { error: "响应里没有 publicKey", ok: false };
    }
    return { ok: true, publicKey: body.publicKey };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error), ok: false };
  }
}

export function createWebPushWiring(input: CreateWebPushWiringInput = {}): WebPushWiring {
  const fetchImpl = input.fetchImpl ?? ((url, init) => fetch(url, init));
  const environment = (): WebPushEnvironment =>
    createBrowserWebPushEnvironment({
      fetchImpl,
      registerUrl: WEB_PUSH_SUBSCRIPTIONS_PATH,
      ...(input.getRegistration === undefined ? {} : { getRegistration: input.getRegistration }),
    });

  return {
    supported: () => isWebPushSupported(),

    async isEnabled() {
      if (!isWebPushSupported()) return false;
      try {
        const registration = await (input.getRegistration ?? (() => navigator.serviceWorker.ready))();
        return (await registration.pushManager.getSubscription()) !== null;
      } catch {
        return false;
      }
    },

    async enable() {
      if (!isWebPushSupported()) return { ok: false, reason: "unsupported" };
      const key = await fetchPublicKey(fetchImpl);
      if (!key.ok) {
        // 公钥拿不到就到此为止：先弹权限再失败会让用户以为是自己拒绝了。
        return { error: key.error, ok: false, reason: "public-key-unavailable" };
      }
      return await subscribeToWebPush({ env: environment(), vapidPublicKey: key.publicKey });
    },

    async notify(input) {
      try {
        const response = await fetchImpl(WEB_PUSH_NOTIFY_PATH, {
          body: JSON.stringify({
            body: input.body,
            ...(input.tag === undefined ? {} : { tag: input.tag }),
            title: input.title,
            url: "/",
          }),
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          method: "POST",
        });
        if (!response.ok) {
          // 只留痕：通知是增强能力，失败不该打断任务生命周期回调。
          console.warn("[quin-web-push]", "notify_fanout_failed", `HTTP ${response.status}`);
        }
      } catch (error) {
        console.warn("[quin-web-push]", "notify_fanout_failed", error);
      }
    },

    async disable() {
      if (!isWebPushSupported()) return { ok: false, reason: "unsupported" };
      // 顺序要命：**先**记下 endpoint，**再**取消订阅——取消之后 `getSubscription()` 就是 null 了。
      let endpoint: string;
      try {
        endpoint = await resolveEndpoint(input);
      } catch (error) {
        return {
          error: error instanceof Error ? error.message : String(error),
          ok: false,
          reason: "unsubscribe-failed",
        };
      }
      const unsubscribed = await unsubscribeFromWebPush(environment());
      if (!unsubscribed.ok) return unsubscribed;
      try {
        const response = await fetchImpl(WEB_PUSH_SUBSCRIPTIONS_PATH, {
          body: JSON.stringify({ endpoint }),
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          method: "DELETE",
        });
        if (!response.ok) return { error: `HTTP ${response.status}`, ok: false, reason: "unsubscribe-failed" };
        return unsubscribed;
      } catch (error) {
        return {
          error: error instanceof Error ? error.message : String(error),
          ok: false,
          reason: "unsubscribe-failed",
        };
      }
    },
  };
}

/**
 * 注销时给服务端的 endpoint。
 *
 * 注意顺序：**先**取当前订阅的 endpoint，**再**取消它——`unsubscribe()` 之后
 * `toJSON()` 仍然可用，但依赖"取消之后还能读"是没有必要的假设。
 */
async function resolveEndpoint(input: CreateWebPushWiringInput): Promise<string> {
  const registration = await (input.getRegistration ?? (() => navigator.serviceWorker.ready))();
  const subscription = await registration.pushManager.getSubscription();
  const endpoint = subscription?.endpoint;
  if (typeof endpoint !== "string" || endpoint.length === 0) {
    // 服务端收到空 endpoint 会被拒（400），这里直接短路成一个可读的失败。
    throw new Error("浏览器没有可用订阅");
  }
  return endpoint;
}
