import { type FeishuBotConfig, type FeishuHttpRequest } from "./client.js";
import type { FeishuEventMessage, FeishuEventSource } from "./adapter.js";
import { type FeishuSocketFactory } from "./socket.js";
export type { FeishuSocketFactory, FeishuSocketHandlers, FeishuSocketLike } from "./socket.js";
/**
 * 飞书 / Lark 长连接（事件订阅的 WebSocket 通道，PRD-Quin-Work.md FR-16）。
 *
 * 协议要点全部对着官方 SDK（`@larksuiteoapi/node-sdk`）核对过，这里手写等价逻辑：
 *
 * 1. `POST /callback/ws/endpoint`（body `{AppID, AppSecret}`）拿到 WSS 地址与
 *    `ClientConfig`（心跳间隔/重连次数/重连间隔/抖动，单位都是秒）；
 * 2. 连上之后**不需要**握手帧：客户端按间隔发**控制帧 ping**，服务端回 **pong**，
 *    pong 的 payload 带新的 ClientConfig，要采纳（平台会动态调整）；
 * 3. 事件是**数据帧**（`method: 1`，头里 `type: event`），可能**分片**（`sum`/`seq`），
 *    要拼回完整 JSON 再交给上层（拼装在 `fragments.ts`）；
 * 4. 数据帧必须**回执**：把同一帧原样发回、payload 换成 `{"code":200}`——
 *    不回执平台会重发同一条消息；
 * 5. **存活判定**：发过 ping 之后若一段时间内没有任何入站帧，就主动断开重连。
 *    只发心跳而不检查回执，会让连接"看着活着"却收不到消息。
 *
 * 重连节奏**用平台给的值**（`ReconnectInterval` + `ReconnectNonce` 抖动），
 * 不做指数放大：这份策略是平台下发的，擅自拉长/缩短只会换来限流。
 *
 * 一切外部依赖（HTTP、socket、定时器、时钟）都可注入，因此上面每条规则都能在测试里推时间验证。
 */
export interface FeishuConnectConfig {
    pingIntervalMs: number;
    reconnectCount: number;
    reconnectIntervalMs: number;
    reconnectNonceMs: number;
    serviceId: number;
    url: string;
}
export interface FeishuLongConnectionLogger {
    info?(message: string): void;
    warn?(message: string): void;
}
export interface FeishuLongConnectionOptions {
    clearTimeoutFn?: (handle: unknown) => void;
    config: FeishuBotConfig;
    logger?: FeishuLongConnectionLogger;
    now?: () => number;
    request: FeishuHttpRequest;
    setTimeoutFn?: (run: () => void, delayMs: number) => unknown;
    socketFactory?: FeishuSocketFactory;
}
export declare class FeishuLongConnection implements FeishuEventSource {
    private readonly options;
    private connectConfig;
    private readonly fragments;
    private handlers;
    private livenessHandle;
    private pingHandle;
    private reconnectAttempts;
    private reconnectHandle;
    private socket;
    private started;
    constructor(options: FeishuLongConnectionOptions);
    start(handlers: {
        onMessage(message: FeishuEventMessage): void;
    }): void;
    stop(): void;
    /** 连接状态供宿主观察（心跳间隔会随平台的 pong 变化）。 */
    currentStatus(): {
        connected: boolean;
        pingIntervalMs: number;
        reconnectAttempts: number;
    };
    private now;
    private setTimer;
    private clearTimer;
    /** 取连接配置再连；失败就按重连策略排下一次（连接问题不该杀死 bot 进程）。 */
    private connectLoop;
    private pullConnectConfig;
    /** ClientConfig 的键来自平台（秒）；缺项保持上一份配置——平台只给变化的部分也不算错。 */
    private applyClientConfig;
    private openSocket;
    private handleOpen;
    private sendPing;
    private armLiveness;
    private handleFrame;
    private handleControlFrame;
    private handleDataFrame;
    /**
     * 分片合并：`sum`/`seq` 都在帧头里，齐了才拼成一个 JSON。
     * 元数据非法就直接抛错——宁可丢这一条并留日志，也不要把半截 JSON 当事件派发出去。
     */
    private mergePayload;
    /** 事件信封：`{header:{event_type}, event:{message, sender}}`。目前只收消息事件。 */
    private dispatch;
    private acknowledge;
    private sendFrame;
    private handleClose;
    /** 重连节奏用平台下发的间隔 + 抖动；次数用尽（`ReconnectCount >= 0`）就如实停下。 */
    private scheduleReconnect;
    private teardownSocket;
}
//# sourceMappingURL=long-connection.d.ts.map