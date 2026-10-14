import type { BotWebhookHandler, BotWebhookReply, BotWebhookRequest } from "../webhook.js";
import {
  extractWhatsAppMessages,
  type WhatsAppCallbackConfig,
  type WhatsAppWebhookValue,
} from "./callback-server.js";
import { verifyWhatsAppSignature } from "./client.js";

/**
 * WhatsApp webhook 的**纯请求处理器**（FR-16.10：自托管 server 与本地监听共用）。
 *
 * 三条 Meta 的规矩（与 `WhatsAppCallbackSource` 同一套判据，见它的文件头）：
 * GET 握手原样回 `hub.challenge`；POST 必须用**原始 body** 验 `X-Hub-Signature-256`；
 * 验完立刻 200（Meta 超时会重投），消息只入回调，回复走 Graph API 主动发送。
 *
 * 这个函数不做任何 IO、不建任何 server：自托管 server 拿它挂路由，
 * 本地端点拿它做 handler，测试拿它直接喂四元组。
 */

export interface WhatsAppWebhookHandlerOptions {
  config: WhatsAppCallbackConfig;
  /** 验签与解析都通过后，每个含消息的 `value` 交给它一次。 */
  onMessage(value: WhatsAppWebhookValue): void;
  logger?: { warn?(message: string): void } | undefined;
}

export function createWhatsAppWebhookHandler(
  options: WhatsAppWebhookHandlerOptions,
): BotWebhookHandler {
  const handle = (request: BotWebhookRequest): BotWebhookReply => {
    const url = new URL(request.url, "http://localhost");
    const method = request.method.toUpperCase();
    if (method === "GET") {
      return handleVerification(url, options.config.verifyToken, options.logger);
    }
    if (method !== "POST") {
      return { body: "", status: 405 };
    }

    const header = request.headers["x-hub-signature-256"];
    const signature = Array.isArray(header) ? header[0] : header;
    if (
      !verifyWhatsAppSignature({
        appSecret: options.config.appSecret,
        header: signature,
        rawBody: request.rawBody,
      })
    ) {
      options.logger?.warn?.("WhatsApp webhook 签名校验失败");
      return { body: "", status: 401 };
    }

    let payload: unknown;
    try {
      payload = JSON.parse(request.rawBody);
    } catch {
      return { body: "", status: 400 };
    }
    for (const value of extractWhatsAppMessages(payload)) {
      if ((value.messages ?? []).length > 0) options.onMessage(value);
    }
    // 立刻 200：处理与回复都不在这里（Meta 超时会重投）。
    return { body: "", status: 200 };
  };

  return { handle };
}

/** GET 握手：token 一致时**原样**返回 challenge（Meta 拿它确认 URL 归属）。 */
function handleVerification(
  url: URL,
  verifyToken: string,
  logger: WhatsAppWebhookHandlerOptions["logger"],
): BotWebhookReply {
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge") ?? "";
  if (mode !== "subscribe" || token !== verifyToken) {
    logger?.warn?.("WhatsApp webhook 校验失败：verify_token 不匹配");
    return { body: "", status: 403 };
  }
  return {
    body: challenge,
    headers: { "content-type": "text/plain" },
    status: 200,
  };
}
