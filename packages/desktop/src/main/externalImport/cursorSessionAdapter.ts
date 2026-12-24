/**
 * Cursor 会话适配器（数据导入「从应用导入」的新来源）。
 *
 * Cursor 是 VS Code 派生 IDE：聊天/Composer 会话存在用户数据目录的
 * `User/globalStorage/state.vscdb` SQLite 的 `ItemTable` 中：
 * - `composer.composerHeaders`：所有 Composer 的头信息（composerId/name/时间/工作区）；
 * - `composerConvHeaders:<composerId>:<chunk>`：一个 Composer 的 bubble 顺序表；
 * - `bubbleId:<composerId>:<bubbleId>`：每条 bubble 的 JSON（type=1 用户 / 2 助手，text 正文）。
 *
 * 只读：`readOnly` 打开别人的库，缺库/缺表/损坏都退化成「没有会话」，不拖垮整页检测。
 * 新版本 Cursor 的 `composerData:<id>` 可能用 inline / log chunk 存储 bubble 顺序，
 * 这里优先读 `composerConvHeaders`，读不到时再按 `bubbleId:<id>:%` 枚举并按 createdAt 排序兜底。
 */
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportedSession, ExternalImportedSessionCandidate } from "@quin/shared";
import { logger } from "../logger.js";
import {
  buildCandidate,
  deriveCandidateTitle,
  scanSessionFiles,
  type ExternalSessionSourceAdapter,
} from "./sessionSourceAdapter.js";
import {
  dropInjectedUserMessage,
  finalizeVisibleMessages,
  isObjectRecord,
  readTrimmedString,
  type RawVisibleMessage,
} from "./sessionImportUtils.js";

const SOURCE_ID = "cursor" as const;
const LOCATOR_PREFIX = "cursor-composer:";

type NodeSqlite = typeof import("node:sqlite");
const nodeRequire = createRequire(import.meta.url);

export function cursorStateDbPath(home: string = homedir()): string {
  const appData =
    process.platform === "win32"
      ? process.env.APPDATA || join(home, "AppData", "Roaming")
      : process.platform === "darwin"
        ? join(home, "Library", "Application Support")
        : process.env.XDG_CONFIG_HOME || join(home, ".config");
  return join(appData, "Cursor", "User", "globalStorage", "state.vscdb");
}

function openReadOnlyDb(dbPath: string): import("node:sqlite").DatabaseSync | null {
  if (!existsSync(dbPath)) return null;
  try {
    const { DatabaseSync } = nodeRequire("node:sqlite") as NodeSqlite;
    return new DatabaseSync(dbPath, { readOnly: true });
  } catch (error) {
    logger.warn("[external-import] cursor state.vscdb 打开失败", {
      dbPath,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

interface CursorComposerHeader {
  composerId: string;
  name?: string;
  createdAt?: number;
  lastUpdatedAt?: number;
  workspacePath?: string;
}

function decodeUriPath(uri: unknown): string | undefined {
  if (typeof uri === "string") {
    if (!uri.startsWith("file://")) return undefined;
    try {
      const decoded = decodeURIComponent(uri.slice("file://".length));
      return /^\/[a-zA-Z]:/u.test(decoded) ? decoded.slice(1) : decoded;
    } catch {
      return undefined;
    }
  }
  if (!isObjectRecord(uri)) return undefined;
  if (typeof uri.fsPath === "string" && uri.fsPath) return uri.fsPath;
  if (typeof uri.path === "string" && uri.path) {
    try {
      const decoded = decodeURIComponent(uri.path);
      return /^\/[a-zA-Z]:/u.test(decoded) ? decoded.slice(1) : decoded;
    } catch {
      return undefined;
    }
  }
  if (typeof uri.external === "string") return decodeUriPath(uri.external);
  return undefined;
}

function workspacePathFromHeader(header: Record<string, unknown>): string | undefined {
  const workspace = isObjectRecord(header.workspaceIdentifier) ? header.workspaceIdentifier : null;
  if (workspace) {
    const fromUri = decodeUriPath(workspace.uri);
    if (fromUri) return fromUri;
    const configPath = readTrimmedString(workspace.configPath);
    if (configPath) return configPath;
  }
  const location = isObjectRecord(header.agentLocation) ? header.agentLocation : null;
  if (location && location.type === "worktree") {
    const worktreePath = readTrimmedString(location.worktreePath);
    if (worktreePath) return worktreePath;
  }
  return readTrimmedString(header.workspacePath) ?? readTrimmedString(header.cwd);
}

function parseHeaders(value: unknown): CursorComposerHeader[] {
  if (typeof value !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(value);
    const list = isObjectRecord(parsed) && Array.isArray(parsed.allComposers)
      ? parsed.allComposers
      : Array.isArray(parsed)
        ? parsed
        : [];
    const headers: CursorComposerHeader[] = [];
    for (const item of list) {
      if (!isObjectRecord(item)) continue;
      const composerId = readTrimmedString(item.composerId);
      if (!composerId) continue;
      const createdAt = typeof item.createdAt === "number" ? item.createdAt : undefined;
      const lastUpdatedAt =
        typeof item.lastUpdatedAt === "number"
          ? item.lastUpdatedAt
          : (createdAt ?? undefined);
      headers.push({
        composerId,
        ...(readTrimmedString(item.name) ? { name: readTrimmedString(item.name) } : {}),
        ...(createdAt !== undefined ? { createdAt } : {}),
        ...(lastUpdatedAt !== undefined ? { lastUpdatedAt } : {}),
        ...(workspacePathFromHeader(item) ? { workspacePath: workspacePathFromHeader(item) } : {}),
      });
    }
    return headers;
  } catch {
    return [];
  }
}

function timestampFromBubble(value: Record<string, unknown>): number | undefined {
  const raw = value.createdAt;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function bubbleToMessage(bubble: Record<string, unknown>): RawVisibleMessage | null {
  const type = bubble.type;
  // Cursor bubble type: 1 = 用户输入，2 = 助手回复。其它（tool/system）不是可见对话。
  if (type !== 1 && type !== 2) return null;
  const role: RawVisibleMessage["role"] = type === 1 ? "user" : "assistant";
  const rawText = typeof bubble.text === "string" ? bubble.text.trim() : "";
  if (!rawText) return null;
  const content = role === "user" ? dropInjectedUserMessage(rawText) : rawText;
  if (!content) return null;
  const timestamp = timestampFromBubble(bubble);
  return {
    role,
    content,
    ...(timestamp !== undefined ? { timestamp } : {}),
  };
}

interface CursorConversation {
  sessionId: string;
  title?: string;
  workspacePath?: string;
  createdAt?: number;
  updatedAt?: number;
  messages: ExternalImportedSession["messages"];
}

function readComposerMessages(
  db: import("node:sqlite").DatabaseSync,
  composerId: string,
): RawVisibleMessage[] {
  const messages: RawVisibleMessage[] = [];
  const headerRows = db
    .prepare(
      "SELECT key, value FROM ItemTable WHERE key LIKE ? ORDER BY key",
    )
    .all(`composerConvHeaders:${composerId}:%`) as Array<{ key: string; value: unknown }>;
  if (headerRows.length > 0) {
    for (const row of headerRows) {
      let entries: unknown;
      try {
        entries = JSON.parse(String(row.value));
      } catch {
        continue;
      }
      if (!Array.isArray(entries)) continue;
      for (const entry of entries) {
        if (!isObjectRecord(entry)) continue;
        const bubbleId = readTrimmedString(entry.bubbleId);
        if (!bubbleId) continue;
        const bubbleRow = db
          .prepare("SELECT value FROM ItemTable WHERE key = ?")
          .get(`bubbleId:${composerId}:${bubbleId}`) as { value?: unknown } | undefined;
        if (!bubbleRow?.value) continue;
        try {
          const bubble: unknown = JSON.parse(String(bubbleRow.value));
          if (!isObjectRecord(bubble)) continue;
          const message = bubbleToMessage(bubble);
          if (message) messages.push(message);
        } catch {
          // 单条 bubble 坏掉只跳过这条
        }
      }
    }
  }
  if (messages.length > 0) return messages;

  // 兜底：没有 convHeaders（新版可能把 inline chunk 存在 composerData 里）时，
  // 按 bubbleId 前缀枚举并按 createdAt 排序。
  const rows = db
    .prepare("SELECT key, value FROM ItemTable WHERE key LIKE ?")
    .all(`bubbleId:${composerId}:%`) as Array<{ key: string; value: unknown }>;
  const parsed: Array<{ message: RawVisibleMessage; order: number }> = [];
  for (const row of rows) {
    try {
      const bubble: unknown = JSON.parse(String(row.value));
      if (!isObjectRecord(bubble)) continue;
      const message = bubbleToMessage(bubble);
      if (!message) continue;
      parsed.push({ message, order: timestampFromBubble(bubble) ?? Number.MAX_SAFE_INTEGER });
    } catch {
      // ignore
    }
  }
  parsed.sort((left, right) => left.order - right.order);
  return parsed.map((item) => item.message);
}

function readAllComposerHeaders(db: import("node:sqlite").DatabaseSync): CursorComposerHeader[] {
  const row = db
    .prepare("SELECT value FROM ItemTable WHERE key = 'composer.composerHeaders'")
    .get() as { value?: unknown } | undefined;
  const headers = parseHeaders(row?.value);
  if (headers.length > 0) return headers;

  // 没有 composerHeaders 时退回扫描 composerData:<id> 键。
  const rows = db
    .prepare("SELECT key FROM ItemTable WHERE key LIKE 'composerData:%'")
    .all() as Array<{ key: string }>;
  return rows
    .map((item) => item.key.slice("composerData:".length))
    .filter((id) => id.length > 0)
    .map((composerId) => ({ composerId }));
}

function readCursorConversations(dbPath: string): CursorConversation[] {
  const db = openReadOnlyDb(dbPath);
  if (!db) return [];
  try {
    const headers = readAllComposerHeaders(db);
    const conversations: CursorConversation[] = [];
    for (const header of headers) {
      try {
        const rawMessages = readComposerMessages(db, header.composerId);
        if (rawMessages.length === 0) continue;
        const fallback = header.lastUpdatedAt ?? header.createdAt ?? Date.now();
        const messages = finalizeVisibleMessages(rawMessages, fallback);
        const title = header.name ?? deriveCandidateTitle(messages);
        conversations.push({
          sessionId: header.composerId,
          ...(title ? { title } : {}),
          ...(header.workspacePath ? { workspacePath: header.workspacePath } : {}),
          createdAt: header.createdAt ?? messages[0]?.timestamp,
          updatedAt: header.lastUpdatedAt ?? messages.at(-1)?.timestamp,
          messages,
        });
      } catch (error) {
        logger.warn("[external-import] cursor 会话解析失败", {
          composerId: header.composerId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    return conversations;
  } catch (error) {
    logger.warn("[external-import] cursor state.vscdb 读取失败", {
      dbPath,
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  } finally {
    try {
      db.close();
    } catch {
      // ignore
    }
  }
}

function listSessionLocators(): string[] {
  return readCursorConversations(cursorStateDbPath()).map(
    (conversation) => `${LOCATOR_PREFIX}${conversation.sessionId}`,
  );
}

function findConversation(sessionId: string): CursorConversation | undefined {
  return readCursorConversations(cursorStateDbPath()).find(
    (conversation) => conversation.sessionId === sessionId,
  );
}

export const cursorSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: async () => listSessionLocators(),

  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await listSessionLocators(),
      readCandidate: async (locator) => {
        const sessionId = locator.slice(LOCATOR_PREFIX.length);
        const conversation = findConversation(sessionId);
        if (!conversation || conversation.messages.length === 0) return null;
        const title = conversation.title ?? deriveCandidateTitle(conversation.messages);
        return buildCandidate({
          sourceId: SOURCE_ID,
          sessionId: conversation.sessionId,
          sourcePath: locator,
          ...(conversation.workspacePath ? { workspacePath: conversation.workspacePath } : {}),
          ...(title ? { title } : {}),
          ...(conversation.createdAt !== undefined ? { createdAt: conversation.createdAt } : {}),
          ...(conversation.updatedAt !== undefined ? { updatedAt: conversation.updatedAt } : {}),
          messageCount: conversation.messages.length,
        });
      },
    });
  },

  async parse(candidate: ExternalImportedSessionCandidate, targetWorkspacePath: string) {
    const sessionId = candidate.sourcePath.startsWith(LOCATOR_PREFIX)
      ? candidate.sourcePath.slice(LOCATOR_PREFIX.length)
      : candidate.sessionId;
    const conversation = findConversation(sessionId);
    if (!conversation || conversation.messages.length === 0) {
      throw new Error(`cursor session is empty: ${candidate.sessionId}`);
    }
    const title = candidate.title ?? conversation.title ?? deriveCandidateTitle(conversation.messages);
    return {
      sourceId: SOURCE_ID,
      sessionId: candidate.sessionId,
      workspacePath: targetWorkspacePath,
      sourcePath: candidate.sourcePath,
      ...(title ? { title } : {}),
      createdAt: conversation.createdAt ?? candidate.createdAt,
      updatedAt: conversation.updatedAt ?? candidate.updatedAt,
      messages: conversation.messages,
    };
  },
};
