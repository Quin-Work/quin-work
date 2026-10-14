import type { ChatBotCursorStore } from "../cursor-store.js";
import { MemoryChatBotCursorStore } from "../cursor-store.js";
import type {
  ChatBotAdapter,
  ChatBotAttachment,
  ChatBotCapabilities,
  ChatBotInboundMessage,
  ChatBotOutboundMessage,
  ChatBotPlatform,
  ChatBotSendResult,
} from "../types.js";
import { splitForWeCom, WECOM_MAX_MESSAGE_BYTES, type WeComClient } from "./client.js";
import type { WeComInboundMessage } from "./xml.js";

/**
 * 企业微信适配器（PRD-Luan-Work.md FR-16）。
 *
 * 与其它平台的**结构差异**：
 *
 * 1. 入站来自 **HTTP 回调**（不是长连接）：`WeComEventSource` 由本地回调监听实现，
 *    校验签名、解密、解析之后把消息推进队列；
 * 2. **只有单聊**：自建应用与成员的会话天生是一对一（群聊要另一套"群机器人"接口），
 *    所以 `conversationKind` 恒为 `direct`，`conversationId` 就是成员的 UserID；
 * 3. **回复走主动发送接口**（`message/send`，需要 AgentId）：回调必须在 5 秒内应答，
 *    而我们的回复要等模型跑完——所以回调立刻返回 200 空 body，回复另行主动发送。
 *    这也是官方文档对"处理慢"场景给出的建议做法。
 */

export interface WeComEventSource {
  start(handlers: { onMessage(message: WeComInboundMessage): void }): void;
  stop(): void;
}

export interface WeComAdapterOptions {
  client: WeComClient;
  source: WeComEventSource;
  store?: ChatBotCursorStore;
  maxQueueSize?: number;
}

const DEFAULT_MAX_QUEUE = 200;

export class WeComChatBotAdapter implements ChatBotAdapter {
  readonly platform: ChatBotPlatform = "wecom";
  readonly capabilities: ChatBotCapabilities = {
    // 声明按字节算的上限（中文一个字 3 字节），分条由 splitForWeCom 负责。
    maxMessageChars: Math.floor(WECOM_MAX_MESSAGE_BYTES / 3),
    supportsAttachments: true,
    supportsEditMessage: false,
    // 模板卡片的按钮回调尚未接线：接好前不支持卡片（降级纯文本）。
    supportsCards: false,
  };

  private readonly queue: WeComInboundMessage[] = [];
  private readonly store: ChatBotCursorStore;
  private started = false;

  constructor(private readonly options: WeComAdapterOptions) {
    this.store = options.store ?? new MemoryChatBotCursorStore();
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.options.source.start({
      onMessage: (message) => {
        if (!message.msgId) return;
        if (this.store.hasSeen("wecom", message.msgId)) return;
        if (this.queue.length >= (this.options.maxQueueSize ?? DEFAULT_MAX_QUEUE)) {
          this.queue.shift();
        }
        this.queue.push(message);
      },
    });
  }

  stop(): void {
    // source.stop 幂等；无条件透传让"构造后未 start 就被丢弃"的适配器也能摘掉
    // 自托管宿主的 webhook 注册（FR-16.10）。
    this.started = false;
    this.options.source.stop();
  }

  async poll(): Promise<ChatBotInboundMessage[]> {
    const drained = this.queue.splice(0, this.queue.length);
    return drained.map((message) => toInboundMessage(message)).filter(isInbound);
  }

  async send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult> {
    const parts = splitForWeCom(message.text);
    if (parts.length === 0) return { ok: true };
    let lastMessageId: string | undefined;
    for (const part of parts) {
      const result = await this.options.client.sendText({
        text: part,
        toUser: message.conversationId,
      });
      if (!result.ok) {
        return {
          ...(result.error ? { error: result.error } : {}),
          ok: false,
          ...(result.retryAfterSeconds === undefined
            ? {}
            : { retryAfterSeconds: result.retryAfterSeconds }),
        };
      }
      lastMessageId = result.messageId ?? lastMessageId;
    }
    return { ok: true, ...(lastMessageId ? { messageId: lastMessageId } : {}) };
  }

  async acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void> {
    for (const message of messages) this.store.markSeen("wecom", message.messageId);
  }
}

function isInbound(message: ChatBotInboundMessage | null): message is ChatBotInboundMessage {
  return message !== null;
}

function toInboundMessage(message: WeComInboundMessage): ChatBotInboundMessage | null {
  const { text, attachments } = readWeComPayload(message);
  if (text.length === 0 && attachments.length === 0) return null;
  return {
    attachments,
    // 自建应用的回调是"成员 → 应用"：会话 id 用成员 UserID。
    conversationId: message.fromUserName,
    conversationKind: "direct",
    messageId: message.msgId ?? `${message.fromUserName}:${message.createTime ?? 0}`,
    platform: "wecom",
    sender: { id: message.fromUserName },
    text,
    ...(message.createTime === undefined ? {} : { sentAtMs: message.createTime * 1000 }),
  };
}

/** 只交付引用，不下载（与其它平台同一取舍）。 */
export function readWeComPayload(message: WeComInboundMessage): {
  attachments: ChatBotAttachment[];
  text: string;
} {
  const attachments: ChatBotAttachment[] = [];
  if (message.msgType === "image" && message.mediaId) {
    attachments.push({ kind: "image", url: `wecom-image://${message.mediaId}` });
  }
  if ((message.msgType === "file" || message.msgType === "video") && message.mediaId) {
    attachments.push({
      kind: message.msgType === "video" ? "video" : "file",
      url: `wecom-file://${message.mediaId}`,
    });
  }
  if (message.msgType === "voice" && message.mediaId) {
    attachments.push({ kind: "audio", url: `wecom-voice://${message.mediaId}` });
  }
  // 文本可能带前后空白（成员在手机上容易多敲一个空格），命令解析要干净。
  return { attachments, text: message.msgType === "text" ? message.content.trim() : "" };
}
