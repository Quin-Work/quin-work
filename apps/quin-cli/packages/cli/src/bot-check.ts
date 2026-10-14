import {
  checkTelegramToken,
  createDiscordRequest,
  createFeishuRequest,
} from "./bot-http-boundaries.js";
import { requirePlatformCredentials, type BotCredentialFlags } from "./bot-credentials.js";
import { createFeishuCheckClient, resolvePlatformStatus } from "./bot-platforms.js";
import { createDingTalkClient } from "@quin/chatbot/dingtalk/client";
import { createTeamsClient } from "@quin/chatbot/teams/client";
import { createWhatsAppClient } from "@quin/chatbot/whatsapp/client";
import { createWeComClient } from "@quin/chatbot/wecom/client";
import { getDiscordMe } from "@quin/chatbot/discord/client";
import type { DiscordHttpRequest } from "@quin/chatbot/discord/client";
import type { FeishuHttpRequest } from "@quin/chatbot/feishu/client";
import type { TelegramHttpPost } from "./bot-platform-types.js";
import type { RunContext } from "@quin/shared-types";

/**
 * `quin bot check` —— 拿凭据问平台"我是谁"（PRD-Quin-Work.md FR-16）。
 *
 * 单独成文件的原因是它按平台分叉最多，而 `bot-command.ts` 已经贴着行数上限。
 * 它只依赖"适配器已就绪"（连接有没有接好与凭据是否有效是两件事），
 * 因此未接连接链路的平台也能先验证凭据。
 */

export interface BotCheckFlags extends BotCredentialFlags {
  json: boolean;
}

/** check 只用到各平台的 HTTP 出口，不需要运行时/桥那些依赖。 */
export interface BotCheckDependencies {
  dingtalkRequest?: FeishuHttpRequest;
  discordRequest?: DiscordHttpRequest;
  feishuRequest?: FeishuHttpRequest;
  post?: TelegramHttpPost;
}

export async function runCheck(
  ctx: RunContext,
  flags: BotCheckFlags,
  deps: BotCheckDependencies,
): Promise<number> {
  const credentials = requirePlatformCredentials(flags);
  const { platform } = credentials;
  // `check` 只验证凭据，因此只需要"适配器就绪"——连接有没有接好与凭据是否有效是两件事。
  if (resolvePlatformStatus(platform)?.adapterReady !== true) {
    ctx.stderr.write(`${platform} 尚未实现，可用平台见 quin bot platforms\n`);
    return 1;
  }

  if (credentials.kind === "wecom") {
    // 企微：能换到 access_token 就说明 corpid/Secret 有效；AgentId 与回调材料在 serve 时才起作用。
    const result = await createWeComClient({
      config: {
        agentId: credentials.agentId,
        corpId: credentials.appId,
        corpSecret: credentials.appSecret,
      },
      request: deps.feishuRequest ?? createFeishuRequest(),
    }).verifyCredentials();
    if (!result.ok) {
      ctx.stderr.write(`凭据校验失败：${result.error ?? "未知原因"}\n`);
      return 1;
    }
    if (flags.json) {
      ctx.stdout.write(
        `${JSON.stringify({ agentId: credentials.agentId, ok: true, port: credentials.port }, null, 2)}\n`,
      );
    } else {
      ctx.stdout.write(
        `凭据有效：已换取 access_token（回调将监听 127.0.0.1:${credentials.port}）\n`,
      );
    }
    return 0;
  }

  if (credentials.kind === "whatsapp") {
    // Meta 的令牌是平台自己签发的，没有"换取"步骤：读一次号码信息既验令牌又验号码 id。
    const result = await createWhatsAppClient({
      config: {
        accessToken: credentials.accessToken,
        appSecret: credentials.appSecret,
        phoneNumberId: credentials.appId,
      },
      request: deps.feishuRequest ?? createFeishuRequest(),
    }).verifyCredentials();
    if (!result.ok) {
      ctx.stderr.write(
        `凭据校验失败：${result.error ?? "未知原因"}
（WhatsApp 还需 Meta 应用 + 号码 + 模板消息审核）
`,
      );
      return 1;
    }
    if (flags.json) {
      ctx.stdout.write(
        `${JSON.stringify({ displayPhone: result.displayPhone ?? null, ok: true, port: credentials.port }, null, 2)}
`,
      );
    } else {
      ctx.stdout.write(
        `凭据有效：${result.displayPhone ?? "(号码信息未返回展示号)"}（webhook 将监听 127.0.0.1:${credentials.port}/whatsapp/webhook）
`,
      );
    }
    return 0;
  }

  if (credentials.kind === "teams") {
    // Teams：能拿到机器人令牌就说明 App ID / Secret / 租户三件套都对；
    // 机器人能力是否开通由 Azure 侧审核决定（PRD 的「待平台审核」状态）。
    const result = await createTeamsClient({
      config: {
        appId: credentials.appId,
        appSecret: credentials.appSecret,
        tenantId: credentials.tenantId,
      },
      request: deps.feishuRequest ?? createFeishuRequest(),
    }).verifyCredentials();
    if (!result.ok) {
      ctx.stderr.write(
        `凭据校验失败：${result.error ?? "未知原因"}
（Teams 机器人还需在 Azure 侧完成注册与平台审核）
`,
      );
      return 1;
    }
    if (flags.json) {
      ctx.stdout.write(
        `${JSON.stringify({ ok: true, port: credentials.port, verified: "botToken" }, null, 2)}
`,
      );
    } else {
      ctx.stdout.write(
        `凭据有效：已取到机器人令牌（回调将监听 127.0.0.1:${credentials.port}/api/messages）
`,
      );
    }
    return 0;
  }

  if (credentials.kind === "app") {
    if (String(platform) === "dingtalk") {
      // 钉钉没有更便宜的"我是谁"接口：能换到 accessToken 就说明 AppKey/AppSecret 有效。
      const result = await createDingTalkClient({
        config: { appKey: credentials.appId, appSecret: credentials.appSecret },
        request: deps.dingtalkRequest ?? createFeishuRequest(),
      }).verifyCredentials();
      if (!result.ok) {
        ctx.stderr.write(`凭据校验失败：${result.error ?? "未知原因"}\n`);
        return 1;
      }
      if (flags.json) {
        ctx.stdout.write(`${JSON.stringify({ ok: true, verified: "accessToken" }, null, 2)}\n`);
      } else {
        ctx.stdout.write("凭据有效：已换取 accessToken\n");
      }
      return 0;
    }
    // 飞书没有 `getMe`：换到 tenant_access_token 再问 `/bot/v3/info`，
    // 这一步同时证明了"凭据有效"与"应用已开通机器人能力"。
    const result = await createFeishuCheckClient(credentials, deps).getBotInfo();
    if (!result.ok) {
      ctx.stderr.write(`凭据校验失败：${result.error ?? "未知原因"}\n`);
      return 1;
    }
    const name = result.name ?? "(未知)";
    if (flags.json) {
      ctx.stdout.write(
        `${JSON.stringify({ botName: name, ok: true, openId: result.openId ?? null }, null, 2)}\n`,
      );
    } else {
      ctx.stdout.write(`凭据有效：${name}\n`);
    }
    return 0;
  }

  if (platform === "discord" || platform === "telegram") {
    const token = credentials.kind === "token" ? credentials.token : "";
    const result =
      platform === "discord"
        ? await getDiscordMe({ token }, { request: deps.discordRequest ?? createDiscordRequest() })
        : await checkTelegramToken(token, deps);
    if (!result.ok) {
      ctx.stderr.write(`令牌校验失败：${result.error}\n`);
      return 1;
    }
    const raw = "result" in result ? ((result.result ?? {}) as Record<string, unknown>) : {};
    const username = typeof raw.username === "string" ? raw.username : "(未知)";
    if (flags.json) {
      ctx.stdout.write(`${JSON.stringify({ ok: true, username }, null, 2)}\n`);
    } else {
      ctx.stdout.write(`令牌有效：${platform === "telegram" ? `@${username}` : username}\n`);
    }
    return 0;
  }

  // 走到这里说明是个还没接凭据校验的平台（理论上不可达：上面按 kind 分支已覆盖）。
  ctx.stderr.write(`${platform} 的凭据校验尚未接入\n`);
  return 1;
}
