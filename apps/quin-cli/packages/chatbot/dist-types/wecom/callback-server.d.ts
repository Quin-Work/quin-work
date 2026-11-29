import { type CallbackRequestLike, type CallbackResponseLike, type CallbackServerFactory } from "../callback/http-endpoint.js";
import type { BotWebhookRegistrar } from "../webhook.js";
import type { WeComEventSource } from "./adapter.js";
import type { WeComInboundMessage } from "./xml.js";
/**
 * 企业微信回调的**本地监听**（PRD-Quin-Work.md FR-16 的"连接"那一半）。
 *
 * 企微只能把回调推到**公网可达的 URL**，所以这一层的职责是"在本机把那个 URL 接住"：
 * 用户自己准备公网入口（反代 / 内网穿透 / 隧道），把 `/wecom/callback` 转发到这个端口。
 * 我们只监听 `127.0.0.1`（默认），不自己暴露公网。
 *
 * 验签、解密、解析的全部判据都在 `createWeComWebhookHandler`（FR-16.10）：
 * 自托管 server 的路由与这里的本地监听走**同一个处理函数**。本类只剩
 * "接住 HTTP 四元组 + 计数"这一件事。
 */
export interface WeComCallbackConfig {
    agentId?: number;
    corpId: string;
    encodingAesKey: string;
    /** 回调配置里自己填的 Token。 */
    token: string;
}
export interface WeComCallbackLogger {
    info?(message: string): void;
    warn?(message: string): void;
}
/** 传输层与 Teams 共用（见 `../callback/http-endpoint.js`）：这里只是别名。 */
export type WeComRequestLike = CallbackRequestLike;
export type WeComResponseLike = CallbackResponseLike;
export type WeComServerFactory = CallbackServerFactory;
export interface WeComCallbackServerOptions {
    config: WeComCallbackConfig;
    host?: string;
    logger?: WeComCallbackLogger;
    now?: () => number;
    port: number;
    serverFactory?: WeComServerFactory;
    /** 自托管宿主的注册口（FR-16.10）；传入时构造即注册、stop 即注销。 */
    webhookRegistrar?: BotWebhookRegistrar | undefined;
}
export declare class WeComCallbackSource implements WeComEventSource {
    private readonly options;
    private readonly endpoint;
    /** 判据全部在纯处理器里（FR-16.10）：本类只做 HTTP 适配与计数。 */
    private readonly handler;
    private handlers;
    private started;
    private verified;
    /** 本源是否已在宿主注册过（防止 stop 误摘同一平台其它源的注册）。 */
    private registeredWithHost;
    constructor(options: WeComCallbackServerOptions);
    start(handlers: {
        onMessage(message: WeComInboundMessage): void;
    }): void;
    stop(): void;
    currentStatus(): {
        listening: boolean;
        port: number;
        verified: number;
    };
    private handle;
}
/** 给被动回复用的一次性随机 nonce（8 字节十六进制）。 */
export declare function createWeComReplyNonce(): string;
//# sourceMappingURL=callback-server.d.ts.map