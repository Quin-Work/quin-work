/**
 * Kimi Code 会话适配器。
 *
 * 布局：`~/.kimi-code/sessions/<工作目录 id>/<session_uuid>/`
 * - `state.json`：会话元信息（`workDir` 是原始工作目录，`title` 可能是模型生成的摘要）；
 * - `agents/main/wire.jsonl`：主 agent 的事件流；`agents/agent-<n>/wire.jsonl` 是子 agent，
 *   不属于这条会话的可见对话，**不扫**。
 *
 * wire 事件把用户输入、系统注入、工具结果都写成 `agent.message.appended`，
 * 靠 `message.meta` 区分：人真正敲的输入是 `meta.origin.kind === "user"`，
 * 助手可见回复是 `meta.source === "llm"`。只按 role 过滤会把注入的提示词全导进来。
 */
import { homedir } from "node:os";
import { dirname, join } from "node:path";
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

const SOURCE_ID = "kimi-code" as const;
/** 只有主 agent 的 wire 是这条会话的可见对话；子 agent 的 wire 不扫。 */
const MAIN_WIRE_SUFFIX = "/agents/main/wire.jsonl";
const KIMI_PLACEHOLDER_TITLES = new Set(["new session", "untitled"]);

function sessionRoot(): string {
  return join(homedir(), ".kimi-code", "sessions");
}

async function listSessionFilePaths(): Promise<string[]> {
  const files = await collectFiles(sessionRoot(), {
    // `<工作目录 id>/<session_uuid>/agents/main/wire.jsonl`：四层。
    maxDepth: 4,
    matches: (fileName) => fileName.toLowerCase() === "wire.jsonl",
  });
  return files.filter((filePath) => filePath.replace(/\\/gu, "/").endsWith(MAIN_WIRE_SUFFIX));
}

export interface KimiConversation {
  sessionId: string;
  workspacePath?: string;
  title?: string;
  createdAt?: number;
  updatedAt?: number;
  messages: ExternalImportedSession["messages"];
}

function readSessionIdFromWirePath(wirePath: string): string {
  // `<sessionDir>/agents/main/wire.jsonl` → `<sessionDir>` 的目录名。
  const sessionDir = dirname(dirname(dirname(wirePath)));
  const name = sessionDir.replace(/\\/gu, "/").split("/").pop() ?? sessionDir;
  return name.startsWith("session_") ? name.slice("session_".length) : name;
}

export function extractKimiConversation(
  entries: readonly JsonRecord[],
  fallbackTimestamp: number,
): { messages: ExternalImportedSession["messages"]; createdAt?: number; updatedAt?: number } {
  const raw: RawVisibleMessage[] = [];
  let createdAt: number | undefined;
  let updatedAt: number | undefined;

  for (const entry of entries) {
    if (readTrimmedString(entry.type) !== "agent.message.appended") {
      continue;
    }
    const envelope = isObjectRecord(entry.message) ? entry.message : undefined;
    const message = envelope && isObjectRecord(envelope.message) ? envelope.message : undefined;
    const meta = envelope && isObjectRecord(envelope.meta) ? envelope.meta : undefined;
    if (!message || !meta) {
      continue;
    }
    const role = readTrimmedString(message.role);
    const timestamp = firstTimestamp([entry.time, entry.timestamp]);
    updatedAt = timestamp ?? updatedAt;

    if (role === "user") {
      const origin = isObjectRecord(meta.origin) ? meta.origin : undefined;
      if (readTrimmedString(origin?.kind) !== "user") {
        continue;
      }
      const text = stripInjectedUserContext(
        extractTextFromContentBlocks(message.content, ["text"]),
      );
      if (!text) {
        continue;
      }
      createdAt ??= timestamp;
      raw.push({ role: "user", content: text, ...(timestamp !== undefined ? { timestamp } : {}) });
      continue;
    }

    if (role !== "assistant") {
      continue;
    }
    // 助手回复只认模型产出的那一条；`source: "tool"` 是工具结果回灌。
    if (readTrimmedString(meta.source) !== "llm") {
      continue;
    }
    const text = extractTextFromContentBlocks(message.content, ["text"]);
    if (!text) {
      continue;
    }
    createdAt ??= timestamp;
    raw.push({ role: "assistant", content: text, ...(timestamp !== undefined ? { timestamp } : {}) });
  }

  const messages = finalizeVisibleMessages(raw, createdAt ?? fallbackTimestamp);
  return {
    messages,
    createdAt: createdAt ?? messages[0]?.timestamp,
    updatedAt: updatedAt ?? messages.at(-1)?.timestamp,
  };
}

interface KimiSessionMeta {
  workspacePath?: string;
  sessionId?: string;
  title?: string;
  createdAt?: number;
  updatedAt?: number;
}

/** `state.json` → 会话元信息。跨版本字段名差异都收敛在这里，便于单测。 */
export function readKimiSessionMetaFromState(state: JsonRecord): KimiSessionMeta {
  // state.json 跨版本改过字段名：v1 写 `workDir`，v2 写 `cwd`。只认一个会让一半会话
  // 扫出"无归属"，用户就得为本来能自动匹配的会话手动挑项目。
  const workspacePath = readTrimmedString(state.workDir) ?? readTrimmedString(state.cwd);
  const sessionId = readTrimmedString(state.id);
  const title = readTrimmedString(state.title);
  const createdAt = firstTimestamp([state.createdAt]);
  const updatedAt = firstTimestamp([state.updatedAt]);
  return {
    ...(workspacePath ? { workspacePath } : {}),
    ...(sessionId ? { sessionId } : {}),
    // `New Session` 是 Kimi 的占位标题，不是用户看到的名字，不能当标题导入。
    ...(title && !KIMI_PLACEHOLDER_TITLES.has(title.toLowerCase()) ? { title } : {}),
    ...(createdAt !== undefined ? { createdAt } : {}),
    ...(updatedAt !== undefined ? { updatedAt } : {}),
  };
}

async function readKimiState(wirePath: string): Promise<KimiSessionMeta> {
  const statePath = join(dirname(dirname(dirname(wirePath))), "state.json");
  const state = await readJsonFile(statePath);
  return state ? readKimiSessionMetaFromState(state) : {};
}

async function readKimiConversation(wirePath: string): Promise<KimiConversation> {
  const [entries, fileStat, state] = await Promise.all([
    readJsonLines(wirePath),
    statOrNull(wirePath),
    readKimiState(wirePath),
  ]);
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  const extracted = extractKimiConversation(entries, fallbackTimestamp);
  return {
    sessionId: state.sessionId ?? readSessionIdFromWirePath(wirePath),
    ...(state.workspacePath ? { workspacePath: state.workspacePath } : {}),
    ...(state.title ? { title: state.title } : {}),
    createdAt: state.createdAt ?? extracted.createdAt ?? Math.trunc(fileStat?.birthtimeMs ?? fallbackTimestamp),
    updatedAt: state.updatedAt ?? extracted.updatedAt ?? fallbackTimestamp,
    messages: extracted.messages,
  };
}

async function parseKimiSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const conversation = await readKimiConversation(candidate.sourcePath);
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

export const kimiCodeSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  listSessionFiles: listSessionFilePaths,

  async scan() {
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: await listSessionFilePaths(),
      readCandidate: async (filePath) => {
        const conversation = await readKimiConversation(filePath);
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

  parse: parseKimiSession,
};
