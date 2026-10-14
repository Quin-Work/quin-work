import type {
  ChatBotAdapter,
  ChatBotAttachment,
  ChatBotCapabilities,
  ChatBotInboundMessage,
  ChatBotAttachmentsOutboundMessage,
  ChatBotOutboundMessage,
  ChatBotSendResult,
} from "../types.js";
import { toOutboundMessages } from "../router.js";
import { MemoryChatBotCursorStore, type ChatBotCursorStore } from "../cursor-store.js";
import {
  getTelegramUpdates,
  sendTelegramAttachment,
  sendTelegramMessage,
  type TelegramBotConfig,
  type TelegramHttpPost,
  type TelegramUpdate,
} from "./client.js";

/**
 * Telegram 适配器（PRD-Quin-Work.md FR-16）。
 *
 * 职责边界很窄：**平台消息 → 通用消息**、**通用消息 → 平台调用**、**游标持久化**。
 * 会话映射、命令语义、权限判断全在基座里，所以接 Discord/飞书时这些都不用重写。
 *
 * 两个容易踩的点：
 * - **offset 必须只前移**：`getUpdates` 的 update_id 单调，回退会重复处理用户消息；
 * - **自己的消息要忽略**：群里 bot 能看到自己发的消息，不过滤会自己触发自己。
 */

export interface TelegramAdapterOptions {
  config: TelegramBotConfig;
  post: TelegramHttpPost;
  store?: ChatBotCursorStore;
  /** 覆盖平台消息上限（默认 4096，Telegram 的硬限制）。 */
  maxMessageChars?: number;
}

const TELEGRAM_MAX_MESSAGE_CHARS = 4096;

export class TelegramChatBotAdapter implements ChatBotAdapter {
  readonly platform = "telegram" as const;
  readonly capabilities: ChatBotCapabilities = {
    maxMessageChars: TELEGRAM_MAX_MESSAGE_CHARS,
    supportsAttachments: true,
    supportsEditMessage: false,
    // inline keyboard 的回调管线尚未接线：接好前不支持卡片（降级纯文本）。
    supportsCards: false,
  };

  private readonly store: ChatBotCursorStore;
  private readonly post: TelegramHttpPost;
  private readonly config: TelegramBotConfig;

  constructor(options: TelegramAdapterOptions) {
    this.config = options.config;
    this.post = options.post;
    this.store = options.store ?? new MemoryChatBotCursorStore();
    if (options.maxMessageChars !== undefined) {
      this.capabilities = {
        ...this.capabilities,
        maxMessageChars: options.maxMessageChars,
      };
    }
  }

  async poll(signal?: AbortSignal): Promise<ChatBotInboundMessage[]> {
    const cursor = this.readOffset();
    const fetched = await getTelegramUpdates(this.config, cursor, {
      post: this.post,
      ...(signal ? { signal } : {}),
    });
    if (!fetched.ok) {
      // 失败不吞：上层需要据此退避；但也不抛，长轮询循环不该因为一次 5xx 就终止。
      throw new TelegramPollError(fetched.error, fetched.retryAfterSeconds);
    }

    const messages: ChatBotInboundMessage[] = [];
    let highest = cursor ?? 0;
    for (const update of fetched.updates) {
      // 游标只前移：即使同批里顺序被打乱也不会回退。
      highest = Math.max(highest, update.update_id + 1);
      const message = toInboundMessage(update);
      if (!message) continue;
      if (this.store.hasSeen("telegram", message.messageId)) continue;
      messages.push(message);
    }
    // offset 落盘在"返回之前"：下一轮即使进程重启，也不会把已拿到的消息再拉一遍。
    if (highest > 0) this.store.writeCursor("telegram", String(highest));
    return messages;
  }

  async send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult> {
    const parts = toOutboundMessages(message.text, {
      conversationId: message.conversationId,
      maxChars: this.capabilities.maxMessageChars,
      ...(message.replyToMessageId ? { replyToMessageId: message.replyToMessageId } : {}),
    });
    let lastMessageId: string | undefined;
    for (const part of parts) {
      const result = await sendTelegramMessage(
        this.config,
        {
          chatId: part.conversationId,
          text: part.text,
          ...(part.replyToMessageId ? { replyToMessageId: part.replyToMessageId } : {}),
        },
        { post: this.post },
      );
      if (!result.ok) {
        return {
          ok: false,
          error: result.error,
          ...(result.retryAfterSeconds !== undefined
            ? { retryAfterSeconds: result.retryAfterSeconds }
            : {}),
        };
      }
      lastMessageId = result.messageId;
    }
    return { ok: true, ...(lastMessageId ? { messageId: lastMessageId } : {}) };
  }

  async sendAttachments(message: ChatBotAttachmentsOutboundMessage): Promise<ChatBotSendResult> {
    // 逐个发：一个附件失败就停在那里如实回报（调用方决定是否降级为链接文本），
    // 不把剩余的继续发——半成功状态让用户更难判断少看了什么。
    for (const attachment of message.attachments) {
      const result = await sendTelegramAttachment(
        this.config,
        { attachment, chatId: message.conversationId },
        { post: this.post },
      );
      if (!result.ok) {
        return {
          error: result.error,
          ok: false,
          ...(result.retryAfterSeconds !== undefined
            ? { retryAfterSeconds: result.retryAfterSeconds }
            : {}),
        };
      }
    }
    return { ok: true };
  }

  async acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void> {
    for (const message of messages) {
      this.store.markSeen("telegram", message.messageId);
    }
  }

  private readOffset(): number | null {
    const raw = this.store.readCursor("telegram");
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : null;
  }
}

/** 拉取失败：带上平台要求的退避秒数，供长轮询循环决定等多久。 */
export class TelegramPollError extends Error {
  constructor(
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "TelegramPollError";
  }
}

function toInboundMessage(update: TelegramUpdate): ChatBotInboundMessage | null {
  const message = update.message;
  if (!message) return null;
  const sender = message.from;
  const senderIsBot = sender?.is_bot === true;
  // 自己的消息不过滤会自我触发（群里 bot 能看到自己发的）。
  if (senderIsBot) return null;

  return {
    attachments: collectAttachments(message),
    conversationId: String(message.chat.id),
    conversationKind: toConversationKind(message.chat.type),
    messageId: String(message.message_id),
    platform: "telegram",
    sender: {
      id: sender?.id === undefined ? "unknown" : String(sender.id),
      ...(sender?.first_name ? { displayName: sender.first_name } : {}),
      isBot: false,
    },
    text: message.text ?? "",
    ...(message.date !== undefined ? { sentAtMs: message.date * 1000 } : {}),
    ...(message.reply_to_message
      ? { replyToMessageId: String(message.reply_to_message.message_id) }
      : {}),
  };
}

function toConversationKind(type: string): ChatBotInboundMessage["conversationKind"] {
  if (type === "private") return "direct";
  if (type === "channel") return "channel";
  return "group";
}

function collectAttachments(message: NonNullable<TelegramUpdate["message"]>): ChatBotAttachment[] {
  const attachments: ChatBotAttachment[] = [];
  const largestPhoto = (message.photo ?? []).at(-1);
  if (largestPhoto) {
    // Telegram 的 file_id 需要再换 file_path 才能下载；适配器只交付引用，
    // 真正的下载在需要时由上层用同一 token 完成（避免基座里出现平台专属路径）。
    attachments.push({
      kind: "image",
      url: `telegram-file://${largestPhoto.file_id}`,
      ...(largestPhoto.file_size !== undefined ? { sizeBytes: largestPhoto.file_size } : {}),
    });
  }
  if (message.document) {
    attachments.push({
      kind: "file",
      url: `telegram-file://${message.document.file_id}`,
      ...(message.document.file_name ? { fileName: message.document.file_name } : {}),
      ...(message.document.mime_type ? { mimeType: message.document.mime_type } : {}),
      ...(message.document.file_size !== undefined
        ? { sizeBytes: message.document.file_size }
        : {}),
    });
  }
  if (message.voice) {
    attachments.push({
      kind: "audio",
      url: `telegram-file://${message.voice.file_id}`,
      ...(message.voice.mime_type ? { mimeType: message.voice.mime_type } : {}),
      ...(message.voice.file_size !== undefined ? { sizeBytes: message.voice.file_size } : {}),
    });
  }
  if (message.video) {
    attachments.push({
      kind: "video",
      url: `telegram-file://${message.video.file_id}`,
      ...(message.video.mime_type ? { mimeType: message.video.mime_type } : {}),
      ...(message.video.file_size !== undefined ? { sizeBytes: message.video.file_size } : {}),
    });
  }
  return attachments;
}
