/**
 * 飞书 / Lark 开放平台客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP：`tenant_access_token`、发消息、回复消息、bot 信息。
 * 与 Telegram/Discord 客户端同一取舍——不引官方 SDK，依赖体积与供应链面都不值得。
 *
 * 四处必须做对的地方（都在测试里钉住）：
 * 1. **飞书把错误塞在 HTTP 200 里**：`{code, msg}`，`code !== 0` 就是失败。只看 HTTP 状态码
 *    会把"应用没开通机器人能力"当成成功；
 * 2. **负载位置各接口不同**：`im/v1/*` 在 `data` 里、`bot/v3/info` 在 `bot` 里、
 *    取令牌把 `tenant_access_token` 放在**顶层**。统一按信封原文返回，由调用方读自己那一层；
 * 3. **`content` 是 JSON 字符串**：`{"text": "…"}` 要字符串化后再放进 body，少一层转义平台就报参数错；
 * 4. **令牌缓存要提前刷新且并发去重**：到期那一刻才换会在并发发送时集体吃 401；
 *    一条长回复分 3 条时也不该换 3 次令牌。
 */
export interface FeishuHttpResponse {
    body: string;
    ok: boolean;
    status: number;
}
export type FeishuHttpRequest = (url: string, init: {
    body?: string;
    headers: Record<string, string>;
    method: string;
    signal?: AbortSignal;
}) => Promise<FeishuHttpResponse>;
export interface FeishuBotConfig {
    appId: string;
    appSecret: string;
    /** 覆盖 API 基址：Lark 国际站、自建反代、测试都用它。 */
    apiBase?: string;
}
export declare const FEISHU_API_BASE = "https://open.feishu.cn";
export declare const LARK_API_BASE = "https://open.larksuite.com";
/**
 * 单条上限：飞书真实上限远高于 4000，但基座出站统一夹在 `DEFAULT_MAX_MESSAGE_CHARS`。
 * 声明同一个值，避免"能力是 4096、实际只发 4000"的假象。
 */
export declare const FEISHU_MAX_MESSAGE_CHARS = 4000;
/** 到期前多久主动换令牌：留出一次网络往返 + 时钟偏差的余量。 */
export declare const FEISHU_TOKEN_REFRESH_MARGIN_MS = 60000;
export declare const FEISHU_HTTP_TIMEOUT_MS = 15000;
/** 飞书统一信封：`code === 0` 才是成功，负载位置各接口不同（见文件头注释）。 */
export interface FeishuEnvelope<T> {
    code?: number;
    msg?: string;
    /** `im/v1/*` 的负载。 */
    data?: T;
    /** `bot/v3/info` 的负载。 */
    bot?: T;
    /** 取令牌接口的凭据（顶层）。 */
    tenant_access_token?: string;
    expire?: number;
}
export interface FeishuCallOutcome<T> {
    ok: boolean;
    /** 成功时返回**信封原文**：负载在哪一层由调用方按接口决定。 */
    envelope?: FeishuEnvelope<T>;
    /** 归一化后的失败原因（已脱敏）。 */
    error?: string;
    /** 仅当平台明确要求等待时才有值；飞书限流口径不止一种，拿不到就如实留空。 */
    retryAfterSeconds?: number;
}
export declare function resolveFeishuApiBase(config: FeishuBotConfig): string;
/** 把凭据从任何要展示/落盘的字符串里抹掉：飞书错误文本可能带上请求体片段。 */
export declare function redactFeishuSecrets(text: string, config: {
    appSecret?: string;
}): string;
/**
 * 发一次业务请求并解信封。`path` 以 `/` 开头，直接拼在基址之后。
 * `auth` 为空表示这次不带 Bearer（只有取令牌那一次）。
 */
export declare function callFeishu<T>(config: FeishuBotConfig, path: string, init: {
    auth?: string;
    body?: unknown;
    method: string;
    request: FeishuHttpRequest;
    signal?: AbortSignal;
    timeoutMs?: number;
}): Promise<FeishuCallOutcome<T>>;
/** 取令牌自成一种结果：它的负载在信封顶层，与业务接口不同。 */
export interface FeishuTokenOutcome {
    ok: boolean;
    token?: string;
    error?: string;
}
export interface FeishuTenantTokenProvider {
    /** 取一个可用令牌；并发调用共享同一次换取请求。 */
    get(signal?: AbortSignal): Promise<FeishuTokenOutcome>;
}
/**
 * 令牌缓存：到期前 `FEISHU_TOKEN_REFRESH_MARGIN_MS` 主动换新。
 * `now` 可注入，否则"提前刷新"这条规则就只能靠等两小时来验证。
 */
export declare function createFeishuTenantTokenProvider(options: {
    config: FeishuBotConfig;
    now?: () => number;
    request: FeishuHttpRequest;
}): FeishuTenantTokenProvider;
export interface FeishuSendOutcome {
    ok: boolean;
    messageId?: string;
    error?: string;
    retryAfterSeconds?: number;
}
export interface FeishuMessagePayload {
    message_id?: string;
}
export interface FeishuBotInfo {
    name?: string;
    openId?: string;
}
/** `check` 专用结果：把平台的 `open_id` 归一成 camelCase，调用方不用记字段拼法。 */
export interface FeishuBotInfoOutcome {
    ok: boolean;
    name?: string;
    openId?: string;
    error?: string;
}
export interface FeishuClient {
    getBotInfo(signal?: AbortSignal): Promise<FeishuBotInfoOutcome>;
    replyText(params: {
        messageId: string;
        text: string;
    }, signal?: AbortSignal): Promise<FeishuSendOutcome>;
    sendText(params: {
        chatId: string;
        text: string;
    }, signal?: AbortSignal): Promise<FeishuSendOutcome>;
    /** 发送交互卡片（FR-16.9）：`card` 是已拼好的飞书卡片 JSON（见 feishu/cards.ts）。 */
    sendInteractive(params: {
        card: Record<string, unknown>;
        chatId: string;
    }, signal?: AbortSignal): Promise<FeishuSendOutcome>;
}
/** 会话 id 一律按 `chat_id` 传：它是入站事件里最稳定的会话标识。 */
export declare function createFeishuClient(options: {
    config: FeishuBotConfig;
    now?: () => number;
    request: FeishuHttpRequest;
}): FeishuClient;
//# sourceMappingURL=client.d.ts.map