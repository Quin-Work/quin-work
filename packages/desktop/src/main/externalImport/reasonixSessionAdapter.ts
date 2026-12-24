/**
 * DeepSeek Reasonix Studio 会话适配器。
 *
 * 只读主 `.jsonl` 与 `<stem>.jsonl.meta`：
 * - 忽略 `.events.jsonl` / `.conflicts.jsonl` / `.guardian.jsonl` / `.wire.jsonl` /
 *   `.adjudication.jsonl` / `.execution.jsonl` / `.turns.jsonl` 等 sidecar；
 * - 忽略 `subagent-*` 会话文件；`sessions-v4/` 旧格式不解析；
 * - 每行是 `provider.Message`：跳过 `local_only === true` 与 system/tool 角色；
 * - 用户消息优先取 `raw_content`（原始输入）；`content` 里可能拼着
 *   `<workspace>` / `<available-skills>` 等注入上下文，缺失 `raw_content` 时再剥块兜底；
 * - 工作目录优先取 `.meta` 的 `workspace_root`；新版 Studio 的 `.meta` 不写该字段，
 *   改从用户消息注入的 `<workspace>` 块（`Current workspace: "..."`）解析；
 * - 标题优先级 `custom_title > topic_title > preview > 首条用户消息`。
 */
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import type {
  ExternalImportedSession,
  ExternalImportedSessionCandidate,
  ExternalImportedSessionMessage,
} from "@quin/shared";
import { resolveReasonixRoots } from "./reasonixPaths.js";
import {
  basenameWithoutExtension,
  dropInjectedUserMessage,
  emptySessionError,
  extractTextFromContentBlocks,
  finalizeVisibleMessages,
  isObjectRecord,
  readJsonFile,
  readJsonLines,
  readTrimmedString,
  statOrNull,
  toTimestampMs,
  type JsonRecord,
  type RawVisibleMessage,
} from "./sessionImportUtils.js";
import {
  buildCandidate,
  deriveCandidateTitle,
  scanSessionFiles,
  type ExternalSessionSourceAdapter,
} from "./sessionSourceAdapter.js";

const SOURCE_ID = "reasonix" as const;
const SIDECAR_SUFFIXES = [
  ".events.jsonl",
  ".conflicts.jsonl",
  ".guardian.jsonl",
  ".wire.jsonl",
  ".adjudication.jsonl",
  ".execution.jsonl",
  ".turns.jsonl",
];

export interface ReasonixSessionMeta {
  id?: string;
  name?: string;
  custom_title?: string;
  topic_title?: string;
  preview?: string;
  workspace_root?: string;
  /** Reasonix 桌面端会话的归属范围：`global`（Global 项目）或 `project`。 */
  scope?: string;
  topic_id?: string;
  schema_version?: number;
  created_at?: string;
  updated_at?: string;
}

/**
 * Reasonix Studio（新格式）的 meta：schema_version 2 且没有 Reasonix 桌面端的 scope/topic_id。
 * 本来源对应的是 Reasonix 桌面端，Studio 写入同一数据目录的会话不在这里导入。
 */
function isReasonixStudioMeta(meta: ReasonixSessionMeta): boolean {
  return meta.schema_version === 2 && !meta.scope && !meta.topic_id;
}

/** 只认主会话 `.jsonl`：排除 sidecar 与 subagent-* 文件。 */
function isReasonixMainSessionFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (!lower.endsWith(".jsonl")) return false;
  if (lower.startsWith("subagent-")) return false;
  return !SIDECAR_SUFFIXES.some((suffix) => lower.endsWith(suffix));
}

/** 列出单个目录下的主会话文件（目录不存在返回空数组）。 */
async function listJsonlInDir(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && isReasonixMainSessionFile(entry.name))
      .map((entry) => join(dir, entry.name))
      .sort((left, right) => left.localeCompare(right));
  } catch {
    return [];
  }
}

/** 列出 `<state>/sessions` 与 `<state>/projects/<slug>/sessions` 的主会话文件（含空壳、未过滤 Studio）。 */
async function listReasonixMainFiles(state: string): Promise<string[]> {
  const files = await listJsonlInDir(join(state, "sessions"));
  const projectsDir = join(state, "projects");
  try {
    const projects = await readdir(projectsDir, { withFileTypes: true });
    for (const entry of projects) {
      if (!entry.isDirectory()) continue;
      files.push(...(await listJsonlInDir(join(projectsDir, entry.name, "sessions"))));
    }
  } catch {
    // 没有 projects 目录是常态
  }
  return files.sort((left, right) => left.localeCompare(right));
}

/**
 * 真正可导入的 Reasonix 桌面端会话文件：
 * 排除 Reasonix Studio 新格式、空壳（无可见 user/assistant 消息）文件。
 * 让「检测到 N 条」与 `scan()` 的可导入条数口径一致（避免 10 vs 8 对不上）。
 */
export async function listReasonixSessionFiles(state: string): Promise<string[]> {
  const files = await listReasonixMainFiles(state);
  const kept = await Promise.all(
    files.map(async (filePath) => {
      const [entries, meta] = await Promise.all([
        readJsonLines(filePath),
        readReasonixMeta(filePath),
      ]);
      if (isReasonixStudioMeta(meta)) return null;
      const conv = extractReasonixConversation(entries, meta, filePath, 0);
      return conv.messages.length > 0 ? filePath : null;
    }),
  );
  return kept
    .filter((filePath): filePath is string => filePath !== null)
    .sort((left, right) => left.localeCompare(right));
}

/**
 * 解析 Global 项目的真实工作目录。
 *
 * `scope: "global"` 的会话 meta 不写 workspace_root；真实目录记在
 * `<state>/desktop/workspace-state-v1.json` 的 global 工作区里。缺文件时回退到
 * `<state>/global-workspace`（仅当目录存在）。
 */
export async function resolveReasonixGlobalWorkspaceRoot(
  state: string,
): Promise<string | undefined> {
  const parsed = await readJsonFile(join(state, "desktop", "workspace-state-v1.json"));
  const workspaces = parsed && isObjectRecord(parsed.workspaces) ? parsed.workspaces : undefined;
  if (workspaces) {
    const globalEntry =
      workspaces.global ??
      Object.values(workspaces).find(
        (entry) => isObjectRecord(entry) && readTrimmedString(entry.title) === "Global",
      );
    if (isObjectRecord(globalEntry)) {
      const root = readTrimmedString(globalEntry.root);
      if (root) return root;
    }
  }
  const fallback = join(state, "global-workspace");
  return (await statOrNull(fallback)) ? fallback : undefined;
}

/** 读取与主会话同名的 `.jsonl.meta` 元信息；缺失按空对象处理。 */
async function readReasonixMeta(filePath: string): Promise<ReasonixSessionMeta> {
  const raw = await readJsonFile(`${filePath}.meta`);
  if (!raw) return {};
  return raw as ReasonixSessionMeta;
}

/**
 * 从 Reasonix 注入的 `<workspace>` 上下文块里解析工作目录。
 *
 * 文本形如 `Current workspace: "C:\\\\Users\\\\...\\\\project"`：路径在注入文本里被二次转义，
 * 还原成真实路径后再交给上层做工作区匹配与项目归属。
 */
export function parseReasonixWorkspaceFromContent(text: string): string | undefined {
  const match = /Current workspace:\s*"([^"]+)"/u.exec(text);
  if (!match?.[1]) return undefined;
  const unescaped = match[1].replace(/\\\\/gu, "\\").trim();
  return unescaped.length > 0 ? unescaped : undefined;
}

export interface ReasonixConversation {
  sessionId: string;
  title?: string;
  workspacePath?: string;
  /** Global 范围会话在 Quin 里建出的项目名（与 Reasonix 侧一致显示为 Global）。 */
  workspaceName?: string;
  createdAt: number;
  updatedAt: number;
  messages: ExternalImportedSessionMessage[];
}

/**
 * 把 Reasonix 的逐行消息记录收敛成统一会话中间格式。
 * 跳过 local_only 注入、system/tool 角色与空文本；只保留 user/assistant 可见消息。
 * 用户消息优先取 raw_content；只有 content 时按注入块剥离（整条都是注入则丢弃）。
 */
export function extractReasonixConversation(
  entries: readonly JsonRecord[],
  meta: ReasonixSessionMeta,
  filePath: string,
  fallbackTimestamp: number,
): ReasonixConversation {
  const raw: RawVisibleMessage[] = [];
  let createdAt = toTimestampMs(meta.created_at);
  let updatedAt = toTimestampMs(meta.updated_at);
  let contentWorkspacePath: string | undefined;

  for (const entry of entries) {
    if (entry.local_only === true) continue;
    const role = readTrimmedString(entry.role);
    if (role !== "user" && role !== "assistant") continue;
    const contentText = extractTextFromContentBlocks(entry.content, [
      "text",
      "input_text",
      "output_text",
    ]);
    if (role === "user" && !contentWorkspacePath) {
      contentWorkspacePath = parseReasonixWorkspaceFromContent(contentText);
    }
    let text: string;
    if (role === "user") {
      // 用户原始输入在 raw_content；content 会拼进 workspace/skills 等注入上下文。
      const candidate = readTrimmedString(entry.raw_content) ?? contentText;
      const visible = dropInjectedUserMessage(candidate);
      if (!visible) continue;
      text = visible;
    } else {
      text = contentText || (readTrimmedString(entry.raw_content) ?? "");
    }
    if (!text) continue;
    const timestamp = toTimestampMs(entry.createdAt);
    if (timestamp !== undefined) {
      createdAt ??= timestamp;
      // 更新时间只增不减：取已有更新时间与消息时间戳的较大值，避免较早的消息把更新时间倒退
      updatedAt = updatedAt === undefined ? timestamp : Math.max(updatedAt, timestamp);
    }
    raw.push({ role, content: text, ...(timestamp !== undefined ? { timestamp } : {}) });
  }

  const messages = finalizeVisibleMessages(raw, createdAt ?? fallbackTimestamp);
  const explicitTitle =
    readTrimmedString(meta.custom_title) ??
    readTrimmedString(meta.topic_title) ??
    readTrimmedString(meta.preview);
  const workspacePath = readTrimmedString(meta.workspace_root) ?? contentWorkspacePath;
  return {
    sessionId: readTrimmedString(meta.id) ?? basenameWithoutExtension(filePath, ".jsonl"),
    ...(explicitTitle ? { title: explicitTitle } : {}),
    ...(workspacePath ? { workspacePath } : {}),
    createdAt: createdAt ?? messages[0]?.timestamp ?? fallbackTimestamp,
    updatedAt: updatedAt ?? messages.at(-1)?.timestamp ?? fallbackTimestamp,
    messages,
  };
}

/** 读取单条 Reasonix 会话（主 jsonl + meta + 文件 mtime 兜底时间戳）。 */
async function readReasonixConversation(
  filePath: string,
  globalWorkspaceRoot?: string,
): Promise<ReasonixConversation> {
  const [entries, meta, fileStat] = await Promise.all([
    readJsonLines(filePath),
    readReasonixMeta(filePath),
    statOrNull(filePath),
  ]);
  const fallbackTimestamp = Math.trunc(fileStat?.mtimeMs ?? Date.now());
  const conv = extractReasonixConversation(entries, meta, filePath, fallbackTimestamp);
  if (meta.scope === "global") {
    const workspacePath = conv.workspacePath ?? globalWorkspaceRoot;
    return {
      ...conv,
      ...(workspacePath ? { workspacePath, workspaceName: "Global" } : {}),
    };
  }
  return conv;
}

/** 解析单条会话正文，采信调用方给定的目标工作区归属。 */
async function parseReasonixSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const { state } = await resolveReasonixRoots();
  const globalWorkspaceRoot = await resolveReasonixGlobalWorkspaceRoot(state);
  const conv = await readReasonixConversation(candidate.sourcePath, globalWorkspaceRoot);
  if (conv.messages.length === 0) {
    throw emptySessionError(SOURCE_ID, candidate.sessionId);
  }
  const title = conv.title ?? deriveCandidateTitle(conv.messages);
  return {
    sourceId: SOURCE_ID,
    sessionId: candidate.sessionId,
    workspacePath: targetWorkspacePath,
    sourcePath: candidate.sourcePath,
    ...(title ? { title } : {}),
    createdAt: conv.createdAt ?? candidate.createdAt,
    updatedAt: conv.updatedAt ?? candidate.updatedAt,
    messages: conv.messages,
  };
}

/** 当前 Reasonix state 根下的主会话文件列表与 Global 工作区根。 */
async function resolveReasonixScanContext(): Promise<{
  files: string[];
  globalWorkspaceRoot?: string;
}> {
  const { state } = await resolveReasonixRoots();
  const [files, globalWorkspaceRoot] = await Promise.all([
    listReasonixSessionFiles(state),
    resolveReasonixGlobalWorkspaceRoot(state),
  ]);
  return { files, ...(globalWorkspaceRoot ? { globalWorkspaceRoot } : {}) };
}

export const reasonixSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,
  async listSessionFiles() {
    return (await resolveReasonixScanContext()).files;
  },
  async scan() {
    const { files, globalWorkspaceRoot } = await resolveReasonixScanContext();
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files,
      readCandidate: async (filePath) => {
        const conv = await readReasonixConversation(filePath, globalWorkspaceRoot);
        if (conv.messages.length === 0) return null;
        const title = conv.title ?? deriveCandidateTitle(conv.messages);
        return buildCandidate({
          sourceId: SOURCE_ID,
          sessionId: conv.sessionId,
          sourcePath: filePath,
          ...(conv.workspacePath ? { workspacePath: conv.workspacePath } : {}),
          ...(conv.workspaceName ? { workspaceName: conv.workspaceName } : {}),
          ...(title ? { title } : {}),
          createdAt: conv.createdAt,
          updatedAt: conv.updatedAt,
          messageCount: conv.messages.length,
        });
      },
    });
  },
  parse: parseReasonixSession,
};
