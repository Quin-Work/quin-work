import assert from "node:assert/strict";
import test from "node:test";
import {
  buildConversationKey,
  buildSessionScope,
  chunkChatBotText,
  DEFAULT_MAX_MESSAGE_CHARS,
  isSenderAllowed,
  numberChatBotChunks,
  parseChatBotCommand,
  toOutboundMessages,
} from "../src/router.js";
import type { ChatBotInboundMessage } from "../src/types.js";

/**
 * 聊天机器人路由与文本整形（PRD-Quin-Work.md FR-16）。
 *
 * 全是纯函数，所以断言可以写得很死：**拼回去必须等于原文**（不丢字）、
 * **群聊默认不响应**（空白名单下谁进群都能指挥 bot 是事故而不是功能）。
 */

function messageOf(overrides: Partial<ChatBotInboundMessage> = {}): ChatBotInboundMessage {
  return {
    attachments: [],
    conversationId: "42",
    conversationKind: "direct",
    messageId: "1",
    platform: "telegram",
    sender: { id: "7" },
    text: "hello",
    ...overrides,
  };
}

test("会话键带平台与会话类型：私聊 42 与群 42 不能撞车", () => {
  const direct = buildConversationKey(messageOf({ conversationId: "42" }));
  const group = buildConversationKey(
    messageOf({ conversationId: "42", conversationKind: "group" }),
  );
  assert.equal(direct, "telegram:direct:42");
  assert.equal(group, "telegram:group:42");
  assert.notEqual(direct, group);
  assert.equal(buildSessionScope(messageOf({ conversationId: "42" })), direct);
});

test("命令解析：/new、/stop@bot、大小写、参数，以及「不是命令」的一律返回 null", () => {
  assert.deepEqual(parseChatBotCommand("/new"), { args: "", name: "new" });
  assert.deepEqual(parseChatBotCommand("/NEW"), { args: "", name: "new" });
  assert.deepEqual(parseChatBotCommand("/status@quin_bot"), { args: "", name: "status" });
  assert.deepEqual(parseChatBotCommand("/new 写一个 README"), {
    args: "写一个 README",
    name: "new",
  });
  for (const text of ["hello", "/", "/unknown", "  ", "@bot /new"]) {
    assert.equal(parseChatBotCommand(text), null, text);
  }
});

test("分条：短文本原样、长文本拼接后不丢字、优先在段落/换行/句末切", () => {
  assert.deepEqual(chunkChatBotText("短回复"), ["短回复"]);
  assert.deepEqual(chunkChatBotText(""), []);

  const paragraph = `${"a".repeat(1200)}\n\n${"b".repeat(1200)}\n\n${"c".repeat(400)}`;
  const chunks = chunkChatBotText(paragraph, 1500);
  assert.ok(chunks.length >= 3, `应切成多条，实际 ${chunks.length}`);
  for (const chunk of chunks) assert.ok(chunk.length <= 1500 - 0, "分片不得超限");
  assert.equal(chunks.join("\n\n").replace(/\n+/gu, ""), paragraph.replace(/\n+/gu, ""));

  const long = "x".repeat(DEFAULT_MAX_MESSAGE_CHARS * 2 + 7);
  const hardChunks = chunkChatBotText(long);
  assert.equal(hardChunks.join(""), long, "硬切也必须不丢字");
});

test("编号：只有多条时才加后缀，单条不加", () => {
  assert.deepEqual(numberChatBotChunks(["only"]), ["only"]);
  const numbered = numberChatBotChunks(["a", "b", "c"]);
  assert.equal(numbered.length, 3);
  assert.match(numbered[0]!, /\(1\/3\)$/u);
  assert.match(numbered[2]!, /\(3\/3\)$/u);
});

test("出站消息：只有第一条挂引用回复，且分片都不超平台上限", () => {
  const messages = toOutboundMessages("y".repeat(9000), {
    conversationId: "42",
    maxChars: 4096,
    replyToMessageId: "555",
  });
  assert.ok(messages.length >= 3);
  assert.equal(messages[0]?.replyToMessageId, "555");
  for (const [index, message] of messages.entries()) {
    if (index > 0) assert.equal(message.replyToMessageId, undefined);
    assert.ok(message.text.length <= 4096, "分片不得超过平台上限");
    assert.equal(message.conversationId, "42");
  }
});

test("权限：空白名单只允许私聊；群聊必须显式点名；bot 自己永远不允许", () => {
  assert.equal(isSenderAllowed(messageOf()), true);
  assert.equal(isSenderAllowed(messageOf({ conversationKind: "group" })), false);
  assert.equal(
    isSenderAllowed(messageOf({ conversationKind: "group" }), { allowedUserIds: ["7"] }),
    true,
  );
  assert.equal(
    isSenderAllowed(messageOf({ conversationKind: "group" }), { allowedUserIds: ["8"] }),
    false,
  );
  assert.equal(isSenderAllowed(messageOf({ sender: { id: "7", isBot: true } })), false);
  assert.equal(
    isSenderAllowed(messageOf({ sender: { id: "7", isBot: true } }), { allowedUserIds: ["7"] }),
    false,
    "白名单也不能把 bot 放进来（否则会自己触发自己）",
  );
});
