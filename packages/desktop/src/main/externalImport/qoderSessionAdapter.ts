/**
 * Qoder 会话适配器（`~/.qoder` 国际版 + `~/.qoder-cn` 国内版）。
 *
 * 会话布局 `projects/<编码工作目录>/<会话 id>.jsonl`，条目形态与 Claude Code 同源：
 * `{type:"user"|"assistant", message:{content:[{type:"text"|"thinking"}]}, cwd, timestamp}`。
 * 国内版用户的数据落在 `~/.qoder-cn`，两个根目录都要探测——只认一个会让一半用户看到"未检测到"。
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

const SOURCE_ID = "qoder" as const;

function sessionRoots(): string[] {
  const home = homedir();
  return [join(home, ".qoder", "projects"), join(home, ".qoder-cn", "projects")];
}

async function listSessionFilePaths(): Promise<string[]> {
  const files: string[] = [];
  for (const root of sessionRoots()) {
    files.push(
      ...(await collectFiles(root, {
        // `projects/<编码目录>/<会话>.jsonl`：只下探一层，不再进 `<会话>/state.json` 目录。
        maxDepth: 1,
        matches: (fileName) => fileName.toLowerCase().endsWith(".jsonl"),
      })),
    );
  }
  return files;
}

export interface QoderConversation {
  sessionId: string;
  workspacePath?: string;
  createdAt?: number;
  updatedAt?: number;
  messages: ExternalImportedSession["messages"];
}

function readSessionId(entries: readonly JsonRecord[], filePath: string): string {
  for (const entry of entries) {
    const sessionId = readTrimmedString(entry.sessionId);
    if (sessionId) {
      return sessionId;
    }
  }
  return basenameWithoutExtension(filePath, ".jsonl");
}

export function extractQoderConversation(
  entries: readonly JsonRecord[],
  filePath: string,
  fallbackTimestamp: number,
): QoderConversation {
  const raw: RawVisibleMessage[] = [];
  let workspacePath: string | undefined;
  let createdAt: number | undefined;
  let updatedAt: number | undefined;

  for (const entry of entries) {
    const type = readTrimmedString(entry.type);
    const timestamp = firstTimestamp([entry.timestamp, entry.createdAt, entry.updatedAt]);

    if (type === "workspace-directories") {
      // Qoder 单独写一条会话的工程根；比逐条 cwd 更权威，优先采用。
      const directories = entry.directories;
      if (!workspacePath && Array.isArray(directories)) {
        workspacePath = readTrimmedString(directories[0]);
      }
      continue;
    }

    if (type !== "user" && type !== "assistant") {
      continue;
    }
    if (entry.isSidechain === true) {
      continue;
    }
    const message = isObjectRecord(entry.message) ? entry.message : undefined;
    if (!message) {
      continue;
    }

    if (type === "user") {
      // Qoder 会把工具结果与系统注入也写成 user 条目；只认人真正敲进去的。
      const origin = isObjectRecord(entry.origin) ? entry.origin : undefined;
      if (origin && readTrimmedString(origin.kind) !== "human") {
        continue;
      }
      const text = stripInjectedUserContext(
        extractTextFromContentBlocks(message.content, ["text", "input_text"]),
      );
      if (!text) {
        continue;
      }
      workspacePath ??= readTrimmedString(entry.cwd);
      createdAt ??= timestamp;
      updatedAt = timestamp ?? updatedAt;
      raw.push({ role: "user", content: text, ...(timestamp !== undefined ? { timestamp } : {}) });
      continue;
    }

    // 助手条目只取 text：thinking 不是用户可见回复。
    const text = extractTextFromContentBlocks(message.content, ["text"]);
    if (!text) {
      continue;
    }
    workspacePath ??= readTrimmedString(entry.cwd);
    createdAt ??= timestamp;
    updatedAt = timestamp ?? updatedAt;
    raw.push({ role: "assistant", content: text, ...(timestamp !== undefined ? { timestamp } : {}) });
  }

  const messages = finalizeVisibleMessages(raw, createdAt ?? fallbackTimestamp);
  return {
    sessionId: readSessionId(entries, filePath),
    ...(workspacePath ? { workspacePath } : {}),
    createdAt: createdAt ?? messages[0]?.timestamp,
    updatedAt: updatedAt ?? messages.at(-1)?.timestamp,
    messages,
  };
}

async function readQoderConversation(filePath: string): Promise<QoderConversation> {
  const [entries, fileStat] = await Promise.all([readJsonLines(filePath), statOrNull(filePath)]);
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  const conversation = extractQoderConversation(entries, filePath, fallbackTimestamp);
  return {
    ...conversation,
    createdAt: conversation.createdAt ?? Math.trunc(fileStat?.birthtimeMs ?? fallbackTimestamp),
    updatedAt: conversation.updatedAt ?? fallbackTimestamp,
  };
}

async function parseQoderSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conversation = await readQoderConversation(candidate.sourcePath);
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

export const qoderSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: listSessionFilePaths,

  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await listSessionFilePaths(),
      readCandidate: async (filePath) => {
        const conversation = await readQoderConversation(filePath);
        if (conversation.messages.length === 0) {
          return null;
        }
        const title = deriveCandidateTitle(conversation.messages);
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

  parse: parseQoderSession,
};
