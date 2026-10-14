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
import type {
  WhatsAppCallbackSource,
  WhatsAppWebhookMessage,
  WhatsAppWebhookValue,
} from "./callback-server.js";
import {
  WHATSAPP_MAX_MESSAGE_CHARS,
  WHATSAPP_TEMPLATE_PARAM_MAX_CHARS,
  type WhatsAppClient,
} from "./client.js";

/**
 * WhatsApp 适配器（PRD-Quin-Work.md FR-16）。
 *
 * 与其它平台的**结构差异**：
 * 1. 入站是 Meta 的 webhook 信封（`entry[].changes[].value`），适配器从 `value.messages[]` 取消息；
 * 2. **只有单聊**：Cloud API 是业务号码与用户一对一，`conversationId` 用用户的 `wa_id`；
 * 3. **24 小时窗口**是真实的发送约束：超窗口平台回 `131047`，适配器把这个判定**原样带给上层**
 *    （把"需要模板消息"和"网络失败"混在一起，用户会一直重试一条永远发不出去的消息）；
 * 4. 名字在 `value.contacts[].profile.name`，与消息同层，需要按 `wa_id` 对上。
 */

export interface WhatsAppAdapterOptions {
  client: WhatsAppClient;
  source: WhatsAppCallbackSource;
  store?: ChatBotCursorStore;
  maxQueueSize?: number;
  /**
   * 超出 24 小时窗口时用来兜底的模板（Meta 要求事先在后台审核通过）。
   * 配了就**自动改走模板发送**：模板的 `{{1}}` 收到整条回复文本。
   * 没配时如实把平台的 `131047` 带上去（"需要模板消息"），不假装发成功。
   */
  template?: { languageCode: string; name: string };
}

const DEFAULT_MAX_QUEUE = 200;

interface QueuedMessage {
  contactName?: string;
  message: WhatsAppWebhookMessage;
}

export class WhatsAppChatBotAdapter implements ChatBotAdapter {
  readonly platform: ChatBotPlatform = "whatsapp";
  readonly capabilities: ChatBotCapabilities = {
    maxMessageChars: WHATSAPP_MAX_MESSAGE_CHARS,
    supportsAttachments: true,
    // 交互列表/按钮不在本适配器的公共子集里：只发文本与模板（窗口语义见基座 cards.ts）。
    supportsCards: false,
    // 自由文本一旦超出 24h 窗口就必须改模板；编辑/流式都不支持。
    supportsEditMessage: false,
  };

  private readonly queue: QueuedMessage[] = [];
  private readonly store: ChatBotCursorStore;
  private started = false;

  constructor(private readonly options: WhatsAppAdapterOptions) {
    this.store = options.store ?? new MemoryChatBotCursorStore();
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.options.source.start({
      onMessage: (value: WhatsAppWebhookValue) => {
        const names = new Map(
          (value.contacts ?? [])
            .filter((contact) => contact.wa_id !== undefined)
            .map((contact) => [contact.wa_id as string, contact.profile?.name]),
        );
        for (const message of value.messages ?? []) {
          if (!message.id || this.store.hasSeen("whatsapp", message.id)) continue;
          if (this.queue.length >= (this.options.maxQueueSize ?? DEFAULT_MAX_QUEUE)) {
            this.queue.shift();
          }
          this.queue.push({ contactName: names.get(message.from ?? ""), message });
        }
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
    return drained.map((entry) => toInboundMessage(entry)).filter(isInbound);
  }

  async send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult> {
    const parts = chunkChatBotText(message.text, this.capabilities.maxMessageChars);
    if (parts.length === 0) return { ok: true };
    let lastMessageId: string | undefined;
    for (const part of parts) {
      const result = await this.options.client.sendText({
        text: part,
        to: message.conversationId,
      });
      if (!result.ok) {
        if (result.needsTemplate && this.options.template) {
          const templateResult = await this.sendViaTemplate(message.conversationId, part);
          if (!templateResult.ok) return templateResult;
          lastMessageId = templateResult.messageId ?? lastMessageId;
          continue;
        }
        return {
          ...(result.error ? { error: result.error } : {}),
          ok: false,
          ...(result.needsTemplate ? { error: `${result.error ?? ""}（需要模板消息）` } : {}),
        };
      }
      lastMessageId = result.messageId ?? lastMessageId;
    }
    return { ok: true, ...(lastMessageId ? { messageId: lastMessageId } : {}) };
  }

  /**
   * 用模板把一段文本发出去（超窗口兜底）。
   *
   * 变量超上限时**明确失败**：截断一段给人看的回复比拒绝更糟——用户会以为那就是完整答案。
   */
  private async sendViaTemplate(
    to: string,
    text: string,
  ): Promise<ChatBotSendResult & { messageId?: string }> {
    const template = this.options.template;
    if (!template) return { error: "未配置模板消息", ok: false };
    if ([...text].length > WHATSAPP_TEMPLATE_PARAM_MAX_CHARS) {
      return {
        error:
          `超出 24 小时客服窗口且回复有 ${[...text].length} 字，超过模板变量上限 ` +
          `${WHATSAPP_TEMPLATE_PARAM_MAX_CHARS} 字；请联系用户在窗口内继续，或缩短模板文案。`,
        ok: false,
      };
    }
    const result = await this.options.client.sendTemplate({
      bodyParameters: [text],
      languageCode: template.languageCode,
      templateName: template.name,
      to,
    });
    return {
      ...(result.error ? { error: result.error } : {}),
      ...(result.messageId ? { messageId: result.messageId } : {}),
      ok: result.ok,
    };
  }

  async acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void> {
    for (const message of messages) this.store.markSeen("whatsapp", message.messageId);
  }
}

function isInbound(message: ChatBotInboundMessage | null): message is ChatBotInboundMessage {
  return message !== null;
}

function toInboundMessage(entry: QueuedMessage): ChatBotInboundMessage | null {
  const { message } = entry;
  const from = message.from;
  if (!from || !message.id) return null;
  const { text, attachments } = readWhatsAppPayload(message);
  if (text.length === 0 && attachments.length === 0) return null;

  const sentAtSeconds = Number(message.timestamp);
  return {
    attachments,
    conversationId: from,
    conversationKind: "direct",
    messageId: message.id,
    platform: "whatsapp",
    sender: {
      id: from,
      ...(entry.contactName ? { displayName: entry.contactName } : {}),
    },
    text,
    ...(Number.isFinite(sentAtSeconds) && sentAtSeconds > 0
      ? { sentAtMs: sentAtSeconds * 1000 }
      : {}),
  };
}

/** 只交付引用（`whatsapp-media://<id>`），下载要另一套带令牌的接口。 */
export function readWhatsAppPayload(message: WhatsAppWebhookMessage): {
  attachments: ChatBotAttachment[];
  text: string;
} {
  const attachments: ChatBotAttachment[] = [];
  const push = (
    kind: ChatBotAttachment["kind"],
    media?: { id?: string; mime_type?: string },
    fileName?: string,
  ) => {
    if (!media?.id) return;
    attachments.push({
      kind,
      ...(fileName ? { fileName } : {}),
      ...(media.mime_type ? { mimeType: media.mime_type } : {}),
      url: `whatsapp-media://${media.id}`,
    });
  };
  push("image", message.image);
  push("video", message.video);
  push("audio", message.audio);
  push("file", message.document, message.document?.filename);

  const text = message.type === "text" ? (message.text?.body ?? "").trim() : "";
  return { attachments, text };
}
