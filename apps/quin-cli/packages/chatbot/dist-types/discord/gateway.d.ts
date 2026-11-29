import type { DiscordGateway, DiscordGatewayMessage } from "./adapter.js";
/**
 * Discord Gateway 连接（PRD-Quin-Work.md FR-16）。
 *
 * Gateway 是 Discord 的 WebSocket 协议，**握手顺序不能错**，这也是这个文件存在的理由：
 *   1. 连上后服务端先发 `HELLO`（op 10，带 `heartbeat_interval`）；
 *   2. 客户端按该间隔发心跳（op 1，带最近一次 `s`），并检查是否收到 `HEARTBEAT_ACK`；
 *   3. 未握手过 → 发 `IDENTIFY`（op 2，含 token 与 intents）；已握手过 → 优先 `RESUME`（op 6，
 *      带 `session_id` + `seq`）以补齐断线期间的消息；
 *   4. `RECONNECT`（op 7）与 `INVALID_SESSION`（op 9，`d=false`）分别对应"重连"与"重新握手"。
 *
 * 三处最容易写错、因此被测试钉住的点：
 * - **心跳漏 ACK 必须主动重连**：只是继续发心跳会让连接"看着活着、其实收不到消息"；
 * - **RESUME 与 IDENTIFY 不能混**：用错会让断开期间的消息永久丢失；
 * - **心跳要带 `s`（最后序号）**：不带等于告诉服务端"我什么都没收到"。
 *
 * socket 由外部注入（浏览器 `WebSocket` / Node 的 `ws` / 测试假 socket），因此本模块不绑定运行环境。
 */
export interface DiscordGatewaySocketHandlers {
    onClose(event?: {
        code?: number;
        reason?: string;
    }): void;
    onError(error: unknown): void;
    onMessage(payload: string): void;
    onOpen(): void;
}
export interface DiscordGatewaySocketLike {
    close(code?: number, reason?: string): void;
    send(payload: string): void;
}
export type DiscordGatewaySocketFactory = (url: string, handlers: DiscordGatewaySocketHandlers) => DiscordGatewaySocketLike;
export interface DiscordGatewayOptions {
    token: string;
    socketFactory?: DiscordGatewaySocketFactory;
    /** 覆盖 Gateway URL（自建反代/测试用）。 */
    gatewayUrl?: string;
    /** 订阅的 intents：默认只订阅"读消息"所需的最小集合。 */
    intents?: number;
    backoff?: {
        baseMs?: number;
        capMs?: number;
        jitter?: number;
    };
    setTimeoutFn?: (run: () => void, delayMs: number) => unknown;
    clearTimeoutFn?: (handle: unknown) => void;
    logger?: {
        info: (...args: unknown[]) => void;
        warn: (...args: unknown[]) => void;
    };
}
export declare const DISCORD_GATEWAY_URL = "wss://gateway.discord.gg/?v=10&encoding=json";
/** Guilds + GuildMessages + DirectMessages + MessageContent（读内容必须带 MessageContent）。 */
export declare const DISCORD_DEFAULT_INTENTS: number;
export declare class DiscordGatewayClient implements DiscordGateway {
    private readonly options;
    private socket;
    private handlers;
    private heartbeatHandle;
    private reconnectHandle;
    private sessionId;
    private sequence;
    private heartbeatAcked;
    private attempt;
    private started;
    /** 已派发过的消息 id：断线重连后服务端可能重发，适配器那层也会去重，这里是第二道。 */
    private readonly dispatched;
    constructor(options: DiscordGatewayOptions);
    start(handlers: {
        onMessage(message: DiscordGatewayMessage): void;
    }): void;
    stop(): void;
    currentStatus(): {
        sessionId: string | null;
        sequence: number | null;
    };
    private connect;
    private handlePayload;
    private handshake;
    private startHeartbeat;
    private sendHeartbeat;
    private handleClose;
    private reconnect;
    private scheduleReconnect;
    private cancelHeartbeat;
    private cancelTimers;
}
/** 默认 socket 工厂：用运行环境的全局 `WebSocket`（Node 22+ 与浏览器都有）。 */
export declare const defaultDiscordSocketFactory: DiscordGatewaySocketFactory;
//# sourceMappingURL=gateway.d.ts.map