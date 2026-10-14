import assert from "node:assert/strict";
import test from "node:test";

import { MemoryChatBotCursorStore } from "../src/cursor-store.js";
import {
  FeishuChatBotAdapter,
  parseFeishuContent,
  stripMentionPlaceholders,
  type FeishuEventMessage,
  type FeishuEventSource,
} from "../src/feishu/adapter.js";
import type { FeishuClient, FeishuSendOutcome } from "../src/feishu/client.js";

/**
 * 飞书 / Lark 适配器（PRD-Luan-Work.md FR-16）。
 *
 * 与 Discord 同一套思路：注入假事件源与假客户端，钉住"入站怎么映射、去重在哪一层、
 * 出站怎么分条与退化"。平台特有的三处（content 是 JSON 字符串、@占位符、自我过滤）
 * 都在这里被写死成断言。
 */

type SendCall = { chatId: string; text: string };
type ReplyCall = { messageId: string; text: string };

function createClient(
  options: {
    reply?: (call: ReplyCall) => FeishuSendOutcome;
    send?: (call: SendCall) => FeishuSendOutcome;
  } = {},
) {
  const sends: SendCall[] = [];
  const replies: ReplyCall[] = [];
  const client: FeishuClient = {
    async getBotInfo() {
      return { envelope: { bot: { name: "Luan Work" }, code: 0 }, ok: true };
    },
    async replyText(call) {
      replies.push(call);
      return options.reply?.(call) ?? { messageId: "om_reply", ok: true };
    },
    async sendText(call) {
      sends.push(call);
      return options.send?.(call) ?? { messageId: "om_sent", ok: true };
    },
  };
  return { client, replies, sends };
}

function createSource() {
  let handlers: { onMessage(message: FeishuEventMessage): void } | null = null;
  let stops = 0;
  const source: FeishuEventSource = {
    start(next) {
      handlers = next;
    },
    stop() {
      stops += 1;
    },
  };
  return {
    emit(message: FeishuEventMessage) {
      assert.ok(handlers, "适配器还没 start");
      handlers.onMessage(message);
    },
    source,
    stops: () => stops,
  };
}

function event(overrides: {
  chatId?: string;
  chatType?: string;
  content?: string;
  messageId?: string;
  messageType?: string;
  openId?: string;
  senderType?: string;
}): FeishuEventMessage {
  return {
    message: {
      chat_id: overrides.chatId ?? "oc_luan",
      chat_type: overrides.chatType ?? "p2p",
      ...(overrides.content === undefined
        ? { content: JSON.stringify({ text: "帮我看看 CI" }) }
        : { content: overrides.content }),
      create_time: "1758000000000",
      message_id: overrides.messageId ?? "om_1",
      message_type: overrides.messageType ?? "text",
    },
    sender: {
      sender_id: { open_id: overrides.openId ?? "ou_user" },
      sender_type: overrides.senderType ?? "user",
    },
  };
}

function createAdapter(
  options: {
    client?: ReturnType<typeof createClient>["client"];
    maxQueueSize?: number;
    platform?: "feishu" | "lark";
    selfOpenId?: string;
    store?: MemoryChatBotCursorStore;
  } = {},
) {
  const harness = options.client ? { client: options.client } : createClient();
  const source = createSource();
  const adapter = new FeishuChatBotAdapter({
    client: harness.client,
    source: source.source,
    platform: options.platform ?? "feishu",
    ...(options.maxQueueSize === undefined ? {} : { maxQueueSize: options.maxQueueSize }),
    ...(options.selfOpenId ? { selfOpenId: options.selfOpenId } : {}),
    ...(options.store ? { store: options.store } : {}),
  });
  return { adapter, source };
}

test("入站映射：p2p 是私聊、群是群，时间是毫秒时间戳", async () => {
  const { adapter, source } = createAdapter();
  adapter.start();

  source.emit(event({ chatId: "oc_group", chatType: "group", messageId: "om_g" }));
  source.emit(event({ messageId: "om_d" }));

  const messages = await adapter.poll();
  assert.equal(messages.length, 2);
  assert.deepEqual(
    messages.map((message) => ({
      conversationId: message.conversationId,
      conversationKind: message.conversationKind,
      messageId: message.messageId,
      platform: message.platform,
      senderId: message.sender.id,
      sentAtMs: message.sentAtMs,
      text: message.text,
    })),
    [
      {
        conversationId: "oc_group",
        conversationKind: "group",
        messageId: "om_g",
        platform: "feishu",
        senderId: "ou_user",
        sentAtMs: 1_758_000_000_000,
        text: "帮我看看 CI",
      },
      {
        conversationId: "oc_luan",
        conversationKind: "direct",
        messageId: "om_d",
        platform: "feishu",
        senderId: "ou_user",
        sentAtMs: 1_758_000_000_000,
        text: "帮我看看 CI",
      },
    ],
  );
  assert.deepEqual(await adapter.poll(), [], "取过就不再重复吐");
});

test("Lark 与飞书共用实现，但 platform 必须是实例字段（它决定会话键与状态文件）", async () => {
  const { adapter, source } = createAdapter({ platform: "lark" });
  adapter.start();
  source.emit(event({}));

  const [message] = await adapter.poll();
  assert.equal(adapter.platform, "lark");
  assert.equal(message?.platform, "lark");
});

test("自我过滤：应用发的消息与自己发出的消息都不进队列", async () => {
  const { adapter, source } = createAdapter({ selfOpenId: "ou_self" });
  adapter.start();

  source.emit(event({ messageId: "om_bot", senderType: "app", openId: "ou_other" }));
  source.emit(event({ messageId: "om_self", openId: "ou_self" }));
  source.emit(event({ messageId: "om_ok", openId: "ou_other" }));

  const messages = await adapter.poll();
  assert.deepEqual(
    messages.map((message) => message.messageId),
    ["om_ok"],
  );
});

test("去重：平台重复投递同一条事件只交付一次，确认后也不再交付", async () => {
  const store = new MemoryChatBotCursorStore();
  const { adapter, source } = createAdapter({ store });
  adapter.start();

  source.emit(event({ messageId: "om_dup" }));
  source.emit(event({ messageId: "om_dup" }));
  const [first] = await adapter.poll();
  assert.equal(first?.messageId, "om_dup");
  await adapter.acknowledge([first!]);

  source.emit(event({ messageId: "om_dup" }));
  assert.deepEqual(await adapter.poll(), [], "已确认过的消息不该再进队列");
});

test("队列有上限：洪峰时丢最旧的，不丢最新（也不无界增长）", async () => {
  const { adapter, source } = createAdapter({ maxQueueSize: 2 });
  adapter.start();

  source.emit(event({ messageId: "om_1" }));
  source.emit(event({ messageId: "om_2" }));
  source.emit(event({ messageId: "om_3" }));

  const messages = await adapter.poll();
  assert.deepEqual(
    messages.map((message) => message.messageId),
    ["om_2", "om_3"],
  );
});

test("群聊 @占位符被去掉：否则 `/new` 这类命令永远解析不到", async () => {
  const { adapter, source } = createAdapter();
  adapter.start();

  source.emit(
    event({ content: JSON.stringify({ text: "@_user_1 /new 看下 CI" }), chatType: "group" }),
  );

  const [message] = await adapter.poll();
  assert.equal(message?.text, "/new 看下 CI");
  assert.equal(stripMentionPlaceholders("@_all 大家好"), "大家好");
  assert.equal(stripMentionPlaceholders("普通文本"), "普通文本");
});

test("附件只交付引用：图片与文件各是一种来源，不下载", () => {
  assert.deepEqual(parseFeishuContent("image", JSON.stringify({ image_key: "img_1" })), {
    attachments: [{ kind: "image", url: "feishu-image://img_1" }],
    text: "",
  });
  assert.deepEqual(
    parseFeishuContent("file", JSON.stringify({ file_key: "f_1", file_name: "报告.pdf" })),
    {
      attachments: [{ fileName: "报告.pdf", kind: "file", url: "feishu-file://f_1" }],
      text: "",
    },
  );
  // 解析不了的 content 不当正文：宁可少说一句，也不要拿半截 JSON 去喂模型。
  assert.deepEqual(parseFeishuContent("text", "{不是 JSON"), { attachments: [], text: "" });
});

test("发送：首条挂引用回复，回复失败退化为普通发送", async () => {
  const failingReply = createClient({
    reply: () => ({ error: "message not found", ok: false }),
  });
  const { adapter } = createAdapter({ client: failingReply.client });

  const result = await adapter.send({
    conversationId: "oc_luan",
    replyToMessageId: "om_src",
    text: "收到",
  });

  assert.equal(result.ok, true);
  assert.equal(failingReply.replies.length, 1, "先试过引用回复");
  assert.deepEqual(failingReply.sends, [{ chatId: "oc_luan", text: "收到" }], "失败后走普通发送");
});

test("发送：不带引用时直接发到会话，空文本不产生一次白跑的请求", async () => {
  const harness = createClient();
  const { adapter } = createAdapter({ client: harness.client });

  await adapter.send({ conversationId: "oc_luan", text: "直接发" });
  assert.deepEqual(harness.sends, [{ chatId: "oc_luan", text: "直接发" }]);

  const empty = await adapter.send({ conversationId: "oc_luan", text: "" });
  assert.equal(empty.ok, true);
  assert.equal(harness.sends.length, 1, "空文本不该发出去");
});

test("长回复分条：不丢字，且每条都不超上限", async () => {
  const harness = createClient();
  const { adapter } = createAdapter({ client: harness.client });
  const long = Array.from(
    { length: 400 },
    (_, index) => `第 ${index} 行的内容，用来把消息撑长。`,
  ).join("\n");

  const result = await adapter.send({ conversationId: "oc_luan", text: long });

  assert.equal(result.ok, true);
  assert.ok(harness.sends.length > 1, "长文本必须分条");
  for (const call of harness.sends) {
    assert.ok(call.text.length <= adapter.capabilities.maxMessageChars);
  }
  // 分条会吞掉切点处的空白（软上限的余量、换行），但不该丢任何**内容**字符。
  const strip = (text: string) => text.replace(/\s+/gu, "");
  assert.equal(
    harness.sends.map((call) => strip(call.text)).join(""),
    strip(long),
    "分条后内容必须完整",
  );
});

test("单条发送失败时把原因与退避原样上抛，不假装成功", async () => {
  const harness = createClient({
    send: () => ({ error: "飞书限流（HTTP 429）：too many request", ok: false }),
  });
  const { adapter } = createAdapter({ client: harness.client });

  const result = await adapter.send({ conversationId: "oc_luan", text: "hi" });

  assert.equal(result.ok, false);
  assert.match(result.error ?? "", /限流/u);
});

test("stop 只关一次事件源，未 start 时 stop 不误关", () => {
  const { adapter, source } = createAdapter();
  adapter.stop();
  assert.equal(source.stops(), 0);
  adapter.start();
  adapter.start();
  assert.equal(source.stops(), 0, "重复 start 不该重启事件源");
  adapter.stop();
  assert.equal(source.stops(), 1);
});
