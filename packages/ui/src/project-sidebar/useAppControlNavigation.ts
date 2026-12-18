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
 * 挂载点是**左侧任务列表**：旧版回退侧栏挂在 `SortableWorkspaceSidebarItem`，默认项目侧栏
 * 挂在 `ProjectSidebarMount`（两者都由侧栏的 `onSelectTask` 投递）。挂载点必须始终存在，
 * 否则主进程的 requestAppNavigation 只能拿到 renderer-unavailable。
 */

/** 刚创建的 task 从 Host 广播到侧栏任务列表有一小段延迟，导航请求可能先于列表刷新到达。 */
const TASK_APPEAR_WAIT_MS = 2_000;
const TASK_APPEAR_POLL_MS = 50;

function waitForAbortableDelay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve();
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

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
      const findTask = () =>
        latest.current.tasks.find(
          (candidate) =>
            candidate.taskId === target.taskId &&
            (candidate.workspaceIdentity || candidate.workspacePath) ===
              (target.workspaceIdentity || target.workspacePath),
        );
      let task = findTask();
      if (!task) {
        // 启动器提交的 task 由 Host 新建并广播，侧栏任务列表刷新可能略晚于导航请求到达。
        // 短等列表刷新后再判，避免把「刚创建还没刷进列表」误判成 project.task-not-found。
        const deadline = Date.now() + TASK_APPEAR_WAIT_MS;
        while (!task && !activeSignal.aborted && Date.now() < deadline) {
          await waitForAbortableDelay(TASK_APPEAR_POLL_MS, activeSignal);
          task = findTask();
        }
      }
      if (activeSignal.aborted)
        return { status: "unavailable", reason: "project.navigation-cancelled" };
      if (!task) return { status: "unavailable", reason: "project.task-not-found" };
      latest.current.selectTask(target.workspacePath, target.taskId, target.workspaceIdentity);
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
