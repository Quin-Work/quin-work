import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { ChatBotRuntime, CHATBOT_PLATFORMS, FileChatBotCursorStore } from "@quin/chatbot";
import { requirePlatformCredentials } from "./bot-credentials.js";
import {
  createServeAdapter,
  resolveChatBotStatePath,
  resolvePlatformStatus,
  startConnectedAdapter,
  type BotPlatformDeps,
} from "./bot-platforms.js";
import { runCheck } from "./bot-check.js";
import {
  CliChatBotSessionBridge,
  parseCliPromptStream,
  type CliPromptRunner,
} from "./bot-session-bridge.js";
import type { RunContext } from "@quin/shared-types";

/**
 * `quin bot` —— 聊天 Bot 的入口（PRD-Quin-Work.md FR-16）。
 *
 * 三个子命令，每个都对应一件用户真会做的事：
 * - `platforms`：看支持哪些平台、哪些**已经实现**（未实现的不假装可用）；
 * - `check`：拿凭据问一句"我是谁"，在把 bot 挂到群里之前先确认凭据有效；
 * - `serve`：接消息，接到本机会话运行时上（每条消息走一次 CLI，见 bot-session-bridge.ts 的理由）。
 *
 * 凭据**只从命令行参数读**（`--token` 或 `--app-id`/`--app-secret`），不引入新的环境变量：
 * 它们会被 `ps` 看到，但比"写进 dotenv 后被同步走"更容易察觉，且在文档里只需交代一处。
 * 按平台分两种形态的原因是 PRD 的接入表：Telegram/Discord 是单一 Bot Token，
 * 飞书/Lark（以及后续钉钉/企微/Teams）是「App ID + Secret」的自建应用。
 */

export const BOT_COMMAND_USAGE = `Usage:
  quin bot platforms [--json]
  quin bot check --platform <telegram|discord> --token <token> [--json]
  quin bot check --platform <feishu|lark> --app-id <App ID> --app-secret <App Secret> [--json]
  quin bot check --platform dingtalk --app-id <AppKey> --app-secret <AppSecret> [--json]
  quin bot check --platform teams --app-id <Azure App ID> --app-secret <secret> --tenant-id <tenant> [--json]
  quin bot check --platform wecom --app-id <corpid> --app-secret <secret> --agent-id <id> --callback-token <t> --aes-key <k> [--json]
  quin bot check --platform whatsapp --app-id <phone_number_id> --app-secret <token> --signing-secret <app secret> --callback-token <verify token> [--json]
  quin bot serve --platform <telegram|discord|feishu|lark|dingtalk> --token <token>|--app-id <id> --app-secret <secret> [--workspace <path>] [--allow-user <id>]...

自建应用类平台的 --app-id / --app-secret 就是各自的客户端凭据：
飞书 / Lark 是 App ID + App Secret，钉钉是 AppKey + AppSecret。`;

export interface BotCommandFlags {
  aesKey?: string;
  /** 企微自建应用的 AgentId（主动发消息必填）。 */
  agentId?: string;
  allowUsers: string[];
  appId?: string;
  /** 自建应用的 App Secret。 */
  appSecret?: string;
  /** 企微回调配置里的 Token。 */
  callbackToken?: string;
  /** 工作目录解析（`--cwd` 在入口层处理，与其它命令一致）。 */
  cwd?: () => string;
  json: boolean;
  platform?: string;
  /** 回调监听端口（企微 / Teams 的公网入口都转发到这里）。 */
  port?: string;
  /** Meta 应用 Secret（WhatsApp 验签用）。 */
  signingSecret?: string;
  /** Azure 租户 id（Teams 用；多租户可填 botframework.com）。 */
  tenantId?: string;
  token?: string;
  workspace?: string;
}

export interface BotCommandDependencies extends BotPlatformDeps {
  /** 测试用：替换"每条消息跑一次 CLI"的实现。 */
  runPrompt?: CliPromptRunner;
  /** 测试用：不开长轮询，只跑指定轮数。 */
  runRounds?: number;
}

export async function runBotCommand(
  ctx: RunContext,
  flags: BotCommandFlags,
  rest: readonly string[],
  deps: BotCommandDependencies = {},
): Promise<number> {
  const subcommand = rest[0];
  try {
    switch (subcommand) {
      case "platforms":
        return runPlatforms(ctx, flags);
      case "check":
        return await runCheck(ctx, flags, deps);
      case "serve":
        return await runServe(ctx, flags, deps);
      default:
        ctx.stderr.write(
          `${subcommand ? `未知子命令：${subcommand}\n` : ""}${BOT_COMMAND_USAGE}\n`,
        );
        return 1;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.stderr.write(`${message}\n`);
    return 1;
  }
}

function runPlatforms(ctx: RunContext, flags: BotCommandFlags): number {
  const rows = CHATBOT_PLATFORMS.map((platform) => {
    const status = resolvePlatformStatus(platform);
    return {
      adapterReady: status?.adapterReady ?? false,
      connectionReady: status?.connectionReady ?? false,
      maxMessageChars: status?.maxMessageChars ?? null,
      notes: status?.notes ?? null,
      platform,
    };
  });
  if (flags.json) {
    ctx.stdout.write(`${JSON.stringify(rows, null, 2)}\n`);
    return 0;
  }
  ctx.stdout.write("平台      适配器   连接     单条上限   说明\n");
  for (const row of rows) {
    const adapter = row.adapterReady ? "就绪" : "未实现";
    // 连接一栏区分"未接"与"未实现"：前者是实现了一半，后者是还没开始，别混为一谈。
    const connection = row.connectionReady ? "就绪" : row.adapterReady ? "未接" : "未实现";
    ctx.stdout.write(
      `${row.platform.padEnd(9)} ${adapter.padEnd(8)} ${connection.padEnd(8)} ${
        row.maxMessageChars === null ? "—".padEnd(10) : String(row.maxMessageChars).padEnd(10)
      } ${row.notes ?? "—"}\n`,
    );
  }
  return 0;
}

async function runServe(
  ctx: RunContext,
  flags: BotCommandFlags,
  deps: BotCommandDependencies,
): Promise<number> {
  const credentials = requirePlatformCredentials(flags);
  const { platform } = credentials;
  // 门禁按**两列状态**判，不按平台名硬编码：某个平台多接了一条连接链路时，
  // 这里只改状态表，不会忘记放行（或忘记拦下）。
  if (resolvePlatformStatus(platform)?.connectionReady !== true) {
    ctx.stderr.write(
      `${platform} 的连接尚未接通（见 quin bot platforms 的两列状态），现在启动只会空转\n`,
    );
    return 1;
  }
  const workingDirectory = resolve(flags.workspace ?? (flags.cwd ?? process.cwd)());
  const store = new FileChatBotCursorStore(resolveChatBotStatePath(workingDirectory, platform));
  const adapter = createServeAdapter(credentials, store, {
    ...deps,
    // 长连接的连接/重连情况必须让用户看得见：静默重连等于"看起来在跑、其实收不到消息"。
    connectionLogger: {
      info: (message) => ctx.stderr.write(`${message}\n`),
      warn: (message) => ctx.stderr.write(`${message}\n`),
    },
    gatewayLogger: {
      info: (...args) => ctx.stderr.write(`${args.map(toText).join(" ")}\n`),
      warn: (...args) => ctx.stderr.write(`${args.map(toText).join(" ")}\n`),
    },
  });
  if (!adapter) {
    ctx.stderr.write(
      `${platform} 的连接尚未接通（见 quin bot platforms 的两列状态），现在启动只会空转\n`,
    );
    return 1;
  }
  startConnectedAdapter(adapter);
  const bridge = new CliChatBotSessionBridge({
    runPrompt: deps.runPrompt ?? createCliPromptRunner({ workingDirectory }),
    sessions: {
      clear: (scope) => store.clearSession(scope),
      read: (scope) => store.readSession(scope),
      write: (scope, sessionId) => store.writeSession(scope, sessionId),
    },
  });
  const runtime = new ChatBotRuntime({
    adapter,
    allowedUserIds: flags.allowUsers,
    bridge,
    logger: {
      info: (...args) => ctx.stderr.write(`${args.map(toText).join(" ")}\n`),
      warn: (...args) => ctx.stderr.write(`${args.map(toText).join(" ")}\n`),
    },
  });

  if (deps.runRounds !== undefined) {
    for (let round = 0; round < deps.runRounds; round += 1) {
      await runtime.runOnce();
    }
    return 0;
  }

  const controller = new AbortController();
  const stop = () => controller.abort();
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  ctx.stdout.write(`bot 已启动（platform=${platform}，workspace=${workingDirectory}）\n`);
  try {
    await runtime.run(controller.signal);
  } finally {
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
  }
  return 0;
}

/**
 * 每条消息跑一次当前 CLI：`-p <text> --json [--resume <sessionId>]`。
 * 用当前可执行文件与入口路径而不是硬编码 `quin`，开发态（tsx/dist）与打包态都能用。
 */
export function createCliPromptRunner(options: {
  workingDirectory: string;
  entryPath?: string;
  execPath?: string;
  /** 额外参数（例如桌面端 bundle 需要的 `--surface desktop`）。 */
  extraArgs?: string[];
}): CliPromptRunner {
  return async (request) => {
    const entry = options.entryPath ?? process.argv[1];
    if (!entry) return { error: "无法定位 CLI 入口（process.argv[1] 为空）", text: "" };
    const args = [
      entry,
      "-p",
      request.prompt,
      "--json",
      "--cwd",
      options.workingDirectory,
      ...(options.extraArgs ?? []),
      ...(request.resumeSessionId ? ["--resume", request.resumeSessionId] : []),
    ];
    return await new Promise((resolveResult) => {
      const child = spawn(options.execPath ?? process.execPath, args, {
        cwd: options.workingDirectory,
        stdio: ["ignore", "pipe", "pipe"],
      });
      const stdout: string[] = [];
      let stderr = "";
      child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk.toString("utf8")));
      child.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString("utf8");
      });
      const abort = () => child.kill();
      request.signal?.addEventListener("abort", abort, { once: true });
      child.on("error", (error) => {
        request.signal?.removeEventListener("abort", abort);
        resolveResult({ error: error.message, text: "" });
      });
      child.on("close", (code) => {
        request.signal?.removeEventListener("abort", abort);
        const lines = stdout.join("").split("\n");
        const parsed = parseCliPromptStream(lines);
        if (code !== 0) {
          resolveResult({
            error: `${stderr.trim().split("\n").at(-1) ?? `进程退出码 ${code}`}`,
            text: parsed.text,
            ...(parsed.sessionId ? { sessionId: parsed.sessionId } : {}),
          });
          return;
        }
        resolveResult(parsed);
      });
    });
  };
}

function toText(value: unknown): string {
  return typeof value === "string" ? value : JSON.stringify(value);
}

/** `--allow-user` 可重复；去空、去重，顺序保留（便于日志对照用户输入）。 */
export function normalizeBotAllowUsers(value: unknown): string[] {
  const list = Array.isArray(value) ? value : value === undefined ? [] : [value];
  const seen = new Set<string>();
  for (const item of list) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (trimmed.length > 0) seen.add(trimmed);
  }
  return [...seen];
}
