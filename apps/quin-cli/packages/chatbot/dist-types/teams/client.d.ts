/**
 * Microsoft Teams / Bot Framework 客户端（PRD-Quin-Work.md FR-16）。
 *
 * 只用 REST + 注入的 HTTP，零依赖。四处必须做对的地方（都在测试里钉住）：
 *
 * 1. **令牌是 OAuth2 client_credentials**：`POST https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token`，
 *    body 是 `application/x-www-form-urlencoded`（不是 JSON），scope 固定 `.default`；
 * 2. **发消息要回到 Activity 里带来的 `serviceUrl`**：Bot Framework 的会话地址是**每条 Activity 自带的**，
 *    不是全局常量——写死 `https://smba.trafficmanager.net/...` 换租户就废；
 * 3. **限流是 429 + `Retry-After`（秒）**：Bot Framework 明确会给这个头，照它退避；
 * 4. **凭据不进日志**：App Secret 与 access_token 都要抹掉。
 *
 * 注意：Teams 的机器人能力需要在 Azure 侧注册并**等待平台审核**（PRD 的「待平台审核」状态）。
 * 这里交付的是客户端与适配器本身——配置可填、连接测试会给明确原因，审核通过后无需改代码即可用。
 */
export interface TeamsHttpResponse {
    body: string;
    headers?: Record<string, string>;
    ok: boolean;
    status: number;
}
export type TeamsHttpRequest = (url: string, init: {
    body?: string;
    headers: Record<string, string>;
    method: string;
    signal?: AbortSignal;
}) => Promise<TeamsHttpResponse>;
export interface TeamsBotConfig {
    /** Azure 应用（机器人）的 App ID。 */
    appId: string;
    /** 应用密码（client secret）。 */
    appSecret: string;
    /** 租户 id；单租户应用填具体值，多租户可用 `botframework.com`。 */
    tenantId: string;
    /** 覆盖登录基址（自建反代/测试用）。 */
    loginBase?: string;
}
export declare const TEAMS_LOGIN_BASE = "https://login.microsoftonline.com";
export declare const TEAMS_BOT_SCOPE = "https://api.botframework.com/.default";
/** Teams 消息上限远大于此；与基座夹紧值一致，避免出现"声明很大、实际发不出去"。 */
export declare const TEAMS_MAX_MESSAGE_CHARS = 4000;
export declare const TEAMS_TOKEN_REFRESH_MARGIN_MS = 300000;
export declare const TEAMS_HTTP_TIMEOUT_MS = 15000;
export declare function resolveTeamsLoginBase(config: TeamsBotConfig): string;
export declare function redactTeamsSecrets(text: string, config: {
    appSecret?: string;
}): string;
export interface TeamsTokenOutcome {
    ok: boolean;
    token?: string;
    error?: string;
}
export interface TeamsTokenProvider {
    get(signal?: AbortSignal): Promise<TeamsTokenOutcome>;
}
/** OAuth2 client_credentials：body 必须是表单编码，不是 JSON。 */
export declare function fetchTeamsToken(config: TeamsBotConfig, deps: {
    request: TeamsHttpRequest;
    signal?: AbortSignal;
}): Promise<TeamsTokenOutcome>;
export declare function createTeamsTokenProvider(options: {
    config: TeamsBotConfig;
    now?: () => number;
    request: TeamsHttpRequest;
}): TeamsTokenProvider;
export interface TeamsSendOutcome {
    ok: boolean;
    activityId?: string;
    error?: string;
    retryAfterSeconds?: number;
}
export interface TeamsClient {
    sendActivity(params: {
        conversationId: string;
        serviceUrl: string;
        text: string;
    }, signal?: AbortSignal): Promise<TeamsSendOutcome>;
    verifyCredentials(signal?: AbortSignal): Promise<{
        ok: boolean;
        error?: string;
    }>;
}
export declare function createTeamsClient(options: {
    config: TeamsBotConfig;
    now?: () => number;
    request: TeamsHttpRequest;
}): TeamsClient;
//# sourceMappingURL=client.d.ts.map