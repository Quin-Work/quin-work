import type { BotWebhookHandler } from "../webhook.js";
import { type WeComInboundMessage } from "./xml.js";
/**
 * 企业微信回调的**纯请求处理器**（FR-16.10：自托管 server 与本地监听共用）。
 *
 * 四条协议规矩（与 `WeComCallbackSource` 同一套判据，见它的文件头）：
 * GET 验证把 `echostr` 解密后**裸文本**返回；POST 只入队、立刻 200 空 body
 * （5 秒内必须应答）；签名不符 401、解密失败 400——非 200 才会让企微按失败处理；
 * 签名与时间戳 query 优先、body 兜底（新版协议变过）。
 */
export interface WeComWebhookHandlerOptions {
    config: {
        corpId: string;
        encodingAesKey: string;
        token: string;
    };
    /** 验签、解密、解析全部通过后，每条消息交给它一次。 */
    onMessage(message: WeComInboundMessage): void;
    logger?: {
        warn?(message: string): void;
    } | undefined;
}
export declare function createWeComWebhookHandler(options: WeComWebhookHandlerOptions): BotWebhookHandler;
//# sourceMappingURL=webhook.d.ts.map