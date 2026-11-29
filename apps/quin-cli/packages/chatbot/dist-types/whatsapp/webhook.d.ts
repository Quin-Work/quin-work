import type { BotWebhookHandler } from "../webhook.js";
import { type WhatsAppCallbackConfig, type WhatsAppWebhookValue } from "./callback-server.js";
/**
 * WhatsApp webhook 的**纯请求处理器**（FR-16.10：自托管 server 与本地监听共用）。
 *
 * 三条 Meta 的规矩（与 `WhatsAppCallbackSource` 同一套判据，见它的文件头）：
 * GET 握手原样回 `hub.challenge`；POST 必须用**原始 body** 验 `X-Hub-Signature-256`；
 * 验完立刻 200（Meta 超时会重投），消息只入回调，回复走 Graph API 主动发送。
 *
 * 这个函数不做任何 IO、不建任何 server：自托管 server 拿它挂路由，
 * 本地端点拿它做 handler，测试拿它直接喂四元组。
 */
export interface WhatsAppWebhookHandlerOptions {
    config: WhatsAppCallbackConfig;
    /** 验签与解析都通过后，每个含消息的 `value` 交给它一次。 */
    onMessage(value: WhatsAppWebhookValue): void;
    logger?: {
        warn?(message: string): void;
    } | undefined;
}
export declare function createWhatsAppWebhookHandler(options: WhatsAppWebhookHandlerOptions): BotWebhookHandler;
//# sourceMappingURL=webhook.d.ts.map