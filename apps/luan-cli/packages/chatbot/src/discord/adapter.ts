import type {
  ChatBotAdapter,
  ChatBotAttachment,
  ChatBotCapabilities,
  ChatBotInboundMessage,
  ChatBotOutboundMessage,
  ChatBotSendResult,
} from "../types.js";
import type { ChatBotCursorStore } from "../cursor-store.js";
import { MemoryChatBotCursorStore } from "../cursor-store.js";
import {
  DISCORD_MAX_MESSAGE_CHARS,
  sendDiscordMessage,
  type DiscordBotConfig,
  type DiscordHttpRequest,
} from "./client.js";

/**
 * Discord 适配器（PRD-Luan-Work.md FR-16）。
 *
 * 与 Telegram 的**结构差异**（也是基座契约要能容纳的部分）：
 * - 入站来自 **Gateway 的推送**，不是长轮询。适配器因此不自己维护连接，
 *   而是接受一个注入的 `gateway`：它把消息推进队列，`poll()` 只负责**取队列**。
 *   这样"连接怎么建、心跳怎么发、断线怎么续"（Discord 特有且易错）被隔离在 gateway 实现里，
 *   而队列语义（幂等、去重、顺序）与 Telegram 共享同一套测试思路；
 * - 发送上限 2000 字符（比 Telegram 短一半），因此 `capabilities.maxMessageChars` 必须不同，
 *   基座按这个值分条；
 * - 自己的消息要按 `author.bot` 与 `application_id` 双重识别，避免自我触发。
 */

export interface DiscordGatewayMessage {
  id: string;
  channel_id: string;
  content?: string;
  guild_id?: string;
  author?: { id: string; username?: string; bot?: boolean };
  attachments?: {
    content_type?: string;
    filename?: string;
    id: string;
    size?: number;
    url?: string;
  }[];
  timestamp?: string;
}

/** 注入的 Gateway：连接与心跳由实现方负责，这里只要求"把消息交给我"。 */
export interface DiscordGateway {
  start(handlers: { onMessage(message: DiscordGatewayMessage): void }): void;
  stop(): void;
}

export interface DiscordAdapterOptions {
  config: DiscordBotConfig;
  request: DiscordHttpRequest;
  gateway: DiscordGateway;
  store?: ChatBotCursorStore;
  /** Gateway 已就绪的机器人 id：用于过滤自己的消息（缺省只靠 author.bot）。 */
  selfUserId?: string;
  /** 队列上限：Gateway 洪峰时不能无限堆积。 */
  maxQueueSize?: number;
}

const DEFAULT_MAX_QUEUE = 200;

export class DiscordChatBotAdapter implements ChatBotAdapter {
  readonly platform = "discord" as const;
  readonly capabilities: ChatBotCapabilities = {
    maxMessageChars: DISCORD_MAX_MESSAGE_CHARS,
    supportsAttachments: true,
    supportsEditMessage: true,
    // embeds 只够展示，components 按钮要额外的 REST 管线：接好前不支持卡片（降级纯文本）。
    supportsCards: false,
  };

  private readonly queue: DiscordGatewayMessage[] = [];
  private readonly store: ChatBotCursorStore;
  private started = false;

  constructor(private readonly options: DiscordAdapterOptions) {
    this.store = options.store ?? new MemoryChatBotCursorStore();
  }

  /** 连接 Gateway 并开始收消息（宿主在启动 bot 时调用一次）。 */
  start(): void {
    if (this.started) return;
    this.started = true;
    this.options.gateway.start({
      onMessage: (message) => {
        if (message.author?.bot === true) return;
        if (this.options.selfUserId && message.author?.id === this.options.selfUserId) return;
        if (this.store.hasSeen("discord", message.id)) return;
        if (this.queue.length >= (this.options.maxQueueSize ?? DEFAULT_MAX_QUEUE)) {
          // 洪峰时丢最旧的：宁可丢历史消息，也不要让内存无界增长（并让上层看到日志）。
          this.queue.shift();
        }
        this.queue.push(message);
      },
    });
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    this.options.gateway.stop();
  }

  /** 取走队列里的消息（与 Telegram 的 `poll` 语义一致：取一次就不再重复吐）。 */
  async poll(): Promise<ChatBotInboundMessage[]> {
    const drained = this.queue.splice(0, this.queue.length);
    return drained.map((message) => toInboundMessage(message)).filter(isInboundMessage);
  }

  async send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult> {
    // 自己分条（基座也会按 capabilities 分条，这里再判一次是因为 Discord 的 2000 是硬限制，
    // 超一字符就整条 400，不能指望调用方记得）。
    const parts = splitForDiscord(message.text);
    let lastMessageId: string | undefined;
    for (const part of parts) {
      const result = await sendDiscordMessage(
        this.options.config,
        { channelId: message.conversationId, content: part },
        { request: this.options.request },
      );
      if (!result.ok) {
        return {
          error: result.error ?? "发送失败",
          ok: false,
          ...(result.retryAfterSeconds !== undefined
            ? { retryAfterSeconds: Math.ceil(result.retryAfterSeconds) }
            : {}),
        };
      }
      lastMessageId = result.result?.id;
    }
    return { ok: true, ...(lastMessageId ? { messageId: lastMessageId } : {}) };
  }

  async acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void> {
    for (const message of messages) this.store.markSeen("discord", message.messageId);
  }
}

function isInboundMessage(message: ChatBotInboundMessage | null): message is ChatBotInboundMessage {
  return message !== null;
}

function toInboundMessage(message: DiscordGatewayMessage): ChatBotInboundMessage | null {
  if (typeof message.content !== "string" || message.content.trim().length === 0) {
    // 纯附件消息：当前只交付引用（见 collectAttachments），没有文本时也要能进上层。
    if ((message.attachments ?? []).length === 0) return null;
  }
  const sentAtMs = message.timestamp ? Date.parse(message.timestamp) : undefined;
  return {
    attachments: collectAttachments(message),
    conversationId: message.channel_id,
    // 有 guild_id 就是服务器频道；没有则是私聊（Discord 的 DM 没有 guild）。
    conversationKind: message.guild_id ? "group" : "direct",
    messageId: message.id,
    platform: "discord",
    sender: {
      id: message.author?.id ?? "unknown",
      ...(message.author?.username ? { displayName: message.author.username } : {}),
      isBot: message.author?.bot === true,
    },
    // Discord 会发 `<@id>` 形式提及；基座的命令解析只认 `/cmd`，这里保持原文。
    text: message.content ?? "",
    ...(Number.isFinite(sentAtMs ?? NaN) ? { sentAtMs: sentAtMs as number } : {}),
  };
}

function collectAttachments(message: DiscordGatewayMessage): ChatBotAttachment[] {
  const attachments: ChatBotAttachment[] = [];
  for (const attachment of message.attachments ?? []) {
    const kind = attachment.content_type?.startsWith("image/")
      ? "image"
      : attachment.content_type?.startsWith("video/")
        ? "video"
        : attachment.content_type?.startsWith("audio/")
          ? "audio"
          : "file";
    attachments.push({
      kind,
      ...(attachment.filename ? { fileName: attachment.filename } : {}),
      ...(attachment.content_type ? { mimeType: attachment.content_type } : {}),
      ...(attachment.size !== undefined ? { sizeBytes: attachment.size } : {}),
      // url 是签名地址，会过期；这里交付引用，真正的下载由上层在需要时换取。
      ...(attachment.url ? { url: attachment.url } : {}),
    });
  }
  return attachments;
}

/** 按 Discord 的硬上限分条；优先在换行处切，切不动就硬切（绝不丢字）。 */
export function splitForDiscord(text: string, maxChars = DISCORD_MAX_MESSAGE_CHARS): string[] {
  if (text.length <= maxChars) return text.length === 0 ? [] : [text];
  const parts: string[] = [];
  let rest = text;
  while (rest.length > maxChars) {
    const window = rest.slice(0, maxChars);
    const lastNewline = window.lastIndexOf("\n");
    const cut = lastNewline > maxChars * 0.5 ? lastNewline + 1 : maxChars;
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest.length > 0) parts.push(rest);
  return parts;
}
