/**
 * Web Push 的客户端订阅（PRD-Quin-Work.md FR-8 的推送部分）。
 *
 * 浏览器侧的流程是固定四步，每一步都有各自的失败方式，所以这里把**浏览器 API 全部放在注入端口后面**
 * （`WebPushEnvironment`），逻辑本身在 Node 里就能单测——本机没有浏览器通知权限可用，
 * 而"订阅流程写错"的表现（权限被拒后仍然去 subscribe、applicationServerKey 传成字符串、
 * 把服务端登记的失败吞掉）都不该等到真机上才发现。
 *
 * 五条口径：
 *
 * 1. **`applicationServerKey` 必须是 Uint8Array 的未压缩点**：浏览器只收 ArrayBufferView，
 *    而服务端给的 VAPID 公钥是 base64url 字符串。传错类型浏览器抛 `InvalidAccessError`，
 *    看起来像"推送服务拒绝"，其实是参数类型错。
 * 2. **浏览器给的订阅要先校验再登记**：`toJSON()` 是浏览器说了算的（字段可能缺、endpoint 可能不是
 *    https）。把不校验的值直接转给服务端，等于把"垃圾进"变成"服务端存了一条永远发不出去的订阅"。
 * 3. **权限被拒就不去 subscribe**：`denied` 是终态，再调只会抛；这里直接返回 `denied` 让 UI 去解释。
 * 4. **服务端登记失败视为失败**：订阅建好了但没登记，等于服务端永远发不出来——
 *    报成功会让人以为"开了通知"，那是最坏的一种谎。
 * 5. **已有订阅直接复用**（`getSubscription`）：先查一次能让"重复点击开启通知"不产生多余往返，
 *    也能让已登记的订阅重新登记。
 *
 * 只用浏览器可用的 API（`atob`、`Uint8Array`）。**不要在这里用 `Buffer`**：它在浏览器里不存在，
 * 而这类错误在开发机上（Node 侧测试）是完全看不出来的。
 */

import type { WebPushFailureReason } from "@quin/shared";

/** 浏览器 `PushSubscription.toJSON()` 里我们真正要用的字段。 */
export interface WebPushSubscriptionJson {
  readonly endpoint: string;
  readonly keys: {
    readonly auth: string;
    readonly p256dh: string;
  };
}

/**
 * 浏览器订阅对象的最小结构。
 *
 * `toJSON()` 刻意收成 `unknown`：DOM 的 `PushSubscriptionJSON` 与本类型不必逐字段一致，
 * 而"值到底可不可用"由 `parseSubscriptionJson` 判断（见口径 2）。
 */
export interface WebPushSubscriptionLike {
  toJSON(): unknown;
}

export interface WebPushSubscribeOptions {
  /**
   * 未压缩点（65 字节）。
   *
   * 这里写 `Uint8Array<ArrayBuffer>` 而不是裸 `Uint8Array`：TS 5.7 起 `Uint8Array` 默认是
   * `ArrayBufferLike`（可能由 `SharedArrayBuffer` 支撑），而 DOM 的 `BufferSource` 只接受
   * `ArrayBuffer` 支撑的那种——不写清楚会在 `pushManager.subscribe` 处编译失败。
   */
  readonly applicationServerKey: Uint8Array<ArrayBuffer>;
  readonly userVisibleOnly: true;
}

/** 浏览器能力的注入端口（测试用替身；浏览器实现在本文件末尾的适配器里）。 */
export interface WebPushEnvironment {
  readonly pushManager: {
    getSubscription(): Promise<WebPushSubscriptionLike | null>;
    subscribe(options: WebPushSubscribeOptions): Promise<WebPushSubscriptionLike>;
  };
  readonly requestPermission: () => Promise<NotificationPermission>;
  /** 把订阅登记到服务端（Quin 的宿主/自托管服务端）。 */
  readonly register: (subscription: WebPushSubscriptionJson) => Promise<void>;
}

/**
 * 失败原因**复用 shared 的那一份**（`WebPushFailureReason`）：设置页的文案按它分派，
 * 两边各写一份枚举迟早会分叉——分叉的表现是"界面显示了一条不存在的失败原因"。
 */
export type WebPushSubscribeFailure = WebPushFailureReason;

export type WebPushSubscribeResult =
  | { readonly created: boolean; readonly ok: true }
  | { readonly ok: false; readonly error?: string | undefined; readonly reason: WebPushSubscribeFailure };

export interface SubscribeToWebPushInput {
  readonly env: WebPushEnvironment;
  /** 服务端给出的 VAPID 公钥（base64url 的未压缩点）。 */
  readonly vapidPublicKey: string;
}

const UNCOMPRESSED_POINT_BYTES = 65;
/** base64url 的长度除以 4 余 1 是不可能出现的长度，`atob` 会抛，所以先自己判掉。 */
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/u;

/** base64url → 字节（浏览器与 Node 都有 `atob`，不需要 `Buffer`）。 */
function decodeBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const normalized = value.trim().replace(/-/gu, "+").replace(/_/gu, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  // 显式用 ArrayBuffer 支撑，理由见 `WebPushSubscribeOptions.applicationServerKey`。
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** 校验 VAPID 公钥：必须是 65 字节的未压缩点。解不出来就抛（宁可早报，不要交给浏览器抛）。 */
function decodeVapidPublicKey(value: string): Uint8Array<ArrayBuffer> {
  if (!BASE64URL_PATTERN.test(value.trim())) throw new Error("VAPID 公钥必须是 base64url 编码");
  const bytes = decodeBase64Url(value);
  if (bytes.length !== UNCOMPRESSED_POINT_BYTES || bytes[0] !== 0x04) {
    throw new Error(
      `VAPID 公钥必须是未压缩点（65 字节、0x04 开头），实际 ${bytes.length} 字节`,
    );
  }
  return bytes;
}

/**
 * 校验浏览器给出的订阅。返回 `undefined` 表示"这个订阅不可用"，调用方据此报 `invalid-subscription`
 * 而不是把它登记到服务端。
 */
function parseSubscriptionJson(value: unknown): WebPushSubscriptionJson | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const candidate = value as {
    endpoint?: unknown;
    keys?: { auth?: unknown; p256dh?: unknown } | undefined;
  };
  const endpoint = candidate.endpoint;
  const auth = candidate.keys?.auth;
  const p256dh = candidate.keys?.p256dh;
  if (typeof endpoint !== "string" || typeof auth !== "string" || typeof p256dh !== "string") return undefined;
  if (auth.length === 0 || p256dh.length === 0) return undefined;
  // endpoint 必须是 https：推送投递走 HTTPS（RFC 8030 §5）；http 只可能是本地测试桩。
  try {
    if (new URL(endpoint).protocol !== "https:") return undefined;
  } catch {
    return undefined;
  }
  return { endpoint, keys: { auth, p256dh } };
}

export async function subscribeToWebPush(input: SubscribeToWebPushInput): Promise<WebPushSubscribeResult> {
  let applicationServerKey: Uint8Array<ArrayBuffer>;
  try {
    applicationServerKey = decodeVapidPublicKey(input.vapidPublicKey);
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error), ok: false, reason: "invalid-vapid-key" };
  }

  // 已有订阅就复用：`subscribe` 会返回同一个订阅，但先查一次能省掉多余往返，
  // 也让"用户重复点开启"能重新走一遍服务端登记。
  let existing: WebPushSubscriptionLike | null;
  try {
    existing = await input.env.pushManager.getSubscription();
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error), ok: false, reason: "subscribe-failed" };
  }

  let subscription = existing;
  let created = false;
  if (!subscription) {
    const permission = await input.env.requestPermission();
    if (permission !== "granted") {
      // `denied` 是终态：再调 subscribe 只会抛，让 UI 去解释"用户关掉了通知"。
      return { ok: false, reason: "denied" };
    }
    try {
      subscription = await input.env.pushManager.subscribe({ applicationServerKey, userVisibleOnly: true });
      created = true;
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error), ok: false, reason: "subscribe-failed" };
    }
  }

  let payload: unknown;
  try {
    payload = subscription.toJSON();
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error), ok: false, reason: "invalid-subscription" };
  }
  const normalized = parseSubscriptionJson(payload);
  if (!normalized) {
    // 浏览器给的字段不全或 endpoint 不是 https：登记上去只会得到一条永远发不出去的订阅。
    return { error: "订阅字段不完整或 endpoint 不是 https", ok: false, reason: "invalid-subscription" };
  }

  try {
    await input.env.register(normalized);
  } catch (error) {
    // 订阅建好了但服务端不知道 → 永远发不出来。报成功等于骗用户。
    return { error: error instanceof Error ? error.message : String(error), ok: false, reason: "register-failed" };
  }
  return { created, ok: true };
}

export async function unsubscribeFromWebPush(env: WebPushEnvironment): Promise<WebPushSubscribeResult> {
  try {
    const subscription = await env.pushManager.getSubscription();
    if (!subscription) return { created: false, ok: true };
    // 只取消浏览器侧订阅；服务端记录由下一次发送的 410/404 自然清理（见 webPushSender 的状态分类）。
    const unsubscribe = (subscription as { unsubscribe?: () => Promise<boolean> }).unsubscribe;
    if (typeof unsubscribe === "function" && (await unsubscribe.call(subscription)) === false) {
      return { ok: false, reason: "unsubscribe-failed" };
    }
    return { created: false, ok: true };
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error), ok: false, reason: "unsubscribe-failed" };
  }
}

/** 该环境是否具备 Web Push 所需的两件套（ServiceWorker 的 `ready` 与 `Notification`）。 */
export function isWebPushSupported(
  scope: {
    readonly Notification?: unknown;
    readonly navigator?: { readonly serviceWorker?: { readonly ready?: unknown } | undefined } | undefined;
  } = globalThis,
): boolean {
  if (!scope.navigator?.serviceWorker?.ready) return false;
  return typeof scope.Notification !== "undefined";
}

/** 浏览器实现：把 `navigator.serviceWorker.ready` 的 pushManager 与 `fetch` 拼成注入端口。 */
export function createBrowserWebPushEnvironment(input: {
  readonly fetchImpl?: ((url: string, init: RequestInit) => Promise<Response>) | undefined;
  readonly getRegistration?: (() => Promise<ServiceWorkerRegistration>) | undefined;
  /** 服务端登记端点（由宿主/自托管服务端提供）。 */
  readonly registerUrl: string;
}): WebPushEnvironment {
  const fetchImpl = input.fetchImpl ?? ((url, init) => fetch(url, init));
  const getRegistration = input.getRegistration ?? (() => navigator.serviceWorker.ready);
  return {
    pushManager: {
      async getSubscription() {
        const registration = await getRegistration();
        return registration.pushManager.getSubscription();
      },
      async subscribe(options) {
        const registration = await getRegistration();
        return registration.pushManager.subscribe(options);
      },
    },
    register: async (subscription) => {
      const response = await fetchImpl(input.registerUrl, {
        body: JSON.stringify(subscription),
        // **显式**声明凭据口径：`/api/*` 认 cookie 或 `?token=`（不认 Bearer）。
        // 浏览器默认对同源请求就是 same-origin，但一旦这个 URL 指向别的 origin，
        // 默认会退化成 `omit` —— 结果是安静地 401，看起来像"服务端没实现"。
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        method: "POST",
      });
      if (!response.ok) throw new Error(`登记订阅失败（HTTP ${response.status}）`);
    },
    requestPermission: () => Notification.requestPermission(),
  };
}
