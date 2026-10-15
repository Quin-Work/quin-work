/**
 * WorkBuddy 会话适配器。
 *
 * 会话在 `~/.workbuddy/projects/<编码工作目录>/<会话 id>.jsonl`（不是 `app/session`——
 * 那是 Electron 的 Chromium 用户数据目录，里面没有对话）。
 * 条目形态：`{type:"message", role:"user"|"assistant", content:[{type:"input_text"|"output_text"}], cwd, timestamp}`；
 * 同目录还有 `.file-rollback.ndjson`（文件回滚流水）与 `.meta.json`（ACP 连接信息），都不是会话正文。
 *
 * 首轮那条用户消息整段是 `<system-reminder data-role="user-context">` 注入的框架上下文，
 * 必须剥掉，否则每条导入会话的第一个气泡都是提示词噪音。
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

const SOURCE_ID = "workbuddy" as const;

function sessionRoot(): string {
  return join(homedir(), ".workbuddy", "projects");
}

async function listSessionFilePaths(): Promise<string[]> {
  return collectFiles(sessionRoot(), {
    maxDepth: 1,
    matches: (fileName) =>
      fileName.toLowerCase().endsWith(".jsonl") && !fileName.toLowerCase().endsWith(".ndjson"),
  });
}

export interface WorkBuddyConversation {
  sessionId: string;
  workspacePath?: string;
  createdAt?: number;
  updatedAt?: number;
  messages: ExternalImportedSession["messages"];
}

export function extractWorkBuddyConversation(
  entries: readonly JsonRecord[],
  filePath: string,
  fallbackTimestamp: number,
): WorkBuddyConversation {
  const raw: RawVisibleMessage[] = [];
  let workspacePath: string | undefined;
  let createdAt: number | undefined;
  let updatedAt: number | undefined;

  for (const entry of entries) {
    if (readTrimmedString(entry.type) !== "message") {
      continue;
    }
    const role = readTrimmedString(entry.role);
    if (role !== "user" && role !== "assistant") {
      continue;
    }
    const timestamp = firstTimestamp([entry.timestamp, entry.createdAt]);
    const text = extractTextFromContentBlocks(entry.content, ["input_text", "output_text", "text"]);
    // 注入上下文只在 user 侧出现；助手侧不做剥离，避免误伤正文里的代码块。
    const visible = role === "user" ? stripInjectedUserContext(text) : text;
    if (!visible) {
      continue;
    }

    workspacePath ??= readTrimmedString(entry.cwd);
    createdAt ??= timestamp;
    updatedAt = timestamp ?? updatedAt;
    raw.push({ role, content: visible, ...(timestamp !== undefined ? { timestamp } : {}) });
  }

  const messages = finalizeVisibleMessages(raw, createdAt ?? fallbackTimestamp);
  return {
    sessionId: basenameWithoutExtension(filePath, ".jsonl"),
    ...(workspacePath ? { workspacePath } : {}),
    createdAt: createdAt ?? messages[0]?.timestamp,
    updatedAt: updatedAt ?? messages.at(-1)?.timestamp,
    messages,
  };
}

async function readWorkBuddyConversation(filePath: string): Promise<WorkBuddyConversation> {
  const [entries, fileStat] = await Promise.all([readJsonLines(filePath), statOrNull(filePath)]);
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  const conversation = extractWorkBuddyConversation(entries, filePath, fallbackTimestamp);
  return {
    ...conversation,
    createdAt: conversation.createdAt ?? Math.trunc(fileStat?.birthtimeMs ?? fallbackTimestamp),
    updatedAt: conversation.updatedAt ?? fallbackTimestamp,
  };
}

async function parseWorkBuddySession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conversation = await readWorkBuddyConversation(candidate.sourcePath);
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

export const workbuddySessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: listSessionFilePaths,

  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await listSessionFilePaths(),
      readCandidate: async (filePath) => {
        const conversation = await readWorkBuddyConversation(filePath);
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

  parse: parseWorkBuddySession,
};
