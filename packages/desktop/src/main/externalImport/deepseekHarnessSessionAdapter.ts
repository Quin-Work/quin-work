/**
 * DeepSeek Harness 会话适配器。
 *
 * 布局 `~/.dsh/sessions/<编码工作目录>/<会话目录>/session[.v3|.v4].jsonl.zstd`。
 * 同一个会话目录里可能同时留着多个版本的快照，**v4 最全**，按 v4 > v3 > 无版本号 取一份。
 *
 * 文件是多帧 zstd（见 `zstdJsonlReader.ts`），事件流形态：
 * - `{type:"session", cwd, createdAt, id}`：会话头；
 * - `{type:"user/message", time, data:{content, source:{kind}}}`：`data.source.kind === "user"`
 *   才是人敲的输入，其余（`runtime-context`、`skill` 等）是框架注入；
 * - `{type:"assistant/message", time, data:{turn, message:{content}}}`：一轮可能拆成多个 step，
 *   按 turn 聚合后才能还原成一条助手回复；
 * - `{type:"session/title", data:{title}}`：会话标题。
 */
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import type { ExternalImportedSession, ExternalImportedSessionCandidate } from "@quin/shared";
import {
  collectFiles,
  emptySessionError,
  extractTextFromContentBlocks,
  finalizeVisibleMessages,
  firstTimestamp,
  isObjectRecord,
  readTrimmedString,
  statOrNull,
  stripInjectedUserContext,
  type JsonRecord,
  type RawVisibleMessage,
} from "./sessionImportUtils.js";
import { readZstdJsonLines } from "./zstdJsonlReader.js";
import {
  buildCandidate,
  deriveCandidateTitle,
  scanSessionFiles,
  type ExternalSessionSourceAdapter,
} from "./sessionSourceAdapter.js";

const SOURCE_ID = "deepseek-harness" as const;
/** 版本从新到旧：同一个会话目录只取最先命中的一份。 */
const SESSION_FILE_CANDIDATES = [
  "session.v4.jsonl.zstd",
  "session.v3.jsonl.zstd",
  "session.jsonl.zstd",
] as const;

function sessionRoot(): string {
  return join(homedir(), ".dsh", "sessions");
}

/** 一个会话目录只返回一个文件：优先 v4，其次 v3，最后无版本号。 */
async function listSessionFilePaths(): Promise<string[]> {
  const files = await collectFiles(sessionRoot(), {
    maxDepth: 2,
    matches: (fileName) => fileName.toLowerCase().endsWith(".jsonl.zstd"),
  });
  const byDirectory = new Map<string, { filePath: string; priority: number }>();
  for (const filePath of files) {
    const priority = SESSION_FILE_CANDIDATES.findIndex(
      (name) => name === basename(filePath).toLowerCase(),
    );
    if (priority < 0) {
      continue;
    }
    const sessionDir = dirname(filePath);
    const existing = byDirectory.get(sessionDir);
    if (!existing || priority < existing.priority) {
      byDirectory.set(sessionDir, { filePath, priority });
    }
  }
  return [...byDirectory.values()].map((entry) => entry.filePath);
}

export interface DeepseekHarnessConversation {
  sessionId: string;
  workspacePath?: string;
  title?: string;
  createdAt?: number;
  updatedAt?: number;
  messages: ExternalImportedSession["messages"];
}

export function extractDeepseekHarnessConversation(
  entries: readonly JsonRecord[],
  filePath: string,
  fallbackTimestamp: number,
): DeepseekHarnessConversation {
  const raw: RawVisibleMessage[] = [];
  let sessionId: string | undefined;
  let workspacePath: string | undefined;
  let title: string | undefined;
  let createdAt: number | undefined;
  let updatedAt: number | undefined;

  for (const entry of entries) {
    const type = readTrimmedString(entry.type);
    const timestamp = firstTimestamp([entry.time, entry.createdAt]);
    const data = isObjectRecord(entry.data) ? entry.data : undefined;

    if (type === "session") {
      sessionId ??= readTrimmedString(entry.id);
      workspacePath ??= readTrimmedString(entry.cwd);
      createdAt ??= firstTimestamp([entry.createdAt, entry.time]);
      continue;
    }

    if (type === "session/title") {
      title ??= readTrimmedString(data?.title);
      continue;
    }

    if (type === "user/message") {
      const source = data && isObjectRecord(data.source) ? data.source : undefined;
      if (readTrimmedString(source?.kind) !== "user") {
        continue;
      }
      const text = stripInjectedUserContext(
        extractTextFromContentBlocks(data?.content, ["text", "input_text"]),
      );
      if (!text) {
        continue;
      }
      createdAt ??= timestamp;
      updatedAt = timestamp ?? updatedAt;
      raw.push({ role: "user", content: text, ...(timestamp !== undefined ? { timestamp } : {}) });
      continue;
    }

    if (type === "assistant/message") {
      const message = data && isObjectRecord(data.message) ? data.message : undefined;
      const text = extractTextFromContentBlocks(message?.content, ["text"]);
      if (!text) {
        continue;
      }
      createdAt ??= timestamp;
      updatedAt = timestamp ?? updatedAt;
      // 同一 turn 的多个 step 会连成多条 assistant 事件，交给 finalize 合并。
      raw.push({ role: "assistant", content: text, ...(timestamp !== undefined ? { timestamp } : {}) });
    }
  }

  const messages = finalizeVisibleMessages(raw, createdAt ?? fallbackTimestamp);
  return {
    sessionId: sessionId ?? basename(dirname(filePath)),
    ...(workspacePath ? { workspacePath } : {}),
    ...(title ? { title } : {}),
    createdAt: createdAt ?? messages[0]?.timestamp,
    updatedAt: updatedAt ?? messages.at(-1)?.timestamp,
    messages,
  };
}

async function readDeepseekHarnessConversation(
  filePath: string,
): Promise<DeepseekHarnessConversation> {
  const [entries, fileStat] = await Promise.all([
    readZstdJsonLines(filePath),
    statOrNull(filePath),
  ]);
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  const conversation = extractDeepseekHarnessConversation(entries, filePath, fallbackTimestamp);
  return {
    ...conversation,
    createdAt: conversation.createdAt ?? Math.trunc(fileStat?.birthtimeMs ?? fallbackTimestamp),
    updatedAt: conversation.updatedAt ?? fallbackTimestamp,
  };
}

async function parseDeepseekHarnessSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conversation = await readDeepseekHarnessConversation(candidate.sourcePath);
  if (conversation.messages.length === 0) {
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

export const deepseekHarnessSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: listSessionFilePaths,

  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await listSessionFilePaths(),
      readCandidate: async (filePath) => {
        const conversation = await readDeepseekHarnessConversation(filePath);
        if (conversation.messages.length === 0) {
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

  parse: parseDeepseekHarnessSession,
};
