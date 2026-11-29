import type { ChatBotInboundMessage, ChatBotOutboundMessage, ChatBotPlatform } from "./types.js";
/**
 * 路由与文本整形（PRD-Quin-Work.md FR-16）——**纯函数**，不碰网络与存储。
 *
 * 之所以把这些放在基座而不是各平台适配器里：
 * - **会话键**决定"哪个平台的哪条会话对应哪个 Quin 会话"，这是产品语义，被各平台各写一遍必然漂移；
 * - **分条**是平台限制（Telegram 4096、Discord 2000…），但"按什么边界切"（段落 > 行 > 句 > 硬切）
 *   是体验问题，统一了才不会出现"某个平台上长回复被从单词中间切断"；
 * - **命令解析**要各平台一致：`/new`、`/stop`、`/status` 在哪里都一样。
 */
/** 会话键：`<平台>:<会话类型>:<会话 id>`。带上类型是为了私聊与群不会撞车。 */
export declare function buildConversationKey(message: ChatBotInboundMessage): string;
/**
 * Quin 会话的归属键：私聊按人隔离，群按群隔离。
 * 群里**不按人分**是刻意的——群里每个人看到的是同一段对话，按人分会让人以为 bot 失忆。
 */
export declare function buildSessionScope(message: ChatBotInboundMessage): string;
export type ChatBotCommandName = "new" | "stop" | "status" | "help";
export interface ParsedChatBotCommand {
    name: ChatBotCommandName;
    args: string;
}
/**
 * 解析 `/command`。非命令、空命令、未知命令都返回 `null`（未知命令不猜，交给上层当普通文本）。
 * 兼容 Telegram 的 `/cmd@botname` 形态：群里多个 bot 同时在线时平台会带上 @后缀。
 */
export declare function parseChatBotCommand(text: string): ParsedChatBotCommand | null;
/** 平台默认消息上限（保守取值）：适配器可覆盖，但上层不该关心具体平台。 */
export declare const DEFAULT_MAX_MESSAGE_CHARS = 4000;
/**
 * 把长回复切成分条。切点优先级：空行 > 换行 > 句末标点 > 空格 > 硬切。
 * 绝不为了"正好切在边界"而丢字：所有分片拼接后必须等于原文。
 */
export declare function chunkChatBotText(text: string, maxChars?: number): string[];
/**
 * 给多片文本编号。只有真正分了多条时才加后缀，单条时不加——否则每条短回复都挂着 `(1/1)`。
 */
export declare function numberChatBotChunks(chunks: readonly string[]): string[];
/** 把一段回复变成要发出去的消息（分条 + 编号），适配器只负责发。 */
export declare function toOutboundMessages(text: string, options: {
    conversationId: string;
    maxChars?: number;
    replyToMessageId?: string;
    platform?: ChatBotPlatform;
}): ChatBotOutboundMessage[];
/**
 * 是否允许这个人指挥 bot。
 * 空白名单 = 只允许私聊（`direct`）；群里必须显式列人，否则任何进群的人都能让 bot 干活。
 */
export declare function isSenderAllowed(message: ChatBotInboundMessage, options?: {
    allowedUserIds?: readonly string[];
}): boolean;
//# sourceMappingURL=router.d.ts.map