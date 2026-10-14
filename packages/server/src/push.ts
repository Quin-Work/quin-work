/**
 * 推送的 HTTP 路由（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 三条端点的职责刻意收得很小：
 *
 * | 端点 | 用途 |
 * | --- | --- |
 * | `GET /api/push/public-key` | 浏览器拿 `applicationServerKey`（base64url 未压缩点） |
 * | `POST /api/push/subscriptions` | 浏览器登记订阅 |
 * | `DELETE /api/push/subscriptions` | 浏览器注销（body 里给 endpoint） |
 *
 * 鉴权**不由本模块负责**：`/api/*` 已由 `createHttpServer` 的 middleware 统一要求共享令牌
 * （`isTokenProtectedPath`），所以"登记订阅"这个写操作天然在后面。这里不另造一套校验——
 * 两套闸门迟早会有一处忘记上锁。测试里对这条假设有断言。
 *
 * 服务是**懒创建**的：密钥文件只在第一次真的要发/要登记时才生成（没有推送订阅的部署不该
 * 多出两个密钥文件）。
 */

import type { Hono } from "hono";
import {
  WEB_PUSH_NOTIFY_PATH,
  WEB_PUSH_PUBLIC_KEY_PATH,
  WEB_PUSH_SUBSCRIPTIONS_PATH,
  webPushNotifySchema,
  webPushSubscriptionSchema,
  webPushUnsubscribeSchema,
} from "@luan/shared";
// 从 **Node 专属子路径**取：这些模块依赖 node:crypto / node:fs，
// 而 `@luan/services` 根入口会被 UI 打进浏览器包。
import {
  createFileWebPushStore,
  createWebPushService,
  loadOrCreateVapidKeys,
  resolveWebPushPaths,
  type WebPushRequest,
  type WebPushService,
} from "@luan/services/notifications";
// logger 只从 Node 子入口取：根入口要能进浏览器包（UI 直接 import 它），不能带上 Node 依赖。
import { createServiceLogger, getAppConfigDir } from "@luan/services/node";

const logger = createServiceLogger("web-push");

/** 用全局 `fetch` 实现推送发送端口（Node 18+ 自带，服务端不需要额外 HTTP 客户端）。 */
export const fetchWebPushRequest: WebPushRequest = async (url, init) => {
  const response = await fetch(url, {
    body: init.body,
    headers: init.headers,
    method: init.method,
  });
  return {
    headers: { get: (name) => response.headers.get(name) },
    status: response.status,
  };
};

export interface PushRoutesOptions {
  /** 状态文件所在目录；缺省 `getAppConfigDir()`（`~/.luan/v2`）。 */
  readonly appConfigDir?: string | undefined;
  /** 注入用于测试；缺省按配置目录建真实服务。 */
  readonly createService?: (() => WebPushService) | undefined;
}

export function registerPushRoutes(app: Hono, options: PushRoutesOptions = {}): void {
  let cached: WebPushService | undefined;
  const service = (): WebPushService => {
    if (cached) return cached;
    if (options.createService) {
      cached = options.createService();
      return cached;
    }
    const paths = resolveWebPushPaths(options.appConfigDir ?? getAppConfigDir());
    const { keys, regenerated } = loadOrCreateVapidKeys({
      filePath: paths.vapidKeysFilePath,
      onRegenerate: (reason) =>
        // 重新生成意味着旧公钥签发的受限订阅全部失效，用户必须重新开启一次通知——
        // 这条必须留痕，否则表现为"推送突然全都不来了"而没有任何解释。
        logger.warn("VAPID 密钥重新生成：已登记的受限订阅需要用户重新开启通知", {
          event: "web_push.vapid_regenerated",
          reason,
        }),
    });
    if (regenerated) {
      logger.info("已生成新的 VAPID 签名密钥", { event: "web_push.vapid_created" });
    }
    cached = createWebPushService({
      keys,
      request: fetchWebPushRequest,
      store: createFileWebPushStore({ filePath: paths.subscriptionsFilePath }),
    });
    return cached;
  };

  app.get(WEB_PUSH_PUBLIC_KEY_PATH, (c) => c.json({ publicKey: service().publicKey() }));

  app.post(WEB_PUSH_SUBSCRIPTIONS_PATH, async (c) => {
    const parsed = webPushSubscriptionSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!parsed.success) {
      return c.json({ error: `Invalid request body: ${parsed.error.issues[0]?.message ?? "unknown"}` }, 400);
    }
    service().register(parsed.data);
    return c.body(null, 204);
  });

  /**
   * 让浏览器把它已经判定好的终态通知交给服务端**扇出**（FR-8）。
   *
   * 为什么需要它：页面在后台、人在别处（手机）时，只有服务端能发出去。渲染层已经有判据与
   * 成品文案（它有 i18n 与会话标题），所以这里只做"转交 + 扇出"，不重新判断该不该发。
   *
   * 返回发送统计：调用方（浏览器）不需要它，但排障时"发了 0 条"与"发了 3 条"是两种完全不同的
   * 故障，日志与测试都需要这个数。
   */
  app.post(WEB_PUSH_NOTIFY_PATH, async (c) => {
    const parsed = webPushNotifySchema.safeParse(await c.req.json().catch(() => undefined));
    if (!parsed.success) {
      return c.json({ error: `Invalid request body: ${parsed.error.issues[0]?.message ?? "unknown"}` }, 400);
    }
    const { body, tag, title, url } = parsed.data;
    const summary = await service().send({
      payload: JSON.stringify({
        body,
        ...(tag === undefined ? {} : { tag }),
        data: { url: url ?? "/" },
        title,
      }),
    });
    return c.json(summary);
  });

  app.delete(WEB_PUSH_SUBSCRIPTIONS_PATH, async (c) => {
    const parsed = webPushUnsubscribeSchema.safeParse(await c.req.json().catch(() => undefined));
    if (!parsed.success) {
      return c.json({ error: `Invalid request body: ${parsed.error.issues[0]?.message ?? "unknown"}` }, 400);
    }
    service().unregister(parsed.data.endpoint);
    // 注销是幂等的：不存在也返回 204（用户点了两次"关闭通知"不该看到报错）。
    return c.body(null, 204);
  });
}
