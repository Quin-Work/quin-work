import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

/**
 * Service Worker 的推送行为（PRD-Luan-Work.md FR-8 的推送部分）。
 *
 * 为什么要**真的执行** `sw.js`：`pwa.test.ts` 只断言源码里有 `addEventListener("push")` 这类字样，
 * 那证明不了"畸形载荷也会出通知"或"点击会聚焦已有窗口"。这里把 `sw.js` 放进一个有桩 `self`
 * 的环境里执行，然后**调用**它的处理器看真实行为——SW 里没有构建期类型检查，跑一遍是唯一的办法。
 *
 * 桩环境刻意不给 `caches` / `fetch`：本文件只碰 push 与 notificationclick，
 * 一旦有人把这两条路径写成依赖缓存 API，这里会立刻炸出来。
 */

interface PushEvent {
  readonly data?: { text(): string } | undefined;
  waitUntil(promise: Promise<unknown>): void;
}

interface NotificationClickEvent {
  readonly notification: { close(): void; data?: Record<string, unknown> | undefined };
  waitUntil(promise: Promise<unknown>): void;
}

interface Harness {
  readonly opened: string[];
  readonly notifications: Array<{ options: Record<string, unknown>; title: string }>;
  readonly navigated: string[];
  click(event: Omit<NotificationClickEvent, "waitUntil">): Promise<void>;
  push(event: Omit<PushEvent, "waitUntil">): Promise<void>;
}

function loadServiceWorker(
  options: { focusable?: boolean; language?: string } = {},
): Harness {
  const code = readFileSync(resolve(import.meta.dirname, "../public/sw.js"), "utf8");
  const handlers = new Map<string, (event: unknown) => void>();
  const notifications: Array<{ options: Record<string, unknown>; title: string }> = [];
  const navigated: string[] = [];
  const opened: string[] = [];

  const focusable = options.focusable !== false;
  const client = {
    focus: async () => undefined,
    navigate: async (url: string) => {
      navigated.push(url);
      return undefined;
    },
    url: "https://app.example.com/",
  };
  const self = {
    addEventListener: (type: string, handler: (event: unknown) => void) => {
      if (type === "push" || type === "notificationclick") handlers.set(type, handler);
    },
    clients: {
      matchAll: async () => (focusable ? [client] : []),
      openWindow: async (url: string) => {
        opened.push(url);
      },
    },
    location: { origin: "https://app.example.com" },
    // SW 里用 `self.navigator.language` 决定文案语言（宿主不知道用户语言，浏览器知道）。
    navigator: { language: options.language ?? "en-US" },
    registration: {
      showNotification: async (title: string, opts: Record<string, unknown>) => {
        notifications.push({ options: opts, title });
      },
    },
  };

  // 以"参数 self"的形式执行 SW 源码：它只用 self.addEventListener 注册处理器。
  const run = new Function("self", code) as (scope: unknown) => void;
  run(self);

  const invoke = async (type: string, event: Record<string, unknown>): Promise<void> => {
    const handler = handlers.get(type);
    assert.ok(handler, `sw.js 没有注册 ${type} 处理器`);
    const pending: Promise<unknown>[] = [];
    handler({ ...event, waitUntil: (promise: Promise<unknown>) => pending.push(promise) });
    await Promise.all(pending);
  };

  return {
    click: (event) => invoke("notificationclick", event),
    navigated,
    notifications,
    opened,
    push: (event) => invoke("push", event),
  };
}

test("push：按约定的载荷出通知（title/body/tag/data 都带过去）", async () => {
  const sw = loadServiceWorker();
  await sw.push({
    data: {
      text: () =>
        JSON.stringify({
          body: "会话已完成",
          data: { sessionId: "s-1", url: "/session/s-1" },
          tag: "luan-session-s-1",
          title: "Luan Work",
        }),
    },
  });

  assert.equal(sw.notifications.length, 1);
  const notification = sw.notifications[0]!;
  assert.equal(notification.title, "Luan Work");
  assert.equal(notification.options.body, "会话已完成");
  assert.equal(notification.options.tag, "luan-session-s-1");
  assert.deepEqual(notification.options.data, { sessionId: "s-1", url: "/session/s-1" });
});

test("push：畸形载荷也必须出通知（静默失败会被当成 agent 挂了）", async () => {
  const malformed = loadServiceWorker();
  await malformed.push({ data: { text: () => "这不是 JSON" } });
  assert.equal(malformed.notifications.length, 1, "解析失败仍要出通知");
  assert.equal(malformed.notifications[0]!.title, "Luan Work");
  assert.match(String(malformed.notifications[0]!.options.body), /这不是 JSON/u, "读得出来就当正文用");

  const empty = loadServiceWorker();
  await empty.push({});
  assert.equal(empty.notifications.length, 1, "连 data 都没有也要出通知");
  assert.equal(empty.notifications[0]!.title, "Luan Work");
  assert.match(String(empty.notifications[0]!.options.body), /打开 Luan Work/u, "兜底文案要能读懂");
});

test("notificationclick：聚焦已有窗口并跳转（不开第二个窗口）", async () => {
  const sw = loadServiceWorker({ focusable: true });
  await sw.click({
    notification: { close: () => undefined, data: { url: "/session/s-1" } },
  });

  assert.deepEqual(sw.navigated, ["https://app.example.com/session/s-1"], "应当在同窗口内导航");
  assert.deepEqual(sw.opened, [], "已有窗口时不该再开一个");
});

test("notificationclick：没有可用窗口才新开；没有 url 时回首页", async () => {
  const sw = loadServiceWorker({ focusable: false });
  await sw.click({ notification: { close: () => undefined, data: {} } });
  assert.deepEqual(sw.opened, ["https://app.example.com/"], "没有目标地址时回到应用根路径");
  assert.deepEqual(sw.navigated, []);
});

test("notificationclick：外部地址一律被拒（恶意载荷不能把用户带去站外）", async () => {
  const sw = loadServiceWorker({ focusable: true });
  await sw.click({
    notification: { close: () => undefined, data: { url: "https://evil.example.com/phish" } },
  });
  // `new URL(url, origin)` 对外部绝对地址是"照用"的，所以这里必须显式判同源——
  // 否则载荷里塞一个外站地址就能把用户跳出去，而他以为自己点的是自家通知。
  assert.deepEqual(sw.navigated, ["https://app.example.com/"], "不同源就该退回应用根路径");
});

test("notificationclick：解析不了的地址同样退回根路径（不抛、也不跳）", async () => {
  const sw = loadServiceWorker({ focusable: false });
  await sw.click({ notification: { close: () => undefined, data: { url: "http://[::1" } } });
  assert.deepEqual(sw.opened, ["https://app.example.com/"]);
});

test("push：结构化载荷（只有 kind）由 SW 按浏览器语言出文案", async () => {
  const zh = loadServiceWorker({ language: "zh-CN" });
  await zh.push({ data: { text: () => JSON.stringify({ data: { url: "/" }, kind: "task-finished" }) } });
  assert.equal(zh.notifications.length, 1);
  assert.equal(zh.notifications[0]!.title, "Luan Work");
  assert.match(String(zh.notifications[0]!.options.body), /任务已结束/u);
  assert.equal(zh.notifications[0]!.options.tag, "luan-task-finished", "同一类通知应当互相替换");

  const en = loadServiceWorker({ language: "en-GB" });
  await en.push({ data: { text: () => JSON.stringify({ kind: "task-finished" }) } });
  assert.match(String(en.notifications[0]!.options.body), /finished its task/u);
});

test("push：自带文案优先于 kind（渲染层已经有 i18n 与上下文，比 SW 更准）", async () => {
  const sw = loadServiceWorker({ language: "zh-CN" });
  await sw.push({
    data: {
      text: () =>
        JSON.stringify({ body: "会话「重构登录」已完成", kind: "task-finished", title: "Luan Work" }),
    },
  });
  assert.equal(sw.notifications[0]!.options.body, "会话「重构登录」已完成");
});

test("push：不认识的 kind 不会变成空通知（回落通用文案）", async () => {
  const sw = loadServiceWorker({ language: "zh-CN" });
  await sw.push({ data: { text: () => JSON.stringify({ kind: "未来的新事件" }) } });
  assert.equal(sw.notifications.length, 1);
  assert.equal(sw.notifications[0]!.title, "Luan Work");
  assert.ok(String(sw.notifications[0]!.options.body).length > 0, "正文不能为空");
});
