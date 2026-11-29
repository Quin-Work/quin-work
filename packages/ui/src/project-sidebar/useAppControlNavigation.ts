import { useEffect, useLayoutEffect, useRef } from "react";
import type { AppNavigationHandler } from "@quin/shared";
import { useOptionalPlatform } from "@/hooks/usePlatform.js";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";

/** 导航 owner 需要的最小任务事实：身份（taskId + workspace 坐标）与未读时间。 */
export interface AppControlNavigationTask {
  taskId: string;
  workspacePath: string;
  workspaceIdentity?: string;
  unreadAt?: number;
}

/**
 * 桌面只登记既有导航 owner；手机共享目录/事件不会因此接收桌面导航。
 *
 * 与上游的差别只在导航 owner：Quin 的 `onSelectTask` 是同步投递，没有可等待的导航结果，
 * 因此这里在投递后回读会话 store 的 activeTaskId 作为「实际打开」的证据——
 * 被模型重建拦截或目标目录不可用时明确返回 unavailable，不把投递当成已打开。
 *
 * 挂载点是**左侧任务列表**（`SortableWorkspaceSidebar`）：它是用户真正看任务与切任务的地方，
 * 而 Quin 的项目侧栏默认关闭，挂在那里会让扩展的 `sessions.open` 永远拿不到 owner。
 */
export function useAppControlNavigation(
  options: { enabled: boolean },
  tasks: readonly AppControlNavigationTask[],
  selectTask: (
    workspacePath: string,
    taskId: string,
    workspaceIdentity?: string,
    ...rest: unknown[]
  ) => void,
): void {
  const platform = useOptionalPlatform();
  const latest = useRef({ tasks, selectTask });
  useLayoutEffect(() => {
    latest.current = { tasks, selectTask };
  });
  useEffect(() => {
    if (!options.enabled || !platform?.onAppControlNavigation) return;
    const lifetime = new AbortController();
    const handler: AppNavigationHandler = async (target, signal) => {
      const activeSignal = AbortSignal.any([signal, lifetime.signal]);
      if (activeSignal.aborted)
        return { status: "unavailable", reason: "project.navigation-cancelled" };
      const { tasks, selectTask } = latest.current;
      const task = tasks.find(
        (candidate) =>
          candidate.taskId === target.taskId &&
          (candidate.workspaceIdentity || candidate.workspacePath) ===
            (target.workspaceIdentity || target.workspacePath),
      );
      if (!task) return { status: "unavailable", reason: "project.task-not-found" };
      selectTask(target.workspacePath, target.taskId, target.workspaceIdentity);
      if (activeSignal.aborted)
        return { status: "unavailable", reason: "project.navigation-cancelled" };
      const opened =
        useQuinSessionStore
          .getState()
          .getWorkspaceState(target.workspacePath, target.workspaceIdentity).activeTaskId ===
        target.taskId;
      return opened
        ? { status: "opened" }
        : { status: "unavailable", reason: "project.navigation-rejected" };
    };
    const unregister = platform.onAppControlNavigation(handler);
    return () => {
      lifetime.abort();
      unregister();
    };
  }, [platform, options.enabled]);
}
