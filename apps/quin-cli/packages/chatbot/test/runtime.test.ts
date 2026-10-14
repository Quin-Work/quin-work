import assert from "node:assert/strict";
import test from "node:test";
import { ChatBotRuntime, HELP_TEXT, type ChatBotSessionBridge } from "../src/runtime.js";
import type {
  ChatBotAdapter,
  ChatBotInboundMessage,
  ChatBotOutboundMessage,
  ChatBotSendResult,
} from "../src/types.js";

/**
 * Bot 运行时循环（PRD-Quin-Work.md FR-16）。
 *
 * 用假适配器 + 假会话桥把**行为**钉住：权限、命令语义、失败可见、退避策略、逐条确认。
 * 这些是产品行为而不是实现细节——换平台、换会话运行时都不该让它们变。
 */

interface Harness {
  adapter: ChatBotAdapter;
  sent: ChatBotOutboundMessage[];
  acknowledged: string[][];
  bridge: ChatBotSessionBridge;
  bridgeCalls: string[];
  sleeps: number[];
  runtime: ChatBotRuntime;
}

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

function createHarness(options: {
  bridge?: Partial<ChatBotSessionBridge>;
  pollError?: (attempt: number) => unknown;
  messages?: ChatBotInboundMessage[][];
  allowedUserIds?: readonly string[];
}): Harness {
  const sent: ChatBotOutboundMessage[] = [];
  const acknowledged: string[][] = [];
  const bridgeCalls: string[] = [];
  const sleeps: number[] = [];
  let attempt = 0;

  const adapter: ChatBotAdapter = {
    capabilities: { maxMessageChars: 4096, supportsAttachments: true, supportsEditMessage: false },
    platform: "telegram",
    acknowledge: async (messages) => {
      acknowledged.push(messages.map((message) => message.messageId));
    },
    poll: async () => {
      const error = options.pollError?.(attempt);
      attempt += 1;
      if (error) throw error;
      return options.messages?.[Math.min(attempt - 1, (options.messages?.length ?? 1) - 1)] ?? [];
    },
    send: async (message): Promise<ChatBotSendResult> => {
      sent.push(message);
      return { messageId: `out-${sent.length}`, ok: true };
    },
  };

  const bridge: ChatBotSessionBridge = {
    ask: async (scope, text) => {
      bridgeCalls.push(`ask:${scope}:${text}`);
      return { text: `re:${text}`, sessionId: "sess_1" };
    },
    describe: async (scope) => {
      bridgeCalls.push(`describe:${scope}`);
      return { hasSession: true, running: false, sessionId: "sess_1" };
    },
    startNewSession: async (scope, initialPrompt) => {
      bridgeCalls.push(`new:${scope}:${initialPrompt ?? ""}`);
      return { hasSession: true, running: false, sessionId: "sess_2" };
    },
    stopCurrent: async (scope) => {
      bridgeCalls.push(`stop:${scope}`);
      return true;
    },
    ...options.bridge,
  };

  const runtime = new ChatBotRuntime({
    adapter,
    allowedUserIds: options.allowedUserIds,
    bridge,
    sleep: async (ms) => {
      sleeps.push(ms);
    },
  });

  return { acknowledged, adapter, bridge, bridgeCalls, runtime, sent, sleeps };
}

test("普通消息：交给会话桥并把回复发回同一会话，且带引用回复", async () => {
  const harness = createHarness({});
  await harness.runtime.handleMessage(messageOf({ text: "帮我看看 CI" }));

  assert.deepEqual(harness.bridgeCalls, ["ask:telegram:direct:42:帮我看看 CI"]);
  assert.equal(harness.sent.length, 1);
  assert.equal(harness.sent[0]?.text, "re:帮我看看 CI");
  assert.equal(harness.sent[0]?.conversationId, "42");
  assert.equal(harness.sent[0]?.replyToMessageId, "1");
});

test("/help 不发提问；回复里包含命令清单", async () => {
  const harness = createHarness({});
  await harness.runtime.handleMessage(messageOf({ text: "/help" }));
  assert.deepEqual(harness.bridgeCalls, []);
  assert.equal(harness.sent[0]?.text, HELP_TEXT);
});

test("/status 与 /new 走各自的桥方法，/new 带上初始需求", async () => {
  const harness = createHarness({});
  await harness.runtime.handleMessage(messageOf({ text: "/status" }));
  await harness.runtime.handleMessage(messageOf({ text: "/new 修一下登录" }));

  assert.deepEqual(harness.bridgeCalls, [
    "describe:telegram:direct:42",
    "new:telegram:direct:42:修一下登录",
  ]);
  assert.match(harness.sent[0]?.text ?? "", /会话：已建立/u);
  assert.match(harness.sent[0]?.text ?? "", /sess_1/u);
  assert.match(harness.sent[1]?.text ?? "", /sess_2/u);
});

test("/stop 区分「真的停了」与「本来就没在跑」", async () => {
  const stopped = createHarness({});
  await stopped.runtime.handleMessage(messageOf({ text: "/stop" }));
  assert.match(stopped.sent[0]?.text ?? "", /已请求停止/u);

  const idle = createHarness({ bridge: { stopCurrent: async () => false } });
  await idle.runtime.handleMessage(messageOf({ text: "/stop" }));
  assert.match(idle.sent[0]?.text ?? "", /没有正在运行/u);
});

test("未授权发送者：一个桥方法都不调用，只回一次拒绝说明", async () => {
  const harness = createHarness({ allowedUserIds: ["999"] });
  await harness.runtime.handleMessage(messageOf({ text: "帮我删点东西" }));
  assert.deepEqual(harness.bridgeCalls, []);
  assert.equal(harness.sent.length, 1);
  assert.match(harness.sent[0]?.text ?? "", /没有指挥我的权限/u);
});

test("群聊默认拒绝：空白名单下群消息不触发任何工作", async () => {
  const harness = createHarness({});
  await harness.runtime.handleMessage(messageOf({ conversationKind: "group", text: "帮个忙" }));
  assert.deepEqual(harness.bridgeCalls, []);
  assert.match(harness.sent[0]?.text ?? "", /没有指挥我的权限/u);
});

test("会话失败：把原因回给用户，不静默、不假装成功", async () => {
  const harness = createHarness({
    bridge: {
      ask: async () => {
        throw new Error("provider 未配置");
      },
    },
  });
  await harness.runtime.handleMessage(messageOf({ text: "在吗" }));
  assert.match(harness.sent[0]?.text ?? "", /处理失败：provider 未配置/u);
});

test("空文本（只有附件）：如实说不能处理，不编内容", async () => {
  const harness = createHarness({});
  await harness.runtime.handleMessage(messageOf({ text: "   " }));
  assert.deepEqual(harness.bridgeCalls, []);
  assert.match(harness.sent[0]?.text ?? "", /只能处理文字/u);
});

test("runOnce 逐条确认：每条处理后立即落盘已见", async () => {
  const harness = createHarness({
    messages: [[messageOf({ messageId: "10" }), messageOf({ messageId: "11" })]],
  });
  const handled = await harness.runtime.runOnce();
  assert.equal(handled, 2);
  assert.deepEqual(harness.acknowledged, [["10"], ["11"]]);
});

test("长回复按平台上限分条：不超限、只有第一条带引用", async () => {
  const harness = createHarness({
    bridge: { ask: async () => ({ text: "字".repeat(9000) }) },
  });
  await harness.runtime.handleMessage(messageOf({ text: "写长文" }));
  assert.ok(harness.sent.length >= 3);
  for (const [index, message] of harness.sent.entries()) {
    assert.ok(message.text.length <= 4096);
    if (index > 0) assert.equal(message.replyToMessageId, undefined);
  }
});

test("拉取失败：优先尊重平台的 retry_after，其次指数退避并封顶", async () => {
  const controller = new AbortController();
  // 失败到一定次数就中止：这个用例要验的是退避序列，不是"能不能无限重试"。
  const backoff = createHarness({
    pollError: (attempt) => {
      if (attempt >= 6) controller.abort();
      return attempt === 0
        ? Object.assign(new Error("boom"), { retryAfterSeconds: 2 })
        : new Error("boom");
    },
  });

  await backoff.runtime.run(controller.signal);

  assert.equal(backoff.sleeps[0], 2000, "第一次按 retry_after=2s");
  assert.ok(backoff.sleeps[1]! >= 1000, "其后走指数退避");
  assert.ok(Math.max(...backoff.sleeps) <= 60_000, "退避必须封顶");
});

test("中止信号：run 立即返回，不抛错", async () => {
  const harness = createHarness({ messages: [[]] });
  const controller = new AbortController();
  controller.abort();
  await harness.runtime.run(controller.signal);
  assert.equal(harness.sent.length, 0);
});

test("空轮必须给事件循环让步：推送型适配器的 poll 会立刻返回，不睡就会饿死定时器", async () => {
  // 这条钉的是一个真实故障：`idleDelayMs` 默认 0，对 Telegram（长轮询自己阻塞）无害，
  // 但 Discord / 飞书的 `poll()` 立刻返回 → `run()` 变成微任务热循环 →
  // 长连接的心跳/重连/存活看门狗全部不触发（表现为"bot 在跑，但消息永远不来"）。
  const controller = new AbortController();
  let rounds = 0;
  const harness = createHarness({
    messages: [[]],
    pollError: () => {
      rounds += 1;
      if (rounds >= 4) controller.abort();
      return undefined;
    },
  });

  await harness.runtime.run(controller.signal);

  assert.ok(harness.sleeps.length >= 3, "空转也要 sleep，不能忙等");
  assert.ok(
    harness.sleeps.every((ms) => ms >= 50),
    `空转的停顿不得低于 50ms，实际：${harness.sleeps.join(",")}`,
  );
});

test("附件回答（FR-16.6）：适配器有 sendAttachments 时走原生发送", async () => {
  const attachmentSent: { attachments: unknown; conversationId: string }[] = [];
  const harness = createHarness({
    bridge: {
      ask: async () => ({
        attachments: [{ kind: "image", url: "https://example.com/a.png" }],
        text: "生成好了",
      }),
    },
  });
  harness.adapter.sendAttachments = async (input) => {
    attachmentSent.push({ attachments: input.attachments, conversationId: input.conversationId });
    return { ok: true };
  };

  await harness.runtime.handleMessage(messageOf({ text: "画一张图" }));

  assert.deepEqual(attachmentSent, [
    { attachments: [{ kind: "image", url: "https://example.com/a.png" }], conversationId: "42" },
  ]);
});

test("附件回答：适配器没有 sendAttachments 时降级为链接文本行", async () => {
  const harness = createHarness({
    bridge: {
      ask: async () => ({
        attachments: [
          { fileName: "report.html", kind: "file", url: "https://example.com/r.html" },
        ],
        text: "做完了",
      }),
    },
  });

  await harness.runtime.handleMessage(messageOf({ text: "出个产物" }));

  const linkLine = harness.sent.at(-1);
  assert.match(linkLine?.text ?? "", /report\.html：https:\/\/example\.com\/r\.html/u);
});

test("附件回答：原生发送失败也降级为链接（宁可重复链接，不悄悄少产物）", async () => {
  const harness = createHarness({
    bridge: {
      ask: async () => ({
        attachments: [{ kind: "video", url: "https://example.com/v.mp4" }],
        text: "好了",
      }),
    },
  });
  harness.adapter.sendAttachments = async () => ({ error: "wrong file id", ok: false });

  await harness.runtime.handleMessage(messageOf({ text: "录一段" }));

  const linkLine = harness.sent.at(-1);
  assert.match(linkLine?.text ?? "", /https:\/\/example\.com\/v\.mp4/u);
});
