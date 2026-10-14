import assert from "node:assert/strict";
import test from "node:test";

import { DingTalkChatBotAdapter, readDingTalkPayload } from "../src/dingtalk/adapter.js";
import {
  createDingTalkClient,
  createDingTalkTokenProvider,
  DINGTALK_API_BASE,
  DINGTALK_TOKEN_REFRESH_MARGIN_MS,
  postDingTalkWebhook,
  redactDingTalkSecrets,
  type DingTalkHttpRequest,
} from "../src/dingtalk/client.js";
import { DingTalkStreamConnection, parseCallbackData } from "../src/dingtalk/stream-connection.js";
import type { DingTalkEventMessage, DingTalkEventSource } from "../src/dingtalk/adapter.js";
import type {
  DingTalkSocketFactory,
  DingTalkSocketHandlers,
  DingTalkSocketLike,
} from "../src/dingtalk/stream-connection.js";

/**
 * 钉钉适配器 + Stream 长连接（PRD-Quin-Work.md FR-16）。
 *
 * 钉钉特有的坑逐条钉住：两套错误形状、驼峰/下划线键名、`"1"`/`"2"` 会话类型、
 * `text.content` 的前导空格、回复地址随消息下发且会过期、ping 必须原样回包、
 * CALLBACK 不回执会被重投（约 60s）。
 */

const APP_KEY = "ding_app_key";
const APP_SECRET = "ding_app_secret";

function createRequest(responses: Array<{ body: unknown; status?: number }>) {
  const calls: Array<{
    body?: string;
    headers: Record<string, string>;
    method: string;
    url: string;
  }> = [];
  let index = 0;
  const request: DingTalkHttpRequest = async (url, init) => {
    calls.push({
      ...(init.body === undefined ? {} : { body: init.body }),
      headers: init.headers,
      method: init.method,
      url,
    });
    const response = responses[Math.min(index, responses.length - 1)];
    index += 1;
    const status = response?.status ?? 200;
    return { body: JSON.stringify(response?.body ?? {}), ok: status < 400, status };
  };
  return { calls, request };
}

function messageOf(overrides: Partial<DingTalkEventMessage> = {}): DingTalkEventMessage {
  return {
    chatbotUserId: "bot_1",
    conversationId: "cid_group",
    conversationType: "2",
    createAt: 1_758_000_000_000,
    msgId: "msg_1",
    msgtype: "text",
    senderId: "user_1",
    senderNick: "张三",
    senderStaffId: "staff_1",
    sessionWebhook: "https://oapi.dingtalk.com/robot/sendBySession?session=abc",
    sessionWebhookExpiredTime: 1_758_005_400_000,
    text: { content: " 帮我看看 CI" },
    ...overrides,
  };
}

function createSource() {
  let handlers: { onMessage(message: DingTalkEventMessage): void } | null = null;
  let stops = 0;
  const source: DingTalkEventSource = {
    start(next) {
      handlers = next;
    },
    stop() {
      stops += 1;
    },
  };
  return {
    emit(message: DingTalkEventMessage) {
      assert.ok(handlers, "适配器还没 start");
      handlers.onMessage(message);
    },
    source,
    stops: () => stops,
  };
}

function createAdapter(
  options: {
    now?: () => number;
    request?: DingTalkHttpRequest;
  } = {},
) {
  const harness = createRequest([]);
  const source = createSource();
  const adapter = new DingTalkChatBotAdapter({
    request: options.request ?? harness.request,
    source: source.source,
    // 默认把时钟固定在这条消息的时刻：否则"回复地址过期"的判断会跟着真实时间走，
    // 测试过一段时间就会莫名其妙地红（这条本身就踩过一次）。
    now: options.now ?? (() => 1_758_000_000_000),
  });
  return { adapter, harness, source };
}

test("入站映射：群聊是 group、单聊是 direct，机器人自己的消息被过滤，文本去掉前导空格", async () => {
  const { adapter, source } = createAdapter();
  adapter.start();

  source.emit(messageOf({ msgId: "msg_group" }));
  source.emit(
    messageOf({ conversationType: "1", conversationId: "cid_direct", msgId: "msg_direct" }),
  );
  source.emit(messageOf({ msgId: "msg_self", senderId: "bot_1" }));

  const messages = await adapter.poll();
  assert.deepEqual(
    messages.map((message) => ({
      conversationId: message.conversationId,
      conversationKind: message.conversationKind,
      messageId: message.messageId,
      platform: message.platform,
      sender: message.sender,
      sentAtMs: message.sentAtMs,
      text: message.text,
    })),
    [
      {
        conversationId: "cid_group",
        conversationKind: "group",
        messageId: "msg_group",
        platform: "dingtalk",
        sender: { displayName: "张三", id: "staff_1" },
        sentAtMs: 1_758_000_000_000,
        text: "帮我看看 CI",
      },
      {
        conversationId: "cid_direct",
        conversationKind: "direct",
        messageId: "msg_direct",
        platform: "dingtalk",
        sender: { displayName: "张三", id: "staff_1" },
        sentAtMs: 1_758_000_000_000,
        text: "帮我看看 CI",
      },
    ],
  );
  assert.deepEqual(await adapter.poll(), []);
});

test("去重：同一条 msgId 重复投递只交付一次，确认后也不再交付", async () => {
  const { adapter, source } = createAdapter();
  adapter.start();

  source.emit(messageOf({ msgId: "msg_dup" }));
  source.emit(messageOf({ msgId: "msg_dup" }));
  const [first] = await adapter.poll();
  assert.equal(first?.messageId, "msg_dup");
  await adapter.acknowledge([first!]);

  source.emit(messageOf({ msgId: "msg_dup" }));
  assert.deepEqual(await adapter.poll(), []);
});

test("回复：POST 到这条会话的 sessionWebhook，不需要令牌", async () => {
  const { adapter, harness, source } = createAdapter();
  adapter.start();
  source.emit(messageOf({}));
  await adapter.poll();

  const result = await adapter.send({ conversationId: "cid_group", text: "收到" });

  assert.equal(result.ok, true);
  assert.equal(harness.calls.length, 1);
  assert.match(harness.calls[0]!.url, /sendBySession/u);
  assert.deepEqual(JSON.parse(harness.calls[0]!.body ?? "{}"), {
    msgtype: "text",
    text: { content: "收到" },
  });
});

test("回复地址过期后如实报错，不假装发出去", async () => {
  let clock = 1_758_000_000_000;
  const { adapter, source } = createAdapter({ now: () => clock });
  adapter.start();
  source.emit(messageOf({}));
  await adapter.poll();

  clock = 1_758_005_400_001;
  const result = await adapter.send({ conversationId: "cid_group", text: "晚了" });

  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /过期/u);
});

test("没有回复地址时也是明确失败（钉钉的回复地址随消息下发）", async () => {
  const { adapter } = createAdapter();
  const result = await adapter.send({ conversationId: "cid_unknown", text: "hi" });
  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /回复地址/u);
});

test("长回复分条：每条都不超上限，且不丢内容字符", async () => {
  const { adapter, harness, source } = createAdapter();
  adapter.start();
  source.emit(messageOf({}));
  await adapter.poll();

  const long = Array.from(
    { length: 300 },
    (_, index) => `第 ${index} 行的内容，用来把消息撑长。`,
  ).join("\n");
  const result = await adapter.send({ conversationId: "cid_group", text: long });

  assert.equal(result.ok, true);
  assert.ok(harness.calls.length > 1, "长文本必须分条");
  for (const call of harness.calls) {
    const body = JSON.parse(call.body ?? "{}") as { text?: { content?: string } };
    assert.ok((body.text?.content ?? "").length <= adapter.capabilities.maxMessageChars);
  }
  const strip = (text: string) => text.replace(/\s+/gu, "");
  const joined = harness.calls
    .map(
      (call) =>
        (JSON.parse(call.body ?? "{}") as { text?: { content?: string } }).text?.content ?? "",
    )
    .join("");
  assert.equal(strip(joined), strip(long));
});

test("附件只交付引用：图片与文件各自成一种来源", () => {
  assert.deepEqual(readDingTalkPayload({ content: { downloadCode: "dl_1" }, msgtype: "picture" }), {
    attachments: [{ kind: "image", url: "dingtalk-image://dl_1" }],
    text: "",
  });
  assert.deepEqual(
    readDingTalkPayload({
      content: { downloadCode: "dl_2", fileName: "报告.pdf" },
      msgtype: "file",
    }),
    {
      attachments: [{ fileName: "报告.pdf", kind: "file", url: "dingtalk-file://dl_2" }],
      text: "",
    },
  );
  // 富文本等未识别的类型：不猜内容，只有文本时可派发
  assert.deepEqual(readDingTalkPayload({ msgtype: "richText", text: { content: " hi " } }), {
    attachments: [],
    text: "hi",
  });
});

test("令牌：换一次、复用、并发共享，并在到期前 5 分钟刷新", async () => {
  let clock = 0;
  const harness = createRequest([{ body: { accessToken: "token_1", expireIn: 7200 } }]);
  const provider = createDingTalkTokenProvider({
    config: { appKey: APP_KEY, appSecret: APP_SECRET },
    now: () => clock,
    request: harness.request,
  });

  assert.equal((await provider.get()).token, "token_1");
  await Promise.all([provider.get(), provider.get()]);
  assert.equal(harness.calls.length, 1, "并发取用只该换一次");
  assert.equal(harness.calls[0]!.url, `${DINGTALK_API_BASE}/v1.0/oauth2/accessToken`);
  assert.deepEqual(JSON.parse(harness.calls[0]!.body ?? "{}"), {
    appKey: APP_KEY,
    appSecret: APP_SECRET,
  });

  clock = 7_200_000 - DINGTALK_TOKEN_REFRESH_MARGIN_MS - 1_000;
  await provider.get();
  assert.equal(harness.calls.length, 1, "仍在有效期内");

  clock = 7_200_000 - DINGTALK_TOKEN_REFRESH_MARGIN_MS + 1_000;
  await provider.get();
  assert.equal(harness.calls.length, 2, "进入刷新窗口后重新换取");
});

test("凭据校验：取到令牌即有效；失败时带平台原文", async () => {
  const ok = createDingTalkClient({
    config: { appKey: APP_KEY, appSecret: APP_SECRET },
    request: createRequest([{ body: { accessToken: "t", expireIn: 7200 } }]).request,
  });
  assert.deepEqual(await ok.verifyCredentials(), { ok: true });

  const bad = createDingTalkClient({
    config: { appKey: APP_KEY, appSecret: APP_SECRET },
    request: createRequest([{ body: { code: "InvalidParameter", message: "appKey 不存在" } }])
      .request,
  });
  const failed = await bad.verifyCredentials();
  assert.equal(failed.ok, false);
  assert.match(failed.error ?? "", /appKey 不存在/u);
});

test("两套错误形状都认：oapi 的 errcode 与 v1.0 的 code", async () => {
  const oapi = await postDingTalkWebhook(
    "https://example.invalid/hook",
    { msgtype: "text" },
    {
      request: createRequest([{ body: { errcode: 310000, errmsg: "keyword not in whitelist" } }])
        .request,
    },
  );
  assert.equal(oapi.ok, false);
  assert.match(oapi.error ?? "", /310000/u);
  assert.match(oapi.error ?? "", /whitelist/u);

  const v1 = await postDingTalkWebhook(
    "https://example.invalid/hook",
    { msgtype: "text" },
    {
      request: createRequest([{ body: { code: "Forbidden", message: "无权限" } }]).request,
    },
  );
  assert.equal(v1.ok, false);
  assert.match(v1.error ?? "", /无权限/u);

  const good = await postDingTalkWebhook(
    "https://example.invalid/hook",
    { msgtype: "text" },
    {
      request: createRequest([{ body: { errcode: 0, errmsg: "ok" } }]).request,
    },
  );
  assert.equal(good.ok, true, "errcode 0 才是成功");
});

test("凭据脱敏：appSecret 与 accessToken 都不出现在文本里", () => {
  assert.equal(
    redactDingTalkSecrets(`secret=${APP_SECRET} {"accessToken":"abc123"}`, {
      appSecret: APP_SECRET,
    }),
    'secret=<redacted> {"accessToken":"<redacted>"}',
  );
});

/* ------------------------------- Stream 长连接 ------------------------------- */

const GATEWAY_BODY = {
  endpoint: "wss://example.dingtalk.test/connect",
  ticket: "ticket_1",
};

function createSocketHarness() {
  const sent: Array<Record<string, unknown>> = [];
  const sockets: Array<{ closed?: { code?: number; reason?: string }; url: string }> = [];
  let handlers: DingTalkSocketHandlers | null = null;
  const factory: DingTalkSocketFactory = (url, next) => {
    handlers = next;
    sockets.push({ url });
    const socket: DingTalkSocketLike = {
      close(code, reason) {
        next.onClose({ code, reason });
      },
      send(payload) {
        sent.push(JSON.parse(payload) as Record<string, unknown>);
      },
    };
    return socket;
  };
  return {
    closeFromServer(event?: { code?: number; reason?: string }) {
      assert.ok(handlers);
      handlers.onClose(event);
    },
    emit(frame: Record<string, unknown>) {
      assert.ok(handlers, "还没连上");
      handlers.onMessage(JSON.stringify(frame));
    },
    factory,
    open() {
      assert.ok(handlers);
      handlers.onOpen();
    },
    sent,
    sockets,
  };
}

function createTimers() {
  const timers: Array<{ delayMs: number; run: () => void }> = [];
  return {
    clear: (handle: unknown) => {
      const index = timers.indexOf(handle as { delayMs: number; run: () => void });
      if (index >= 0) timers.splice(index, 1);
    },
    pending: () => timers.map((timer) => timer.delayMs),
    run: (delayMs: number) => {
      const timer = timers.find((entry) => entry.delayMs === delayMs);
      assert.ok(
        timer,
        `没有等待 ${delayMs}ms 的定时器（现有：${timers.map((t) => t.delayMs).join(",")}）`,
      );
      timers.splice(timers.indexOf(timer), 1);
      timer.run();
    },
    set: (run: () => void, delayMs: number) => {
      const timer = { delayMs, run };
      timers.push(timer);
      return timer;
    },
  };
}

function createConnection() {
  const request = createRequest([{ body: GATEWAY_BODY }]);
  const socket = createSocketHarness();
  const timers = createTimers();
  const received: DingTalkEventMessage[] = [];
  const connection = new DingTalkStreamConnection({
    clearTimeoutFn: timers.clear,
    config: { appKey: APP_KEY, appSecret: APP_SECRET },
    request: request.request,
    setTimeoutFn: timers.set,
    socketFactory: socket.factory,
  });
  connection.start({ onMessage: (message) => received.push(message) });
  return { connection, received, request, socket, timers };
}

async function flush(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

test("建连：POST 网关接口（带 Accept: application/json）并连到 endpoint?ticket=", async () => {
  const harness = createConnection();
  await flush();

  assert.equal(harness.request.calls.length, 1);
  assert.match(harness.request.calls[0]!.url, /\/v1.0\/gateway\/connections\/open$/u);
  assert.equal(harness.request.calls[0]!.headers.accept, "application/json");
  const body = JSON.parse(harness.request.calls[0]!.body ?? "{}") as {
    clientId?: string;
    subscriptions?: { topic: string; type: string }[];
  };
  assert.equal(body.clientId, APP_KEY);
  assert.deepEqual(body.subscriptions, [
    { topic: "*", type: "EVENT" },
    { topic: "/v1.0/im/bot/messages/get", type: "CALLBACK" },
  ]);
  assert.equal(harness.socket.sockets[0]!.url, `${GATEWAY_BODY.endpoint}?ticket=ticket_1`);
  harness.connection.stop();
});

test("SYSTEM/ping 必须原样回包", async () => {
  const harness = createConnection();
  await flush();
  harness.socket.open();

  harness.socket.emit({
    data: '{"opaque":"xyz"}',
    headers: { messageId: "msg_ping", topic: "ping" },
    specVersion: "1.0",
    type: "SYSTEM",
  });

  assert.deepEqual(harness.socket.sent, [
    {
      code: 200,
      data: '{"opaque":"xyz"}',
      headers: { messageId: "msg_ping", topic: "ping" },
      message: "OK",
    },
  ]);
  harness.connection.stop();
});

test("CALLBACK：先回执再派发，回执用原 messageId", async () => {
  const harness = createConnection();
  await flush();
  harness.socket.open();

  harness.socket.emit({
    data: JSON.stringify(messageOf({ msgId: "msg_cb" })),
    headers: { messageId: "msg_cb", topic: "/v1.0/im/bot/messages/get" },
    specVersion: "1.0",
    type: "CALLBACK",
  });

  assert.equal(harness.received.length, 1);
  assert.equal(harness.received[0]?.msgId, "msg_cb");
  const ack = harness.socket.sent.find((frame) => frame.code === 200);
  assert.ok(ack, "不回执平台约 60s 后会重投");
  assert.deepEqual(ack.headers, {
    contentType: "application/json",
    messageId: "msg_cb",
  });
  assert.deepEqual(JSON.parse(String(ack.data)), { response: { status: "SUCCESS" } });
  harness.connection.stop();
});

test("EVENT 帧回 SUCCESS；SYSTEM/disconnect 回包后重连", async () => {
  const harness = createConnection();
  await flush();
  harness.socket.open();

  harness.socket.emit({
    data: "{}",
    headers: { messageId: "evt_1", topic: "some.event.topic" },
    specVersion: "1.0",
    type: "EVENT",
  });
  assert.deepEqual(JSON.parse(String(harness.socket.sent[0]!.data)), { status: "SUCCESS" });

  harness.socket.emit({
    data: "",
    headers: { topic: "disconnect" },
    specVersion: "1.0",
    type: "SYSTEM",
  });
  assert.equal(harness.socket.sent.length, 2, "disconnect 也要先回包");
  assert.ok(harness.timers.pending().length > 0, "回包后应排重连");
  harness.connection.stop();
});

test("断线重连：重新取 ticket（一次性），退避从 1s 起", async () => {
  const harness = createConnection();
  await flush();
  harness.socket.open();
  assert.equal(harness.request.calls.length, 1);

  harness.socket.closeFromServer({ code: 1006 });
  const delays = harness.timers.pending();
  assert.ok(
    delays.some((delay) => delay >= 1_000 && delay < 2_100),
    `第一次重连应是 1s 量级，实际：${delays.join(",")}`,
  );
  harness.timers.run(delays[0]!);
  await flush();
  assert.equal(harness.request.calls.length, 2, "重连必须重新取接入点（ticket 一次性）");
  harness.connection.stop();
});

test("stop 之后不再重连，并关闭当前 socket", async () => {
  const harness = createConnection();
  await flush();
  harness.socket.open();

  harness.connection.stop();

  assert.deepEqual(harness.timers.pending(), [], "stop 要清掉存活与重连定时器");
  assert.equal(harness.connection.currentStatus().connected, false);
});

test("回调负载解析：非 JSON / 缺 msgId 都不派发", () => {
  assert.equal(parseCallbackData("{不是 JSON"), null);
  assert.equal(parseCallbackData("{}"), null);
  assert.equal(parseCallbackData(JSON.stringify(messageOf({ msgId: "msg_x" })))?.msgId, "msg_x");
});
