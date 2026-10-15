/**
 * MiniMax Code 会话适配器。
 *
 * 布局 `~/.minimax/v2/sessions/<年>/<月>/<日>/<时间戳>-session_<id>/`：
 * - `manifest.json`：`sessionId` / `createdAtMs` / `updatedAtMs`；
 * - `messages.jsonl`：`{message:{role, content:[{type:"text"|"thinking"}]}}`。
 *
 * **本来源不记录工作目录**（manifest 与 messages 里都没有 cwd，只有首轮注入的
 * `<agent-context>` 提到日期）。因此扫描出的候选没有 `workspacePath`，
 * 必须由用户在导入时指定目标工作区——这正是"匹配不到就让用户指定"要覆盖的场景，
 * 不要用家目录或时间戳去猜一个归属。
 */
import { homedir } from "node:os";
import { basename, join } from "node:path";
import type { ExternalImportedSession, ExternalImportedSessionCandidate } from "@quin/shared";
import {
  collectFiles,
  emptySessionError,
  extractTextFromContentBlocks,
  finalizeVisibleMessages,
  firstTimestamp,
  isObjectRecord,
  readJsonFile,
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

const SOURCE_ID = "minimax-code" as const;

function sessionRoot(): string {
  return join(homedir(), ".minimax", "v2", "sessions");
}

async function listSessionFilePaths(): Promise<string[]> {
  return collectFiles(sessionRoot(), {
    // `<年>/<月>/<日>/<会话目录>/messages.jsonl`
    maxDepth: 4,
    matches: (fileName) => fileName.toLowerCase() === "messages.jsonl",
  });
}

export interface MinimaxConversation {
  sessionId: string;
  title?: string;
  createdAt?: number;
  updatedAt?: number;
  messages: ExternalImportedSession["messages"];
}

function readSessionIdFromDirectory(filePath: string): string {
  // `<年>/<月>/<日>/<时间戳>-session_<id>/messages.jsonl` → 取会话目录名。
  const sessionDirName = basename(join(filePath, ".."));
  const markerIndex = sessionDirName.indexOf("session_");
  return markerIndex >= 0 ? sessionDirName.slice(markerIndex) : sessionDirName;
}

export function extractMinimaxConversation(
  entries: readonly JsonRecord[],
  fallbackTimestamp: number,
): { messages: ExternalImportedSession["messages"]; createdAt?: number } {
  const raw: RawVisibleMessage[] = [];
  let createdAt: number | undefined;

  for (const entry of entries) {
    const message = isObjectRecord(entry.message) ? entry.message : undefined;
    if (!message) {
      continue;
    }
    const role = readTrimmedString(message.role);
    if (role !== "user" && role !== "assistant") {
      continue;
    }
    const timestamp = firstTimestamp([entry.timestamp, entry.time, entry.createdAt]);
    createdAt ??= timestamp;
    const text = extractTextFromContentBlocks(message.content, ["text", "input_text", "output_text"]);
    const visible = role === "user" ? stripInjectedUserContext(text) : text;
    if (!visible) {
      continue;
    }
    raw.push({ role, content: visible, ...(timestamp !== undefined ? { timestamp } : {}) });
  }

  return { messages: finalizeVisibleMessages(raw, createdAt ?? fallbackTimestamp), createdAt };
}

async function readMinimaxConversation(filePath: string): Promise<MinimaxConversation> {
  const manifestPath = join(filePath, "..", "manifest.json");
  const [entries, fileStat, manifest] = await Promise.all([
    readJsonLines(filePath),
    statOrNull(filePath),
    readJsonFile(manifestPath),
  ]);
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  const extracted = extractMinimaxConversation(entries, fallbackTimestamp);
  const createdAt = firstTimestamp([manifest?.createdAtMs]) ?? extracted.createdAt;
  const updatedAt = firstTimestamp([manifest?.updatedAtMs]);
  const sessionId =
    readTrimmedString(manifest?.sessionId) ?? readSessionIdFromDirectory(filePath);

  return {
    sessionId,
    createdAt: createdAt ?? Math.trunc(fileStat?.birthtimeMs ?? fallbackTimestamp),
    updatedAt: updatedAt ?? extracted.messages.at(-1)?.timestamp ?? fallbackTimestamp,
    messages: extracted.messages,
  };
}

async function parseMinimaxSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conversation = await readMinimaxConversation(candidate.sourcePath);
  if (conversation.messages.length === 0) {
    throw emptySessionError(SOURCE_ID, candidate.sessionId);
  }
  const title = deriveCandidateTitle(conversation.messages);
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

export const minimaxCodeSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: listSessionFilePaths,

  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await listSessionFilePaths(),
      readCandidate: async (filePath) => {
        const conversation = await readMinimaxConversation(filePath);
        if (conversation.messages.length === 0) {
          return null;
        }
        const title = deriveCandidateTitle(conversation.messages);
        return buildCandidate({
          sourceId: SOURCE_ID,
          sessionId: conversation.sessionId,
          sourcePath: filePath,
          ...(title ? { title } : {}),
          ...(conversation.createdAt !== undefined ? { createdAt: conversation.createdAt } : {}),
          ...(conversation.updatedAt !== undefined ? { updatedAt: conversation.updatedAt } : {}),
          messageCount: conversation.messages.length,
        });
      },
    });
  },

  parse: parseMinimaxSession,
};
