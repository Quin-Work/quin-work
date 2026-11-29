import { type CallbackServerFactory } from "../callback/http-endpoint.js";
import type { BotWebhookRegistrar } from "../webhook.js";
/**
 * WhatsApp 的入站 webhook 端点（PRD-Quin-Work.md FR-16）。
 *
 * 与企微 / Teams 一样，本机只监听 `127.0.0.1`，公网入口由用户自己转发。
 * 验签、握手与解析的全部判据都在 `createWhatsAppWebhookHandler`（FR-16.10）：
 * 自托管 server 的路由与这里的本地监听走**同一个处理函数**，两边才不会各验各的。
 * 本类只剩"接住 HTTP 四元组 + 计数"这一件事。
 */
export interface WhatsAppCallbackConfig {
    appSecret: string;
    /** 回调配置里自定义的校验串（GET 握手用）。 */
    verifyToken: string;
}
export interface WhatsAppCallbackServerOptions {
    config: WhatsAppCallbackConfig;
    host?: string;
    logger?: {
        info?(message: string): void;
        warn?(message: string): void;
    };
    port: number;
    serverFactory?: CallbackServerFactory;
    /** 自托管宿主的注册口（FR-16.10）；传入时构造即注册、stop 即注销。 */
    webhookRegistrar?: BotWebhookRegistrar | undefined;
}
export interface WhatsAppWebhookMessage {
    from?: string;
    id?: string;
    image?: {
        id?: string;
        mime_type?: string;
    };
    audio?: {
        id?: string;
        mime_type?: string;
    };
    document?: {
        filename?: string;
        id?: string;
        mime_type?: string;
    };
    text?: {
        body?: string;
    };
    timestamp?: string;
    type?: string;
    video?: {
        id?: string;
        mime_type?: string;
    };
}
export interface WhatsAppWebhookValue {
    contacts?: {
        profile?: {
            name?: string;
        };
        wa_id?: string;
    }[];
    messages?: WhatsAppWebhookMessage[];
    metadata?: {
        display_phone_number?: string;
        phone_number_id?: string;
    };
}
export declare function extractWhatsAppMessages(payload: unknown): WhatsAppWebhookValue[];
export declare class WhatsAppCallbackSource {
    private readonly options;
    private readonly endpoint;
    /** 判据全部在纯处理器里（FR-16.10）：本类只做 HTTP 适配与计数。 */
    private readonly handler;
    private handlers;
    private received;
    /** 本源是否已在宿主注册过（防止 stop 误摘同一平台其它源的注册）。 */
    private registeredWithHost;
    private started;
    constructor(options: WhatsAppCallbackServerOptions);
    start(handlers: {
        onMessage(value: WhatsAppWebhookValue): void;
    }): void;
    stop(): void;
    currentStatus(): {
        listening: boolean;
        port: number;
        received: number;
    };
    private handle;
}
//# sourceMappingURL=callback-server.d.ts.map