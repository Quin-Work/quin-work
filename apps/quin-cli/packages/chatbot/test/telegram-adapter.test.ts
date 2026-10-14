import assert from "node:assert/strict";
import test from "node:test";
import { TelegramChatBotAdapter, TelegramPollError } from "../src/telegram/adapter.js";
import { redactTelegramToken, type TelegramHttpPost } from "../src/telegram/client.js";
import { MemoryChatBotCursorStore } from "../src/cursor-store.js";

/**
 * Telegram 适配器（PRD-Quin-Work.md FR-16）——全程用**假 transport**驱动，
 * 所以这些断言是"协议行为"的可执行规格：游标只前移、自己发的消息不回灌、
 * 失败带出可退避的原因、发送命中平台上限时分条。
 */

interface RecordedCall {
  body: Record<string, unknown>;
  method: string;
}

function createTransport(responses: Array<{ body: unknown; status?: number }>): {
  calls: RecordedCall[];
  post: TelegramHttpPost;
} {
  const calls: RecordedCall[] = [];
  let index = 0;
  const post: TelegramHttpPost = async (url, body) => {
    const method = url.split("/").at(-1) ?? "unknown";
    calls.push({ body: JSON.parse(body) as Record<string, unknown>, method });
    const response = responses[Math.min(index, responses.length - 1)];
    index += 1;
    return {
      body: JSON.stringify(response?.body ?? { ok: true, result: [] }),
      ok: true,
      status: response?.status ?? 200,
    };
  };
  return { calls, post };
}

function updateOf(id: number, overrides: Record<string, unknown> = {}) {
  return {
    update_id: id,
    message: {
      chat: { id: 42, type: "private" },
      date: 1_700_000_000,
      from: { first_name: "Alice", id: 7 },
      message_id: id * 10,
      text: `msg-${id}`,
      ...overrides,
    },
  };
}

test("poll：把平台消息翻成通用消息，并把 offset 前移到 max(update_id)+1", async () => {
  const store = new MemoryChatBotCursorStore();
  const transport = createTransport([
    { body: { ok: true, result: [updateOf(100), updateOf(101)] } },
  ]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
    store,
  });

  const messages = await adapter.poll();
  assert.equal(messages.length, 2);
  assert.equal(messages[0]?.platform, "telegram");
  assert.equal(messages[0]?.conversationId, "42");
  assert.equal(messages[0]?.conversationKind, "direct");
  assert.equal(messages[0]?.text, "msg-100");
  assert.equal(messages[0]?.sentAtMs, 1_700_000_000_000);
  assert.equal(store.readCursor("telegram"), "102");
});

test("poll：offset 只前移，平台的乱序不会把游标拉回去", async () => {
  const store = new MemoryChatBotCursorStore();
  store.writeCursor("telegram", "200");
  const transport = createTransport([
    { body: { ok: true, result: [updateOf(150), updateOf(151)] } },
  ]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
    store,
  });

  await adapter.poll();
  assert.equal(store.readCursor("telegram"), "200", "游标不得回退");
  assert.equal(transport.calls[0]?.body.offset, 200);
});

test("poll：bot 自己发的消息被忽略；已确认过的消息不会重复吐", async () => {
  const store = new MemoryChatBotCursorStore();
  store.markSeen("telegram", "1020");
  const transport = createTransport([
    {
      body: {
        ok: true,
        result: [
          updateOf(100),
          updateOf(101, { from: { id: 7, is_bot: true } }),
          updateOf(102, { from: { first_name: "B", id: 9 }, text: "dup" }),
        ],
      },
    },
  ]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
    store,
  });

  const messages = await adapter.poll();
  assert.deepEqual(
    messages.map((message) => message.text),
    ["msg-100"],
  );
  assert.equal(messages[0]?.messageId, "1000");
});

test("poll：群与频道被正确归类，附件带引用", async () => {
  const transport = createTransport([
    {
      body: {
        ok: true,
        result: [
          updateOf(1, {
            chat: { id: -100, type: "supergroup" },
            document: { file_id: "f1", file_name: "a.pdf" },
          }),
          updateOf(2, { chat: { id: -200, type: "channel" } }),
        ],
      },
    },
  ]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
  });

  const messages = await adapter.poll();
  assert.equal(messages[0]?.conversationKind, "group");
  assert.equal(messages[0]?.conversationId, "-100");
  assert.deepEqual(messages[0]?.attachments, [
    { fileName: "a.pdf", kind: "file", url: "telegram-file://f1" },
  ]);
  assert.equal(messages[1]?.conversationKind, "channel");
});

test("poll：平台报错时抛可退避的错误，而不是静默空数组", async () => {
  const transport = createTransport([
    { body: { error_code: 429, ok: false, parameters: { retry_after: 3 } }, status: 429 },
  ]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
  });

  await assert.rejects(
    () => adapter.poll(),
    (error: unknown) => {
      assert.ok(error instanceof TelegramPollError);
      assert.equal(error.retryAfterSeconds, 3);
      return true;
    },
  );
});

test("send：超过平台上限时分条，并只在第一条上挂引用回复", async () => {
  const transport = createTransport([{ body: { ok: true, result: { message_id: 900 } } }]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
  });

  const result = await adapter.send({
    conversationId: "42",
    replyToMessageId: "777",
    text: "z".repeat(9000),
  });

  assert.equal(result.ok, true);
  assert.equal(result.messageId, "900");
  assert.equal(transport.calls.length >= 3, true, "长文本应分成多条发送");
  for (const [index, call] of transport.calls.entries()) {
    assert.equal(call.method, "sendMessage");
    assert.equal(String(call.body.chat_id), "42");
    assert.ok(String(call.body.text).length <= 4096);
    if (index === 0) {
      assert.deepEqual(call.body.reply_parameters, { message_id: 777 });
    } else {
      assert.equal(call.body.reply_parameters, undefined);
    }
  }
});

test("send：失败时把原因与退避秒数带回上层（不吞、不假装成功）", async () => {
  const transport = createTransport([
    {
      body: {
        description: "Too Many Requests: retry later",
        ok: false,
        parameters: { retry_after: 12 },
      },
      status: 429,
    },
  ]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
  });

  const result = await adapter.send({ conversationId: "42", text: "hi" });
  assert.equal(result.ok, false);
  assert.equal(result.retryAfterSeconds, 12);
  assert.match(result.error ?? "", /Too Many Requests/u);
});

test("token 不落进错误文本：错误里带 URL 时也要抹掉", () => {
  const raw = "request to https://api.telegram.org/bot123456:AAH-secret/sendMessage failed";
  const redacted = redactTelegramToken(raw);
  assert.equal(redacted.includes("AAH-secret"), false);
  assert.match(redacted, /bot<redacted>/u);
});

test("acknowledge：标记已见后同一条不再吐出来", async () => {
  const store = new MemoryChatBotCursorStore();
  const transport = createTransport([
    { body: { ok: true, result: [updateOf(300)] } },
    { body: { ok: true, result: [updateOf(300)] } },
  ]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
    store,
  });

  const first = await adapter.poll();
  await adapter.acknowledge(first);
  const second = await adapter.poll();
  assert.equal(second.length, 0, "同一条消息不得处理两次");
});

test("sendAttachments（FR-16.6）：kind 映射到对应方法，url 直传给平台", async () => {
  const transport = createTransport([]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
  });

  const result = await adapter.sendAttachments({
    attachments: [
      { caption: "结果图", kind: "image", url: "https://example.com/a.png" },
      { fileName: "report.pdf", kind: "file", url: "https://example.com/r.pdf" },
    ],
    conversationId: "42",
  });

  assert.equal(result.ok, true);
  assert.deepEqual(
    transport.calls.map((call) => call.method),
    ["sendPhoto", "sendDocument"],
  );
  assert.equal(transport.calls[0]?.body.photo, "https://example.com/a.png");
  assert.equal(transport.calls[0]?.body.caption, "结果图");
  assert.equal(transport.calls[1]?.body.document, "https://example.com/r.pdf");
});

test("sendAttachments：一个附件失败立即如实回报，不再继续发剩余的", async () => {
  const transport = createTransport([
    { body: { description: "wrong url", ok: false }, status: 400 },
  ]);
  const adapter = new TelegramChatBotAdapter({
    config: { token: "123:abc" },
    post: transport.post,
  });

  const result = await adapter.sendAttachments({
    attachments: [
      { kind: "video", url: "https://example.com/v.mp4" },
      { kind: "image", url: "https://example.com/b.png" },
    ],
    conversationId: "42",
  });

  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /wrong url/u);
  assert.equal(transport.calls.length, 1, "失败后剩余附件不再发送");
});
