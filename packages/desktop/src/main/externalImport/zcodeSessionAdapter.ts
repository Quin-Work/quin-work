/* @brand-check-exempt: 本文件是「从 ZCode 导入会话」的适配器：类型、函数与注释必须以来源产品名 zcode/ZCode 命名与指代，才能与来源注册表一一对应。 */
/**
 * ZCode 会话适配器（本产品的上游同源产品）。
 *
 * 会话就是 `~/.zcode/v2/sessions/<工作区哈希>/<taskId>.json`，**已经是 Quin 的
 * `{meta, messages}` 结构**——不需要格式转换，只需要校验 + 过滤出可见消息。
 *
 * 注意：`~/.zcode/cli/rollout` 里是 `model-io-*.jsonl`（模型请求/响应流水），
 * 不是会话，之前把它当会话目录会数出 3 条假会话，这里改到 `v2/sessions`。
 *
 * **带 `meta.migrationSource` 的条目不算 zcode 自己的会话**：那是 zcode 从别的工具
 * （目前只有 Claude Code）导入的副本，与 Quin「迁移 → Claude 历史迁移」的产物是同一段历史，
 * 再导一遍只会得到两份重复会话。这里只取 zcode 自己产生的那部分。
 *
 * **ZCode 自己的会话现在主要存在 SQLite 里**：`~/.zcode/cli/db/db.sqlite` 的
 * `session` / `message` / `part` 三张表，`v2/sessions/` 只剩从别的工具导入的副本。
 * 所以除了枚举 JSON，还要枚举该库中不带 `migrationSource` 标记的会话。
 * 两条来源共用一个「定位符」列表，保证检测计数与可导入条数同源。
 */
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportedSession, ExternalImportedSessionCandidate } from "@quin/shared";
import {
  basenameWithoutExtension,
  collectFiles,
  emptySessionError,
  finalizeVisibleMessages,
  firstTimestamp,
  isObjectRecord,
  readJsonFile,
  readTrimmedString,
  statOrNull,
  type RawVisibleMessage,
} from "./sessionImportUtils.js";
import {
  listOwnZcodeSessions,
  readOwnZcodeSessionMessages,
} from "./zcodeSqliteStore.js";
import {
  buildCandidate,
  deriveCandidateTitle,
  scanSessionFiles,
  type ExternalSessionSourceAdapter,
} from "./sessionSourceAdapter.js";

const SOURCE_ID = "zcode" as const;

/**
 * 「怎么找到这条会话」。
 *
 * 复用一个字符串字段（`sourcePath`）而不是给跨进程契约加字段：`json` 就是原本的绝对路径，
 * `sqlite` 编码成 `zcode-sqlite:<sessionId>`。老候选与老日志里的绝对路径仍然可读。
 */
const SQLITE_LOCATOR_PREFIX = "zcode-sqlite:";

type ZcodeSessionLocator =
  | { kind: "json"; filePath: string }
  | { kind: "sqlite"; sessionId: string };

function encodeSqliteLocator(sessionId: string): string {
  return `${SQLITE_LOCATOR_PREFIX}${sessionId}`;
}

function decodeLocator(sourcePath: string): ZcodeSessionLocator {
  return sourcePath.startsWith(SQLITE_LOCATOR_PREFIX)
    ? { kind: "sqlite", sessionId: sourcePath.slice(SQLITE_LOCATOR_PREFIX.length) }
    : { kind: "json", filePath: sourcePath };
}

function sessionRoot(): string {
  return join(homedir(), ".zcode", "v2", "sessions");
}

/**
 * 只列 zcode **自己产生**的会话。
 *
 * 过滤放在文件枚举里而不是 `scan()` 里：`inspect` 的条数直接取这个列表的长度，
 * 两处口径不一致会让 UI 出现"检测到 100 条、能导入 0 条"这种对不上的数字。
 * 代价是枚举要读一遍 meta（zcode 一条会话一个文件），量级由该来源自己的会话数决定。
 *
 * 返回值可能是 `zcode-sqlite:<sessionId>` 形式的定位符（ZCode 自己的会话现在存在
 * SQLite 里），交给 `readConversationByLocator` 解析。函数名保持不变。
 */
async function listSessionFilePaths(): Promise<string[]> {
  const files = await collectFiles(sessionRoot(), {
    // `<工作区哈希>/<taskId>.json`
    maxDepth: 1,
    matches: (fileName) => fileName.toLowerCase().endsWith(".json"),
  });

  const own: string[] = [];
  for (const filePath of files) {
    const file = await readJsonFile(filePath);
    if (!file) {
      // 读不出来的文件不算会话：解析器稍后也解析不出正文，提前排除免得计数虚高。
      continue;
    }
    const meta = isObjectRecord(file.meta) ? file.meta : {};
    if (readTrimmedString(meta.migrationSource)) {
      continue;
    }
    own.push(filePath);
  }
  const sqliteLocators = listOwnZcodeSessions().map((session) =>
    encodeSqliteLocator(session.sessionId),
  );
  return [...own, ...sqliteLocators];
}

export interface ZcodeConversation {
  sessionId: string;
  workspacePath?: string;
  title?: string;
  createdAt?: number;
  updatedAt?: number;
  messages: ExternalImportedSession["messages"];
}

export function extractZcodeConversation(
  file: Record<string, unknown>,
  filePath: string,
  fallbackTimestamp: number,
): ZcodeConversation {
  const meta = isObjectRecord(file.meta) ? file.meta : {};
  const raw: RawVisibleMessage[] = [];

  const messages = Array.isArray(file.messages) ? file.messages : [];
  for (const item of messages) {
    if (!isObjectRecord(item)) {
      continue;
    }
    const role = readTrimmedString(item.role);
    if (role !== "user" && role !== "assistant") {
      continue;
    }
    const content = typeof item.content === "string" ? item.content.trim() : "";
    if (!content) {
      continue;
    }
    const timestamp = firstTimestamp([item.timestamp]);
    raw.push({ role, content, ...(timestamp !== undefined ? { timestamp } : {}) });
  }

  const finalized = finalizeVisibleMessages(raw, fallbackTimestamp);
  const taskId = readTrimmedString(meta.taskId) ?? basenameWithoutExtension(filePath, ".json");
  const workspacePath = readTrimmedString(meta.workspacePath);
  const title = readTrimmedString(meta.title);
  const createdAt = firstTimestamp([meta.createdAt]);
  const updatedAt = firstTimestamp([meta.updatedAt]);
  return {
    sessionId: taskId,
    ...(workspacePath ? { workspacePath } : {}),
    ...(title ? { title } : {}),
    createdAt: createdAt ?? finalized[0]?.timestamp,
    updatedAt: updatedAt ?? finalized.at(-1)?.timestamp,
    messages: finalized,
  };
}

async function readZcodeConversation(filePath: string): Promise<ZcodeConversation | null> {
  const [file, fileStat] = await Promise.all([readJsonFile(filePath), statOrNull(filePath)]);
  if (!file) {
    return null;
  }
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  const conversation = extractZcodeConversation(file, filePath, fallbackTimestamp);
  return {
    ...conversation,
    createdAt: conversation.createdAt ?? Math.trunc(fileStat?.birthtimeMs ?? fallbackTimestamp),
    updatedAt: conversation.updatedAt ?? fallbackTimestamp,
  };
}

function readSqliteConversation(
  sessionId: string,
  fallbackTimestamp: number,
): ZcodeConversation | null {
  const read = readOwnZcodeSessionMessages(sessionId, fallbackTimestamp);
  if (!read) {
    return null;
  }
  return {
    sessionId: read.meta.sessionId,
    ...(read.meta.directory ? { workspacePath: read.meta.directory } : {}),
    ...(read.meta.title ? { title: read.meta.title } : {}),
    createdAt: read.meta.createdAt,
    updatedAt: read.meta.updatedAt,
    messages: read.messages,
  };
}

async function readConversationByLocator(sourcePath: string): Promise<ZcodeConversation | null> {
  const locator = decodeLocator(sourcePath);
  if (locator.kind === "sqlite") {
    // SQLite 行没有文件 mtime 可用，用当前时间做兜底（JSON 侧用的是文件 mtime，同为"近期"量级）。
    // 不能用 0：finalizeVisibleMessages 的 cursor 初值就是兜底值，缺时间戳的消息会原样拿到它并
    // 落库成 1970 年。实测当前库里 2780 条 message 无一缺 time.created，这个分支命中不了，
    // 但值本身不能是错的。
    // 也不为该值去读 meta.updatedAt：scan() 会对每条候选调用一次本函数，那等于每条候选都
    // 重新打开并查询整个 session 表。
    return readSqliteConversation(locator.sessionId, Date.now());
  }
  return readZcodeConversation(locator.filePath);
}

async function parseZcodeSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conversation = await readConversationByLocator(candidate.sourcePath);
  if (!conversation || conversation.messages.length === 0) {
    throw emptySessionError(SOURCE_ID, candidate.sessionId);
  }
  const title = conversation.title ?? deriveCandidateTitle(conversation.messages);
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
}

export const zcodeSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: listSessionFilePaths,

  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await listSessionFilePaths(),
      readCandidate: async (filePath) => {
        const conversation = await readConversationByLocator(filePath);
        if (!conversation || conversation.messages.length === 0) {
          return null;
        }
        const title = conversation.title ?? deriveCandidateTitle(conversation.messages);
        return buildCandidate({
          sourceId: SOURCE_ID,
          sessionId: conversation.sessionId,
          sourcePath: filePath,
          ...(conversation.workspacePath ? { workspacePath: conversation.workspacePath } : {}),
          ...(title ? { title } : {}),
          ...(conversation.createdAt !== undefined ? { createdAt: conversation.createdAt } : {}),
          ...(conversation.updatedAt !== undefined ? { updatedAt: conversation.updatedAt } : {}),
          messageCount: conversation.messages.length,
        });
      },
    });
  },

  parse: parseZcodeSession,
};
