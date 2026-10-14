import type {
  ChatBotAdapter,
  ChatBotInboundMessage,
  ChatBotOutboundAttachment,
  ChatBotPlatform,
} from "./types.js";
import {
  DEFAULT_MAX_MESSAGE_CHARS,
  isSenderAllowed,
  parseChatBotCommand,
  toOutboundMessages,
  type ChatBotCommandName,
} from "./router.js";

/**
 * Bot 运行时循环（PRD-Quin-Work.md FR-16）。
 *
 * 这里是"平台适配器"与"Quin 会话"之间的唯一交汇点。之所以把它单独成层、用**注入的会话桥**
 * （而不是直接 import 会话运行时）：
 * - 循环的正确性（去重、退避、错误不吞、权限、命令语义）是产品行为，必须可测；
 *   注入桥之后，全部用假实现就能把 8 条行为钉住，不需要真的起一个 agent；
 * - 8 个平台共用这一个循环，平台差异只在适配器里——这是"接第 2 到第 8 个平台不用重写逻辑"的前提。
 *
 * 三条硬规则：
 * 1. **先处理再确认**：`acknowledge` 在处理完之后调用。反过来会在处理失败时永久丢消息；
 * 2. **一条失败不能杀死循环**：拉取失败按 `retry_after`（有则用）或指数退避重试；
 *    处理失败把原因回给用户并继续下一条；
 * 3. **不做"猜测式"兜底**：bridge 返回什么就发什么，没有内容就不发，不用占位文案冒充结果。
 */

export interface ChatBotSessionStatus {
  hasSession: boolean;
  running: boolean;
  /** 最近一次失败的简短原因（可选）。 */
  lastError?: string;
  /** 当前会话的标识，用于 /status 显示。 */
  sessionId?: string;
}

export interface ChatBotAskResult {
  text: string;
  sessionId?: string;
  /**
   * 随回答一起回的附件（FR-16.6 出站半边）。url 必须是平台能拉取的公网地址；
   * 适配器没有附件发送能力时，运行时会把链接降级为文本行发出。
   */
  attachments?: readonly ChatBotOutboundAttachment[];
}

/** 会话桥：由 CLI/宿主实现，把 bot 消息接到真正的会话运行时。 */
export interface ChatBotSessionBridge {
  describe(scope: string): Promise<ChatBotSessionStatus>;
  startNewSession(scope: string, initialPrompt?: string): Promise<ChatBotSessionStatus>;
  stopCurrent(scope: string): Promise<boolean>;
  ask(
    scope: string,
    text: string,
    context: { message: ChatBotInboundMessage },
  ): Promise<ChatBotAskResult>;
}

export interface ChatBotRuntimeOptions {
  adapter: ChatBotAdapter;
  bridge: ChatBotSessionBridge;
  /** 允许指挥 bot 的用户 id；缺省时只响应私聊（见 router 的 isSenderAllowed）。 */
  allowedUserIds?: readonly string[];
  logger?: {
    info: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
  };
  /** 测试与"进程内跑一轮"用：注入的休眠与时钟。 */
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  /** 连续失败时的退避参数。 */
  backoff?: { baseMs?: number; maxMs?: number };
  /** 每轮之间的额外停顿；实际停顿不会低于 `MIN_IDLE_YIELD_MS`（默认 0，即只保留下限）。 */
  idleDelayMs?: number;
}

const DEFAULT_BACKOFF_BASE_MS = 1_000;
const DEFAULT_BACKOFF_MAX_MS = 60_000;
/**
 * 空轮的最小让步时间。**推送型适配器（Discord / 飞书）的 `poll()` 会立刻返回**，
 * 而长轮询（Telegram）会自己阻塞几十秒——所以"空轮不睡"对后者无害，对前者却是灾难：
 * `run()` 会变成微任务热循环，事件循环永远轮不到定时器，
 * 于是长连接的心跳、重连、存活看门狗**全部不触发**（表现为"bot 在跑，但消息永远不来"）。
 */
const MIN_IDLE_YIELD_MS = 50;

export class ChatBotRuntime {
  private readonly adapter: ChatBotAdapter;
  private readonly bridge: ChatBotSessionBridge;
  private readonly allowedUserIds: readonly string[];
  private readonly logger: NonNullable<ChatBotRuntimeOptions["logger"]>;
  private readonly sleep: NonNullable<ChatBotRuntimeOptions["sleep"]>;
  private readonly backoff: { baseMs: number; maxMs: number };
  private readonly idleDelayMs: number;

  constructor(options: ChatBotRuntimeOptions) {
    this.adapter = options.adapter;
    this.bridge = options.bridge;
    this.allowedUserIds = options.allowedUserIds ?? [];
    this.logger = options.logger ?? { info: () => {}, warn: () => {} };
    this.sleep = options.sleep ?? defaultSleep;
    this.backoff = {
      baseMs: options.backoff?.baseMs ?? DEFAULT_BACKOFF_BASE_MS,
      maxMs: options.backoff?.maxMs ?? DEFAULT_BACKOFF_MAX_MS,
    };
    this.idleDelayMs = options.idleDelayMs ?? 0;
  }

  /**
   * 跑一轮：拉取 → 逐条处理 → 确认。返回处理过的消息条数（便于测试与调度）。
   * 拉取失败**抛出**，由 {@link run} 决定退避；这样"一次失败"与"一轮空转"不会被混为一谈。
   */
  async runOnce(signal?: AbortSignal): Promise<number> {
    const messages = await this.adapter.poll(signal);
    let handled = 0;
    for (const message of messages) {
      if (signal?.aborted === true) break;
      await this.handleMessage(message, signal);
      // 逐条确认：一条处理完就落盘已见，进程在中途挂掉也不会重复处理它。
      await this.adapter.acknowledge([message]);
      handled += 1;
    }
    return handled;
  }

  /** 长轮询循环。`signal` 中止即返回（不抛），便于宿主优雅停机。 */
  async run(signal?: AbortSignal): Promise<void> {
    let consecutiveFailures = 0;
    while (signal?.aborted !== true) {
      try {
        const handled = await this.runOnce(signal);
        consecutiveFailures = 0;
        if (handled === 0) {
          // 下限 50ms 而不是"按 idleDelayMs 可为 0"：见 MIN_IDLE_YIELD_MS 的说明。
          await this.sleep(Math.max(this.idleDelayMs, MIN_IDLE_YIELD_MS), signal);
        }
      } catch (error) {
        // 走 helper 而不是直接比较：`aborted` 由外部（宿主/上层）改写，TS 会把 while 条件里的
        // `!== true` 当成已收窄，从而把这里判成"永远不可能为真"。语义没变，只是绕开错误的收窄。
        if (isAborted(signal)) return;
        consecutiveFailures += 1;
        const retryAfterMs = readRetryAfterMs(error);
        const delayMs =
          retryAfterMs ??
          Math.min(this.backoff.maxMs, this.backoff.baseMs * 2 ** (consecutiveFailures - 1));
        this.logger.warn("[chatbot] 拉取失败，按退避重试", {
          consecutiveFailures,
          delayMs,
          platform: this.adapter.platform,
          reason: toMessage(error),
        });
        await this.sleep(delayMs, signal);
      }
    }
  }

  /** 处理一条消息：权限 → 命令 → 提问 → 回复。任何一步失败都回给用户原因，不静默。 */
  async handleMessage(message: ChatBotInboundMessage, signal?: AbortSignal): Promise<void> {
    if (!isSenderAllowed(message, { allowedUserIds: this.allowedUserIds })) {
      this.logger.info("[chatbot] 忽略未授权发送者", {
        conversationKind: message.conversationKind,
        platform: message.platform,
        senderId: message.sender.id,
      });
      await this.reply(message, REFUSAL_TEXT);
      return;
    }

    const command = parseChatBotCommand(message.text);
    if (command) {
      await this.handleCommand(message, command.name, command.args, signal);
      return;
    }

    if (message.text.trim().length === 0) {
      // 纯附件消息：当前只交付引用，不能凭空编造内容。
      await this.reply(message, ATTACHMENT_ONLY_TEXT);
      return;
    }

    try {
      const result = await this.bridge.ask(buildScope(message), message.text, { message });
      if (result.text.trim().length > 0 || (result.attachments?.length ?? 0) > 0) {
        await this.replyWithAttachments(message, result.text, result.attachments ?? []);
      }
    } catch (error) {
      this.logger.warn("[chatbot] 会话处理失败", {
        platform: message.platform,
        reason: toMessage(error),
      });
      await this.reply(message, `${FAILURE_PREFIX}${toMessage(error)}`);
    }
  }

  private async handleCommand(
    message: ChatBotInboundMessage,
    name: ChatBotCommandName,
    args: string,
    signal?: AbortSignal,
  ): Promise<void> {
    const scope = buildScope(message);
    if (signal?.aborted === true) return;
    try {
      switch (name) {
        case "help":
          await this.reply(message, HELP_TEXT);
          return;
        case "status": {
          const status = await this.bridge.describe(scope);
          await this.reply(message, formatStatus(status));
          return;
        }
        case "new": {
          const status = await this.bridge.startNewSession(
            scope,
            args.length > 0 ? args : undefined,
          );
          await this.reply(message, formatNewSession(status));
          return;
        }
        case "stop": {
          const stopped = await this.bridge.stopCurrent(scope);
          await this.reply(message, stopped ? STOPPED_TEXT : NOTHING_RUNNING_TEXT);
          return;
        }
      }
    } catch (error) {
      this.logger.warn("[chatbot] 命令执行失败", {
        command: name,
        platform: message.platform,
        reason: toMessage(error),
      });
      await this.reply(message, `${FAILURE_PREFIX}${toMessage(error)}`);
    }
  }

  private async reply(message: ChatBotInboundMessage, text: string): Promise<void> {
    const outbound = toOutboundMessages(text, {
      conversationId: message.conversationId,
      maxChars: Math.min(
        this.adapter.capabilities.maxMessageChars || DEFAULT_MAX_MESSAGE_CHARS,
        DEFAULT_MAX_MESSAGE_CHARS,
      ),
      replyToMessageId: message.messageId,
    });
    for (const part of outbound) {
      const result = await this.adapter.send(part);
      if (!result.ok) {
        // 发送失败没有更上一层可退：记下来，但不重试（重试会重复刷屏），也不抛出打断循环。
        this.logger.warn("[chatbot] 回复发送失败", {
          platform: this.adapter.platform,
          reason: result.error ?? "unknown",
        });
        return;
      }
    }
  }

  /**
   * 回复正文与附件（FR-16.6 出站半边）。
   *
   * 顺序：先正文、后附件（用户先读到结论，再拿到产物）。适配器有 `sendAttachments`
   * 就走原生发送；没有——或原生发送失败——就降级为链接文本行（url 是公网地址，
   * 用户至少点得开）。降级会**重列全部附件**：原生路径可能已发出去一部分，
   * 重复一条链接比悄悄少一个产物更容易被用户发现。
   */
  private async replyWithAttachments(
    message: ChatBotInboundMessage,
    text: string,
    attachments: readonly ChatBotOutboundAttachment[],
  ): Promise<void> {
    if (text.trim().length > 0) {
      await this.reply(message, text);
    }
    if (attachments.length === 0) return;

    if (this.adapter.sendAttachments) {
      const result = await this.adapter.sendAttachments({
        conversationId: message.conversationId,
        attachments,
        replyToMessageId: message.messageId,
      });
      if (result.ok) return;
      this.logger.warn("[chatbot] 附件原生发送失败，降级为链接", {
        platform: this.adapter.platform,
        reason: result.error ?? "unknown",
      });
    }
    await this.reply(
      message,
      attachments
        .map((attachment) => {
          const name = attachment.caption ?? attachment.fileName ?? attachment.kind;
          return `${name}：${attachment.url}`;
        })
        .join("\n"),
    );
  }
}

/** 会话作用域与 router 的会话键保持一致：同一平台的同一会话才是同一段对话。 */
function buildScope(message: ChatBotInboundMessage): string {
  return `${message.platform}:${message.conversationKind}:${message.conversationId}`;
}

function formatStatus(status: ChatBotSessionStatus): string {
  const lines = [status.hasSession ? "会话：已建立" : "会话：尚未建立"];
  lines.push(status.running ? "状态：正在运行" : "状态：空闲");
  if (status.sessionId) lines.push(`标识：${status.sessionId}`);
  if (status.lastError) lines.push(`最近错误：${status.lastError}`);
  return lines.join("\n");
}

function formatNewSession(status: ChatBotSessionStatus): string {
  if (status.running) return "已开新会话，前一个任务仍在收尾。";
  return status.sessionId ? `已开新会话（${status.sessionId}）。` : "已开新会话。";
}

function readRetryAfterMs(error: unknown): number | null {
  if (typeof error !== "object" || error === null) return null;
  const value = (error as { retryAfterSeconds?: unknown }).retryAfterSeconds;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return null;
  return Math.ceil(value * 1000);
}

function toMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 中止判定收敛成函数：`signal.aborted` 由外部改写，而 TS 的控制流收窄会认为
 * "同一作用域里已经判过 `!== true`，后面就不可能为真"。经过一次函数调用再读，收窄不再生效。
 */
function isAborted(signal?: AbortSignal): boolean {
  return signal?.aborted === true;
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    timer.unref?.();
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export const HELP_TEXT = [
  "可用命令：",
  "/new [初始需求] — 开一个新会话",
  "/status — 查看当前会话与运行状态",
  "/stop — 停止正在运行的任务",
  "/help — 显示本说明",
  "直接发消息即视为继续当前会话。",
].join("\n");

const REFUSAL_TEXT = "这个会话没有指挥我的权限。请在配置里把你的用户 id 加进允许名单。";
const ATTACHMENT_ONLY_TEXT = "目前只能处理文字：附件可以先发下载链接，或把内容贴成文本。";
const FAILURE_PREFIX = "处理失败：";
const STOPPED_TEXT = "已请求停止当前任务。";
const NOTHING_RUNNING_TEXT = "当前没有正在运行的任务。";

export type { ChatBotPlatform };
