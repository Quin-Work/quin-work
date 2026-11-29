/**
 * 飞书长连接的 socket 边界（PRD-Quin-Work.md FR-16）。
 *
 * 单独成文件的两个理由：连接实现已经不短，且"怎么发二进制帧"和"什么时候重连"
 * 是两件可以分别理解的事——测试里注入假 socket 时只看这个接口。
 */
export interface FeishuSocketHandlers {
    onClose(event?: {
        code?: number;
        reason?: string;
    }): void;
    onError(error: unknown): void;
    onMessage(data: ArrayBuffer | Uint8Array): void;
    onOpen(): void;
}
export interface FeishuSocketLike {
    close(code?: number, reason?: string): void;
    send(payload: Uint8Array): void;
}
export type FeishuSocketFactory = (url: string, handlers: FeishuSocketHandlers) => FeishuSocketLike;
/** 默认 socket：用运行环境的全局 `WebSocket`（Node 22+ / 浏览器），二进制帧。 */
export declare const defaultFeishuSocketFactory: FeishuSocketFactory;
//# sourceMappingURL=socket.d.ts.map