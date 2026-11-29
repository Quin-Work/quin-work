import type { ChatBotCursorStore } from "../cursor-store.js";
import type { ChatBotAdapter, ChatBotCapabilities, ChatBotInboundMessage, ChatBotOutboundMessage, ChatBotPlatform, ChatBotSendResult } from "../types.js";
import { type TeamsClient } from "./client.js";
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
    conversation?: {
        conversationType?: string;
        id?: string;
        name?: string;
    };
    from?: {
        aadObjectId?: string;
        id?: string;
        name?: string;
    };
    id?: string;
    locale?: string;
    recipient?: {
        id?: string;
        name?: string;
    };
    serviceUrl?: string;
    text?: string;
    timestamp?: string;
    type?: string;
    attachments?: {
        content?: unknown;
        contentType?: string;
        name?: string;
    }[];
}
export interface TeamsEventSource {
    start(handlers: {
        onMessage(activity: TeamsActivity): void;
    }): void;
    stop(): void;
}
export interface TeamsAdapterOptions {
    client: TeamsClient;
    source: TeamsEventSource;
    store?: ChatBotCursorStore;
    maxQueueSize?: number;
}
export declare class TeamsChatBotAdapter implements ChatBotAdapter {
    private readonly options;
    readonly platform: ChatBotPlatform;
    readonly capabilities: ChatBotCapabilities;
    private readonly queue;
    private readonly store;
    private started;
    private readonly serviceUrls;
    constructor(options: TeamsAdapterOptions);
    start(): void;
    stop(): void;
    poll(): Promise<ChatBotInboundMessage[]>;
    send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult>;
    acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void>;
    private rememberServiceUrl;
}
//# sourceMappingURL=adapter.d.ts.map