/**
 * WhatsApp Cloud API 客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP，零依赖。四处必须做对的地方（都在测试里钉住）：
 *
 * 1. **令牌是平台直接给的**，没有"换取"这一步：所以验凭据只能靠读一次号码信息；
 * 2. **24 小时客服窗口**：用户最后一条消息之后 24h 内才能发自由文本，超窗口必须用**模板消息**，
 *    平台回 `131047`。这不是网络故障，是"该换模板"——错误文案必须把这件事说清楚，
 *    否则用户只会反复重试；
 * 3. **错误藏在 `error` 对象里**：`{error: {message, code, fbtrace_id}}`，只看 HTTP 状态码会读错原因；
 * 4. **凭据不进日志**：访问令牌要抹掉。
 */
export interface WhatsAppHttpResponse {
    body: string;
    ok: boolean;
    status: number;
}
export type WhatsAppHttpRequest = (url: string, init: {
    body?: string;
    headers: Record<string, string>;
    method: string;
    signal?: AbortSignal;
}) => Promise<WhatsAppHttpResponse>;
export interface WhatsAppBotConfig {
    /** Meta 应用的 App Secret：用来校验入站 webhook 的 `X-Hub-Signature-256`。 */
    appSecret: string;
    /** 长期访问令牌。 */
    accessToken: string;
    /** 覆盖 API 基址（自建反代/测试用）。 */
    apiBase?: string;
    /** 业务号码 ID（发消息的路径参数）。 */
    phoneNumberId: string;
}
export declare const WHATSAPP_API_BASE = "https://graph.facebook.com";
/** Graph API 版本：固定在这里，升级是一次有意识的改动（新增字段/行为都跟着版本走）。 */
export declare const WHATSAPP_API_VERSION = "v21.0";
/** 自由文本上限：官方口径 4096 个字符。 */
export declare const WHATSAPP_MAX_MESSAGE_CHARS = 4096;
/**
 * 模板 body 变量的**单变量**字符上限（官方口径 1024）。
 *
 * 与自由文本的 4096 不同：超了整条发送会被拒，而截断一段给人看的回复比拒绝更糟，
 * 所以超限时宁可明确失败，也不静默截一半。
 */
export declare const WHATSAPP_TEMPLATE_PARAM_MAX_CHARS = 1024;
export declare const WHATSAPP_HTTP_TIMEOUT_MS = 15000;
/** 「超出 24 小时客服窗口」——需要改用模板消息，不是网络错误。 */
export declare const WHATSAPP_REENGAGEMENT_CODE = 131047;
export declare function resolveWhatsAppApiBase(config: WhatsAppBotConfig): string;
export declare function redactWhatsAppSecrets(text: string, config: {
    accessToken?: string;
}): string;
/** `hub.challenge` 的 GET 校验：`sha256=<hex>` 的 HMAC 验签。 */
export declare function computeWhatsAppSignature(rawBody: string, appSecret: string): string;
/**
 * 验签。长度不同直接判否（`timingSafeEqual` 会抛），比较用恒定时间实现。
 * 注意：**必须用原始 body**，不要用重新序列化过的 JSON——字节变了签名就对不上。
 */
export declare function verifyWhatsAppSignature(params: {
    appSecret: string;
    header: string | undefined;
    rawBody: string;
}): boolean;
interface WhatsAppEnvelope {
    error?: {
        code?: number;
        error_data?: {
            details?: string;
        };
        fbtrace_id?: string;
        message?: string;
        type?: string;
    };
    messages?: {
        id?: string;
    }[];
    [key: string]: unknown;
}
export interface WhatsAppCallOutcome<T> {
    ok: boolean;
    data?: T;
    error?: string;
    retryAfterSeconds?: number;
    /** 超出 24h 客服窗口：调用方应改用模板消息。 */
    needsTemplate?: boolean;
}
export declare function callWhatsApp<T extends WhatsAppEnvelope>(config: WhatsAppBotConfig, path: string, init: {
    body?: unknown;
    method: string;
    request: WhatsAppHttpRequest;
    signal?: AbortSignal;
    timeoutMs?: number;
}): Promise<WhatsAppCallOutcome<T>>;
export interface WhatsAppSendOutcome {
    ok: boolean;
    messageId?: string;
    error?: string;
    needsTemplate?: boolean;
}
export interface WhatsAppClient {
    sendText(params: {
        text: string;
        to: string;
    }, signal?: AbortSignal): Promise<WhatsAppSendOutcome>;
    /**
     * 模板消息：**超出 24 小时客服窗口后的唯一合法发送方式**（平台回 `131047` 就是在说这件事）。
     *
     * 参数只收最常用的一种形状：模板名 + 语言 + body 里的若干文本变量。
     * 头部/按钮变量、媒体头、快速回复都不在这里——它们各自需要模板侧的配合，
     * 先把"能发出去"这条主路走通，比提前覆盖所有模板形状更有价值。
     */
    sendTemplate(params: {
        bodyParameters?: readonly string[];
        languageCode: string;
        templateName: string;
        to: string;
    }, signal?: AbortSignal): Promise<WhatsAppSendOutcome>;
    verifyCredentials(signal?: AbortSignal): Promise<{
        ok: boolean;
        error?: string;
        displayPhone?: string;
    }>;
}
export declare function createWhatsAppClient(options: {
    config: WhatsAppBotConfig;
    request: WhatsAppHttpRequest;
}): WhatsAppClient;
export {};
//# sourceMappingURL=client.d.ts.map