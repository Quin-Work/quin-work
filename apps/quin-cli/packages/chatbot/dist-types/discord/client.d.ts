/**
 * Discord REST 客户端（PRD-Quin-Work.md FR-16）。
 *
 * 与 Telegram 适配器同一条路线：只用 REST，不引 SDK。Discord 的两处差异必须处理对：
 * - **限流语义**：429 回包里 `retry_after` 是**秒（可能是小数）**，不是毫秒；
 * - **消息上限 2000 字符**（比 Telegram 的 4096 短），分条阈值由适配器声明给基座。
 *
 * 与其它平台一致的收口：错误必须带可操作原因（含平台原文与状态码），
 * 令牌永不进错误文本（Discord 用 `Authorization: Bot <token>`，最容易在日志里漏出去）。
 */
export interface DiscordHttpResponse {
    body: string;
    ok: boolean;
    status: number;
}
export type DiscordHttpRequest = (url: string, init: {
    body?: string;
    headers: Record<string, string>;
    method: string;
    signal?: AbortSignal;
}) => Promise<DiscordHttpResponse>;
export interface DiscordBotConfig {
    token: string;
    /** 覆盖 API 基址（自建反代/测试用）。 */
    apiBase?: string;
}
export declare const DISCORD_API_BASE = "https://discord.com/api/v10";
export declare const DISCORD_MAX_MESSAGE_CHARS = 2000;
export declare function createDiscordUrl(config: DiscordBotConfig, path: string): string;
/** 令牌脱敏：`Authorization: Bot xxx` 与裸 token 都抹掉。 */
export declare function redactDiscordToken(text: string): string;
export interface DiscordApiResult<T> {
    ok: boolean;
    result?: T;
    error?: string;
    retryAfterSeconds?: number;
}
export declare function callDiscord<T>(config: DiscordBotConfig, request: {
    body?: unknown;
    method: "GET" | "POST";
    path: string;
    signal?: AbortSignal;
}, deps: {
    request: DiscordHttpRequest;
}): Promise<DiscordApiResult<T>>;
export declare function sendDiscordMessage(config: DiscordBotConfig, message: {
    channelId: string;
    content: string;
}, deps: {
    request: DiscordHttpRequest;
}): Promise<DiscordApiResult<{
    id: string;
}>>;
export declare function getDiscordMe(config: DiscordBotConfig, deps: {
    request: DiscordHttpRequest;
}): Promise<DiscordApiResult<{
    id: string;
    username?: string;
}>>;
//# sourceMappingURL=client.d.ts.map