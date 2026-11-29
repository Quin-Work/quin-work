/**
 * 本地回调 HTTP 端点（PRD-Quin-Work.md FR-16 里"需要公网入口"的那类平台的公共件）。
 *
 * 企业微信与 Teams 都要"在本机接住一个公网 URL"，差别只在协议层（前者 XML+验签，
 * 后者 JSON+JWT）。抽出来的部分恰好是两者完全相同的那些事：
 * 建 server、读 body、回包、**监听失败的容错**、以及监听状态。
 *
 * 监听失败的容错不是可选项：`EADDRINUSE` 是 `error` 事件，没人接就变未捕获异常，
 * 会把整个 bot 进程带走——而"重开一次 bot""另一个实例还活着"都是运维常态。
 */
export interface CallbackRequestLike {
    headers: Record<string, string | string[] | undefined>;
    method?: string;
    on(event: string, listener: (chunk?: Buffer) => void): void;
    url?: string;
}
export interface CallbackResponseLike {
    end(body?: string): void;
    writeHead(status: number, headers?: Record<string, string>): void;
}
export interface CallbackServerLike {
    close(callback?: () => void): void;
    listen(port: number, host: string, callback?: () => void): void;
    /** 监听失败（端口占用、权限）通过它上报。 */
    on?(event: "error", listener: (error: unknown) => void): void;
}
export type CallbackServerFactory = (handler: (request: CallbackRequestLike, response: CallbackResponseLike) => void) => CallbackServerLike;
export interface CallbackEndpointLogger {
    info?(message: string): void;
    warn?(message: string): void;
}
export declare function createDefaultCallbackServerFactory(): CallbackServerFactory;
export declare function readBodyText(request: CallbackRequestLike): Promise<string>;
export declare function respondCallback(response: CallbackResponseLike, status: number, body: string, headers?: Record<string, string>): void;
export declare function describeError(error: unknown): string;
export declare class LocalCallbackEndpoint {
    private readonly options;
    private listening;
    private server;
    private started;
    constructor(options: {
        host?: string;
        logger?: CallbackEndpointLogger;
        port: number;
        serverFactory?: CallbackServerFactory;
        /** 启动成功时的提示（各平台措辞不同）。 */
        startedMessage: (origin: string) => string;
    });
    get origin(): string;
    get isListening(): boolean;
    start(handler: (request: CallbackRequestLike, response: CallbackResponseLike) => void): void;
    stop(): void;
}
//# sourceMappingURL=http-endpoint.d.ts.map