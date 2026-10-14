import { randomBytes } from "node:crypto";

import {
  LocalCallbackEndpoint,
  describeError,
  readBodyText,
  respondCallback,
  type CallbackRequestLike,
  type CallbackResponseLike,
  type CallbackServerFactory,
} from "../callback/http-endpoint.js";
import type { BotWebhookHandler, BotWebhookRegistrar } from "../webhook.js";
import type { WeComEventSource } from "./adapter.js";
import type { WeComInboundMessage } from "./xml.js";
import { createWeComWebhookHandler } from "./webhook.js";

/**
 * 企业微信回调的**本地监听**（PRD-Luan-Work.md FR-16 的"连接"那一半）。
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

export class WeComCallbackSource implements WeComEventSource {
  private readonly endpoint: LocalCallbackEndpoint;
  /** 判据全部在纯处理器里（FR-16.10）：本类只做 HTTP 适配与计数。 */
  private readonly handler: BotWebhookHandler;
  private handlers: { onMessage(message: WeComInboundMessage): void } | null = null;
  private started = false;
  private verified = 0;
  /** 本源是否已在宿主注册过（防止 stop 误摘同一平台其它源的注册）。 */
  private registeredWithHost = false;

  constructor(private readonly options: WeComCallbackServerOptions) {
    this.endpoint = new LocalCallbackEndpoint({
      ...(options.host === undefined ? {} : { host: options.host }),
      ...(options.logger === undefined ? {} : { logger: options.logger }),
      port: options.port,
      ...(options.serverFactory ? { serverFactory: options.serverFactory } : {}),
      startedMessage: (origin) =>
        `企业微信回调已监听 ${origin}（把公网入口转发到这里）`,
    });
    this.handler = createWeComWebhookHandler({
      config: options.config,
      // start() 之前 handlers 是 null：先到的消息只会被丢掉，而这之前监听也还没开始。
      onMessage: (message) => this.handlers?.onMessage(message),
      ...(options.logger === undefined ? {} : { logger: options.logger }),
    });
    // 自托管宿主在位时把处理器挂上去：公网回调打到 server，本地监听可以不开。
    if (options.webhookRegistrar) {
      options.webhookRegistrar.register(this.handler);
      this.registeredWithHost = true;
    }
  }

  start(handlers: { onMessage(message: WeComInboundMessage): void }): void {
    if (this.started) return;
    this.started = true;
    this.handlers = handlers;
    this.endpoint.start((request, response) => {
      void this.handle(request, response);
    });
  }

  stop(): void {
    // 注销只看"本源注册过没有"，与 start 无关：工厂建好适配器但凭据验证失败就被
    // 丢弃的路径也要能摘掉注册；不摘别人的（同一平台可能有先后两代源）。
    if (this.registeredWithHost) {
      this.options.webhookRegistrar?.unregister();
      this.registeredWithHost = false;
    }
    if (!this.started) return;
    this.started = false;
    this.handlers = null;
    this.endpoint.stop();
  }

  currentStatus(): { listening: boolean; port: number; verified: number } {
    return { listening: this.endpoint.isListening, port: this.options.port, verified: this.verified };
  }

  private async handle(request: WeComRequestLike, response: WeComResponseLike): Promise<void> {
    const method = (request.method ?? "GET").toUpperCase();
    let body = "";
    if (method !== "GET") {
      try {
        body = await readBodyText(request);
      } catch (error) {
        this.options.logger?.warn?.(`企业微信回调读取出错：${describeError(error)}`);
        respondCallback(response, 400, "");
        return;
      }
    }

    const reply = await this.handler.handle({
      headers: request.headers,
      method,
      rawBody: body,
      url: request.url ?? "/",
    });
    if (method === "GET" && reply.status === 200) {
      this.verified += 1;
    }
    if (reply.status !== 200 && reply.status !== 405) {
      this.options.logger?.warn?.(`企业微信回调请求被拒（HTTP ${reply.status}）`);
    }
    respondCallback(response, reply.status, reply.body, reply.headers);
  }
}

/** 给被动回复用的一次性随机 nonce（8 字节十六进制）。 */
export function createWeComReplyNonce(): string {
  return randomBytes(8).toString("hex");
}
