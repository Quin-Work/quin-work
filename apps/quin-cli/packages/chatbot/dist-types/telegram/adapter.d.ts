import type { ChatBotAdapter, ChatBotCapabilities, ChatBotInboundMessage, ChatBotAttachmentsOutboundMessage, ChatBotOutboundMessage, ChatBotSendResult } from "../types.js";
import { type ChatBotCursorStore } from "../cursor-store.js";
import { type TelegramBotConfig, type TelegramHttpPost } from "./client.js";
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
export declare class TelegramChatBotAdapter implements ChatBotAdapter {
    readonly platform: "telegram";
    readonly capabilities: ChatBotCapabilities;
    private readonly store;
    private readonly post;
    private readonly config;
    constructor(options: TelegramAdapterOptions);
    poll(signal?: AbortSignal): Promise<ChatBotInboundMessage[]>;
    send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult>;
    sendAttachments(message: ChatBotAttachmentsOutboundMessage): Promise<ChatBotSendResult>;
    acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void>;
    private readOffset;
}
/** 拉取失败：带上平台要求的退避秒数，供长轮询循环决定等多久。 */
export declare class TelegramPollError extends Error {
    readonly retryAfterSeconds?: number | undefined;
    constructor(message: string, retryAfterSeconds?: number | undefined);
}
//# sourceMappingURL=adapter.d.ts.map