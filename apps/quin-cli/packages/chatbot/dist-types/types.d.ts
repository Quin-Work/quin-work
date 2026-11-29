import type { ChatBotCard } from "./cards.js";
/**
 * 聊天机器人基座：平台无关的收发契约（PRD-Quin-Work.md FR-16）。
 *
 * 设计只有一条主线：**平台差异全部关在适配器里**。上层（路由器、会话桥）只认两种东西——
 * "一条来自某个会话的文本/附件"和"要发回某个会话的文本"——于是接第 2 到第 8 个平台时
 * 不需要改路由、鉴权或日志，只加一个适配器。
 *
 * 这里刻意不引任何平台 SDK：8 个平台里大多数只需要 REST + 长轮询/WebSocket，
 * 引 8 个 SDK 会把依赖体积、版本冲突与供应链面一起放大。适配器只依赖注入的 HTTP。
 */
/** PRD FR-16 要求的 8 个平台。名字是领域 id，不是 SDK 名。 */
export declare const CHATBOT_PLATFORMS: readonly ["telegram", "discord", "feishu", "lark", "dingtalk", "wecom", "teams", "whatsapp"];
export type ChatBotPlatform = (typeof CHATBOT_PLATFORMS)[number];
export declare function isChatBotPlatform(value: string): value is ChatBotPlatform;
export interface ChatBotSender {
    /** 平台内的用户 id；用于"谁能指挥这个 bot"的白名单判断。 */
    id: string;
    displayName?: string;
    /** 是否为该会话的机器人自己（有些平台会把 bot 自己的消息也回灌）。 */
    isBot?: boolean;
}
export interface ChatBotAttachment {
    kind: "image" | "file" | "audio" | "video";
    /** 平台可直接下载的地址（一次性签名地址在适配器里就应换成稳定引用）。 */
    url?: string;
    fileName?: string;
    mimeType?: string;
    sizeBytes?: number;
}
export interface ChatBotInboundMessage {
    platform: ChatBotPlatform;
    /** 会话（私聊/群/频道）在该平台的稳定 id。 */
    conversationId: string;
    /** 会话类型：私聊与群在权限与会话隔离上必须区别对待。 */
    conversationKind: "direct" | "group" | "channel";
    /** 平台内的消息 id，用于去重与回执。 */
    messageId: string;
    sender: ChatBotSender;
    /** 纯文本（`/command` 也从这里解析）；附件另放在 attachments。 */
    text: string;
    attachments: ChatBotAttachment[];
    /** 平台给的毫秒时间戳；缺省表示平台没提供。 */
    sentAtMs?: number;
    /** 被回复的那条消息 id（引用回复时存在）。 */
    replyToMessageId?: string;
}
export interface ChatBotOutboundMessage {
    conversationId: string;
    text: string;
    /** 需要分条发送时，适配器按平台上限切分，不需要上层关心。 */
    parseMode?: "text" | "markdown";
    replyToMessageId?: string;
    /**
     * 富卡片（FR-16.9）：与 `text` 同发时，`text` 是降级文案（基座渲染好的那份）。
     * 适配器只有在 `capabilities.supportsCards` 为真时才需要看它。
     */
    card?: ChatBotCard | undefined;
}
/**
 * 出站附件（FR-16.6 出站半边）。`url` 必须是**平台能拉取**的公网地址；
 * 字节流上传（multipart）是各适配器自己扩展的事，不进这个公共模型。
 */
export interface ChatBotOutboundAttachment {
    kind: "image" | "file" | "audio" | "video";
    url: string;
    fileName?: string;
    mimeType?: string;
    /** 附件的说明文字；平台支持时随附件发送，不支持时并入降级文本。 */
    caption?: string;
}
/** 出站附件的发送载荷（走 `sendAttachments` 的端口，与文本出站分开）。 */
export interface ChatBotAttachmentsOutboundMessage {
    conversationId: string;
    attachments: readonly ChatBotOutboundAttachment[];
    replyToMessageId?: string | undefined;
}
/** 卡片出站消息：走 `sendCard` 的载荷，与文本出站分开，避免"半卡半文"的含糊形态。 */
export interface ChatBotCardOutboundMessage {
    conversationId: string;
    card: ChatBotCard;
    /** 基座渲染好的降级文案；适配器发送失败要回退时用它，不必自己再渲染一遍。 */
    fallbackText?: string | undefined;
    replyToMessageId?: string | undefined;
}
export interface ChatBotSendResult {
    ok: boolean;
    /** 平台返回的消息 id；失败时缺省。 */
    messageId?: string;
    /** 失败原因原文（已归一化：网络/鉴权/限流/其它）。 */
    error?: string;
    /** 限流时平台要求的重试等待（秒）。 */
    retryAfterSeconds?: number;
}
/** 适配器能力声明：上层据此决定"能不能发图片/能不能流式编辑"，不靠平台名硬编码。 */
export interface ChatBotCapabilities {
    maxMessageChars: number;
    supportsEditMessage: boolean;
    supportsAttachments: boolean;
    /**
     * 是否具备原生卡片能力（FR-16.9）：Teams Adaptive Card、飞书/Lark 交互卡片、
     * 钉钉 actionCard、Telegram inline keyboard 算真支持；只能发 markdown/纯文本的
     * 平台如实填 false——基座会统一降级成纯文本，而不是发一条没人点得动的假卡。
     */
    supportsCards: boolean;
}
export interface ChatBotAdapter {
    platform: ChatBotPlatform;
    capabilities: ChatBotCapabilities;
    /**
     * 拉取一批新消息。**必须幂等**：同一个 offset 拉两次不能把同一条消息吐两次——
     * 去重责任在适配器（各平台的游标语义不同），上层不做兜底。
     */
    poll(signal?: AbortSignal): Promise<ChatBotInboundMessage[]>;
    send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult>;
    /**
     * 发送原生卡片（FR-16.9）。只在 `capabilities.supportsCards` 为真时需要实现；
     * 基座在调用前已经用 `planChatBotCard` 做过降级决策，这里只需拼平台载荷。
     */
    sendCard?(message: ChatBotCardOutboundMessage): Promise<ChatBotSendResult>;
    /**
     * 发送附件（FR-16.6 出站半边）。没实现的平台由调用方降级为
     * 「链接并入文本」——附件的 url 是公网地址，发链接至少让用户拿得到东西。
     */
    sendAttachments?(message: ChatBotAttachmentsOutboundMessage): Promise<ChatBotSendResult>;
    /** 确认已处理到某个位置，供适配器持久化游标。 */
    acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void>;
}
//# sourceMappingURL=types.d.ts.map