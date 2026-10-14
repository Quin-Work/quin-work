import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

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

const MAX_SEEN_PER_PLATFORM = 500;

interface PersistedFile {
  cursors?: Record<string, string>;
  seen?: Record<string, string[]>;
  sessions?: Record<string, string>;
}

/** 文件型 store：一个平台一个游标 + 一份有上限的已见消息 id。坏文件当空，不让 bot 起不来。 */
export class FileChatBotCursorStore implements ChatBotCursorStore {
  constructor(private readonly filePath: string) {}

  readCursor(platform: string): string | null {
    return this.load().cursors?.[platform] ?? null;
  }

  writeCursor(platform: string, cursor: string): void {
    const state = this.load();
    state.cursors = { ...state.cursors, [platform]: cursor };
    this.save(state);
  }

  hasSeen(platform: string, messageId: string): boolean {
    return (this.load().seen?.[platform] ?? []).includes(messageId);
  }

  markSeen(platform: string, messageId: string): void {
    const state = this.load();
    const current = state.seen?.[platform] ?? [];
    if (current.includes(messageId)) return;
    const next = [...current, messageId].slice(-MAX_SEEN_PER_PLATFORM);
    state.seen = { ...state.seen, [platform]: next };
    this.save(state);
  }

  readSession(scope: string): string | null {
    return this.load().sessions?.[scope] ?? null;
  }

  writeSession(scope: string, sessionId: string): void {
    const state = this.load();
    state.sessions = { ...state.sessions, [scope]: sessionId };
    this.save(state);
  }

  clearSession(scope: string): void {
    const state = this.load();
    if (!state.sessions?.[scope]) return;
    const next = { ...state.sessions };
    delete next[scope];
    state.sessions = next;
    this.save(state);
  }

  private load(): PersistedFile {
    try {
      const parsed = JSON.parse(readFileSync(this.filePath, "utf8")) as unknown;
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
      return parsed as PersistedFile;
    } catch {
      return {};
    }
  }

  private save(state: PersistedFile): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    writeFileSync(this.filePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  }
}

/** 内存 store：测试与"进程内只跑一次"的场景用。 */
export class MemoryChatBotCursorStore implements ChatBotCursorStore {
  private readonly cursors = new Map<string, string>();
  private readonly seen = new Map<string, string[]>();
  private readonly sessions = new Map<string, string>();

  readCursor(platform: string): string | null {
    return this.cursors.get(platform) ?? null;
  }

  writeCursor(platform: string, cursor: string): void {
    this.cursors.set(platform, cursor);
  }

  hasSeen(platform: string, messageId: string): boolean {
    return (this.seen.get(platform) ?? []).includes(messageId);
  }

  markSeen(platform: string, messageId: string): void {
    const current = this.seen.get(platform) ?? [];
    if (current.includes(messageId)) return;
    this.seen.set(platform, [...current, messageId].slice(-MAX_SEEN_PER_PLATFORM));
  }

  readSession(scope: string): string | null {
    return this.sessions.get(scope) ?? null;
  }

  writeSession(scope: string, sessionId: string): void {
    this.sessions.set(scope, sessionId);
  }

  clearSession(scope: string): void {
    this.sessions.delete(scope);
  }
}

/** bot 状态文件默认位置：与其它宿主状态同处 `~/.quin`，但按平台分文件便于单独清理。 */
export function resolveChatBotStatePath(storageRoot: string, platform: string): string {
  return join(storageRoot, "chatbot", `${platform}.json`);
}
