import type { ChatBotAdapter, ChatBotInboundMessage, ChatBotOutboundAttachment, ChatBotPlatform } from "./types.js";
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
    ask(scope: string, text: string, context: {
        message: ChatBotInboundMessage;
    }): Promise<ChatBotAskResult>;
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
    backoff?: {
        baseMs?: number;
        maxMs?: number;
    };
    /** 每轮之间的额外停顿；实际停顿不会低于 `MIN_IDLE_YIELD_MS`（默认 0，即只保留下限）。 */
    idleDelayMs?: number;
}
export declare class ChatBotRuntime {
    private readonly adapter;
    private readonly bridge;
    private readonly allowedUserIds;
    private readonly logger;
    private readonly sleep;
    private readonly backoff;
    private readonly idleDelayMs;
    constructor(options: ChatBotRuntimeOptions);
    /**
     * 跑一轮：拉取 → 逐条处理 → 确认。返回处理过的消息条数（便于测试与调度）。
     * 拉取失败**抛出**，由 {@link run} 决定退避；这样"一次失败"与"一轮空转"不会被混为一谈。
     */
    runOnce(signal?: AbortSignal): Promise<number>;
    /** 长轮询循环。`signal` 中止即返回（不抛），便于宿主优雅停机。 */
    run(signal?: AbortSignal): Promise<void>;
    /** 处理一条消息：权限 → 命令 → 提问 → 回复。任何一步失败都回给用户原因，不静默。 */
    handleMessage(message: ChatBotInboundMessage, signal?: AbortSignal): Promise<void>;
    private handleCommand;
    private reply;
    /**
     * 回复正文与附件（FR-16.6 出站半边）。
     *
     * 顺序：先正文、后附件（用户先读到结论，再拿到产物）。适配器有 `sendAttachments`
     * 就走原生发送；没有——或原生发送失败——就降级为链接文本行（url 是公网地址，
     * 用户至少点得开）。降级会**重列全部附件**：原生路径可能已发出去一部分，
     * 重复一条链接比悄悄少一个产物更容易被用户发现。
     */
    private replyWithAttachments;
}
export declare const HELP_TEXT: string;
export type { ChatBotPlatform };
//# sourceMappingURL=runtime.d.ts.map