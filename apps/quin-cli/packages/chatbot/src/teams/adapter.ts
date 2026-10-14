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
import { TEAMS_MAX_MESSAGE_CHARS, type TeamsClient } from "./client.js";

/**
 * Microsoft Teams 适配器（PRD-Quin-Work.md FR-16）。
 *
 * 与其它平台的**关键差异**：Bot Framework 的会话地址**随每条 Activity 一起来**
 * （`serviceUrl` + `conversation.id`）。所以适配器要按会话记住 `serviceUrl`，
 * 否则回复时不知道该往哪个区域端点发——这是 Teams 最容易写错的一处。
 *
 * 其余三处：
 * 1. **只处理 `type: "message"`**：Teams 也会推 `conversationUpdate`、`messageReaction` 等几十种 Activity，
 *    不过滤会把"有人加入了会话"当成用户消息；
 * 2. **`from.id` 可能是机器人自己**（`recipient.id` 就是自己），要过滤，否则自我递归；
 * 3. **`conversationType`**：`personal` → 私聊，`groupChat`/`channel` → 群/频道。
 *
 * 平台审核：Teams 机器人需要在 Azure 侧注册并等平台审核。本适配器交付完整，
 * 未过审时 `check` 会给出明确的令牌/权限原因（PRD 的「待平台审核」状态）。
 */

export interface TeamsActivity {
  channelId?: string;
  conversation?: { conversationType?: string; id?: string; name?: string };
  from?: { aadObjectId?: string; id?: string; name?: string };
  id?: string;
  locale?: string;
  recipient?: { id?: string; name?: string };
  serviceUrl?: string;
  text?: string;
  timestamp?: string;
  type?: string;
  attachments?: { content?: unknown; contentType?: string; name?: string }[];
}

export interface TeamsEventSource {
  start(handlers: { onMessage(activity: TeamsActivity): void }): void;
  stop(): void;
}

export interface TeamsAdapterOptions {
  client: TeamsClient;
  source: TeamsEventSource;
  store?: ChatBotCursorStore;
  maxQueueSize?: number;
}

const DEFAULT_MAX_QUEUE = 200;

export class TeamsChatBotAdapter implements ChatBotAdapter {
  readonly platform: ChatBotPlatform = "teams";
  readonly capabilities: ChatBotCapabilities = {
    maxMessageChars: TEAMS_MAX_MESSAGE_CHARS,
    supportsAttachments: true,
    // Bot Framework 支持更新已发 Activity，但编辑式流式尚未接线。
    supportsEditMessage: true,
    // Adaptive Card 的 action submit 回调尚未接线：展示类卡片接好前统一降级纯文本。
    supportsCards: false,
  };

  private readonly queue: TeamsActivity[] = [];
  private readonly store: ChatBotCursorStore;
  private started = false;
  private readonly serviceUrls = new Map<string, string>();

  constructor(private readonly options: TeamsAdapterOptions) {
    this.store = options.store ?? new MemoryChatBotCursorStore();
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    this.options.source.start({
      onMessage: (activity) => {
        this.rememberServiceUrl(activity);
        if (!activity.id) return;
        if (this.store.hasSeen("teams", activity.id)) return;
        if (this.queue.length >= (this.options.maxQueueSize ?? DEFAULT_MAX_QUEUE)) {
          this.queue.shift();
        }
        this.queue.push(activity);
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
    return drained.map((activity) => toInboundMessage(activity)).filter(isInbound);
  }

  async send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult> {
    const serviceUrl = this.serviceUrls.get(message.conversationId);
    if (!serviceUrl) {
      return { error: "没有这条会话的服务地址（Teams 的 serviceUrl 随 Activity 下发）", ok: false };
    }
    const parts = chunkChatBotText(message.text, this.capabilities.maxMessageChars);
    if (parts.length === 0) return { ok: true };
    let lastActivityId: string | undefined;
    for (const part of parts) {
      const result = await this.options.client.sendActivity({
        conversationId: message.conversationId,
        serviceUrl,
        text: part,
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
      lastActivityId = result.activityId ?? lastActivityId;
    }
    return { ok: true, ...(lastActivityId ? { messageId: lastActivityId } : {}) };
  }

  async acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void> {
    for (const message of messages) this.store.markSeen("teams", message.messageId);
  }

  private rememberServiceUrl(activity: TeamsActivity): void {
    const conversationId = activity.conversation?.id;
    const serviceUrl = activity.serviceUrl;
    if (conversationId && serviceUrl) this.serviceUrls.set(conversationId, serviceUrl);
  }
}

function isInbound(message: ChatBotInboundMessage | null): message is ChatBotInboundMessage {
  return message !== null;
}

function toInboundMessage(activity: TeamsActivity): ChatBotInboundMessage | null {
  // 只认消息：别的 Activity 类型（成员变更、卡片回调…）在契约里没有对应语义。
  if (activity.type !== undefined && activity.type !== "message") return null;
  // 机器人自己发的消息会回灌（`recipient` 就是自己）。
  if (activity.from?.id !== undefined && activity.from.id === activity.recipient?.id) return null;
  const conversationId = activity.conversation?.id;
  if (!conversationId) return null;

  const text = (activity.text ?? "").trim();
  const attachments = collectAttachments(activity);
  if (text.length === 0 && attachments.length === 0) return null;

  const conversationType = activity.conversation?.conversationType;
  const sentAtMs = activity.timestamp ? Date.parse(activity.timestamp) : undefined;
  return {
    attachments,
    conversationId,
    conversationKind: conversationType === "personal" ? "direct" : "group",
    messageId: activity.id ?? "",
    platform: "teams",
    sender: {
      id: activity.from?.aadObjectId ?? activity.from?.id ?? "unknown",
      ...(activity.from?.name ? { displayName: activity.from.name } : {}),
    },
    text,
    ...(Number.isFinite(sentAtMs ?? NaN) ? { sentAtMs: sentAtMs as number } : {}),
  };
}

function collectAttachments(activity: TeamsActivity): ChatBotAttachment[] {
  const attachments: ChatBotAttachment[] = [];
  for (const attachment of activity.attachments ?? []) {
    const contentType = attachment.contentType ?? "";
    const kind = contentType.startsWith("image/")
      ? "image"
      : contentType.startsWith("video/")
        ? "video"
        : contentType.startsWith("audio/")
          ? "audio"
          : "file";
    // 只交付引用：真正的下载要换一次性 URL，且 Teams 的附件有权限校验。
    attachments.push({
      kind,
      ...(attachment.name ? { fileName: attachment.name } : {}),
      ...(contentType ? { mimeType: contentType } : {}),
      url: `teams-attachment://${encodeURIComponent(attachment.name ?? contentType)}`,
    });
  }
  return attachments;
}
