import { CHATBOT_PLATFORMS, isChatBotPlatform, type ChatBotPlatform } from "@luan/chatbot";

/**
 * `luan bot` 的**凭据解析**（PRD-Luan-Work.md FR-16）。
 *
 * 单独成文件有两个原因：`bot-platforms.ts` 已顶到行数上限；
 * 而"这个平台到底要哪几个参数、缺了怎么说清"本身就是一件独立且高频改的事
 * （每接一个平台都要在这里加一条，且错误文案直接决定用户能不能自己解决）。
 *
 * 四种形态对应 PRD 的接入表：
 * - `token`：Telegram / Discord 的单一 Bot Token；
 * - `app`：飞书 / Lark / 钉钉的自建应用（App ID + Secret）；
 * - `wecom`：还要 AgentId 与回调三件套（Token / EncodingAESKey / 端口）；
 * - `teams` / `whatsapp`：Azure 机器人（+租户）与 Meta（+验签 Secret + 校验串）。
 */

/** 「App ID + Secret」形态的平台：与 PRD 接入表的鉴权列一致。Teams 后续加入。 */
const APP_CREDENTIAL_PLATFORMS: ReadonlySet<ChatBotPlatform> = new Set([
  "dingtalk",
  "feishu",
  "lark",
  "teams",
]);

/** 凭据形态：单一 Bot Token、自建应用（飞书/Lark/钉钉）、企微（还多要 AgentId + 回调材料）。 */
export type BotCredentials =
  | { kind: "app"; appId: string; appSecret: string; platform: ChatBotPlatform }
  | {
      appId: string;
      appSecret: string;
      kind: "teams";
      platform: ChatBotPlatform;
      port: number;
      tenantId: string;
    }
  | {
      aesKey: string;
      agentId: number;
      appId: string;
      appSecret: string;
      callbackToken: string;
      kind: "wecom";
      platform: ChatBotPlatform;
      port: number;
    }
  | {
      accessToken: string;
      appId: string;
      appSecret: string;
      kind: "whatsapp";
      platform: ChatBotPlatform;
      port: number;
      /** 超出 24 小时窗口时的兜底模板（可选）；配了才自动改走模板发送。 */
      template?: { languageCode: string; name: string };
      verifyToken: string;
    }
  | { kind: "token"; platform: ChatBotPlatform; token: string };

export interface BotCredentialFlags {
  aesKey?: string;
  agentId?: string;
  appId?: string;
  appSecret?: string;
  callbackToken?: string;
  platform?: string;
  port?: string;
  /** Meta 应用 Secret（WhatsApp 入站 webhook 的 HMAC 验签用）。 */
  signingSecret?: string;
  /** WhatsApp 兜底模板名（超出 24 小时客服窗口时用）。 */
  templateName?: string;
  /** WhatsApp 兜底模板的语言码（例如 zh_CN / en_US）。 */
  templateLanguage?: string;
  tenantId?: string;
  token?: string;
}

/** 企微回调监听的默认端口：用户把公网入口转发到这个本地端口。 */
export const WECOM_DEFAULT_CALLBACK_PORT = 8787;

/** 按平台取凭据：单一 Bot Token、自建应用、企微三形态对应 PRD 的接入表。 */
export function requirePlatformCredentials(flags: BotCredentialFlags): BotCredentials {
  const platform = flags.platform ?? "";
  if (!isChatBotPlatform(platform)) {
    throw new Error(`需要 --platform，可选值：${CHATBOT_PLATFORMS.join(" / ")}`);
  }
  if (String(platform) === "wecom") {
    const appId = flags.appId?.trim() ?? "";
    const appSecret = flags.appSecret?.trim() ?? "";
    const agentIdRaw = flags.agentId?.trim() ?? "";
    const callbackToken = flags.callbackToken?.trim() ?? "";
    const aesKey = flags.aesKey?.trim() ?? "";
    const missing = [
      ...(appId.length === 0 ? ["--app-id（企业 ID / corpid）"] : []),
      ...(appSecret.length === 0 ? ["--app-secret（自建应用 Secret）"] : []),
      ...(agentIdRaw.length === 0 ? ["--agent-id（应用 AgentId）"] : []),
      ...(callbackToken.length === 0 ? ["--callback-token（回调 Token）"] : []),
      ...(aesKey.length === 0 ? ["--aes-key（回调 EncodingAESKey）"] : []),
    ];
    if (missing.length > 0) throw new Error(`wecom 需要 ${missing.join("、")}`);
    const agentId = Number(agentIdRaw);
    if (!Number.isInteger(agentId) || agentId <= 0) {
      throw new Error(`--agent-id 必须是正整数，收到 ${agentIdRaw}`);
    }
    const port =
      flags.port === undefined || flags.port.trim().length === 0
        ? WECOM_DEFAULT_CALLBACK_PORT
        : Number(flags.port.trim());
    if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
      throw new Error(`--port 必须是 1-65535 的整数，收到 ${String(flags.port)}`);
    }
    return { aesKey, agentId, appId, appSecret, callbackToken, kind: "wecom", platform, port };
  }
  if (String(platform) === "whatsapp") {
    // 四个值各有各的用途：号码 id、长期访问令牌、Meta 应用 Secret（验签）、自定校验串（GET 握手）。
    const phoneNumberId = flags.appId?.trim() ?? "";
    const accessToken = flags.appSecret?.trim() ?? "";
    const appSecret = flags.signingSecret?.trim() ?? "";
    const verifyToken = flags.callbackToken?.trim() ?? "";
    const missing = [
      ...(phoneNumberId.length === 0 ? ["--app-id（业务号码 ID / phone_number_id）"] : []),
      ...(accessToken.length === 0 ? ["--app-secret（长期访问令牌）"] : []),
      ...(appSecret.length === 0 ? ["--signing-secret（Meta 应用 Secret，用于验签）"] : []),
      ...(verifyToken.length === 0 ? ["--callback-token（自定的 webhook 校验串）"] : []),
    ];
    if (missing.length > 0) throw new Error(`whatsapp 需要 ${missing.join("、")}`);
    const port =
      flags.port === undefined || flags.port.trim().length === 0
        ? WECOM_DEFAULT_CALLBACK_PORT
        : Number(flags.port.trim());
    if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
      throw new Error(`--port 必须是 1-65535 的整数，收到 ${String(flags.port)}`);
    }
    // 模板是可选的兜底：只在超出 24 小时窗口时才用得上。两个值必须成对——
    // 只给名字不给语言码时平台会按默认语言找一个可能不存在的模板，报错很难查。
    const templateName = flags.templateName?.trim() ?? "";
    const templateLanguage = flags.templateLanguage?.trim() ?? "";
    if ((templateName.length === 0) !== (templateLanguage.length === 0)) {
      throw new Error(
        "--template-name 与 --template-language 必须同时提供（模板名 + 语言码，例如 zh_CN）",
      );
    }
    return {
      accessToken,
      appId: phoneNumberId,
      appSecret,
      kind: "whatsapp",
      platform,
      port,
      ...(templateName.length > 0
        ? { template: { languageCode: templateLanguage, name: templateName } }
        : {}),
      verifyToken,
    };
  }
  if (String(platform) === "teams") {
    const appId = flags.appId?.trim() ?? "";
    const appSecret = flags.appSecret?.trim() ?? "";
    const tenantId = flags.tenantId?.trim() ?? "";
    const missing = [
      ...(appId.length === 0 ? ["--app-id（Azure 机器人 App ID）"] : []),
      ...(appSecret.length === 0 ? ["--app-secret（应用密码）"] : []),
      ...(tenantId.length === 0 ? ["--tenant-id（租户 id，多租户可填 botframework.com）"] : []),
    ];
    if (missing.length > 0) throw new Error(`teams 需要 ${missing.join("、")}`);
    const port =
      flags.port === undefined || flags.port.trim().length === 0
        ? WECOM_DEFAULT_CALLBACK_PORT
        : Number(flags.port.trim());
    if (!Number.isInteger(port) || port <= 0 || port > 65_535) {
      throw new Error(`--port 必须是 1-65535 的整数，收到 ${String(flags.port)}`);
    }
    return { appId, appSecret, kind: "teams", platform, port, tenantId };
  }
  if (APP_CREDENTIAL_PLATFORMS.has(platform)) {
    const appId = flags.appId?.trim() ?? "";
    const appSecret = flags.appSecret?.trim() ?? "";
    const missing = [
      ...(appId.length === 0 ? ["--app-id"] : []),
      ...(appSecret.length === 0 ? ["--app-secret"] : []),
    ];
    if (missing.length > 0) {
      throw new Error(`${platform} 需要 ${missing.join(" 与 ")}（自建应用的 App ID / App Secret）`);
    }
    return { appId, appSecret, kind: "app", platform };
  }
  const token = flags.token?.trim() ?? "";
  if (token.length === 0) throw new Error("需要 --token（Bot 令牌）");
  return { kind: "token", platform, token };
}
