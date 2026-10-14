import assert from "node:assert/strict";
import test from "node:test";

import type { FeishuEventMessage } from "../src/feishu/adapter.js";
import { FeishuChatBotAdapter } from "../src/feishu/adapter.js";
import { FeishuLongConnection } from "../src/feishu/long-connection.js";
import {
  decodeFeishuFrame,
  encodeFeishuFrame,
  frameHeadersToMap,
  FEISHU_FRAME_METHOD,
  type FeishuFrame,
} from "../src/feishu/protobuf.js";
import type {
  FeishuSocketFactory,
  FeishuSocketHandlers,
  FeishuSocketLike,
} from "../src/feishu/socket.js";
import type { FeishuHttpRequest } from "../src/feishu/client.js";

/**
 * 飞书 / Lark 长连接（PRD-Quin-Work.md FR-16）。
 *
 * 协议里最容易错、错了又最难查的五件事，逐条钉住：
 * ① 连接地址来自 `/callback/ws/endpoint`（而不是写死）；② ping 是控制帧且带 `service_id`；
 * ③ pong 会带来新的心跳间隔；④ 事件帧要**回执**且分片要拼；⑤ 断线按平台给的节奏重连。
 */

const ENDPOINT_URL = "wss://example.feishu.test/connect?device_id=d1&service_id=77&app_id=cli_quin";
/** 真实响应把 URL/ClientConfig 放在 `data` 里（官方 SDK 也是这么取的）。 */
const ENDPOINT_BODY = {
  code: 0,
  data: {
    ClientConfig: { PingInterval: 100, ReconnectCount: 2, ReconnectInterval: 1, ReconnectNonce: 0 },
    URL: ENDPOINT_URL,
  },
  msg: "success",
};

function createRequest(responses: Array<{ body: unknown; status?: number }>) {
  const calls: Array<{ body?: string; method: string; url: string }> = [];
  let index = 0;
  const request: FeishuHttpRequest = async (url, init) => {
    calls.push({
      ...(init.body === undefined ? {} : { body: init.body }),
      method: init.method,
      url,
    });
    const response = responses[Math.min(index, responses.length - 1)];
    index += 1;
    const status = response?.status ?? 200;
    return { body: JSON.stringify(response?.body ?? ENDPOINT_BODY), ok: status < 400, status };
  };
  return { calls, request };
}

/** 假 socket：记录发出去的帧，允许测试主动触发 open/close/message。 */
function createSocketHarness() {
  const sent: FeishuFrame[] = [];
  const sockets: Array<{ closed?: { code?: number; reason?: string }; url: string }> = [];
  let handlers: FeishuSocketHandlers | null = null;
  let currentUrl = "";
  const factory: FeishuSocketFactory = (url, next) => {
    handlers = next;
    currentUrl = url;
    sockets.push({ url });
    const socket: FeishuSocketLike = {
      close(code, reason) {
        sockets.at(-1)!.closed = { code, reason };
        next.onClose({ code, reason });
      },
      send(payload) {
        sent.push(decodeFeishuFrame(payload));
      },
    };
    return socket;
  };
  return {
    closeFromServer(event?: { code?: number; reason?: string }) {
      assert.ok(handlers, "还没连上");
      handlers.onClose(event);
    },
    emit(frame: FeishuFrame) {
      assert.ok(handlers, "还没连上");
      handlers.onMessage(encodeFeishuFrame(frame));
    },
    factory,
    open() {
      assert.ok(handlers, "还没连上");
      handlers.onOpen();
    },
    sent,
    sockets,
    url: () => currentUrl,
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
    size: () => timers.length,
  };
}

function createConnection(options: { now?: () => number } = {}) {
  const request = createRequest([{ body: ENDPOINT_BODY }]);
  const socket = createSocketHarness();
  const timers = createTimers();
  const warnings: string[] = [];
  const connection = new FeishuLongConnection({
    clearTimeoutFn: timers.clear,
    config: { appId: "cli_quin", appSecret: "secret" },
    logger: { warn: (message) => warnings.push(message) },
    ...(options.now ? { now: options.now } : {}),
    request: request.request,
    setTimeoutFn: timers.set,
    socketFactory: socket.factory,
  });
  return { connection, request, socket, timers, warnings };
}

function eventFrame(overrides: {
  messageId?: string;
  payload: unknown;
  seq?: number;
  sum?: number;
}): FeishuFrame {
  const headers: Array<{ key: string; value: string }> = [
    { key: "type", value: "event" },
    { key: "message_id", value: overrides.messageId ?? "om_1" },
    { key: "trace_id", value: "tr_1" },
  ];
  if (overrides.sum !== undefined) headers.push({ key: "sum", value: String(overrides.sum) });
  if (overrides.seq !== undefined) headers.push({ key: "seq", value: String(overrides.seq) });
  return {
    LogID: 0,
    SeqID: 1,
    headers,
    method: FEISHU_FRAME_METHOD.data,
    payload: new TextEncoder().encode(JSON.stringify(overrides.payload)),
    service: 77,
  };
}

async function flush(): Promise<void> {
  // 让 connectLoop 里的 await 走完（两次微任务足以覆盖 callFeishu → JSON.parse → openSocket）
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

function messageEnvelope(text: string): unknown {
  return {
    header: { event_type: "im.message.receive_v1" },
    event: {
      message: {
        chat_id: "oc_1",
        chat_type: "p2p",
        content: JSON.stringify({ text }),
        create_time: "1758000000000",
        message_id: "om_1",
        message_type: "text",
      },
      sender: { sender_id: { open_id: "ou_user" }, sender_type: "user" },
    },
  };
}

test("连接地址来自 /callback/ws/endpoint，ping 用返回的 service_id 发控制帧", async () => {
  const harness = createConnection();
  harness.connection.start({ onMessage: () => {} });
  await flush();

  assert.equal(harness.request.calls.length, 1);
  assert.match(harness.request.calls[0]!.url, /\/callback\/ws\/endpoint$/u);
  assert.deepEqual(JSON.parse(harness.request.calls[0]!.body ?? "{}"), {
    AppID: "cli_quin",
    AppSecret: "secret",
  });
  assert.equal(harness.socket.url(), ENDPOINT_URL, "连的必须是平台给的地址");

  harness.socket.open();
  assert.equal(harness.socket.sent.length, 1);
  const ping = harness.socket.sent[0]!;
  assert.equal(ping.method, FEISHU_FRAME_METHOD.control);
  assert.equal(ping.service, 77, "service_id 来自 URL 查询串");
  assert.deepEqual(frameHeadersToMap(ping.headers), { type: "ping" });
  harness.connection.stop();
});

test("心跳按平台给的间隔重复（100s），pong 里的新间隔从下一次心跳起生效", async () => {
  const harness = createConnection();
  harness.connection.start({ onMessage: () => {} });
  await flush();
  harness.socket.open();
  assert.equal(harness.connection.currentStatus().pingIntervalMs, 100_000);
  assert.ok(harness.timers.pending().includes(100_000), "第一次心跳后按 ClientConfig 排下一次");

  harness.socket.emit({
    LogID: 0,
    SeqID: 0,
    headers: [{ key: "type", value: "pong" }],
    method: FEISHU_FRAME_METHOD.control,
    payload: new TextEncoder().encode(JSON.stringify({ PingInterval: 30, ReconnectCount: -1 })),
    service: 77,
  });
  assert.equal(harness.connection.currentStatus().pingIntervalMs, 30_000, "平台的 pong 是权威");

  // 已排的那次心跳不变（与官方 SDK 一致：新间隔从下一轮开始），之后按 30s 走。
  harness.timers.run(100_000);
  assert.equal(
    harness.socket.sent.filter((frame) => frameHeadersToMap(frame.headers).type === "ping").length,
    2,
  );
  assert.ok(harness.timers.pending().includes(30_000), "新间隔已生效");
  harness.connection.stop();
});

test("事件帧：派发给上层、原样回执（同一 SeqID，payload 换成 {code:200}）", async () => {
  const received: FeishuEventMessage[] = [];
  const harness = createConnection();
  harness.connection.start({ onMessage: (message) => received.push(message) });
  await flush();
  harness.socket.open();
  harness.socket.sent.length = 0;

  harness.socket.emit(eventFrame({ payload: messageEnvelope("帮我看下 CI") }));

  assert.equal(received.length, 1);
  assert.equal(received[0]?.message.message_id, "om_1");
  assert.equal(received[0]?.sender?.sender_id?.open_id, "ou_user");

  const ack = harness.socket.sent.find(
    (frame) => frameHeadersToMap(frame.headers).type === "event",
  );
  assert.ok(ack, "数据帧必须回执，否则平台会重发");
  assert.equal(ack.SeqID, 1);
  assert.equal(ack.service, 77);
  assert.equal(new TextDecoder().decode(ack.payload), JSON.stringify({ code: 200 }));
  harness.connection.stop();
});

test("分片事件：齐了才派发，且拼出来的 JSON 与一次性下发一致", async () => {
  const received: FeishuEventMessage[] = [];
  const harness = createConnection();
  harness.connection.start({ onMessage: (message) => received.push(message) });
  await flush();
  harness.socket.open();

  const full = JSON.stringify(messageEnvelope("分片消息"));
  const first = eventFrame({ payload: null, seq: 0, sum: 2 });
  first.payload = new TextEncoder().encode(full.slice(0, 40));
  const second = eventFrame({ payload: null, seq: 1, sum: 2 });
  second.payload = new TextEncoder().encode(full.slice(40));

  harness.socket.emit(first);
  assert.equal(received.length, 0, "只有第一片时不该派发");
  harness.socket.emit(second);
  assert.equal(received.length, 1);
  assert.equal(received[0]?.message.message_id, "om_1");
  harness.connection.stop();
});

test("非消息事件不回执之外的多余动作：既不派发也不炸", async () => {
  const received: FeishuEventMessage[] = [];
  const harness = createConnection();
  harness.connection.start({ onMessage: (message) => received.push(message) });
  await flush();
  harness.socket.open();

  harness.socket.emit(
    eventFrame({ payload: { header: { event_type: "im.chat.updated_v1" }, event: {} } }),
  );
  assert.equal(received.length, 0);
  assert.equal(harness.warnings.length, 0);
  harness.connection.stop();
});

test("断线重连：按平台给的间隔重试，成功后计数归零，连续失败到上限就停", async () => {
  const harness = createConnection();
  harness.connection.start({ onMessage: () => {} });
  await flush();
  harness.socket.open();
  assert.equal(harness.request.calls.length, 1);

  // 服务端断开（不是我们主动关的）→ 按平台的 ReconnectInterval(1s) 排重连
  harness.socket.closeFromServer({ code: 1006 });
  assert.ok(
    harness.timers.pending().includes(1_000),
    `应按平台的 ReconnectInterval(1s) 排重连，实际待办：${harness.timers.pending().join(",")}`,
  );

  harness.timers.run(1_000);
  await flush();
  assert.equal(harness.request.calls.length, 2, "重连要重新取一次连接配置");
  harness.socket.open();
  assert.equal(harness.connection.currentStatus().reconnectAttempts, 0, "连上即重置连续失败计数");

  // 之后每次都"连上但立刻又断"：连续 3 次失败 > ReconnectCount(2)
  for (let attempt = 0; attempt < 3; attempt += 1) {
    harness.socket.closeFromServer({ code: 1006 });
    if (harness.timers.pending().includes(1_000)) {
      harness.timers.run(1_000);
      await flush();
    }
  }
  assert.equal(harness.timers.pending().includes(1_000), false, "次数用尽后不该再排重连");
  assert.match(harness.warnings.join("\n"), /重连次数已用尽/u);
  harness.connection.stop();
});

test("stop 之后不再心跳、不再重连，并关闭当前 socket", async () => {
  const harness = createConnection();
  harness.connection.start({ onMessage: () => {} });
  await flush();
  harness.socket.open();

  harness.connection.stop();

  assert.deepEqual(harness.timers.pending(), [], "stop 要清掉心跳与重连定时器");
  assert.equal(harness.socket.sockets.at(-1)?.closed?.reason, "client stop");
  assert.equal(harness.connection.currentStatus().connected, false);
});

test("心跳之后迟迟没有入站帧：主动断开并重连（不装作连接还活着）", async () => {
  const harness = createConnection();
  harness.connection.start({ onMessage: () => {} });
  await flush();
  harness.socket.open();

  harness.timers.run(60_000); // 存活看门狗
  assert.ok(harness.timers.pending().includes(1_000), "看门狗触发后应排重连");
  assert.match(harness.warnings.join("\n"), /未收到任何回帧/u);
  harness.connection.stop();
});

test("任何入站帧都会重置存活看门狗", async () => {
  const harness = createConnection();
  harness.connection.start({ onMessage: () => {} });
  await flush();
  harness.socket.open();

  harness.socket.emit({
    LogID: 0,
    SeqID: 0,
    headers: [{ key: "type", value: "pong" }],
    method: FEISHU_FRAME_METHOD.control,
    service: 77,
  });

  assert.equal(harness.timers.pending().includes(60_000), false, "收到 pong 后旧的看门狗该被清掉");
  harness.connection.stop();
});

test("长连接与适配器接上：一帧事件走完「连接 → 适配器 → poll」", async () => {
  // 这是两半真正拼起来的那一步：连接负责"把事件交出来"，适配器负责"映射成上层认的消息"。
  const harness = createConnection();
  const adapter = new FeishuChatBotAdapter({
    client: {
      getBotInfo: async () => ({ ok: true }),
      replyText: async () => ({ messageId: "om_reply", ok: true }),
      sendText: async () => ({ messageId: "om_sent", ok: true }),
    },
    platform: "feishu",
    source: harness.connection,
  });
  adapter.start();
  await flush();
  harness.socket.open();

  harness.socket.emit(eventFrame({ payload: messageEnvelope("跑一下测试") }));
  await flush();

  const messages = await adapter.poll();
  assert.equal(messages.length, 1);
  assert.equal(messages[0]?.text, "跑一下测试");
  assert.equal(messages[0]?.conversationId, "oc_1");
  assert.equal(messages[0]?.conversationKind, "direct");
  assert.equal(messages[0]?.platform, "feishu");
  adapter.stop();
});
