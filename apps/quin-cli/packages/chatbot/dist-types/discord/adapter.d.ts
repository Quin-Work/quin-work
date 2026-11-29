import type { ChatBotAdapter, ChatBotCapabilities, ChatBotInboundMessage, ChatBotOutboundMessage, ChatBotSendResult } from "../types.js";
import type { ChatBotCursorStore } from "../cursor-store.js";
import { type DiscordBotConfig, type DiscordHttpRequest } from "./client.js";
/**
 * Discord 适配器（PRD-Quin-Work.md FR-16）。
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
    author?: {
        id: string;
        username?: string;
        bot?: boolean;
    };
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
    start(handlers: {
        onMessage(message: DiscordGatewayMessage): void;
    }): void;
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
export declare class DiscordChatBotAdapter implements ChatBotAdapter {
    private readonly options;
    readonly platform: "discord";
    readonly capabilities: ChatBotCapabilities;
    private readonly queue;
    private readonly store;
    private started;
    constructor(options: DiscordAdapterOptions);
    /** 连接 Gateway 并开始收消息（宿主在启动 bot 时调用一次）。 */
    start(): void;
    stop(): void;
    /** 取走队列里的消息（与 Telegram 的 `poll` 语义一致：取一次就不再重复吐）。 */
    poll(): Promise<ChatBotInboundMessage[]>;
    send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult>;
    acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void>;
}
/** 按 Discord 的硬上限分条；优先在换行处切，切不动就硬切（绝不丢字）。 */
export declare function splitForDiscord(text: string, maxChars?: number): string[];
//# sourceMappingURL=adapter.d.ts.map