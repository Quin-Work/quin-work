import { join } from "node:path";
import type { BotCredentials } from "./bot-credentials.js";
import {
  FileChatBotCursorStore,
  isChatBotPlatform,
  type ChatBotAdapter,
  type ChatBotPlatform,
} from "@luan/chatbot";
import { DiscordChatBotAdapter } from "@luan/chatbot/discord";
import { DiscordGatewayClient } from "@luan/chatbot/discord/gateway";
import type { DiscordHttpRequest } from "@luan/chatbot/discord/client";
import { FeishuChatBotAdapter } from "@luan/chatbot/feishu";
import {
  createFeishuClient,
  FEISHU_MAX_MESSAGE_CHARS,
  LARK_API_BASE,
  type FeishuHttpRequest,
} from "@luan/chatbot/feishu/client";
import {
  FeishuLongConnection,
  type FeishuLongConnectionLogger,
} from "@luan/chatbot/feishu/long-connection";
import type { FeishuSocketFactory } from "@luan/chatbot/feishu/socket";
import { DingTalkChatBotAdapter } from "@luan/chatbot/dingtalk";
import { DINGTALK_MAX_MESSAGE_CHARS } from "@luan/chatbot/dingtalk/client";
import {
  DingTalkStreamConnection,
  type DingTalkSocketFactory,
} from "@luan/chatbot/dingtalk/stream-connection";
import { WeComChatBotAdapter } from "@luan/chatbot/wecom";
import { WhatsAppChatBotAdapter } from "@luan/chatbot/whatsapp";
import { WhatsAppCallbackSource } from "@luan/chatbot/whatsapp/callback-server";
import { WHATSAPP_MAX_MESSAGE_CHARS, createWhatsAppClient } from "@luan/chatbot/whatsapp/client";
import { TeamsChatBotAdapter } from "@luan/chatbot/teams";
import { TeamsCallbackSource } from "@luan/chatbot/teams/callback-server";
import { createTeamsClient, TEAMS_MAX_MESSAGE_CHARS } from "@luan/chatbot/teams/client";
import { WECOM_MAX_MESSAGE_BYTES, createWeComClient } from "@luan/chatbot/wecom/client";
import { WeComCallbackSource, type WeComServerFactory } from "@luan/chatbot/wecom/callback-server";
import { TelegramChatBotAdapter } from "@luan/chatbot/telegram";
import {
  createDiscordRequest,
  createFeishuRequest,
  createFetchPost,
} from "./bot-http-boundaries.js";
import type { TelegramHttpPost } from "./bot-platform-types.js";
import { createConfig, resolvePath } from "@luan/adapters/config";
import { getCliStorageRoot } from "@luan/bootstrap/app/paths";

/**
 * `luan bot` 的**平台层**：平台就绪度表、凭据形态、适配器构造与三个 HTTP 边界。
 *
 * 单独成文件的原因是命令层（`bot-command.ts`）已经贴着行数上限，而这里的东西凑在一起
 * 恰好是一条完整的职责链："有哪些平台 → 这个平台怎么鉴权 → 用它建哪个适配器 → 状态文件放哪"。
 * 命令层只需要三件事：查状态、校验凭据、拿适配器。
 */

export interface PlatformStatus {
  adapterReady: boolean;
  connectionReady: boolean;
  maxMessageChars: number;
  notes: string;
}

/**
 * 平台就绪度：分**两栏**如实标注——适配器（消息映射/分条/限流）与连接（长轮询 / Gateway / 长连接）。
 * 只有两栏都到位才允许 `serve`；否则界面会假装可用，而用户会以为"配置错了"。
 */
export const CHATBOT_PLATFORM_STATUS: Readonly<Partial<Record<ChatBotPlatform, PlatformStatus>>> = {
  dingtalk: {
    adapterReady: true,
    connectionReady: true,
    maxMessageChars: DINGTALK_MAX_MESSAGE_CHARS,
    notes:
      "Stream 长连接（JSON 帧 + 回执 + 重连）+ sessionWebhook 回复；私聊默认可用，群聊需 --allow-user",
  },
  discord: {
    adapterReady: true,
    connectionReady: true,
    maxMessageChars: 2000,
    notes: "Gateway 长连接（心跳/重连/RESUME）+ 2000 分条；私聊默认可用，群聊需 --allow-user",
  },
  feishu: {
    adapterReady: true,
    connectionReady: true,
    maxMessageChars: FEISHU_MAX_MESSAGE_CHARS,
    notes:
      "长连接事件订阅（WS + 帧回执 + 心跳/重连）+ REST 收发；私聊默认可用，群聊需 --allow-user",
  },
  lark: {
    adapterReady: true,
    connectionReady: true,
    maxMessageChars: FEISHU_MAX_MESSAGE_CHARS,
    notes: "同飞书（国际站 open.larksuite.com）；私聊默认可用，群聊需 --allow-user",
  },
  teams: {
    adapterReady: true,
    connectionReady: true,
    maxMessageChars: TEAMS_MAX_MESSAGE_CHARS,
    notes:
      "Bot Framework 回调（本地监听 + Azure 机器人令牌）；**机器人在 Azure 侧待平台审核**，未过审时 check 会给出明确原因",
  },
  telegram: {
    adapterReady: true,
    connectionReady: true,
    maxMessageChars: 4096,
    notes: "REST 长轮询；私聊默认可用，群聊需 --allow-user",
  },
  wecom: {
    adapterReady: true,
    connectionReady: true,
    maxMessageChars: Math.floor(WECOM_MAX_MESSAGE_BYTES / 3),
    notes:
      "本地回调监听（AES-CBC 加密 + SHA1 验签，需自备公网入口转发到 --port）；只支持单聊，回复走主动发送",
  },
  whatsapp: {
    adapterReady: true,
    connectionReady: true,
    maxMessageChars: WHATSAPP_MAX_MESSAGE_CHARS,
    notes:
      "Meta Cloud API 回调（X-Hub-Signature-256 验签 + GET 握手）；**需要 Meta 应用与模板消息审核**；超出 24 小时客服窗口时只能发模板",
  },
};

export function resolvePlatformStatus(platform: string): PlatformStatus | undefined {
  return isChatBotPlatform(platform) ? CHATBOT_PLATFORM_STATUS[platform] : undefined;
}

/** 注入点：三个平台的 HTTP 边界与飞书的 socket 各自可替换，测试与自建反代都靠它。 */
export interface BotPlatformDeps {
  discordRequest?: DiscordHttpRequest;
  /** 长连接（飞书 / 钉钉）的可观察出口：连接失败与重连必须让用户看得见。 */
  connectionLogger?: FeishuLongConnectionLogger;
  /** Discord 网关的可观察出口（默认 logger 静默，serve 时会接到 stderr）。 */
  gatewayLogger?: { info: (...args: unknown[]) => void; warn: (...args: unknown[]) => void };
  feishuRequest?: FeishuHttpRequest;
  /** 测试用：替换飞书长连接的 socket（避免测试真的去连云）。 */
  feishuSocketFactory?: FeishuSocketFactory;
  /** 钉钉的 HTTP 边界（缺省与飞书共用同一个 fetch 实现）。 */
  dingtalkRequest?: FeishuHttpRequest;
  /** 测试用：替换钉钉 Stream 的 socket。 */
  dingtalkSocketFactory?: DingTalkSocketFactory;
  /** 测试用：替换企微回调监听的 HTTP server。 */
  wecomServerFactory?: WeComServerFactory;
  /** 测试用：替换 Teams 回调监听的 HTTP server。 */
  teamsServerFactory?: WeComServerFactory;
  post?: TelegramHttpPost;
}

/**
 * 按凭据形态构造适配器。返回 `null` 表示"该形态还没有可用的连接实现"——
 * 调用方的提示与两列门禁共用同一句话，用户不会看到两套说法。
 */
export function createServeAdapter(
  credentials: BotCredentials,
  store: FileChatBotCursorStore,
  deps: BotPlatformDeps,
): ChatBotAdapter | null {
  if (credentials.kind === "wecom") {
    const config = {
      agentId: credentials.agentId,
      corpId: credentials.appId,
      corpSecret: credentials.appSecret,
    };
    const request = deps.feishuRequest ?? createFeishuRequest();
    return new WeComChatBotAdapter({
      client: createWeComClient({ config, request }),
      source: new WeComCallbackSource({
        config: {
          agentId: credentials.agentId,
          corpId: credentials.appId,
          encodingAesKey: credentials.aesKey,
          token: credentials.callbackToken,
        },
        logger: deps.connectionLogger,
        port: credentials.port,
        ...(deps.wecomServerFactory ? { serverFactory: deps.wecomServerFactory } : {}),
      }),
      store,
    });
  }
  if (credentials.kind === "whatsapp") {
    const request = deps.feishuRequest ?? createFeishuRequest();
    return new WhatsAppChatBotAdapter({
      client: createWhatsAppClient({
        config: {
          accessToken: credentials.accessToken,
          appSecret: credentials.appSecret,
          phoneNumberId: credentials.appId,
        },
        request,
      }),
      source: new WhatsAppCallbackSource({
        config: { appSecret: credentials.appSecret, verifyToken: credentials.verifyToken },
        logger: deps.connectionLogger,
        port: credentials.port,
        ...(deps.teamsServerFactory ? { serverFactory: deps.teamsServerFactory } : {}),
      }),
      store,
      // 超出 24 小时客服窗口的兜底模板（FR-16 纵深）；没配就如实把 131047 带上去。
      ...(credentials.template ? { template: credentials.template } : {}),
    });
  }
  if (credentials.kind === "teams") {
    const request = deps.feishuRequest ?? createFeishuRequest();
    const config = {
      appId: credentials.appId,
      appSecret: credentials.appSecret,
      tenantId: credentials.tenantId,
    };
    return new TeamsChatBotAdapter({
      client: createTeamsClient({ config, request }),
      source: new TeamsCallbackSource({
        // 配了 app id 就强制验签（FR-16「Teams 完整 JWT 验签」）。
        appId: credentials.appId,
        logger: deps.connectionLogger,
        port: credentials.port,
        ...(deps.teamsServerFactory ? { serverFactory: deps.teamsServerFactory } : {}),
      }),
      store,
    });
  }
  if (credentials.kind === "app") {
    const request = deps.feishuRequest ?? createFeishuRequest();
    const config = {
      apiBase: credentials.platform === "lark" ? LARK_API_BASE : undefined,
      appId: credentials.appId,
      appSecret: credentials.appSecret,
    };
    if (String(credentials.platform) === "dingtalk") {
      const dingTalkRequest = deps.dingtalkRequest ?? createFeishuRequest();
      return new DingTalkChatBotAdapter({
        platform: "dingtalk",
        request: dingTalkRequest,
        source: new DingTalkStreamConnection({
          config: { appKey: credentials.appId, appSecret: credentials.appSecret },
          request: dingTalkRequest,
          ...(deps.connectionLogger ? { logger: deps.connectionLogger } : {}),
          ...(deps.dingtalkSocketFactory ? { socketFactory: deps.dingtalkSocketFactory } : {}),
        }),
        store,
      });
    }
    return new FeishuChatBotAdapter({
      client: createFeishuClient({ config, request }),
      platform: credentials.platform === "lark" ? "lark" : "feishu",
      source: new FeishuLongConnection({
        config,
        request,
        ...(deps.connectionLogger ? { logger: deps.connectionLogger } : {}),
        ...(deps.feishuSocketFactory ? { socketFactory: deps.feishuSocketFactory } : {}),
      }),
      store,
    });
  }
  // 用 String(...) 比较：TS 在 `connectionReady !== true` 早退之后会把 platform 收窄成
  // "telegram"，于是 `platform === "discord"` 被判成无重叠。语义没变，只是绕开错误的收窄。
  if (String(credentials.platform) === "discord") {
    return new DiscordChatBotAdapter({
      config: { token: credentials.token },
      gateway: new DiscordGatewayClient({
        token: credentials.token,
        // 与飞书同理：网关的失败与重连必须让用户看得见（默认 logger 是静默的）。
        ...(deps.gatewayLogger ? { logger: deps.gatewayLogger } : {}),
      }),
      request: deps.discordRequest ?? createDiscordRequest(),
      store,
    });
  }
  return new TelegramChatBotAdapter({
    config: { token: credentials.token },
    post: deps.post ?? createFetchPost(),
    store,
  });
}

/**
 * 起连接：Discord 与飞书都是"先建连再收消息"的推送范式，Telegram 是长轮询（不需要 start）。
 * 宿主在 `serve` 里调用一次。
 *
 * 用**鸭子类型**而不是 `instanceof`：这两个适配器都是 workspace 里的 TS 源码、
 * 打包时被内联进同一个 bundle，一旦出现两份模块实例，`instanceof` 会静默失配
 * （表现为"命令跑起来了但消息永远不来"）。`start/stop` 就是这类适配器的契约。
 */
export function startConnectedAdapter(adapter: ChatBotAdapter): void {
  const candidate = adapter as ChatBotAdapter & { start?: () => void };
  if (typeof candidate.start === "function") candidate.start();
}

/** bot 状态文件：与 CLI 其它状态同处 `<storage>/cli/`，按平台分文件便于单独清理。 */
export function resolveChatBotStatePath(
  workingDirectory: string,
  platform: ChatBotPlatform,
): string {
  const config = createConfig({ workingDirectory });
  const storageRoot = resolvePath(config.config.storage.dir);
  return join(getCliStorageRoot(storageRoot), "chatbot", `${platform}.json`);
}

/** `check` 用飞书客户端：Lark 走国际站，其余走默认基址。 */
export function createFeishuCheckClient(
  credentials: Extract<BotCredentials, { kind: "app" }>,
  deps: BotPlatformDeps,
) {
  return createFeishuClient({
    config: {
      apiBase: credentials.platform === "lark" ? LARK_API_BASE : undefined,
      appId: credentials.appId,
      appSecret: credentials.appSecret,
    },
    request: deps.feishuRequest ?? createFeishuRequest(),
  });
}
