import { constants } from "node:fs";
import { access, rm } from "node:fs/promises";
import { normalize, resolve } from "node:path";
import type { ExternalImportedSession, ExternalImportSessionReport, QuinTaskMeta } from "@quin/shared";
import { createServiceLogger } from "#src/logger/serviceLogger.js";
import { getLegacyTaskSessionSnapshotPath } from "#src/paths.js";
import {
  buildImportedExternalTaskFile,
  buildImportedExternalTaskId,
} from "#src/session/external-import/buildImportedExternalTaskFile.js";
import {
  buildSearchableTextFromMessages,
  persistImportedClaudeTask,
  writeImportedClaudeTaskSnapshot,
} from "#src/session/claude-native/persistImportedClaudeTask.js";
import type { TaskIndexRepo } from "#src/session/taskIndexRepo.js";

const logger = createServiceLogger("external-import");

/** Windows 路径大小写不敏感；不归一化会让同一目录被当成两个 workspace。 */
function normalizePathForComparison(path: string): string {
  const normalized = normalize(resolve(path));
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}

async function workspacePathExists(workspacePath: string): Promise<boolean> {
  try {
    await access(workspacePath, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function cleanupCreatedArtifacts(paths: readonly string[]): Promise<void> {
  for (const path of new Set(paths)) {
    try {
      await rm(path, { force: true });
    } catch {
      // 清理失败不阻断主流程
    }
  }
}

/**
 * 通用「导入会话」落库通道：外部来源只负责解析出统一中间格式，落盘/索引/去重全在这里。
 *
 * 与 Claude Code 原生迁移**共用**同一套落盘语义：
 * - 真实 Quin session 由 `createImportedSession` 建（导入后必须能续聊，不是只读备份）；
 * - 同目录再写一份清洗过的 legacy snapshot，作为迁移来源的只读备份；
 * - task index 行显式取消 archived/deleted，重导入等于把这条会话恢复到列表里。
 *
 * `session.workspacePath` 是**调用方已经解析好的目标工作区**（UI 先按原路径匹配 Quin 已有工作区，
 * 匹配不到时用用户指定的目标工作区覆盖）；这里只做存在性校验，不再二次猜测归属。
 */
export async function importExternalSessions(params: {
  taskIndexRepo: TaskIndexRepo;
  sessions: readonly ExternalImportedSession[];
  /**
   * 当前 workspace 的 identity；只有会话的**目标工作区**与它完全一致时才写入。
   * 把它套到别的路径上会让同一份 workspace 数据带上两套 identity。
   */
  workspacePath?: string;
  workspaceIdentity?: string;
  /** `workspaceIdentity` 已经按"目标工作区是否就是当前 workspace"判定过，调用方直接用即可。 */
  createImportedSession?: (
    session: ExternalImportedSession,
    workspaceIdentity: string | undefined,
  ) => Promise<QuinTaskMeta>;
  onTaskImported: (meta: QuinTaskMeta) => void;
}): Promise<ExternalImportSessionReport> {
  const report: ExternalImportSessionReport = { imported: [], skipped: [], failed: [] };
  const handledTaskIds = new Set<string>();
  const normalizedCurrentWorkspacePath = params.workspacePath
    ? normalizePathForComparison(params.workspacePath)
    : null;

  const resolveWorkspaceIdentity = (workspacePath: string): string | undefined => {
    if (!params.workspaceIdentity || normalizedCurrentWorkspacePath === null) {
      return undefined;
    }
    return normalizePathForComparison(workspacePath) === normalizedCurrentWorkspacePath
      ? params.workspaceIdentity
      : undefined;
  };

  logger.info(undefined, `开始导入外部来源会话 count=${params.sessions.length}`);

  for (const session of params.sessions) {
    const taskId = buildImportedExternalTaskId(
      session.sourceId,
      session.workspacePath,
      session.sessionId,
    );
    // 同一批里重复勾选/重复解析同一条来源会话只落一次，否则第二条会覆盖第一条的索引行。
    if (handledTaskIds.has(taskId)) {
      report.skipped.push({
        sourceId: session.sourceId,
        sessionId: session.sessionId,
        reason: "duplicate_in_batch",
        workspacePath: session.workspacePath,
      });
      continue;
    }
    handledTaskIds.add(taskId);

    let createdOutputPaths: string[] = [];
    try {
      if (!(await workspacePathExists(session.workspacePath))) {
        report.skipped.push({
          sourceId: session.sourceId,
          sessionId: session.sessionId,
          reason: "workspace_path_missing",
          workspacePath: session.workspacePath,
        });
        continue;
      }

      const workspaceIdentity = resolveWorkspaceIdentity(session.workspacePath);
      let meta: QuinTaskMeta;
      if (params.createImportedSession) {
        meta = await params.createImportedSession(session, workspaceIdentity);
        const sessionFile = buildImportedExternalTaskFile(session, meta.taskId);
        const snapshot = {
          ...sessionFile,
          meta: {
            ...sessionFile.meta,
            ...(workspaceIdentity ? { workspaceIdentity } : {}),
          },
        };
        await writeImportedClaudeTaskSnapshot({ sessionFile: snapshot });
        createdOutputPaths = [
          getLegacyTaskSessionSnapshotPath(
            snapshot.meta.workspacePath,
            snapshot.meta.taskId,
            workspaceIdentity,
          ),
        ];
        meta = await params.taskIndexRepo.syncTaskMeta({
          meta: {
            ...meta,
            // CLI 只对 claudeCode 用导入来源的时间戳，其它来源会把 session 的 created/updated
            // 收成同一个值。这里显式回填来源会话的真实时间，任务列表排序才反映真实活跃度。
            createdAt: session.createdAt,
            updatedAt: Math.max(session.createdAt, session.updatedAt),
            migrationSource: sessionFile.meta.migrationSource,
            workspaceIdentity: workspaceIdentity ?? meta.workspaceIdentity,
          },
          searchableText: buildSearchableTextFromMessages(sessionFile.messages),
          archived: false,
          deleted: false,
        });
      } else {
        meta = await persistImportedClaudeTask({
          taskIndexRepo: params.taskIndexRepo,
          sessionFile: buildImportedExternalTaskFile(session),
          workspaceIdentity,
        });
      }
      // CLI 事实是任务出现在项目树（cli_created_at 非空）的唯一依据。导入没有后续运行态事件
      // 驱动 syncer，按 syncer 同款口径补一次；applyCliFacts 同时完成首次 host/project 归属。
      meta = await params.taskIndexRepo.applyCliFacts({
        // 项目树的排序/展示读 cli_* 列：必须用来源会话的真实时间，不能用本次导入的当前时间。
        meta: {
          ...meta,
          createdAt: session.createdAt,
          updatedAt: Math.max(session.createdAt, session.updatedAt),
        },
        ...(meta.status === "completed"
          ? { lastOutcome: "completed" as const }
          : meta.status === "error"
            ? { lastOutcome: "error" as const }
            : {}),
      });
      params.onTaskImported(meta);
      report.imported.push({
        sourceId: session.sourceId,
        sessionId: session.sessionId,
        taskId: meta.taskId,
        workspacePath: meta.workspacePath,
      });
    } catch (error) {
      await cleanupCreatedArtifacts(createdOutputPaths);
      const reason = error instanceof Error ? error.message : String(error);
      logger.warn(undefined, `导入外部来源会话失败 session=${session.sessionId}`, error);
      report.failed.push({
        sourceId: session.sourceId,
        sessionId: session.sessionId,
        reason,
        workspacePath: session.workspacePath,
      });
    }
  }

  logger.info(
    undefined,
    `外部来源会话导入完成 imported=${report.imported.length} skipped=${report.skipped.length} failed=${report.failed.length}`,
  );
  return report;
}
