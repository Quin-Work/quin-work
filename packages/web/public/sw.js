/*
 * Quin Work Web 的 Service Worker（PRD-Quin-Work.md FR-8 的 PWA 部分）。
 *
 * 目标只有两条，刻意不贪多：
 *   1. **可安装**：manifest + SW 让浏览器把它当作应用（`display: standalone`）；
 *   2. **离线可打开**：已经访问过的界面在断网时仍能打开，而不是白屏。
 *
 * 三条边界（都是"不做"的决定，写下来免得后来者加东西时踩）：
 *   - **不缓存 `/api/` 与 `/ws/`**：那是会话与实况数据，缓存它们会让用户看到过期状态，
 *     比白屏更糟（"看起来在工作，其实早断了"）；
 *   - **只缓存 GET 与同源**：跨源（CDN、第三方）交给浏览器默认策略，避免把凭据响应写进缓存；
 *   - **导航请求网络优先**：界面是 SPA，网络可用时必须拿最新壳；离线才回落到缓存里的 index。
 *
 * 版本号与缓存名绑定：升级发布时改 VERSION，`activate` 会清掉旧缓存。
 */

// v2（2026-11-12）：品牌图标从旧橙色吉祥物换成墨黑/群青 Q 标。图标文件名不变
// （/icon-192.png 等），只改 VERSION 才能让已安装 PWA 的客户端在 activate 时丢掉旧缓存，
// 否则手机主屏与页面里的 logo 会一直是安装时那份。
// v3（2026-11-25）：手机远控输入框新增 ghost hint（输入预测）。UI 代码在 @quin/ui 里，
// 但手机页吃的是本包 dist 静态产物；不 bump 就会继续跑旧壳，看不到预测。
// v4（2026-11-27）：工作区 MCP 的 `untrusted` 在手机上改为明确展示（只读文案，无授权入口）。
// v5（2026-12-05）：手机远控不再要求登录——`/remote` 无凭据时走口令启动器，无参数时改为
// 「用电脑端扫码连接」引导页。手机页吃的是本包 dist 静态产物，不 bump 会继续跑旧壳。
const VERSION = "quin-web-v5";
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
/** 离线回落：SPA 的壳。路径与 vite 的产物一致。 */
const SHELL_URLS = ["/", "/index.html", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL_CACHE);
      // 逐个 add：任何一个失败都不该让整次安装失败（例如 manifest 被 CDN 改写）。
      await Promise.all(
        SHELL_URLS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => undefined),
        ),
      );
      // **刻意不调 `skipWaiting()`**（FR-8.2：新版本提示，而不是静默替换）：
      // 静默接管会让用户手里这一屏还是旧代码、缓存却已经换代，出现"点了没反应"这类最难查的问题。
      // 新版先停在 waiting，等界面收到用户同意后发 `quin-skip-waiting`（见下方 message 处理器）。
    })(),
  );
});

/**
 * 更新接管：只在界面明确要求时执行（FR-8.2）。
 *
 * 消息来自同源页面（`postMessage`）。这里不校验来源以外的任何东西——它也做不了别的事，
 * 只会让自己这一代接管，最坏情况等同于用户自己刷新页面。
 */
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object" || data.type !== "quin-skip-waiting") return;
  event.waitUntil?.(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)),
      );
      // claim 只影响"已经打开的页面由谁控制"；是否**接管**由上面的 message 决定，
      // 两者不是一回事：claim 让新 SW 一激活就能处理请求，而激活本身要等用户同意。
      await self.clients.claim();
    })(),
  );
});

/**
 * 推送（PRD-Quin-Work.md FR-8 的推送部分）。
 *
 * 载荷**由浏览器代理解密**后才交到这里：`event.data` 已经是服务端加密前的原文
 * （见 `packages/services` 的 `webPushEncryption` / `webPushSender`）。本文件的职责只有两件：
 * 把原文变成一条系统通知、点通知时把用户带回对应会话。
 *
 * 两种载荷形状，都有用：
 *
 * 1. **结构化**（推荐，宿主用）：`{ "kind": "task-finished", "data": { "url": "/" } }`
 *    —— 文案由**这里**按 `navigator.language` 决定。宿主没有语言环境，硬编一种语言会在
 *    另一种语言的用户那里露馅；而 SW 就在浏览器里，知道用户的语言。
 * 2. **自带文案**（渲染层用）：`{ "title": "…", "body": "…", "tag": "…", "data": {…} }`
 *    —— 渲染层已经有 i18n 与上下文（标题、状态），直接给成品文案更准确。
 *    给了 `title`/`body` 就以它为准，`kind` 只作为兜底。
 *
 * 三条边界：
 *   - **解析失败也要出通知**：宁可显示一条通用文案，也不要"什么都没发生"——推送到达却静默，
 *     用户会以为 agent 挂了。
 *   - **`tag` 相同则替换**：同一条会话的连续进度不该把通知栏塞满。
 *   - **点击优先聚焦已有窗口**，且**只接受同源目标**（见下方 notificationclick）。
 */

/** 结构化载荷的文案表。只覆盖产品已支持的语言；其余一律回落英文。 */
const KIND_MESSAGES = {
  "task-finished": {
    en: { body: "Your agent finished its task. Tap to review.", title: "Quin Work" },
    zh: { body: "任务已结束，点开查看结果。", title: "Quin Work" },
  },
};

/** 文案按 `navigator.language` 选：`zh*` 用中文，其余用英文（与产品支持的语言一致）。 */
function messageForKind(kind) {
  const entry = KIND_MESSAGES[kind];
  if (!entry) return null;
  const language = (self.navigator?.language ?? "en").toLowerCase();
  return language.startsWith("zh") ? entry.zh : entry.en;
}

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      const fallback = { body: "打开 Quin Work 查看详情。", tag: "quin-generic", title: "Quin Work" };
      let payload = fallback;
      try {
        const text = event.data ? event.data.text() : "";
        if (text) {
          const parsed = JSON.parse(text);
          // 结构化载荷：文案在这里按语言决定。
          const localized = typeof parsed.kind === "string" ? messageForKind(parsed.kind) : null;
          payload = {
            body:
              typeof parsed.body === "string"
                ? parsed.body
                : (localized?.body ?? fallback.body),
            tag:
              typeof parsed.tag === "string"
                ? parsed.tag
                : typeof parsed.kind === "string"
                  ? `quin-${parsed.kind}`
                  : fallback.tag,
            title:
              typeof parsed.title === "string" && parsed.title
                ? parsed.title
                : (localized?.title ?? fallback.title),
            ...(parsed.data === undefined ? {} : { data: parsed.data }),
          };
        }
      } catch {
        // 不是 JSON（服务端可能发的是纯文本）：当正文用，仍然要出通知。
        try {
          const text = event.data ? event.data.text() : "";
          if (text) payload = { ...fallback, body: text };
        } catch {
          // 连读都读不了：保持兜底文案。
        }
      }

      await self.registration.showNotification(payload.title, {
        body: payload.body,
        data: payload.data ?? {},
        tag: payload.tag,
      });
    })(),
  );
});

/** 点通知：优先聚焦已有窗口并跳转；没有窗口才新开一个。 */
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  // **只接受同源目标**：`new URL(data.url, origin)` 对绝对地址是"照用"的，
  // 于是载荷里塞一个 https://evil.example.com 就能把用户带去站外（用户以为自己点的是自家通知）。
  // 服务端只发相对路径，这里再兜一道：不同源一律回应用根路径。
  const origin = new URL(self.location.origin).origin;
  const requested = typeof event.notification.data?.url === "string" ? event.notification.data.url : "/";
  let target = new URL("/", origin).href;
  try {
    const resolved = new URL(requested, origin);
    if (resolved.origin === origin) target = resolved.href;
  } catch {
    // 地址解析不了就用根路径（上面已经设好）。
  }

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ includeUncontrolled: true, type: "window" });
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin)) {
          // 同一个窗口内导航，避免"两份状态"。
          await client.focus();
          if ("navigate" in client) await client.navigate(target);
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});

/*
 * 未处理的：`pushsubscriptionchange`（订阅被推送服务静默换掉时重新订阅）。
 * 重新订阅需要再次用到 VAPID 公钥与登记端点，而 SW 里没有配置来源——它由页面在下次加载时
 * 重新走一遍 `subscribeToWebPush`（会复用既有订阅并重新登记服务端）。
 * 这里**不假装处理**：真要在这里做，得先把配置从页面传进来。
 */

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // 会话/实况/鉴权接口一律直连网络：缓存它们会把"断线"伪装成"有数据"。
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/ws/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          const cache = await caches.open(SHELL_CACHE);
          cache.put("/index.html", response.clone()).catch(() => undefined);
          return response;
        } catch {
          const cache = await caches.open(SHELL_CACHE);
          const cached =
            (await cache.match("/index.html")) ?? (await cache.match("/")) ?? undefined;
          if (cached) return cached;
          return new Response(
            "<!doctype html><meta charset=utf-8><title>离线</title><p>当前离线，且本地还没有可用的界面缓存。请联网后重新打开。",
            { headers: { "content-type": "text/html; charset=utf-8" }, status: 503 },
          );
        }
      })(),
    );
    return;
  }

  // 静态资源（带 hash 的产物、图标）：缓存优先，命中即返回；未命中则取回并写入。
  event.respondWith(
    (async () => {
      const cache = await caches.open(ASSET_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok && response.type === "basic") {
        cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    })(),
  );
});
