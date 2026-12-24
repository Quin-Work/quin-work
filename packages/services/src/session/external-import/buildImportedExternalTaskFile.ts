import { createHash } from "node:crypto";
import type { ExternalImportedSession, ExternalImportSourceId, QuinTaskMeta } from "@quin/shared";
import { EXTERNAL_IMPORT_SESSION_SOURCE, generateTraceId } from "@quin/shared";
import { deriveSessionTitle } from "#src/session/sessionTitle.js";
import type { LegacyTaskSessionFile } from "#src/session/legacyTaskSessionFile.js";
import {
  DEFAULT_IMPORTED_CLAUDE_TASK_FILTER_PATHS,
  filterImportedClaudeTaskFilePaths,
} from "#src/session/claude-native/importedClaudeTaskFileFilter.js";
import { normalizeImportedWorkspacePathForHash } from "#src/session/external-import/normalizeImportedWorkspacePath.js";

/**
 * 导入 taskId 是**确定性**的：同一来源 + 同一目标工作区 + 同一来源会话 id 永远得到同一个 taskId。
 *
 * 这是重导入的幂等边界——用户在 Quin 里删掉/归档某条导入会话后再次导入，
 * 应该恢复同一条任务，而不是造出第二条影子会话。
 */
export function buildImportedExternalTaskId(
  sourceId: ExternalImportSourceId,
  workspacePath: string,
  sessionId: string,
): string {
  const normalizedWorkspacePath = normalizeImportedWorkspacePathForHash(workspacePath);
  const digest = createHash("sha256")
    .update(`${sourceId}:${normalizedWorkspacePath}:${sessionId}`)
    .digest("hex")
    .slice(0, 24);
  return `${sourceId}-import-${digest}`;
}

function deriveImportedTaskTitle(
  fallbackTitle: string | undefined,
  messages: ExternalImportedSession["messages"],
): string {
  const explicitTitle = fallbackTitle?.trim();
  if (explicitTitle) {
    return explicitTitle;
  }

  const firstUserMessage = messages.find(
    (message) => message.role === "user" && message.content.trim().length > 0,
  );
  return firstUserMessage ? deriveSessionTitle(firstUserMessage.content, []) : "Imported session";
}

/**
 * 把外部来源会话落成 Quin 任务文件（legacy snapshot 形态）。
 *
 * 与 Claude 那条链路共用同一套清洗规则：来源端的 mode/model/provider 是**来源运行时**的选择，
 * 直接写进 Quin snapshot 会在恢复时污染当前 workspace 的运行时配置，因此按显式 path 列表清掉，
 * 只保留正文与迁移来源标记。
 */
export function buildImportedExternalTaskFile(
  session: ExternalImportedSession,
  taskIdOverride?: string,
): LegacyTaskSessionFile {
  if (session.messages.length === 0) {
    throw new Error(`[external-import] ${session.sourceId} session ${session.sessionId} 没有可导入的可见消息`);
  }

  const taskId =
    taskIdOverride ??
    buildImportedExternalTaskId(session.sourceId, session.workspacePath, session.sessionId);
  const traceId = generateTraceId(taskId);
  const createdAt = Number.isFinite(session.createdAt) ? session.createdAt : session.updatedAt;
  const updatedAt = Number.isFinite(session.updatedAt) ? session.updatedAt : createdAt;

  const meta: QuinTaskMeta = {
    taskId,
    traceId,
    title: deriveImportedTaskTitle(session.title, session.messages),
    workspacePath: session.workspacePath,
    createdAt,
    updatedAt: Math.max(createdAt, updatedAt),
    mode: "default",
    migrationSource: EXTERNAL_IMPORT_SESSION_SOURCE[session.sourceId],
    status: "completed",
  };

  const taskFile: LegacyTaskSessionFile = {
    meta,
    messages: [...session.messages],
  };

  return filterImportedClaudeTaskFilePaths(taskFile, DEFAULT_IMPORTED_CLAUDE_TASK_FILTER_PATHS);
}
