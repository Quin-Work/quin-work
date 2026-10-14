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
import { createWhatsAppWebhookHandler } from "./webhook.js";

/**
 * WhatsApp 的入站 webhook 端点（PRD-Luan-Work.md FR-16）。
 *
 * 与企微 / Teams 一样，本机只监听 `127.0.0.1`，公网入口由用户自己转发。
 * 验签、握手与解析的全部判据都在 `createWhatsAppWebhookHandler`（FR-16.10）：
 * 自托管 server 的路由与这里的本地监听走**同一个处理函数**，两边才不会各验各的。
 * 本类只剩"接住 HTTP 四元组 + 计数"这一件事。
 */

export interface WhatsAppCallbackConfig {
  appSecret: string;
  /** 回调配置里自定义的校验串（GET 握手用）。 */
  verifyToken: string;
}

export interface WhatsAppCallbackServerOptions {
  config: WhatsAppCallbackConfig;
  host?: string;
  logger?: { info?(message: string): void; warn?(message: string): void };
  port: number;
  serverFactory?: CallbackServerFactory;
  /** 自托管宿主的注册口（FR-16.10）；传入时构造即注册、stop 即注销。 */
  webhookRegistrar?: BotWebhookRegistrar | undefined;
}

export interface WhatsAppWebhookMessage {
  from?: string;
  id?: string;
  image?: { id?: string; mime_type?: string };
  audio?: { id?: string; mime_type?: string };
  document?: { filename?: string; id?: string; mime_type?: string };
  text?: { body?: string };
  timestamp?: string;
  type?: string;
  video?: { id?: string; mime_type?: string };
}

export interface WhatsAppWebhookValue {
  contacts?: { profile?: { name?: string }; wa_id?: string }[];
  messages?: WhatsAppWebhookMessage[];
  metadata?: { display_phone_number?: string; phone_number_id?: string };
}

export function extractWhatsAppMessages(payload: unknown): WhatsAppWebhookValue[] {
  const root = payload as { entry?: { changes?: { value?: WhatsAppWebhookValue }[] }[] };
  const values: WhatsAppWebhookValue[] = [];
  for (const entry of root.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.value) values.push(change.value);
    }
  }
  return values;
}

export class WhatsAppCallbackSource {
  private readonly endpoint: LocalCallbackEndpoint;
  /** 判据全部在纯处理器里（FR-16.10）：本类只做 HTTP 适配与计数。 */
  private readonly handler: BotWebhookHandler;
  private handlers: { onMessage(value: WhatsAppWebhookValue): void } | null = null;
  private received = 0;
  /** 本源是否已在宿主注册过（防止 stop 误摘同一平台其它源的注册）。 */
  private registeredWithHost = false;
  private started = false;

  constructor(private readonly options: WhatsAppCallbackServerOptions) {
    this.endpoint = new LocalCallbackEndpoint({
      ...(options.host === undefined ? {} : { host: options.host }),
      ...(options.logger === undefined ? {} : { logger: options.logger }),
      port: options.port,
      ...(options.serverFactory ? { serverFactory: options.serverFactory } : {}),
      startedMessage: (origin) =>
        `WhatsApp webhook 已监听 ${origin}/whatsapp/webhook（把公网入口转发到这里）`,
    });
    this.handler = createWhatsAppWebhookHandler({
      config: options.config,
      // start() 之前 handlers 是 null：先到的事件只会被丢掉，而这之前监听也还没开始。
      onMessage: (value) => this.handlers?.onMessage(value),
      ...(options.logger === undefined ? {} : { logger: options.logger }),
    });
    // 自托管宿主在位时把处理器挂上去：公网回调打到 server，本地监听可以不开。
    if (options.webhookRegistrar) {
      options.webhookRegistrar.register(this.handler);
      this.registeredWithHost = true;
    }
  }

  start(handlers: { onMessage(value: WhatsAppWebhookValue): void }): void {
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
    let rawBody = "";
    if ((request.method ?? "GET").toUpperCase() !== "GET") {
      try {
        rawBody = await readBodyText(request);
      } catch (error) {
        this.options.logger?.warn?.(`WhatsApp webhook 读取出错：${describeError(error)}`);
        respondCallback(response, 400, "");
        return;
      }
    }

    const reply = await this.handler.handle({
      headers: request.headers,
      method: request.method ?? "GET",
      rawBody,
      url: request.url ?? "/",
    });
    if (reply.status !== 200) {
      this.options.logger?.warn?.(`WhatsApp webhook 请求被拒（HTTP ${reply.status}）`);
    } else {
      this.received += 1;
    }
    respondCallback(response, reply.status, reply.body, reply.headers);
  }
}

