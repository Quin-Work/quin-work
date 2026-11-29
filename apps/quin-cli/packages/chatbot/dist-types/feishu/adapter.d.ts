import type { ChatBotCursorStore } from "../cursor-store.js";
import type { ChatBotCardOutboundMessage } from "../types.js";
import type { ChatBotAdapter, ChatBotAttachment, ChatBotCapabilities, ChatBotInboundMessage, ChatBotOutboundMessage, ChatBotPlatform, ChatBotSendResult } from "../types.js";
import { type FeishuClient } from "./client.js";
/**
 * 飞书 / Lark 适配器（PRD-Quin-Work.md FR-16）。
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
        sender_id?: {
            open_id?: string;
            union_id?: string;
            user_id?: string;
        };
        sender_type?: string;
    };
}
/** 注入的事件来源：长连接实现方负责建连/心跳/重连，这里只要求"把事件交给我"。 */
export interface FeishuEventSource {
    start(handlers: {
        onMessage(message: FeishuEventMessage): void;
    }): void;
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
export declare class FeishuChatBotAdapter implements ChatBotAdapter {
    private readonly options;
    readonly platform: Extract<ChatBotPlatform, "feishu" | "lark">;
    readonly capabilities: ChatBotCapabilities;
    private readonly queue;
    private readonly store;
    private started;
    constructor(options: FeishuAdapterOptions);
    /** 连接事件来源并开始收消息（宿主在启动 bot 时调用一次）。 */
    start(): void;
    stop(): void;
    /** 取走队列里的消息（与其它适配器一致：取一次就不再重复吐）。 */
    poll(): Promise<ChatBotInboundMessage[]>;
    send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult>;
    sendCard(message: ChatBotCardOutboundMessage): Promise<ChatBotSendResult>;
    acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void>;
    /**
     * 引用回复失败就退回普通发送：消息过旧、bot 当时不可见、原消息被撤回都会让 reply 失败，
     * 而用户要的是"这句话发出去"，不是"一定要带着引用发出去"。
     */
    private sendWithReplyFallback;
    private toInboundMessage;
}
/**
 * 把飞书的 `message_type` + JSON 字符串 content 变成文本与附件引用。
 *
 * 附件只交付**引用**（`feishu-image://<key>` / `feishu-file://<key>`），不下载：
 * 下载要换一次性 URL、还要考虑磁盘与权限，那是上层按需做的事（与 Telegram 同一取舍）。
 */
export declare function parseFeishuContent(messageType: string | undefined, content: string | undefined): {
    text: string;
    attachments: ChatBotAttachment[];
};
export declare function stripMentionPlaceholders(text: string): string;
//# sourceMappingURL=adapter.d.ts.map