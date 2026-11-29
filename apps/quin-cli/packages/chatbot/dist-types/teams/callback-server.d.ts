import { type CallbackServerFactory } from "../callback/http-endpoint.js";
import type { BotWebhookRegistrar } from "../webhook.js";
import type { TeamsActivity, TeamsEventSource } from "./adapter.js";
import type { BotFrameworkJwtVerifier } from "./jwt-verifier.js";
/**
 * Teams 的**本地回调端点**（PRD-Quin-Work.md FR-16）。
 *
 * Bot Framework 把 Activity POST 到机器人配置里的 messaging endpoint（公网 HTTPS），
 * 所以这里和企业微信一样：本机只监听 `127.0.0.1`，公网入口由用户自己转发过来。
 *
 * 验签、解析与应答的全部判据都在 `createTeamsWebhookHandler`（FR-16.10）：
 * 自托管 server 的路由与这里的本地监听走**同一个处理函数**。本类只剩
 * "接住 HTTP 四元组 + 计数"这一件事。
 */
export interface TeamsCallbackServerOptions {
    /** 机器人自己的 App ID；配了它就**强制验签**（见文件头）。 */
    appId?: string;
    /** 取 JWKS 的注入点（测试喂本地密钥；缺省走 fetch）。 */
    fetchJson?: (url: string) => Promise<unknown>;
    /** 直接注入验签器（测试用），优先于 appId + fetchJson。 */
    jwtVerifier?: BotFrameworkJwtVerifier;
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
export declare class TeamsCallbackSource implements TeamsEventSource {
    private readonly options;
    private readonly endpoint;
    /** 判据全部在纯处理器里（FR-16.10）：本类只做 HTTP 适配与计数。 */
    private readonly handler;
    private handlers;
    private received;
    private started;
    /** 本源是否已在宿主注册过（防止 stop 误摘同一平台其它源的注册）。 */
    private registeredWithHost;
    constructor(options: TeamsCallbackServerOptions);
    start(handlers: {
        onMessage(activity: TeamsActivity): void;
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