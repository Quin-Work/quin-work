import type { BotWebhookHandler, BotWebhookReply, BotWebhookRequest } from "../webhook.js";
import { computeWeComSignature, decryptWeComMessage, verifyWeComSignature } from "./crypto.js";
import {
  extractEncryptFromXml,
  parseWeComMessageXml,
  readXmlField,
  type WeComInboundMessage,
} from "./xml.js";

/**
 * 企业微信回调的**纯请求处理器**（FR-16.10：自托管 server 与本地监听共用）。
 *
 * 四条协议规矩（与 `WeComCallbackSource` 同一套判据，见它的文件头）：
 * GET 验证把 `echostr` 解密后**裸文本**返回；POST 只入队、立刻 200 空 body
 * （5 秒内必须应答）；签名不符 401、解密失败 400——非 200 才会让企微按失败处理；
 * 签名与时间戳 query 优先、body 兜底（新版协议变过）。
 */

export interface WeComWebhookHandlerOptions {
  config: {
    corpId: string;
    encodingAesKey: string;
    token: string;
  };
  /** 验签、解密、解析全部通过后，每条消息交给它一次。 */
  onMessage(message: WeComInboundMessage): void;
  logger?: { warn?(message: string): void } | undefined;
}

export function createWeComWebhookHandler(
  options: WeComWebhookHandlerOptions,
): BotWebhookHandler {
  const handle = (request: BotWebhookRequest): BotWebhookReply => {
    const query = new URL(request.url, "http://localhost").searchParams;
    if (request.method.toUpperCase() === "GET") {
      return handleVerification(query, options);
    }
    if (request.method.toUpperCase() !== "POST") {
      return { body: "", status: 405 };
    }

    const encrypt = extractEncryptFromXml(request.rawBody);
    if (!encrypt) {
      return { body: "", status: 400 };
    }
    // query 优先，缺了再从 body 兜底（新版协议把这三个值也放进了 XML）。
    const timestamp = query.get("timestamp") ?? readXmlField(request.rawBody, "TimeStamp") ?? "";
    const nonce = query.get("nonce") ?? readXmlField(request.rawBody, "Nonce") ?? "";
    const signature =
      query.get("msg_signature") ??
      query.get("signature") ??
      readXmlField(request.rawBody, "MsgSignature") ??
      "";
    const expected = computeWeComSignature({
      encrypt,
      nonce,
      timestamp,
      token: options.config.token,
    });
    if (!verifyWeComSignature(expected, signature)) {
      options.logger?.warn?.("企业微信消息回调签名不匹配");
      return { body: "", status: 401 };
    }

    let inner: string;
    try {
      inner = decryptWeComMessage({
        encodingAesKey: options.config.encodingAesKey,
        encrypt,
        expectedReceiveId: options.config.corpId,
      }).message;
    } catch (error) {
      options.logger?.warn?.(`企业微信消息回调解密失败：${describeDecryptError(error)}`);
      return { body: "", status: 400 };
    }

    const message = parseWeComMessageXml(inner);
    if (message) options.onMessage(message);
    // 立刻 200 空 body：5 秒内必须应答，处理与回复都不在此处做。
    return { body: "", status: 200 };
  };

  return { handle };
}

/** GET 验证：签名一致时解密 echostr 并**裸文本**返回（不加引号、无 BOM、无换行）。 */
function handleVerification(
  query: URLSearchParams,
  options: WeComWebhookHandlerOptions,
): BotWebhookReply {
  const echostr = query.get("echostr") ?? "";
  const timestamp = query.get("timestamp") ?? "";
  const nonce = query.get("nonce") ?? "";
  const signature = query.get("msg_signature") ?? query.get("signature") ?? "";
  const expected = computeWeComSignature({
    encrypt: echostr,
    nonce,
    timestamp,
    token: options.config.token,
  });
  if (!verifyWeComSignature(expected, signature)) {
    options.logger?.warn?.("企业微信回调验证失败：签名不匹配");
    return { body: "", status: 401 };
  }
  try {
    const decrypted = decryptWeComMessage({
      encodingAesKey: options.config.encodingAesKey,
      encrypt: echostr,
      expectedReceiveId: options.config.corpId,
    });
    return {
      body: decrypted.message,
      headers: { "content-type": "text/plain" },
      status: 200,
    };
  } catch (error) {
    options.logger?.warn?.(`企业微信回调验证解密失败：${describeDecryptError(error)}`);
    return { body: "", status: 400 };
  }
}

function describeDecryptError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
