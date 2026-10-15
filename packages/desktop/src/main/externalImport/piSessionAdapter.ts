/**
 * PI 会话适配器（`@earendil-works/pi-coding-agent`）。
 *
 * 布局 `~/.pi/agent/sessions/<编码工作目录>/<时间戳>_<uuid>.jsonl`。文件是**条目树**：
 * - 首行 `{type:"session", version, id, timestamp, cwd}` 是文件头（没有 id/parentId）；
 * - `{type:"message", message:{role, content}}` 是对话条目；
 * - `{type:"session_info", name}` 是用户给会话起的名字（`/name`）；
 * - 其余（`custom` / `model_change` / `compaction` / `label` …）不是可见对话。
 *
 * `content` 既可能是字符串（用户输入常见）也可能是块数组；
 * 助手侧只取 `text`——`thinking` 与 `toolCall` 不是用户可见回复。
 */
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExternalImportedSession, ExternalImportedSessionCandidate } from "@quin/shared";
import {
  basenameWithoutExtension,
  collectFiles,
  emptySessionError,
  extractTextFromContentBlocks,
  finalizeVisibleMessages,
  firstTimestamp,
  isObjectRecord,
  readJsonLines,
  readTrimmedString,
  statOrNull,
  stripInjectedUserContext,
  type JsonRecord,
  type RawVisibleMessage,
} from "./sessionImportUtils.js";
import {
  buildCandidate,
  deriveCandidateTitle,
  scanSessionFiles,
  type ExternalSessionSourceAdapter,
} from "./sessionSourceAdapter.js";

const SOURCE_ID = "pi" as const;

function sessionRoot(): string {
  return join(homedir(), ".pi", "agent", "sessions");
}

async function listSessionFilePaths(): Promise<string[]> {
  return collectFiles(sessionRoot(), {
    // `<编码工作目录>/<时间戳>_<uuid>.jsonl`
    maxDepth: 1,
    matches: (fileName) => fileName.toLowerCase().endsWith(".jsonl"),
  });
}

export interface PiConversation {
  sessionId: string;
  workspacePath?: string;
  title?: string;
  createdAt?: number;
  updatedAt?: number;
  messages: ExternalImportedSession["messages"];
}

/** 文件名形如 `<ISO 时间戳>_<uuid>.jsonl`，uuid 段就是会话 id。 */
function readSessionIdFromFileName(filePath: string): string {
  const name = basenameWithoutExtension(filePath, ".jsonl");
  const separatorIndex = name.lastIndexOf("_");
  return separatorIndex >= 0 ? name.slice(separatorIndex + 1) : name;
}

export function extractPiConversation(
  entries: readonly JsonRecord[],
  filePath: string,
  fallbackTimestamp: number,
): PiConversation {
  const raw: RawVisibleMessage[] = [];
  let sessionId: string | undefined;
  let workspacePath: string | undefined;
  let title: string | undefined;
  let createdAt: number | undefined;
  let updatedAt: number | undefined;

  for (const entry of entries) {
    const type = readTrimmedString(entry.type);
    const entryTimestamp = firstTimestamp([entry.timestamp]);

    if (type === "session") {
      sessionId ??= readTrimmedString(entry.id);
      workspacePath ??= readTrimmedString(entry.cwd);
      createdAt ??= entryTimestamp;
      continue;
    }

    if (type === "session_info") {
      title ??= readTrimmedString(entry.name);
      continue;
    }

    if (type !== "message") {
      continue;
    }
    const message = isObjectRecord(entry.message) ? entry.message : undefined;
    if (!message) {
      continue;
    }
    const role = readTrimmedString(message.role);
    if (role !== "user" && role !== "assistant") {
      continue;
    }
    const timestamp = firstTimestamp([message.timestamp, entry.timestamp]);
    updatedAt = timestamp ?? updatedAt;

    const acceptedTypes = role === "user" ? ["text", "input_text"] : ["text"];
    const text = extractTextFromContentBlocks(message.content, acceptedTypes);
    const visible = role === "user" ? stripInjectedUserContext(text) : text;
    if (!visible) {
      continue;
    }
    createdAt ??= timestamp;
    raw.push({ role, content: visible, ...(timestamp !== undefined ? { timestamp } : {}) });
  }

  const messages = finalizeVisibleMessages(raw, createdAt ?? fallbackTimestamp);
  return {
    sessionId: sessionId ?? readSessionIdFromFileName(filePath),
    ...(workspacePath ? { workspacePath } : {}),
    ...(title ? { title } : {}),
    createdAt: createdAt ?? messages[0]?.timestamp,
    updatedAt: updatedAt ?? messages.at(-1)?.timestamp,
    messages,
  };
}

async function readPiConversation(filePath: string): Promise<PiConversation> {
  const [entries, fileStat] = await Promise.all([readJsonLines(filePath), statOrNull(filePath)]);
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  const conversation = extractPiConversation(entries, filePath, fallbackTimestamp);
  return {
    ...conversation,
    createdAt: conversation.createdAt ?? Math.trunc(fileStat?.birthtimeMs ?? fallbackTimestamp),
    updatedAt: conversation.updatedAt ?? fallbackTimestamp,
  };
}

async function parsePiSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conversation = await readPiConversation(candidate.sourcePath);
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

export const piSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: listSessionFilePaths,

  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await listSessionFilePaths(),
      readCandidate: async (filePath) => {
        const conversation = await readPiConversation(filePath);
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

  parse: parsePiSession,
};
