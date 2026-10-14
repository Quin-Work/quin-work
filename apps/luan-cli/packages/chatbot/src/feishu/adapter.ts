import type { ChatBotCursorStore } from "../cursor-store.js";
import { MemoryChatBotCursorStore } from "../cursor-store.js";
import type { ChatBotCardOutboundMessage } from "../types.js";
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
import { buildFeishuInteractiveCard } from "./cards.js";
import { FEISHU_MAX_MESSAGE_CHARS, type FeishuClient } from "./client.js";

/**
 * 飞书 / Lark 适配器（PRD-Luan-Work.md FR-16）。
 *
 * 与 Discord 一样的**推送范式**：入站来自一条长连接（事件订阅），适配器不自己建连，
 * 而是接受注入的 `FeishuEventSource`——连接怎么建、心跳怎么发、断线怎么续留给实现方，
 * `poll()` 只负责取队列。与 Telegram 的长轮询范式（自带游标）不同，这里没有 offset 可存，
 * 去重完全靠 `ChatBotCursorStore.hasSeen`。
 *
 * 与 Lark 的共用：两平台协议相同，差异只有 `platform` 字段与 API 基址。
 * `platform` 必须是**实例字段**（它决定游标文件名与会话键），不能像 Telegram 那样硬编码。
 *
 * 三处平台特有且容易写错的地方：
 * 1. `message.content` 是 **JSON 字符串**（`{"text":"…"}`），不是纯文本；
 * 2. 群聊提及会以 `@_user_1` 形态混进文本，不去掉的话 `/new` 这类命令永远解析不到；
 * 3. 飞书事件**可能重复投递**（网络重试/ACK 丢失），所以判重必须在适配器层完成，
 *    而不是指望平台只发一次。
 */

export interface FeishuEventMessage {
  message: {
    message_id: string;
    chat_id: string;
    chat_type?: string;
    message_type?: string;
    content?: string;
    create_time?: string;
    parent_id?: string;
  };
  sender?: {
    sender_id?: { open_id?: string; union_id?: string; user_id?: string };
    sender_type?: string;
  };
}

/** 注入的事件来源：长连接实现方负责建连/心跳/重连，这里只要求"把事件交给我"。 */
export interface FeishuEventSource {
  start(handlers: { onMessage(message: FeishuEventMessage): void }): void;
  stop(): void;
}

export interface FeishuAdapterOptions {
  client: FeishuClient;
  source: FeishuEventSource;
  platform: Extract<ChatBotPlatform, "feishu" | "lark">;
  store?: ChatBotCursorStore;
  /** 机器人自己的 open_id：用于过滤自己的消息（飞书没有 `is_bot` 标记）。 */
  selfOpenId?: string;
  maxQueueSize?: number;
}

const DEFAULT_MAX_QUEUE = 200;

/** 群聊提及的占位符：`@_user_1`、`@_all` 之流，去掉后才好解析命令。 */
const MENTION_PLACEHOLDER_PATTERN = /@_(?:user_\d+|all)\s?/gu;

export class FeishuChatBotAdapter implements ChatBotAdapter {
  readonly platform: Extract<ChatBotPlatform, "feishu" | "lark">;
  readonly capabilities: ChatBotCapabilities = {
    maxMessageChars: FEISHU_MAX_MESSAGE_CHARS,
    supportsAttachments: true,
    supportsEditMessage: true,
    // 展示类交互卡片（note / artifact）走 `sendCard` 原生发送；按钮回调（confirm）
    // 还没有接卡片回调管线，由基座降级成"回复编号"的文本（见 cards.ts 的 supportsCardActions）。
    supportsCards: true,
  };

  private readonly queue: FeishuEventMessage[] = [];
  private readonly store: ChatBotCursorStore;
  private started = false;

  constructor(private readonly options: FeishuAdapterOptions) {
    this.platform = options.platform;
    this.store = options.store ?? new MemoryChatBotCursorStore();
  }

  /** 连接事件来源并开始收消息（宿主在启动 bot 时调用一次）。 */
  start(): void {
    if (this.started) return;
    this.started = true;
    this.options.source.start({
      onMessage: (message) => {
        if (this.store.hasSeen(this.platform, message.message.message_id)) return;
        if (this.queue.length >= (this.options.maxQueueSize ?? DEFAULT_MAX_QUEUE)) {
          // 洪峰时丢最旧的：宁可丢历史消息，也不要让内存无界增长。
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

  /** 取走队列里的消息（与其它适配器一致：取一次就不再重复吐）。 */
  async poll(): Promise<ChatBotInboundMessage[]> {
    const drained = this.queue.splice(0, this.queue.length);
    return drained.map((message) => this.toInboundMessage(message)).filter(isInboundMessage);
  }

  async send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult> {
    // 自己分条：飞书单条也有上限，且基座分条用的软上限与平台硬上限不是一回事。
    // 引用回复只挂第一条——与 `toOutboundMessages` 的理由相同（后面几条挂会让界面出现一排引用）。
    const parts = chunkChatBotText(message.text, this.capabilities.maxMessageChars);
    // 没内容就不发：空消息在飞书是一次白跑的 API 调用，还可能被判成参数错。
    if (parts.length === 0) return { ok: true };
    let lastMessageId: string | undefined;
    for (const [index, part] of parts.entries()) {
      const result =
        index === 0 && message.replyToMessageId
          ? await this.sendWithReplyFallback(message.replyToMessageId, message.conversationId, part)
          : await this.options.client.sendText({ chatId: message.conversationId, text: part });
      if (!result.ok) {
        return {
          error: result.error ?? "发送失败",
          ok: false,
          ...(result.retryAfterSeconds !== undefined
            ? { retryAfterSeconds: result.retryAfterSeconds }
            : {}),
        };
      }
      lastMessageId = result.messageId ?? lastMessageId;
    }
    return { ok: true, ...(lastMessageId ? { messageId: lastMessageId } : {}) };
  }

  async sendCard(message: ChatBotCardOutboundMessage): Promise<ChatBotSendResult> {
    // 卡片不分条（飞书卡片没有长度分条语义）；发送失败时由调用方拿 fallbackText 走文本重发。
    const result = await this.options.client.sendInteractive({
      card: buildFeishuInteractiveCard(message.card),
      chatId: message.conversationId,
    });
    if (!result.ok) {
      return {
        error: result.error ?? "发送失败",
        ok: false,
        ...(result.retryAfterSeconds !== undefined
          ? { retryAfterSeconds: result.retryAfterSeconds }
          : {}),
      };
    }
    return { ok: true, ...(result.messageId ? { messageId: result.messageId } : {}) };
  }

  async acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void> {
    for (const message of messages) this.store.markSeen(this.platform, message.messageId);
  }

  /**
   * 引用回复失败就退回普通发送：消息过旧、bot 当时不可见、原消息被撤回都会让 reply 失败，
   * 而用户要的是"这句话发出去"，不是"一定要带着引用发出去"。
   */
  private async sendWithReplyFallback(
    replyToMessageId: string,
    chatId: string,
    text: string,
  ): Promise<{ ok: boolean; error?: string; messageId?: string; retryAfterSeconds?: number }> {
    const replied = await this.options.client.replyText({ messageId: replyToMessageId, text });
    if (replied.ok) return replied;
    return await this.options.client.sendText({ chatId, text });
  }

  private toInboundMessage(message: FeishuEventMessage): ChatBotInboundMessage | null {
    const senderType = message.sender?.sender_type;
    // 只接受真人：`app` 是其它应用（含 bot 自己），放进来会自我递归。
    if (senderType !== undefined && senderType !== "user") return null;
    const senderId = message.sender?.sender_id?.open_id ?? "";
    if (this.options.selfOpenId && senderId === this.options.selfOpenId) return null;

    const { text, attachments } = parseFeishuContent(
      message.message.message_type,
      message.message.content,
    );
    if (text.length === 0 && attachments.length === 0) return null;

    const sentAtMs = Number(message.message.create_time);
    return {
      attachments,
      conversationId: message.message.chat_id,
      conversationKind: message.message.chat_type === "p2p" ? "direct" : "group",
      messageId: message.message.message_id,
      platform: this.platform,
      sender: { id: senderId.length > 0 ? senderId : "unknown" },
      text,
      ...(Number.isFinite(sentAtMs) && sentAtMs > 0 ? { sentAtMs } : {}),
      ...(message.message.parent_id ? { replyToMessageId: message.message.parent_id } : {}),
    };
  }
}

function isInboundMessage(message: ChatBotInboundMessage | null): message is ChatBotInboundMessage {
  return message !== null;
}

/**
 * 把飞书的 `message_type` + JSON 字符串 content 变成文本与附件引用。
 *
 * 附件只交付**引用**（`feishu-image://<key>` / `feishu-file://<key>`），不下载：
 * 下载要换一次性 URL、还要考虑磁盘与权限，那是上层按需做的事（与 Telegram 同一取舍）。
 */
export function parseFeishuContent(
  messageType: string | undefined,
  content: string | undefined,
): { text: string; attachments: ChatBotAttachment[] } {
  let parsed: Record<string, unknown> = {};
  if (typeof content === "string" && content.trim().length > 0) {
    try {
      const value = JSON.parse(content) as unknown;
      if (value && typeof value === "object") parsed = value as Record<string, unknown>;
    } catch {
      // 解析不了就当没有正文：宁可少说一句，也不要拿半截 JSON 去喂模型。
      return { attachments: [], text: "" };
    }
  }

  const text = typeof parsed.text === "string" ? stripMentionPlaceholders(parsed.text) : "";
  if (messageType === "image" && typeof parsed.image_key === "string") {
    return { attachments: [fileReference("image", parsed.image_key)], text };
  }
  if (
    (messageType === "file" || messageType === "media" || messageType === "audio") &&
    typeof parsed.file_key === "string"
  ) {
    const kind = messageType === "audio" ? "audio" : messageType === "media" ? "video" : "file";
    return {
      attachments: [
        {
          ...fileReference(kind, parsed.file_key),
          ...(typeof parsed.file_name === "string" ? { fileName: parsed.file_name } : {}),
        },
      ],
      text,
    };
  }
  return { attachments: [], text };
}

function fileReference(kind: ChatBotAttachment["kind"], key: string): ChatBotAttachment {
  const scheme = kind === "image" ? "feishu-image" : "feishu-file";
  return { kind, url: `${scheme}://${key}` };
}

export function stripMentionPlaceholders(text: string): string {
  return text.replace(MENTION_PLACEHOLDER_PATTERN, "").trim();
}
