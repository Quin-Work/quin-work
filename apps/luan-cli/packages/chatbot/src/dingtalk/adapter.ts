import type { ChatBotCursorStore } from "../cursor-store.js";
import { MemoryChatBotCursorStore } from "../cursor-store.js";
import { chunkChatBotText } from "../router.js";
import type {
  ChatBotAdapter,
  ChatBotAttachment,
  ChatBotCapabilities,
  ChatBotInboundMessage,
  ChatBotOutboundMessage,
  ChatBotPlatform,
  ChatBotSendResult,
} from "../types.js";
import {
  DINGTALK_MAX_MESSAGE_CHARS,
  postDingTalkWebhook,
  type DingTalkHttpRequest,
} from "./client.js";

/**
 * 钉钉适配器（PRD-Luan-Work.md FR-16）。
 *
 * 与 Discord / 飞书同为**推送范式**：入站来自 Stream 长连接（注入的 `DingTalkEventSource`），
 * 适配器只在队列上工作。
 *
 * 钉钉特有的四处：
 * 1. **回复地址在消息里**（`sessionWebhook`）：不是"往某个会话 id 发"，而是"POST 这条消息带来的临时地址"。
 *    因此适配器要按会话缓存它（连同 `sessionWebhookExpiredTime`），并**如实报告过期**——
 *    拿着一小时后过期的地址去发，用户只会看到"发不出去"；
 * 2. **会话类型是 `"1"`/`"2"`**（单聊/群聊），不是字符串枚举；
 * 3. **`text.content` 可能带前导空格**（官方 Python 示例自己 strip），命令解析前要 trim；
 * 4. **机器人自己发的消息也会回来**（`senderId === chatbotUserId`），不过滤就自我递归。
 */

export interface DingTalkEventMessage {
  /** 会话类型：`"1"` 单聊、`"2"` 群聊。 */
  conversationType?: string;
  chatbotUserId?: string;
  conversationId?: string;
  conversationTitle?: string;
  createAt?: number;
  msgId?: string;
  msgtype?: string;
  robotCode?: string;
  senderId?: string;
  senderNick?: string;
  senderStaffId?: string;
  sessionWebhook?: string;
  sessionWebhookExpiredTime?: number;
  text?: { content?: string };
  content?: Record<string, unknown>;
}

/** 注入的事件来源：Stream 长连接实现方负责建连/回执/重连，这里只要求"把消息交给我"。 */
export interface DingTalkEventSource {
  start(handlers: { onMessage(message: DingTalkEventMessage): void }): void;
  stop(): void;
}

export interface DingTalkAdapterOptions {
  now?: () => number;
  platform?: Extract<ChatBotPlatform, "dingtalk">;
  request: DingTalkHttpRequest;
  source: DingTalkEventSource;
  store?: ChatBotCursorStore;
  maxQueueSize?: number;
}

const DEFAULT_MAX_QUEUE = 200;

interface WebhookEntry {
  expiresAtMs: number;
  url: string;
}

export class DingTalkChatBotAdapter implements ChatBotAdapter {
  readonly platform: ChatBotPlatform = "dingtalk";
  readonly capabilities: ChatBotCapabilities = {
    maxMessageChars: DINGTALK_MAX_MESSAGE_CHARS,
    supportsAttachments: true,
    supportsEditMessage: false,
    // actionCard 的按钮回调尚未接线：接好之前如实声明不支持卡片（基座统一降级纯文本）。
    supportsCards: false,
  };

  private readonly now: () => number;
  private readonly queue: DingTalkEventMessage[] = [];
  private readonly store: ChatBotCursorStore;
  private started = false;
  private readonly webhooks = new Map<string, WebhookEntry>();

  constructor(private readonly options: DingTalkAdapterOptions) {
    this.now = options.now ?? (() => Date.now());
    this.store = options.store ?? new MemoryChatBotCursorStore();
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.options.source.start({
      onMessage: (message) => {
        this.rememberWebhook(message);
        if (this.store.hasSeen("dingtalk", message.msgId ?? "")) return;
        if (this.queue.length >= (this.options.maxQueueSize ?? DEFAULT_MAX_QUEUE)) {
          this.queue.shift();
        }
        this.queue.push(message);
      },
    });
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    this.options.source.stop();
  }

  async poll(): Promise<ChatBotInboundMessage[]> {
    const drained = this.queue.splice(0, this.queue.length);
    return drained.map((message) => this.toInboundMessage(message)).filter(isInbound);
  }

  async send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult> {
    const entry = this.webhooks.get(message.conversationId);
    if (!entry) {
      return { error: "没有这条会话的回复地址（钉钉的回复地址随消息下发，且会过期）", ok: false };
    }
    if (entry.expiresAtMs > 0 && entry.expiresAtMs <= this.now()) {
      return { error: "钉钉的回复地址已过期，请让对方再发一条消息", ok: false };
    }

    const parts = chunkChatBotText(message.text, this.capabilities.maxMessageChars);
    if (parts.length === 0) return { ok: true };

    for (const part of parts) {
      const result = await postDingTalkWebhook(
        entry.url,
        { msgtype: "text", text: { content: part } },
        { request: this.options.request },
      );
      if (!result.ok) return { error: result.error ?? "发送失败", ok: false };
    }
    // 钉钉的 webhook 回执里没有消息 id：不编一个假的，只报告成功。
    return { ok: true };
  }

  async acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void> {
    for (const message of messages) this.store.markSeen("dingtalk", message.messageId);
  }

  /** 按会话记住回复地址（同一条会话的多次入站会刷新它）。 */
  private rememberWebhook(message: DingTalkEventMessage): void {
    const url = message.sessionWebhook;
    if (!url || !message.conversationId) return;
    this.webhooks.set(message.conversationId, {
      expiresAtMs: message.sessionWebhookExpiredTime ?? 0,
      url,
    });
  }

  private toInboundMessage(message: DingTalkEventMessage): ChatBotInboundMessage | null {
    if (!message.msgId) return null;
    // 机器人自己发的消息会回灌：不过滤就会自我递归。
    if (message.chatbotUserId && message.senderId === message.chatbotUserId) return null;

    const { text, attachments } = readDingTalkPayload(message);
    if (text.length === 0 && attachments.length === 0) return null;
    return {
      attachments,
      conversationId: message.conversationId ?? "",
      conversationKind: message.conversationType === "2" ? "group" : "direct",
      messageId: message.msgId,
      platform: this.platform,
      sender: {
        id: message.senderStaffId?.trim() || message.senderId || "unknown",
        ...(message.senderNick ? { displayName: message.senderNick } : {}),
      },
      text,
      ...(typeof message.createAt === "number" && message.createAt > 0
        ? { sentAtMs: message.createAt }
        : {}),
    };
  }
}

function isInbound(message: ChatBotInboundMessage | null): message is ChatBotInboundMessage {
  return message !== null;
}

/**
 * 把钉钉的 `msgtype` + `content` 变成文本与附件引用。
 * 文本**要 trim**：钉钉常在群里把 "@机器人 " 的余留空格留在 `text.content` 前，
 * 不 trim 的话 `/new` 这类命令永远解析不到。
 */
export function readDingTalkPayload(message: DingTalkEventMessage): {
  text: string;
  attachments: ChatBotAttachment[];
} {
  const attachments: ChatBotAttachment[] = [];
  if (message.msgtype === "picture" && typeof message.content?.downloadCode === "string") {
    attachments.push({ kind: "image", url: `dingtalk-image://${message.content.downloadCode}` });
  }
  if (message.msgtype === "file" && typeof message.content?.downloadCode === "string") {
    attachments.push({
      kind: "file",
      ...(typeof message.content.fileName === "string"
        ? { fileName: message.content.fileName }
        : {}),
      url: `dingtalk-file://${message.content.downloadCode}`,
    });
  }
  const raw = typeof message.text?.content === "string" ? message.text.content : "";
  return { attachments, text: raw.trim() };
}
