/**
 * Telegram Bot API 客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST：`getUpdates`（长轮询）与 `sendMessage` 就够跑一个可用的 bot，
 * 因此不引任何 SDK——依赖越少，供应链面越小，跨平台打包也越省事。
 *
 * 三处必须做对的地方（都在测试里钉住）：
 * 1. **长轮询超时要大于平台侧等待**：`timeout` 参数让 Telegram 挂住连接 25s，
 *    客户端自己的超时必须更宽，否则每到点就断一次连接，看着像"网络不稳"；
 * 2. **429 要按 `retry_after` 退避**，而不是立刻重试——硬重试会把自己打进更长的限流；
 * 3. **游标只前移**：`getUpdates` 返回的 update_id 是单调的，回退会导致重复处理。
 */
import type { ChatBotOutboundAttachment } from "../types.js";
export interface TelegramHttpResponse {
    body: string;
    ok: boolean;
    status: number;
}
export type TelegramHttpPost = (url: string, body: string, init?: {
    signal?: AbortSignal;
}) => Promise<TelegramHttpResponse>;
export interface TelegramBotConfig {
    token: string;
    /** 覆盖 API 基址（自建反代/测试用）。 */
    apiBase?: string;
}
export interface TelegramUpdate {
    update_id: number;
    message?: {
        message_id: number;
        date?: number;
        text?: string;
        chat: {
            id: number | string;
            type: "private" | "group" | "supergroup" | "channel";
        };
        from?: {
            id: number | string;
            is_bot?: boolean;
            first_name?: string;
            username?: string;
        };
        reply_to_message?: {
            message_id: number;
        };
        photo?: {
            file_id: string;
            file_size?: number;
        }[];
        document?: {
            file_id: string;
            file_name?: string;
            mime_type?: string;
            file_size?: number;
        };
        voice?: {
            file_id: string;
            mime_type?: string;
            file_size?: number;
        };
        video?: {
            file_id: string;
            mime_type?: string;
            file_size?: number;
        };
    };
}
export interface TelegramApiEnvelope<T> {
    ok: boolean;
    result?: T;
    description?: string;
    error_code?: number;
    parameters?: {
        retry_after?: number;
    };
}
/** 平台侧挂起 25s 等新消息；客户端给它 10s 余量。 */
export declare const TELEGRAM_POLL_TIMEOUT_SECONDS = 25;
export declare const TELEGRAM_HTTP_TIMEOUT_MS = 35000;
export declare function createTelegramUrl(config: TelegramBotConfig, method: string): string;
/** 把 token 从任何要展示/落盘的字符串里抹掉：错误里常带完整 URL。 */
export declare function redactTelegramToken(text: string): string;
export declare function callTelegram<T>(config: TelegramBotConfig, method: string, payload: Record<string, unknown>, deps: {
    post: TelegramHttpPost;
    signal?: AbortSignal;
    timeoutMs?: number;
}): Promise<{
    ok: true;
    result: T;
} | {
    ok: false;
    error: string;
    retryAfterSeconds?: number;
}>;
/** 取一批新消息。`offset` 传上一次最大 update_id + 1，平台会把之前的分支确认为已处理。 */
export declare function getTelegramUpdates(config: TelegramBotConfig, offset: number | null, deps: {
    post: TelegramHttpPost;
    signal?: AbortSignal;
    timeoutMs?: number;
}): Promise<{
    ok: true;
    updates: TelegramUpdate[];
} | {
    ok: false;
    error: string;
    retryAfterSeconds?: number;
}>;
export declare function sendTelegramMessage(config: TelegramBotConfig, message: {
    chatId: string;
    text: string;
    replyToMessageId?: string;
}, deps: {
    post: TelegramHttpPost;
    signal?: AbortSignal;
}): Promise<{
    ok: true;
    messageId: string;
} | {
    ok: false;
    error: string;
    retryAfterSeconds?: number;
}>;
export declare function sendTelegramAttachment(config: TelegramBotConfig, message: {
    attachment: ChatBotOutboundAttachment;
    chatId: string;
}, deps: {
    post: TelegramHttpPost;
    signal?: AbortSignal;
}): Promise<{
    ok: true;
    messageId: string;
} | {
    ok: false;
    error: string;
    retryAfterSeconds?: number;
}>;
//# sourceMappingURL=client.d.ts.map