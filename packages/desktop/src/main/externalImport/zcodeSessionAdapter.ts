/**
 * ZCode 会话适配器（本产品的上游同源产品）。
 *
 * 会话就是 `~/.zcode/v2/sessions/<工作区哈希>/<taskId>.json`，**已经是 Quin 的
 * `{meta, messages}` 结构**——不需要格式转换，只需要校验 + 过滤出可见消息。
 *
 * 注意：`~/.zcode/cli/rollout` 里是 `model-io-*.jsonl`（模型请求/响应流水），
 * 不是会话，之前把它当会话目录会数出 3 条假会话，这里改到 `v2/sessions`。
 *
 * 已带 `migrationSource` 的会话是上游自己从别的工具导入的副本。这里**照常导入**：
 * 用户点的是"从 zcode 导入"，而 zcode 的会话库就是这些；按来源二次筛选等于替他做决定。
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
  buildCandidate,
  deriveCandidateTitle,
  scanSessionFiles,
  type ExternalSessionSourceAdapter,
} from "./sessionSourceAdapter.js";

const SOURCE_ID = "zcode" as const;

function sessionRoot(): string {
  return join(homedir(), ".zcode", "v2", "sessions");
}

async function listSessionFilePaths(): Promise<string[]> {
  return collectFiles(sessionRoot(), {
    // `<工作区哈希>/<taskId>.json`
    maxDepth: 1,
    matches: (fileName) => fileName.toLowerCase().endsWith(".json"),
  });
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

async function parseZcodeSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conversation = await readZcodeConversation(candidate.sourcePath);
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
        const conversation = await readZcodeConversation(filePath);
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
