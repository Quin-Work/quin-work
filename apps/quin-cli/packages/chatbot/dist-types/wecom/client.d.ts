/**
 * 企业微信客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP。四处必须做对的地方（都在测试里钉住）：
 *
 * 1. **成功判据是 `errcode === 0`**，不是 HTTP 状态码——企微把业务错误也放在 200 里；
 *    官方明确要求"根据 errcode 判断，不要依赖 errmsg 匹配"（errmsg 会调整）；
 * 2. **`42001`（access_token 过期）要透明重取一次**：平台会提前失效令牌，
 *    不重试就会在"刚换过的令牌"上莫名失败；
 * 3. **限流按错误码退避**：`45009` 分钟级拦截 60 秒、小时级 60 分钟，`45033` 并发超限。
 *    企微**不在响应头里给 `Retry-After`**（官方文档与各家 SDK 都没有），所以这里按码给保守值；
 * 4. **凭据不进日志**：corpsecret 与 access_token 都要抹掉。
 */
export interface WeComHttpResponse {
    body: string;
    ok: boolean;
    status: number;
}
export type WeComHttpRequest = (url: string, init: {
    body?: string;
    headers: Record<string, string>;
    method: string;
    signal?: AbortSignal;
}) => Promise<WeComHttpResponse>;
export interface WeComBotConfig {
    /** 企业 ID。 */
    corpId: string;
    /** 自建应用的 Secret。 */
    corpSecret: string;
    /** 自建应用的 AgentId（主动发消息必填）。 */
    agentId: number;
    /** 覆盖 API 基址（自建反代/测试用）。 */
    apiBase?: string;
}
export declare const WECOM_API_BASE = "https://qyapi.weixin.qq.com";
/**
 * 单条上限：官方文档写的是 **2048 字节**（超过会被静默截断）。
 * 这里比基座的 4000 字符夹紧值更严，按字节算——中文一个字 3 字节。
 */
export declare const WECOM_MAX_MESSAGE_BYTES = 2048;
export declare const WECOM_TOKEN_REFRESH_MARGIN_MS = 300000;
export declare const WECOM_HTTP_TIMEOUT_MS = 15000;
/** 令牌过期错误码：透明重取一次。 */
export declare const WECOM_TOKEN_EXPIRED_CODE = 42001;
export declare function resolveWeComApiBase(config: WeComBotConfig): string;
export declare function redactWeComSecrets(text: string, config: {
    corpSecret?: string;
}): string;
export interface WeComCallOutcome<T> {
    ok: boolean;
    data?: T;
    error?: string;
    retryAfterSeconds?: number;
}
interface WeComEnvelope {
    errcode?: number;
    errmsg?: string;
    [key: string]: unknown;
}
/** 发一次业务请求并判 errcode。`query` 会拼在 path 后（含 access_token）。 */
export declare function callWeCom<T extends WeComEnvelope>(config: WeComBotConfig, path: string, init: {
    body?: unknown;
    method: string;
    request: WeComHttpRequest;
    signal?: AbortSignal;
    timeoutMs?: number;
}): Promise<WeComCallOutcome<T>>;
export interface WeComTokenOutcome {
    ok: boolean;
    token?: string;
    error?: string;
}
export interface WeComTokenProvider {
    get(signal?: AbortSignal): Promise<WeComTokenOutcome>;
    /** 令牌被平台提前失效时把手里的缓存作废（下一次 `get` 会重取）。 */
    invalidate(): void;
}
export declare function createWeComTokenProvider(options: {
    config: WeComBotConfig;
    now?: () => number;
    request: WeComHttpRequest;
}): WeComTokenProvider;
export interface WeComSendOutcome {
    ok: boolean;
    messageId?: string;
    error?: string;
    retryAfterSeconds?: number;
    /** 部分接收人不在可见范围时平台会照发并回报这些 id。 */
    invalidUser?: string;
}
export interface WeComClient {
    sendText(params: {
        text: string;
        toUser: string;
    }, signal?: AbortSignal): Promise<WeComSendOutcome>;
    verifyCredentials(signal?: AbortSignal): Promise<{
        ok: boolean;
        error?: string;
    }>;
}
export declare function createWeComClient(options: {
    config: WeComBotConfig;
    now?: () => number;
    request: WeComHttpRequest;
}): WeComClient;
/**
 * 按**字节**分条（企微的上限是 2048 字节，中文一个字 3 字节）。
 * 先按字符粗切再回退到字节边界，避免把一个多字节字符切成乱码。
 */
export declare function splitForWeCom(text: string, maxBytes?: number): string[];
export {};
//# sourceMappingURL=client.d.ts.map