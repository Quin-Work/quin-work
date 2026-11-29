import type { ChatBotCursorStore } from "../cursor-store.js";
import type { ChatBotAdapter, ChatBotAttachment, ChatBotCapabilities, ChatBotInboundMessage, ChatBotOutboundMessage, ChatBotPlatform, ChatBotSendResult } from "../types.js";
import { type DingTalkHttpRequest } from "./client.js";
/**
 * 钉钉适配器（PRD-Quin-Work.md FR-16）。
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
    text?: {
        content?: string;
    };
    content?: Record<string, unknown>;
}
/** 注入的事件来源：Stream 长连接实现方负责建连/回执/重连，这里只要求"把消息交给我"。 */
export interface DingTalkEventSource {
    start(handlers: {
        onMessage(message: DingTalkEventMessage): void;
    }): void;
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
export declare class DingTalkChatBotAdapter implements ChatBotAdapter {
    private readonly options;
    readonly platform: ChatBotPlatform;
    readonly capabilities: ChatBotCapabilities;
    private readonly now;
    private readonly queue;
    private readonly store;
    private started;
    private readonly webhooks;
    constructor(options: DingTalkAdapterOptions);
    start(): void;
    stop(): void;
    poll(): Promise<ChatBotInboundMessage[]>;
    send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult>;
    acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void>;
    /** 按会话记住回复地址（同一条会话的多次入站会刷新它）。 */
    private rememberWebhook;
    private toInboundMessage;
}
/**
 * 把钉钉的 `msgtype` + `content` 变成文本与附件引用。
 * 文本**要 trim**：钉钉常在群里把 "@机器人 " 的余留空格留在 `text.content` 前，
 * 不 trim 的话 `/new` 这类命令永远解析不到。
 */
export declare function readDingTalkPayload(message: DingTalkEventMessage): {
    text: string;
    attachments: ChatBotAttachment[];
};
//# sourceMappingURL=adapter.d.ts.map