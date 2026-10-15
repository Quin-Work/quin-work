/**
 * Claude Code 会话适配器。
 *
 * **刻意不在这里重写解析器**：原生迁移（设置 → 迁移）已经有一套完整的
 * `~/.claude/projects/**\/*.jsonl` 解析（sidechain / worktree 过滤、synthetic 占位剔除、
 * 多事件 assistant 聚合、system warning 归因）。两份实现必然漂移，
 * 这里直接复用 services 里的仓库与解析器，只把结果映射成统一中间格式。
 */
import type {
  ExternalImportedSession,
  ExternalImportedSessionCandidate,
} from "@quin/shared";
import {
  claudeNativeSessionImportRepo,
  parseClaudeNativeSessionFile,
} from "@quin/services/node";
import { emptySessionError } from "./sessionImportUtils.js";
import {
  buildCandidate,
  scanSessionFiles,
  type ExternalSessionSourceAdapter,
} from "./sessionSourceAdapter.js";

const SOURCE_ID = "claude-code" as const;

async function parseClaudeSession(
  candidate: ExternalImportedSessionCandidate,
  targetWorkspacePath: string,
): Promise<ExternalImportedSession> {
  const parsed = await parseClaudeNativeSessionFile({
    filePath: candidate.sourcePath,
    workspacePath: targetWorkspacePath,
    sessionId: candidate.sessionId,
    sourcePath: candidate.sourcePath,
    fallbackCreatedAt: candidate.createdAt,
    fallbackUpdatedAt: candidate.updatedAt,
  });
  const messages = parsed.messages
    .filter((message) => message.content.trim().length > 0)
    .map((message) => ({
      role: message.role,
      content: message.content,
      timestamp: message.timestamp,
    }));
  if (messages.length === 0) {
    throw emptySessionError(SOURCE_ID, candidate.sessionId);
  }
  return {
    sourceId: SOURCE_ID,
    sessionId: candidate.sessionId,
    workspacePath: targetWorkspacePath,
    sourcePath: candidate.sourcePath,
    ...(parsed.title ? { title: parsed.title } : {}),
    createdAt: parsed.createdAt,
    updatedAt: parsed.updatedAt,
    messages,
  };
}

export const claudeCodeSessionAdapter: ExternalSessionSourceAdapter = {
  sourceId: SOURCE_ID,

  async listSessionFiles() {
    const candidates = await claudeNativeSessionImportRepo.scanImportableSessions({});
    return candidates.map((candidate) => candidate.sourcePath);
  },

  async scan() {
    const nativeCandidates = await claudeNativeSessionImportRepo.scanImportableSessions({});
    return scanSessionFiles({
      sourceId: SOURCE_ID,
      files: nativeCandidates.map((candidate) => candidate.sourcePath),
      readCandidate: async (filePath) => {
        const native = nativeCandidates.find((item) => item.sourcePath === filePath);
        if (!native) {
          return null;
        }
        const candidate = buildCandidate({
          sourceId: SOURCE_ID,
          sessionId: native.sessionId,
          sourcePath: filePath,
          workspacePath: native.workspacePath,
          ...(native.previewTitle ? { title: native.previewTitle } : {}),
          createdAt: native.createdAt ?? native.updatedAt,
          updatedAt: native.updatedAt,
          // 条数由下面的完整解析给出：扫描阶段就要能回答"这条到底导不导得动"。
          messageCount: 0,
        });
        const parsed = await parseClaudeSession(candidate, native.workspacePath);
        return { ...candidate, messageCount: parsed.messages.length };
      },
    });
  },

  parse: parseClaudeSession,
};
