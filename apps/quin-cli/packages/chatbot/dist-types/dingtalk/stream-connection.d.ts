import { type DingTalkBotConfig, type DingTalkHttpRequest } from "./client.js";
import type { DingTalkEventMessage, DingTalkEventSource } from "./adapter.js";
/**
 * 钉钉 **Stream 模式**长连接（PRD-Quin-Work.md FR-16）。
 *
 * 协议对着官方 SDK（`dingtalk-stream` 的 Node/Python/Go/Java 四份实现）核对过，这里手写等价逻辑：
 *
 * 1. `POST /v1.0/gateway/connections/open`（`{clientId, clientSecret, ua, subscriptions}`）拿
 *    `{endpoint, ticket}`，连 `endpoint?ticket=…`。**ticket 一次性**，所以每次重连都要重新取；
 * 2. 帧是**纯 JSON 文本帧**（不是 protobuf）：`{specVersion, type, headers, data}`，
 *    `type` ∈ SYSTEM / EVENT / CALLBACK，`data` 是**字符串**；
 * 3. 服务端会下发 `SYSTEM/ping`，**必须原样回包**（`code:200` + 原 headers + `data` 原样回传），
 *    不回就会被判为不可达；`SYSTEM/disconnect` 则是被踢/要求换连，回包后重连；
 * 4. 收到 CALLBACK 帧要**立刻回执**（`{code:200, headers:{contentType, messageId}, message:"OK", data:"{\"response\":…}"}`）——
 *    不回执平台约 60s 后重投；
 * 5. 重连退避 `min(1s × 2ⁿ + 抖动, 60s)`（与官方 Node SDK 同口径）。
 *
 * 一切外部依赖（HTTP、socket、定时器、时钟）都可注入，因此上面每条都能在测试里推时间验证。
 */
export interface DingTalkSocketHandlers {
    onClose(event?: {
        code?: number;
        reason?: string;
    }): void;
    onError(error: unknown): void;
    onMessage(payload: string): void;
    onOpen(): void;
}
export interface DingTalkSocketLike {
    close(code?: number, reason?: string): void;
    send(payload: string): void;
}
export type DingTalkSocketFactory = (url: string, handlers: DingTalkSocketHandlers) => DingTalkSocketLike;
export interface DingTalkStreamLogger {
    info?(message: string): void;
    warn?(message: string): void;
}
export interface DingTalkStreamOptions {
    clearTimeoutFn?: (handle: unknown) => void;
    config: DingTalkBotConfig;
    logger?: DingTalkStreamLogger;
    now?: () => number;
    request: DingTalkHttpRequest;
    setTimeoutFn?: (run: () => void, delayMs: number) => unknown;
    socketFactory?: DingTalkSocketFactory;
    /** 用户代理（平台侧用它做统计，缺省给一个中性值）。 */
    userAgent?: string;
}
export declare class DingTalkStreamConnection implements DingTalkEventSource {
    private readonly options;
    private handlers;
    private livenessHandle;
    private reconnectAttempts;
    private reconnectHandle;
    private socket;
    private started;
    constructor(options: DingTalkStreamOptions);
    start(handlers: {
        onMessage(message: DingTalkEventMessage): void;
    }): void;
    stop(): void;
    currentStatus(): {
        connected: boolean;
        reconnectAttempts: number;
    };
    private now;
    private setTimer;
    private clearTimer;
    private connectLoop;
    /** 取接入点：ticket 一次性，所以每次（重）连都要走一遍。 */
    private pullEndpoint;
    private openSocket;
    private handleOpen;
    /** 任何入站帧都算"连接还活着"——平台会周期性下发 KEEPALIVE / ping。 */
    private armLiveness;
    private handleFrame;
    private handleSystemFrame;
    private acknowledgeCallback;
    private acknowledgeEvent;
    private sendFrame;
    private handleClose;
    private scheduleReconnect;
    private teardownSocket;
}
/** CALLBACK 的 `data` 是一段 JSON 字符串，解出来就是机器人消息。 */
export declare function parseCallbackData(data: string | undefined): DingTalkEventMessage | null;
//# sourceMappingURL=stream-connection.d.ts.map