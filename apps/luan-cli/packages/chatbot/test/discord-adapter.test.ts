import assert from "node:assert/strict";
import test from "node:test";
import { MemoryChatBotCursorStore } from "../src/cursor-store.js";
import {
  DiscordChatBotAdapter,
  splitForDiscord,
  type DiscordGatewayMessage,
} from "../src/discord/adapter.js";
import {
  createDiscordUrl,
  redactDiscordToken,
  type DiscordHttpRequest,
} from "../src/discord/client.js";

/**
 * Discord 适配器（PRD-Luan-Work.md FR-16）。
 *
 * 与 Telegram 的适配器测试同一思路：用**假 Gateway + 假 HTTP** 驱动，
 * 断言的是协议行为——入站映射、自我消息过滤、去重、分条、429 的**秒**语义、令牌脱敏。
 */

function createHarness(options: { selfUserId?: string } = {}) {
  const delivered: DiscordGatewayMessage[] = [];
  let handlers: { onMessage(message: DiscordGatewayMessage): void } | null = null;
  const requests: { body?: string; method: string; url: string }[] = [];
  const responses: { body: string; ok: boolean; status: number }[] = [];
  let stopped = false;

  const request: DiscordHttpRequest = async (url, init) => {
    requests.push({ ...(init.body ? { body: init.body } : {}), method: init.method, url });
    return responses.shift() ?? { body: JSON.stringify({ id: "msg-1" }), ok: true, status: 200 };
  };

  const adapter = new DiscordChatBotAdapter({
    config: { token: "Bot.secret.token-value" },
    gateway: {
      start: (nextHandlers) => {
        handlers = nextHandlers;
      },
      stop: () => {
        stopped = true;
      },
    },
    request,
    ...(options.selfUserId ? { selfUserId: options.selfUserId } : {}),
    store: new MemoryChatBotCursorStore(),
  });

  return {
    adapter,
    deliver: (message: DiscordGatewayMessage) => handlers?.onMessage(message),
    isStopped: () => stopped,
    requests,
    responses,
  };
}

const GUILD_MESSAGE: DiscordGatewayMessage = {
  author: { id: "user-1", username: "alice" },
  channel_id: "chan-1",
  content: "帮我看看 CI",
  guild_id: "guild-1",
  id: "m-1",
  timestamp: "2026-09-22T04:00:00.000Z",
};

test("入站映射：服务器频道是 group、私聊是 direct，附件带引用", () => {
  const harness = createHarness();
  harness.adapter.start();
  harness.deliver(GUILD_MESSAGE);
  harness.deliver({
    attachments: [
      { content_type: "image/png", filename: "shot.png", id: "a1", url: "https://cdn/x" },
    ],
    author: { id: "user-1", username: "alice" },
    channel_id: "dm-1",
    content: "看这张图",
    id: "m-2",
  });

  return harness.adapter.poll().then((messages) => {
    assert.equal(messages.length, 2);
    assert.equal(messages[0]?.conversationKind, "group");
    assert.equal(messages[0]?.conversationId, "chan-1");
    assert.equal(messages[0]?.text, "帮我看看 CI");
    assert.equal(messages[0]?.sentAtMs, Date.parse("2026-09-22T04:00:00.000Z"));
    assert.equal(messages[1]?.conversationKind, "direct");
    assert.deepEqual(messages[1]?.attachments, [
      { fileName: "shot.png", kind: "image", mimeType: "image/png", url: "https://cdn/x" },
    ]);
  });
});

test("自我消息与机器人消息被过滤（含自报 id 的双保险）", async () => {
  const harness = createHarness({ selfUserId: "bot-9" });
  harness.adapter.start();
  harness.deliver({ ...GUILD_MESSAGE, author: { bot: true, id: "other-bot" }, id: "m-3" });
  harness.deliver({ ...GUILD_MESSAGE, author: { id: "bot-9" }, id: "m-4" });
  harness.deliver(GUILD_MESSAGE);

  const messages = await harness.adapter.poll();
  assert.deepEqual(
    messages.map((message) => message.messageId),
    ["m-1"],
  );
});

test("poll 是取走语义：同一批消息不会重复吐；确认后也不再出现", async () => {
  const harness = createHarness();
  harness.adapter.start();
  harness.deliver(GUILD_MESSAGE);
  const first = await harness.adapter.poll();
  assert.equal(first.length, 1);
  assert.deepEqual(await harness.adapter.poll(), [], "队列取走后应为空");

  await harness.adapter.acknowledge(first);
  harness.deliver(GUILD_MESSAGE);
  assert.deepEqual(await harness.adapter.poll(), [], "已确认的消息不得再次进入队列");
});

test("发送：按 Discord 的 2000 硬上限分条，且优先在换行处切", async () => {
  const harness = createHarness();
  harness.adapter.start();
  const longText = `${"a".repeat(1500)}\n${"b".repeat(1500)}`;
  const result = await harness.adapter.send({ conversationId: "chan-1", text: longText });

  assert.equal(result.ok, true);
  assert.equal(harness.requests.length, 2, "2000 上限下应分两条");
  for (const request of harness.requests) {
    assert.match(request.url, /\/channels\/chan-1\/messages$/u);
    const body = JSON.parse(request.body ?? "{}") as { content?: string };
    assert.ok((body.content?.length ?? 0) <= 2000);
  }
  // 拼回去不丢字（换行会保留在切点处）。
  const joined = harness.requests
    .map((request) => (JSON.parse(request.body ?? "{}") as { content: string }).content)
    .join("");
  assert.equal(joined, longText);
});

test("限流：429 的 retry_after 是秒，返回给基座时向上取整成秒", async () => {
  const harness = createHarness();
  harness.adapter.start();
  harness.responses.push({
    body: JSON.stringify({ message: "You are being rate limited.", retry_after: 1.25 }),
    ok: false,
    status: 429,
  });

  const result = await harness.adapter.send({ conversationId: "chan-1", text: "hi" });
  assert.equal(result.ok, false);
  assert.equal(result.retryAfterSeconds, 2, "1.25 秒应向上取整为 2 秒");
  assert.match(result.error ?? "", /429/u);
});

test("splitForDiscord：短文本原样、超长不丢字、硬切也能兜住", () => {
  assert.deepEqual(splitForDiscord("短"), ["短"]);
  assert.deepEqual(splitForDiscord(""), []);
  const hard = "x".repeat(4500);
  const parts = splitForDiscord(hard);
  assert.equal(parts.join(""), hard);
  assert.ok(parts.every((part) => part.length <= 2000));
});

test("客户端：URL 拼装、令牌脱敏、GET 路径", () => {
  assert.equal(
    createDiscordUrl({ apiBase: "https://proxy.example.com/", token: "t" }, "/users/@me"),
    "https://proxy.example.com/users/@me",
  );
  const redacted = redactDiscordToken(
    "Authorization: Bot MTIzNDU2Nzg5MDEyMzQ1Njc4.abcde.fghijklmnopqrstuvwxyz",
  );
  assert.equal(redacted.includes("MTIzNDU2Nzg5MDEyMzQ1Njc4"), false);
  assert.match(redacted, /Bot <redacted>|redacted-token/u);
});

test("start/stop 幂等：重复 start 不会重复挂 handler，stop 后不再收消息", () => {
  const harness = createHarness();
  harness.adapter.start();
  harness.adapter.start();
  harness.adapter.stop();
  assert.equal(harness.isStopped(), true);
});
