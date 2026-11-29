/**
 * 平台游标与去重的持久化（PRD-Quin-Work.md FR-16）。
 *
 * 为什么需要它：长轮询的重启是常态（进程被中断、机器休眠、bot 重启换版本）。
 * 没有落盘游标，重启后要么把旧消息重新处理一遍（用户看到 bot 重复回答），
 * 要么丢掉停机期间的消息（用户以为 bot 挂了）。Telegram 的 `offset` 语义正好是
 * "确认到这条之前都已处理"，所以它是最小且充分的持久化单位。
 *
 * 只存两类东西：**平台游标**（如 Telegram offset）与**最近处理过的消息 id**（跨平台通用去重）。
 * 后者是有上限的环形集合：平台偶尔会重发（网络重试、网关重放），只靠游标不够。
 */
export interface ChatBotCursorStore {
    readCursor(platform: string): string | null;
    writeCursor(platform: string, cursor: string): void;
    hasSeen(platform: string, messageId: string): boolean;
    markSeen(platform: string, messageId: string): void;
    /** 会话作用域 → Quin 会话 id（`/resume` 用）。缺省表示该会话还没建立。 */
    readSession(scope: string): string | null;
    writeSession(scope: string, sessionId: string): void;
    clearSession(scope: string): void;
}
/** 文件型 store：一个平台一个游标 + 一份有上限的已见消息 id。坏文件当空，不让 bot 起不来。 */
export declare class FileChatBotCursorStore implements ChatBotCursorStore {
    private readonly filePath;
    constructor(filePath: string);
    readCursor(platform: string): string | null;
    writeCursor(platform: string, cursor: string): void;
    hasSeen(platform: string, messageId: string): boolean;
    markSeen(platform: string, messageId: string): void;
    readSession(scope: string): string | null;
    writeSession(scope: string, sessionId: string): void;
    clearSession(scope: string): void;
    private load;
    private save;
}
/** 内存 store：测试与"进程内只跑一次"的场景用。 */
export declare class MemoryChatBotCursorStore implements ChatBotCursorStore {
    private readonly cursors;
    private readonly seen;
    private readonly sessions;
    readCursor(platform: string): string | null;
    writeCursor(platform: string, cursor: string): void;
    hasSeen(platform: string, messageId: string): boolean;
    markSeen(platform: string, messageId: string): void;
    readSession(scope: string): string | null;
    writeSession(scope: string, sessionId: string): void;
    clearSession(scope: string): void;
}
/** bot 状态文件默认位置：与其它宿主状态同处 `~/.quin`，但按平台分文件便于单独清理。 */
export declare function resolveChatBotStatePath(storageRoot: string, platform: string): string;
//# sourceMappingURL=cursor-store.d.ts.map