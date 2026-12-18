import { useEffect } from "react";
import type { QuinTaskMeta } from "@quin/shared";
import type { ILibraryService } from "@quin/services";
import { logger } from "@/logger.js";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";

/**
 * 资料库自动收录任务产物（SPEC「自动收录任务产物」）。
 *
 * 触发时机只有两个：资料库视图挂载时（按工作区最近任务创建时间回看），以及运行中的
 * 任务进入终态时（`creating` / `streaming` → 其他状态）。不在后台常驻扫描整个磁盘。
 * 同步成功后调用 onSynced 刷新目录树。
 */

const AUTO_IMPORT_LOOKBACK_MS = 7 * 24 * 60 * 60 * 1000;
const ACTIVE_RUNTIME_STATUSES = new Set(["creating", "streaming"]);
/** 文件 mtime 与任务状态时间之间留出少量时钟 / 落盘缓冲。 */
const MTIME_SLACK_MS = 5_000;

function isActiveRuntimeStatus(status: string | undefined): boolean {
  return status !== undefined && ACTIVE_RUNTIME_STATUSES.has(status);
}

function latestTaskMeta(tasks: readonly QuinTaskMeta[]): QuinTaskMeta | undefined {
  let latest: QuinTaskMeta | undefined;
  for (const task of tasks) {
    if (!latest || task.updatedAt > latest.updatedAt) latest = task;
  }
  return latest;
}

export function useLibraryWorkspaceAutoImport(options: {
  enabled: boolean;
  library: ILibraryService | null;
  workspacePath?: string | undefined;
  workspaceIdentity?: string | undefined;
  onSynced: () => void | Promise<void>;
}): void {
  const { enabled, library, workspacePath, workspaceIdentity, onSynced } = options;

  useEffect(() => {
    if (!enabled || !library || !workspacePath) return;
    if (typeof library.syncWorkspaceArtifacts !== "function") return;

    let disposed = false;
    let running = false;
    let pendingSinceMs: number | null = null;
    const startedAtByTaskId = new Map<string, number>();

    const runSync = async (sinceMs: number): Promise<void> => {
      pendingSinceMs =
        pendingSinceMs === null ? sinceMs : Math.min(pendingSinceMs, sinceMs);
      if (running) return;
      running = true;
      try {
        while (!disposed && pendingSinceMs !== null) {
          const nextSinceMs = pendingSinceMs;
          pendingSinceMs = null;
          try {
            const result = await library.syncWorkspaceArtifacts({
              workspacePath,
              ...(workspaceIdentity ? { workspaceIdentity } : {}),
              sinceMs: nextSinceMs,
            });
            if (!disposed && (result.imported.length > 0 || result.updated.length > 0)) {
              await onSynced();
            }
          } catch (error) {
            logger.warn("[LibraryMainView] 自动收录任务产物失败", error);
          }
        }
      } finally {
        running = false;
      }
    };

    const syncRecentArtifacts = (): void => {
      const state = useQuinSessionStore.getState();
      const workspaceState = state.getWorkspaceState(workspacePath, workspaceIdentity);
      const tasks = [
        ...(workspaceState.taskListCache ?? []),
        ...Object.values(workspaceState.optimisticTaskListByTaskId),
      ];
      const latest = latestTaskMeta(tasks);
      const now = Date.now();
      const floor = now - AUTO_IMPORT_LOOKBACK_MS;
      const sinceMs = latest
        ? Math.max(floor, latest.createdAt - MTIME_SLACK_MS)
        : floor;
      void runSync(sinceMs);
      // 挂载时已经在运行的任务：记下它的起点，结束时才知道从哪儿扫。
      const metaByTaskId = new Map(tasks.map((task) => [task.taskId, task]));
      for (const [taskId, runtime] of Object.entries(workspaceState.taskRuntimeByTaskId)) {
        if (!isActiveRuntimeStatus(runtime.status)) continue;
        const meta = metaByTaskId.get(taskId);
        const startAt = Math.max(floor, (meta?.createdAt ?? now) - MTIME_SLACK_MS);
        startedAtByTaskId.set(taskId, startAt);
      }
    };

    syncRecentArtifacts();
    const unsubscribe = useQuinSessionStore.subscribe((state, previousState) => {
      const nextWorkspace = state.getWorkspaceState(workspacePath, workspaceIdentity);
      const prevWorkspace = previousState.getWorkspaceState(workspacePath, workspaceIdentity);
      const taskIds = new Set([
        ...Object.keys(nextWorkspace.taskRuntimeByTaskId),
        ...Object.keys(prevWorkspace.taskRuntimeByTaskId),
      ]);
      let finishedSinceMs: number | null = null;
      for (const taskId of taskIds) {
        const nextStatus = nextWorkspace.taskRuntimeByTaskId[taskId]?.status;
        const prevStatus = prevWorkspace.taskRuntimeByTaskId[taskId]?.status;
        if (isActiveRuntimeStatus(nextStatus) && !startedAtByTaskId.has(taskId)) {
          startedAtByTaskId.set(taskId, Date.now());
        }
        if (isActiveRuntimeStatus(prevStatus) && nextStatus && !isActiveRuntimeStatus(nextStatus)) {
          const startedAt = startedAtByTaskId.get(taskId) ?? Date.now() - 60_000;
          startedAtByTaskId.delete(taskId);
          const sinceMs = startedAt - MTIME_SLACK_MS;
          finishedSinceMs =
            finishedSinceMs === null ? sinceMs : Math.min(finishedSinceMs, sinceMs);
        }
      }
      if (finishedSinceMs !== null) void runSync(finishedSinceMs);
    });

    return () => {
      disposed = true;
      unsubscribe();
    };
  }, [enabled, library, onSynced, workspaceIdentity, workspacePath]);
}
