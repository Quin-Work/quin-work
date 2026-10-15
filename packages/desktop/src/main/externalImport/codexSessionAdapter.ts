/**
 * Codex 会话适配器。
 *
 * 会话在 `~/.codex/sessions/<年>/<月>/<日>/rollout-*.jsonl`。文件是 Codex 的"事件流"，
 * 同一段对话被写了两遍：
 * - `response_item` + `payload.type="message"`：模型请求侧（含 developer / environment_context 等注入）；
 * - `event_msg` + `payload.type="item_completed"` + `item.type in {UserMessage, AgentMessage}`：
 *   **用户界面真正显示的那两条**。
 *
 * 只取后者——前者会把系统提示词、环境快照、工具输出全导进来。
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
  matchesAnyType,
  readJsonLines,
  readTrimmedString,
  statOrNull,
  type JsonRecord,
  type RawVisibleMessage,
} from "./sessionImportUtils.js";
import {
  buildCandidate,
  deriveCandidateTitle,
  scanSessionFiles,
  type ExternalSessionSourceAdapter,
} from "./sessionSourceAdapter.js";

const SOURCE_ID = "codex" as const;
const VISIBLE_ITEM_TYPES = ["usermessage", "agentmessage"] as const;

function sessionRoot(): string {
  return join(homedir(), ".codex", "sessions");
}

async function listSessionFilePaths(): Promise<string[]> {
  return collectFiles(sessionRoot(), {
    // `<年>/<月>/<日>/rollout-*.jsonl`：三层日期目录，文件在第 3 层。
    maxDepth: 3,
    matches: (fileName) => fileName.toLowerCase().endsWith(".jsonl"),
  });
}

export interface CodexConversation {
  sessionId: string;
  workspacePath?: string;
  createdAt?: number;
  updatedAt?: number;
  messages: ExternalImportedSession["messages"];
}

/** 会话 id 取自 rollout 文件名：`rollout-<时间>-<uuid>.jsonl` 的 uuid 段。 */
function readSessionIdFromFileName(filePath: string): string {
  const name = basenameWithoutExtension(filePath, ".jsonl");
  const match = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/iu.exec(name);
  return match?.[1] ?? name;
}

export function extractCodexConversation(
  entries: readonly JsonRecord[],
  filePath: string,
  fallbackTimestamp: number,
): CodexConversation {
  const raw: RawVisibleMessage[] = [];
  let workspacePath: string | undefined;
  let sessionId: string | undefined;
  let createdAt: number | undefined;
  let updatedAt: number | undefined;

  for (const entry of entries) {
    const payload = isObjectRecord(entry.payload) ? entry.payload : undefined;
    if (!payload) {
      continue;
    }
    const entryTimestamp = firstTimestamp([entry.timestamp, payload.timestamp]);
    updatedAt = entryTimestamp ?? updatedAt;

    if (readTrimmedString(entry.type) === "session_meta") {
      sessionId ??= readTrimmedString(payload.session_id) ?? readTrimmedString(payload.id);
      workspacePath ??= readTrimmedString(payload.cwd);
      createdAt ??= entryTimestamp;
      continue;
    }

    // turn_context 只在会话还没拿到 cwd 时兜底（例如被裁剪过的样本）。
    if (readTrimmedString(entry.type) === "turn_context") {
      workspacePath ??= readTrimmedString(payload.cwd);
      continue;
    }

    if (readTrimmedString(entry.type) !== "event_msg") {
      continue;
    }
    if (readTrimmedString(payload.type) !== "item_completed") {
      continue;
    }
    const item = isObjectRecord(payload.item) ? payload.item : undefined;
    if (!item || !matchesAnyType(item.type, VISIBLE_ITEM_TYPES)) {
      continue;
    }

    const role = readTrimmedString(item.type)?.toLowerCase() === "usermessage" ? "user" : "assistant";
    const text = extractTextFromContentBlocks(item.content, ["text", "input_text", "output_text"]);
    if (!text) {
      continue;
    }
    createdAt ??= entryTimestamp;
    raw.push({ role, content: text, ...(entryTimestamp !== undefined ? { timestamp: entryTimestamp } : {}) });
  }

  const messages = finalizeVisibleMessages(raw, createdAt ?? fallbackTimestamp);
  return {
    sessionId: sessionId ?? readSessionIdFromFileName(filePath),
    ...(workspacePath ? { workspacePath } : {}),
    createdAt: createdAt ?? messages[0]?.timestamp,
    updatedAt: updatedAt ?? messages.at(-1)?.timestamp,
    messages,
  };
}

async function readCodexConversation(filePath: string): Promise<CodexConversation> {
  const [entries, fileStat] = await Promise.all([readJsonLines(filePath), statOrNull(filePath)]);
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  const conversation = extractCodexConversation(entries, filePath, fallbackTimestamp);
  return {
    ...conversation,
    createdAt: conversation.createdAt ?? Math.trunc(fileStat?.birthtimeMs ?? fallbackTimestamp),
    updatedAt: conversation.updatedAt ?? fallbackTimestamp,
  };
}

async function parseCodexSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conversation = await readCodexConversation(candidate.sourcePath);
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

export const codexSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: listSessionFilePaths,

  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await listSessionFilePaths(),
      readCandidate: async (filePath) => {
        const conversation = await readCodexConversation(filePath);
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

  parse: parseCodexSession,
};
