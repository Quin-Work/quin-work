import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

/**
 * 本地回调 HTTP 端点（PRD-Luan-Work.md FR-16 里"需要公网入口"的那类平台的公共件）。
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

export type CallbackServerFactory = (
  handler: (request: CallbackRequestLike, response: CallbackResponseLike) => void,
) => CallbackServerLike;

export interface CallbackEndpointLogger {
  info?(message: string): void;
  warn?(message: string): void;
}

export function createDefaultCallbackServerFactory(): CallbackServerFactory {
  return (handler) =>
    createServer((request: IncomingMessage, response: ServerResponse) =>
      handler(
        request as unknown as CallbackRequestLike,
        response as unknown as CallbackResponseLike,
      ),
    );
}

export async function readBodyText(request: CallbackRequestLike): Promise<string> {
  return await new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = [];
    request.on("data", (chunk) => {
      if (chunk) chunks.push(chunk);
    });
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", (error) => reject(error));
  });
}

export function respondCallback(
  response: CallbackResponseLike,
  status: number,
  body: string,
  headers: Record<string, string> = {},
): void {
  response.writeHead(status, { "content-type": "text/plain; charset=utf-8", ...headers });
  response.end(body);
}

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class LocalCallbackEndpoint {
  private listening = false;
  private server: CallbackServerLike | null = null;
  private started = false;

  constructor(
    private readonly options: {
      host?: string;
      logger?: CallbackEndpointLogger;
      port: number;
      serverFactory?: CallbackServerFactory;
      /** 启动成功时的提示（各平台措辞不同）。 */
      startedMessage: (origin: string) => string;
    },
  ) {}

  get origin(): string {
    return `http://${this.options.host ?? "127.0.0.1"}:${this.options.port}`;
  }

  get isListening(): boolean {
    return this.started && this.listening;
  }

  start(handler: (request: CallbackRequestLike, response: CallbackResponseLike) => void): void {
    if (this.started) return;
    this.started = true;
    const factory = this.options.serverFactory ?? createDefaultCallbackServerFactory();
    this.server = factory(handler);
    this.server.on?.("error", (error) => {
      this.listening = false;
      this.options.logger?.warn?.(`回调监听失败（${this.origin}）：${describeError(error)}`);
    });
    this.server.listen(this.options.port, this.options.host ?? "127.0.0.1", () => {
      this.listening = true;
      this.options.logger?.info?.(this.options.startedMessage(this.origin));
    });
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    this.listening = false;
    this.server?.close();
    this.server = null;
  }
}
