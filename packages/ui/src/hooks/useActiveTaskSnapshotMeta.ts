import { useEffect, useState } from "react";
import type { QuinTaskMeta } from "@quin/shared";
import { useQuinSessionService } from "@/hooks/useQuinSessionService.js";
import { quinSessionSnapshotToTaskMeta } from "@/lib/quinSessionProjection.js";

/** 会话 runtime 冷启动/恢复期间读取会失败；这段窗口内重试，总计约 10s。 */
const ACTIVE_TASK_META_READ_RETRY_MAX_ATTEMPTS = 40;
const ACTIVE_TASK_META_READ_RETRY_DELAY_MS = 250;

/** 「还没就绪」是可重试的暂时态；其它错误（权限、会话不存在）仍应立即回落。 */
function isSessionRuntimeNotReadyError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /session runtime is not ready/iu.test(message);
}

function waitForRetry(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

export function resolveImmediateActiveTaskSnapshotMeta(
  previousSnapshotMeta: QuinTaskMeta | null,
  taskId: string | null,
  taskMetaFromLists?: QuinTaskMeta | null,
) {
  if (!taskId || taskMetaFromLists) {
    return null;
  }

  // pin / archive task 切换时，如果目标任务一开始不在列表数据源里，
  // 新 snapshot 还没返回前不能继续沿用上一条任务的 snapshot meta。
  // 否则 Header 会先显示旧标题，再被异步结果改正，体感上就像“名称慢半拍”。
  // 这里只允许复用“同一个 taskId”的旧 snapshot，跨任务切换时立刻清空。
  return previousSnapshotMeta?.taskId === taskId ? previousSnapshotMeta : null;
}

/**
 * 为当前激活 task 提供一层 snapshot meta 兜底。
 *
 * archived task 不在普通 taskListCache / pinnedTasks 数据源里，
 * 直接打开时 App 只靠列表元数据会拿不到标题、provider、traceId 等字段。
 * 这里在列表里找不到当前任务时，额外读取一次 snapshot.meta 作为展示兜底，
 * 只服务当前激活任务，不把 archived task 混回普通列表。
 */
export function useActiveTaskSnapshotMeta(
  workspacePath: string,
  taskId: string | null,
  preferredRemoteSessionId?: string | null,
  workspaceIdentity?: string,
  taskMetaFromLists?: QuinTaskMeta | null,
) {
  const quinSessionService = useQuinSessionService(
    workspacePath,
    preferredRemoteSessionId,
    workspaceIdentity,
  );
  const [snapshotMeta, setSnapshotMeta] = useState<QuinTaskMeta | null>(null);

  useEffect(() => {
    let cancelled = false;

    setSnapshotMeta((currentSnapshotMeta) =>
      resolveImmediateActiveTaskSnapshotMeta(
        currentSnapshotMeta,
        taskId,
        taskMetaFromLists,
      ),
    );

    if (!taskId) {
      return () => {
        cancelled = true;
      };
    }

    if (taskMetaFromLists) {
      return () => {
        cancelled = true;
      };
    }

    // 冷启动/恢复会话时，runtime 还没 ready 就发 readSession 会立即失败
    // （QuinProtocolClientError: Session runtime is not ready）。以前只请求一次、失败即置空，
    // 于是标题一直停在占位（Header 只显示 "…"）。这里对「还没就绪」这类可重试错误做有界重试，
    // 会话真正起来后标题自然补上；其它错误仍按原逻辑立即回落。
    void (async () => {
      for (let attempt = 0; ; attempt += 1) {
        if (cancelled) return;
        try {
          // active header 只需要 session meta/标题兜底，走 Quin Protocol 的轻量读取，
          // 避免继续经 legacy snapshot 把大任务消息整包拉回 UI。
          const snapshot = await quinSessionService.readSession({
            workspacePath,
            workspaceIdentity,
            sessionId: taskId,
            messageLimit: 1,
          });
          if (cancelled) return;
          setSnapshotMeta(quinSessionSnapshotToTaskMeta(snapshot));
          return;
        } catch (error) {
          if (cancelled) return;
          if (
            !isSessionRuntimeNotReadyError(error) ||
            attempt >= ACTIVE_TASK_META_READ_RETRY_MAX_ATTEMPTS - 1
          ) {
            setSnapshotMeta(null);
            return;
          }
          await waitForRetry(ACTIVE_TASK_META_READ_RETRY_DELAY_MS);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [quinSessionService, taskId, taskMetaFromLists, workspaceIdentity, workspacePath]);

  return snapshotMeta;
}
