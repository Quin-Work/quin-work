import type { ChatBotCursorStore } from "../cursor-store.js";
import type { ChatBotAdapter, ChatBotAttachment, ChatBotCapabilities, ChatBotInboundMessage, ChatBotOutboundMessage, ChatBotPlatform, ChatBotSendResult } from "../types.js";
import { type WeComClient } from "./client.js";
import type { WeComInboundMessage } from "./xml.js";
/**
 * 企业微信适配器（PRD-Quin-Work.md FR-16）。
 *
 * 与其它平台的**结构差异**：
 *
 * 1. 入站来自 **HTTP 回调**（不是长连接）：`WeComEventSource` 由本地回调监听实现，
 *    校验签名、解密、解析之后把消息推进队列；
 * 2. **只有单聊**：自建应用与成员的会话天生是一对一（群聊要另一套"群机器人"接口），
 *    所以 `conversationKind` 恒为 `direct`，`conversationId` 就是成员的 UserID；
 * 3. **回复走主动发送接口**（`message/send`，需要 AgentId）：回调必须在 5 秒内应答，
 *    而我们的回复要等模型跑完——所以回调立刻返回 200 空 body，回复另行主动发送。
 *    这也是官方文档对"处理慢"场景给出的建议做法。
 */
export interface WeComEventSource {
    start(handlers: {
        onMessage(message: WeComInboundMessage): void;
    }): void;
    stop(): void;
}
export interface WeComAdapterOptions {
    client: WeComClient;
    source: WeComEventSource;
    store?: ChatBotCursorStore;
    maxQueueSize?: number;
}
export declare class WeComChatBotAdapter implements ChatBotAdapter {
    private readonly options;
    readonly platform: ChatBotPlatform;
    readonly capabilities: ChatBotCapabilities;
    private readonly queue;
    private readonly store;
    private started;
    constructor(options: WeComAdapterOptions);
    start(): void;
    stop(): void;
    poll(): Promise<ChatBotInboundMessage[]>;
    send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult>;
    acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void>;
}
/** 只交付引用，不下载（与其它平台同一取舍）。 */
export declare function readWeComPayload(message: WeComInboundMessage): {
    attachments: ChatBotAttachment[];
    text: string;
};
//# sourceMappingURL=adapter.d.ts.map