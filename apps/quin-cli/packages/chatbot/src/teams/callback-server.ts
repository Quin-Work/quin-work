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
import type { TeamsActivity, TeamsEventSource } from "./adapter.js";
import type { BotFrameworkJwtVerifier } from "./jwt-verifier.js";
import { createTeamsWebhookHandler } from "./webhook.js";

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
  logger?: { info?(message: string): void; warn?(message: string): void };
  port: number;
  serverFactory?: CallbackServerFactory;
  /** 自托管宿主的注册口（FR-16.10）；传入时构造即注册、stop 即注销。 */
  webhookRegistrar?: BotWebhookRegistrar | undefined;
}

export class TeamsCallbackSource implements TeamsEventSource {
  private readonly endpoint: LocalCallbackEndpoint;
  /** 判据全部在纯处理器里（FR-16.10）：本类只做 HTTP 适配与计数。 */
  private readonly handler: BotWebhookHandler;
  private handlers: { onMessage(activity: TeamsActivity): void } | null = null;
  private received = 0;
  private started = false;
  /** 本源是否已在宿主注册过（防止 stop 误摘同一平台其它源的注册）。 */
  private registeredWithHost = false;

  constructor(private readonly options: TeamsCallbackServerOptions) {
    this.handler = createTeamsWebhookHandler({
      appId: options.appId,
      ...(options.fetchJson === undefined ? {} : { fetchJson: options.fetchJson }),
      ...(options.jwtVerifier === undefined ? {} : { jwtVerifier: options.jwtVerifier }),
      ...(options.logger === undefined ? {} : { logger: options.logger }),
      // start() 之前 handlers 是 null：先到的 Activity 只会被丢掉，而这之前监听也还没开始。
      onMessage: (activity) => this.handlers?.onMessage(activity),
    });
    // 自托管宿主在位时把处理器挂上去：公网回调打到 server，本地监听可以不开。
    if (options.webhookRegistrar) {
      options.webhookRegistrar.register(this.handler);
      this.registeredWithHost = true;
    }
    this.endpoint = new LocalCallbackEndpoint({
      ...(options.host === undefined ? {} : { host: options.host }),
      ...(options.logger === undefined ? {} : { logger: options.logger }),
      port: options.port,
      ...(options.serverFactory ? { serverFactory: options.serverFactory } : {}),
      startedMessage: (origin) =>
        `Teams 回调端点已监听 ${origin}/api/messages（把公网入口转发到这里）`,
    });
  }

  start(handlers: { onMessage(activity: TeamsActivity): void }): void {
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

  currentStatus(): { listening: boolean; port: number; received: number } {
    return {
      listening: this.endpoint.isListening,
      port: this.options.port,
      received: this.received,
    };
  }

  private async handle(
    request: CallbackRequestLike,
    response: CallbackResponseLike,
  ): Promise<void> {
    const method = (request.method ?? "GET").toUpperCase();
    let body = "";
    if (method === "POST") {
      try {
        body = await readBodyText(request);
      } catch (error) {
        this.options.logger?.warn?.(`Teams 回调读取出错：${describeError(error)}`);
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
    if (reply.status === 200) {
      this.received += 1;
    }
    respondCallback(response, reply.status, reply.body, reply.headers);
  }
}
