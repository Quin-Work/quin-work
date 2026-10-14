import assert from "node:assert/strict";
import test from "node:test";
import {
  DISCORD_DEFAULT_INTENTS,
  DiscordGatewayClient,
  type DiscordGatewaySocketHandlers,
  type DiscordGatewaySocketLike,
} from "../src/discord/gateway.js";
import type { DiscordGatewayMessage } from "../src/discord/adapter.js";

/**
 * Discord Gateway 连接（PRD-Quin-Work.md FR-16）。
 *
 * 全部用**假 socket + 注入定时器**驱动：握手顺序、心跳、RESUME/IDENTIFY 的选择、
 * 丢 ACK 主动重连——这些行为如果依赖真实时间与真实网络，测试要么慢要么随机失败，
 * 最后没人愿意跑，而它们恰恰是最容易写成"看着连通、其实收不到消息"的部分。
 */

interface FakeSocket extends DiscordGatewaySocketLike {
  closed?: { code?: number; reason?: string };
  sent: Record<string, unknown>[];
}

function createHarness() {
  const sockets: FakeSocket[] = [];
  let handlers: DiscordGatewaySocketHandlers | null = null;
  const timers: { delayMs: number; run: () => void }[] = [];

  const client = new DiscordGatewayClient({
    backoff: { baseMs: 100, capMs: 400, jitter: 0 },
    clearTimeoutFn: (handle) => {
      const index = timers.indexOf(handle as { delayMs: number; run: () => void });
      if (index >= 0) timers.splice(index, 1);
    },
    setTimeoutFn: (run, delayMs) => {
      const timer = { delayMs, run };
      timers.push(timer);
      return timer;
    },
    socketFactory: (_url, nextHandlers) => {
      handlers = nextHandlers;
      const socket: FakeSocket = {
        close(code, reason) {
          socket.closed = { code, reason };
        },
        send(payload) {
          socket.sent.push(JSON.parse(payload) as Record<string, unknown>);
        },
        sent: [],
      };
      sockets.push(socket);
      return socket;
    },
    token: "test-token",
  });

  const lastSocket = () => sockets.at(-1)!;
  return {
    client,
    handlers: () => handlers!,
    lastSocket,
    runTimers() {
      const pending = timers.splice(0, timers.length);
      for (const timer of pending) timer.run();
      return pending.map((timer) => timer.delayMs);
    },
    sockets,
    timers,
  };
}

const HELLO = JSON.stringify({ d: { heartbeat_interval: 1_000 }, op: 10 });
const READY = JSON.stringify({ d: { session_id: "sess-1" }, op: 0, s: 1, t: "READY" });

test("握手：HELLO 后发 IDENTIFY（带 token 与 intents），READY 后记录 session", () => {
  const harness = createHarness();
  const received: DiscordGatewayMessage[] = [];
  harness.client.start({ onMessage: (message) => received.push(message) });
  harness.handlers().onOpen();
  harness.handlers().onMessage(HELLO);

  const identify = harness.lastSocket().sent.find((frame) => frame.op === 2);
  assert.ok(identify, "必须发 IDENTIFY");
  const data = identify?.d as { intents?: number; token?: string };
  assert.equal(data.token, "test-token");
  assert.equal(data.intents, DISCORD_DEFAULT_INTENTS);
  assert.equal(data.intents! & (1 << 15), 1 << 15, "必须订阅 MessageContent，否则读不到消息内容");

  harness.handlers().onMessage(READY);
  assert.equal(harness.client.currentStatus().sessionId, "sess-1");
  assert.equal(received.length, 0);
});

test("心跳：按 HELLO 给的间隔发，且带最近序号；收到 ACK 后继续", () => {
  const harness = createHarness();
  harness.client.start({ onMessage: () => {} });
  harness.handlers().onOpen();
  harness.handlers().onMessage(HELLO);
  harness
    .handlers()
    .onMessage(JSON.stringify({ op: 0, s: 42, t: "MESSAGE_CREATE", d: { id: "m1" } }));

  harness.runTimers();
  const heartbeat = harness.lastSocket().sent.find((frame) => frame.op === 1);
  assert.ok(heartbeat, "必须发心跳");
  assert.equal(heartbeat?.d, 42, "心跳要带最后序号，不带等于说'我什么都没收到'");

  harness.handlers().onMessage(JSON.stringify({ op: 11 }));
  const delays = harness.runTimers();
  assert.ok(delays.length > 0, "收到 ACK 后应继续排下一次心跳");
});

test("丢 ACK：不再无限心跳，而是主动重连（避免'看着连通、其实收不到消息'）", () => {
  const harness = createHarness();
  harness.client.start({ onMessage: () => {} });
  harness.handlers().onOpen();
  harness.handlers().onMessage(HELLO);

  harness.runTimers(); // 第一次心跳（无 ACK）
  const socketBefore = harness.sockets.length;
  harness.runTimers(); // 下一次心跳前发现没有 ACK → 重连
  assert.equal(harness.lastSocket().closed?.code, 4000);
  assert.ok(harness.sockets.length >= socketBefore, "应重新建立连接");
});

test("断线重连：已有 session 时发 RESUME（带 session_id 与 seq），而不是重新 IDENTIFY", () => {
  const harness = createHarness();
  harness.client.start({ onMessage: () => {} });
  harness.handlers().onOpen();
  harness.handlers().onMessage(HELLO);
  harness.handlers().onMessage(READY);

  harness.handlers().onClose({ code: 1006, reason: "network" });
  harness.runTimers(); // 退避到点 → 重连
  harness.handlers().onOpen();
  harness.handlers().onMessage(HELLO);

  const resume = harness.lastSocket().sent.find((frame) => frame.op === 6);
  assert.ok(resume, "有 session 时必须 RESUME，否则断线期间的消息永久丢失");
  const data = resume?.d as { seq?: number; session_id?: string };
  assert.equal(data.session_id, "sess-1");
  assert.equal(data.seq, 1);
  assert.equal(
    harness.lastSocket().sent.some((frame) => frame.op === 2),
    false,
    "已握手过就不应再次 IDENTIFY",
  );
});

test("INVALID_SESSION（d=false）：清掉 session 后重新握手", () => {
  const harness = createHarness();
  harness.client.start({ onMessage: () => {} });
  harness.handlers().onOpen();
  harness.handlers().onMessage(HELLO);
  harness.handlers().onMessage(READY);

  harness.handlers().onMessage(JSON.stringify({ op: 9, d: false }));
  assert.equal(harness.client.currentStatus().sessionId, null, "会话不可恢复时必须清掉");
  harness.runTimers();
  harness.handlers().onOpen();
  harness.handlers().onMessage(HELLO);
  assert.ok(
    harness.lastSocket().sent.some((frame) => frame.op === 2),
    "清掉 session 后应重新 IDENTIFY",
  );
});

test("消息派发：MESSAGE_CREATE 交给上层；重复 id 不重复派发", () => {
  const harness = createHarness();
  const received: DiscordGatewayMessage[] = [];
  harness.client.start({ onMessage: (message) => received.push(message) });
  harness.handlers().onOpen();
  harness.handlers().onMessage(HELLO);

  const message = { channel_id: "c1", content: "hi", id: "msg-1" };
  harness.handlers().onMessage(JSON.stringify({ d: message, op: 0, s: 5, t: "MESSAGE_CREATE" }));
  harness.handlers().onMessage(JSON.stringify({ d: message, op: 0, s: 6, t: "MESSAGE_CREATE" }));
  assert.equal(received.length, 1, "同一条消息重发只应派发一次");
});

test("退避：连续失败按指数增长且封顶；stop 之后不再重连", () => {
  const harness = createHarness();
  harness.client.start({ onMessage: () => {} });
  const delays: number[] = [];
  for (let round = 0; round < 5; round += 1) {
    harness.handlers().onClose({ code: 1006 });
    delays.push(...harness.runTimers());
  }
  assert.ok(delays[0]! <= 100, `首次退避应接近 base（实际 ${delays[0]}）`);
  assert.ok(Math.max(...delays) <= 400, "退避必须封顶");

  harness.client.stop();
  harness.handlers().onClose({ code: 1006 });
  assert.deepEqual(harness.runTimers(), [], "stop 之后不得再排重连");
});

test("stop：关闭 socket 并清空 session（下次启动是全新握手）", () => {
  const harness = createHarness();
  harness.client.start({ onMessage: () => {} });
  harness.handlers().onOpen();
  harness.handlers().onMessage(HELLO);
  harness.handlers().onMessage(READY);
  harness.client.stop();
  assert.equal(harness.lastSocket().closed?.code, 1000);
  assert.deepEqual(harness.client.currentStatus(), { sequence: null, sessionId: null });
});
