/**
 * 钉钉开放平台客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP，与 Telegram / Discord / 飞书同一取舍：不引官方 SDK。
 *
 * 四处必须做对的地方（都在测试里钉住）：
 * 1. **两套错误形状**：新版 v1.0 是 `{code, message}`，老 oapi（sessionWebhook 回复）是
 *    `{errcode, errmsg}`，`errcode: 0` 才是成功——只看 HTTP 状态码会把失败当成功；
 * 2. **返回键名两套**：`/v1.0/oauth2/accessToken` 给 `accessToken`/`expireIn`（驼峰），
 *    老接口给 `access_token`/`expires_in`（下划线）。写混了就是"令牌永远是空"；
 * 3. **令牌缓存 + 提前刷新**：官方 Python SDK 留 5 分钟余量，这里沿用同一口径；
 *    并发取用共享在途请求，避免一条长回复分 N 条就换 N 次令牌；
 * 4. **凭据不进日志/错误文本**：appSecret 与 accessToken 都要抹掉。
 *
 * 回复消息走 **sessionWebhook**（钉钉在每条入站消息里给的临时回复地址，直接 POST、不需要令牌），
 * 这是官方各语言 SDK 的默认路径；需要长期主动推送时才用 REST（那是另一套权限，未做，见 SPEC）。
 */
export interface DingTalkHttpResponse {
    body: string;
    ok: boolean;
    status: number;
}
export type DingTalkHttpRequest = (url: string, init: {
    body?: string;
    headers: Record<string, string>;
    method: string;
    signal?: AbortSignal;
}) => Promise<DingTalkHttpResponse>;
export interface DingTalkBotConfig {
    appKey: string;
    appSecret: string;
    /** 覆盖 API 基址（自建反代/测试用）。 */
    apiBase?: string;
}
export declare const DINGTALK_API_BASE = "https://api.dingtalk.com";
export declare const DINGTALK_GATEWAY_PATH = "/v1.0/gateway/connections/open";
export declare const DINGTALK_TOKEN_PATH = "/v1.0/oauth2/accessToken";
/** 机器人消息 topic（订阅与回调都用它）。 */
export declare const DINGTALK_BOT_MESSAGE_TOPIC = "/v1.0/im/bot/messages/get";
/**
 * 单条上限：钉钉文档站不可达，真实上限**未能核实**；这里取与基座夹紧值（4000）一致的口径，
 * 宁可早分条，也不要让超长消息被平台整条拒掉。
 */
export declare const DINGTALK_MAX_MESSAGE_CHARS = 4000;
/** 到期前多久换令牌：与官方 Python SDK 的 5 分钟余量一致。 */
export declare const DINGTALK_TOKEN_REFRESH_MARGIN_MS = 300000;
export declare const DINGTALK_HTTP_TIMEOUT_MS = 15000;
export interface DingTalkCallOutcome<T> {
    ok: boolean;
    data?: T;
    error?: string;
    /** 仅当平台明确要求等待时才有值。 */
    retryAfterSeconds?: number;
}
export declare function resolveDingTalkApiBase(config: DingTalkBotConfig): string;
/** 把凭据从任何要展示/落盘的字符串里抹掉。 */
export declare function redactDingTalkSecrets(text: string, config: {
    appSecret?: string;
}): string;
export declare function callDingTalk<T extends Record<string, unknown>>(config: DingTalkBotConfig, path: string, init: {
    auth?: string;
    body?: unknown;
    headers?: Record<string, string>;
    method: string;
    request: DingTalkHttpRequest;
    signal?: AbortSignal;
    timeoutMs?: number;
}): Promise<DingTalkCallOutcome<T>>;
/** 直接 POST 到 sessionWebhook：不走 API 基址、也不需要令牌。 */
export declare function postDingTalkWebhook(webhookUrl: string, body: unknown, deps: {
    request: DingTalkHttpRequest;
    signal?: AbortSignal;
}): Promise<DingTalkCallOutcome<Record<string, unknown>>>;
/** 取令牌自成一种结果（成功时只需要那个字符串）。 */
export interface DingTalkTokenOutcome {
    ok: boolean;
    token?: string;
    error?: string;
}
export interface DingTalkTokenProvider {
    /** 取一个可用令牌；并发调用共享同一次换取请求。 */
    get(signal?: AbortSignal): Promise<DingTalkTokenOutcome>;
}
export declare function createDingTalkTokenProvider(options: {
    config: DingTalkBotConfig;
    now?: () => number;
    request: DingTalkHttpRequest;
}): DingTalkTokenProvider;
export interface DingTalkClient {
    /** 取令牌成功即证明 appKey/appSecret 有效（钉钉没有更便宜的"我是谁"接口）。 */
    verifyCredentials(signal?: AbortSignal): Promise<{
        ok: boolean;
        error?: string;
    }>;
}
export declare function createDingTalkClient(options: {
    config: DingTalkBotConfig;
    now?: () => number;
    request: DingTalkHttpRequest;
}): DingTalkClient;
//# sourceMappingURL=client.d.ts.map