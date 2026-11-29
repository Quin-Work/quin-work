import type { ChatBotCursorStore } from "../cursor-store.js";
import type { ChatBotAdapter, ChatBotAttachment, ChatBotCapabilities, ChatBotInboundMessage, ChatBotOutboundMessage, ChatBotPlatform, ChatBotSendResult } from "../types.js";
import type { WhatsAppCallbackSource, WhatsAppWebhookMessage } from "./callback-server.js";
import { type WhatsAppClient } from "./client.js";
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
    template?: {
        languageCode: string;
        name: string;
    };
}
export declare class WhatsAppChatBotAdapter implements ChatBotAdapter {
    private readonly options;
    readonly platform: ChatBotPlatform;
    readonly capabilities: ChatBotCapabilities;
    private readonly queue;
    private readonly store;
    private started;
    constructor(options: WhatsAppAdapterOptions);
    start(): void;
    stop(): void;
    poll(): Promise<ChatBotInboundMessage[]>;
    send(message: ChatBotOutboundMessage): Promise<ChatBotSendResult>;
    /**
     * 用模板把一段文本发出去（超窗口兜底）。
     *
     * 变量超上限时**明确失败**：截断一段给人看的回复比拒绝更糟——用户会以为那就是完整答案。
     */
    private sendViaTemplate;
    acknowledge(messages: readonly ChatBotInboundMessage[]): Promise<void>;
}
/** 只交付引用（`whatsapp-media://<id>`），下载要另一套带令牌的接口。 */
export declare function readWhatsAppPayload(message: WhatsAppWebhookMessage): {
    attachments: ChatBotAttachment[];
    text: string;
};
//# sourceMappingURL=adapter.d.ts.map