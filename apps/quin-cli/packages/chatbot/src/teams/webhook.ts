import type { BotWebhookHandler, BotWebhookReply, BotWebhookRequest } from "../webhook.js";
import { createBotFrameworkJwtVerifier, type BotFrameworkJwtVerifier } from "./jwt-verifier.js";
import type { TeamsActivity } from "./adapter.js";

/**
 * Teams 回调的**纯请求处理器**（FR-16.10：自托管 server 与本地监听共用）。
 *
 * 三条规矩（与 `TeamsCallbackSource` 同一套判据，见它的文件头）：
 * 非 POST 一律 405；有 Bearer 头才进验签（配了 app id 就强制验签，没配只做形状
 * 校验但**警告一次**）；验签通过后解析 JSON Activity，立刻 200——回复走 serviceUrl。
 */

export interface TeamsWebhookHandlerOptions {
  /** 机器人自己的 App ID；配了它就**强制验签**。 */
  appId?: string | undefined;
  /** 取 JWKS 的注入点（测试喂本地密钥；缺省走 fetch）。 */
  fetchJson?: ((url: string) => Promise<unknown>) | undefined;
  /** 直接注入验签器（测试用），优先于 appId + fetchJson。 */
  jwtVerifier?: BotFrameworkJwtVerifier | undefined;
  logger?: { info?(message: string): void; warn?(message: string): void } | undefined;
  /** 验签与解析都通过后，每个 Activity 交给它一次。 */
  onMessage(activity: TeamsActivity): void;
}

export function createTeamsWebhookHandler(
  options: TeamsWebhookHandlerOptions,
): BotWebhookHandler {
  // 验签器只在"配了 app id"或"显式注入"时存在：前者是生产路径，后者是测试路径。
  const appId = options.appId?.trim();
  const verifier =
    options.jwtVerifier ??
    (appId
      ? createBotFrameworkJwtVerifier({
          appId,
          fetchJson: options.fetchJson ?? defaultFetchJson,
          ...(options.logger === undefined ? {} : { logger: options.logger }),
        })
      : null);
  let warnedMissingAppId = false;

  return {
    async handle(request: BotWebhookRequest): Promise<BotWebhookReply> {
      if (request.method.toUpperCase() !== "POST") {
        return { body: "", status: 405 };
      }
      const header = request.headers.authorization;
      const authorization = Array.isArray(header) ? header[0] : header;
      if (!authorization?.toLowerCase().startsWith("bearer ")) {
        options.logger?.warn?.("Teams 回调缺少 Bearer 授权头");
        return { body: "", status: 401 };
      }
      if (verifier) {
        const verdict = await verifier.verify(authorization);
        if (!verdict.ok) {
          // 验签不通过一律 401：这是"任何人都能投活动"与"只有 Bot Framework 能投"的分界线。
          options.logger?.warn?.(`Teams 回调验签未通过（${verdict.reason}）`);
          return { body: "", status: 401 };
        }
      } else if (!warnedMissingAppId) {
        // 只警告一次：没配 app id 时端点对任何持 Bearer 的人都开放，必须让运维看得见。
        warnedMissingAppId = true;
        options.logger?.warn?.(
          "Teams 回调未配置 app id：只做 Bearer 形状校验，任何人都能投活动。请用 --app-id 配置以启用验签。",
        );
      }
      let activity: TeamsActivity;
      try {
        activity = JSON.parse(request.rawBody) as TeamsActivity;
      } catch {
        options.logger?.warn?.("Teams 回调不是合法 JSON");
        return { body: "", status: 400 };
      }
      options.onMessage(activity);
      // 立刻 200：平台只关心"收到没有"，回复走 serviceUrl 主动发送。
      return { body: "", status: 200 };
    },
  };
}

/** 生产路径的取 JSON：只在取 OpenID 配置与 JWKS 时用到，超时即失败（fail-closed）。 */
async function defaultFetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`GET ${url} → ${response.status}`);
  }
  return await response.json();
}
