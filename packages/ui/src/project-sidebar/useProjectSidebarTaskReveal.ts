import { useCallback, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import type {
  ProjectAvailability,
  ProjectSidebarView,
  ProjectTree,
  TaskRevealRequest,
  TaskRevealTarget,
  VirtualProject,
} from "@/project-sidebar/contract.js";
import { projectKey } from "@/project-sidebar/view.js";
import { matchesRevealTask, useRevealTaskInViewport } from "@/project-sidebar/task-reveal.js";
import { taskGroupKey } from "@/project-sidebar/grouped-view.js";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";
import type { useProjectSidebarPreferences } from "@/project-sidebar/useProjectSidebarPreferences.js";
import type { useTaskGroups } from "@/project-sidebar/useTaskGroups.js";

/**
 * 新建会话后把目标行滚进侧栏视口。
 *
 * 目录 owner 在会话真正激活后发出一次性意图（`revealRequest`）；这里只负责把目标行
 * 滚进视口，虚拟列表通过 ProjectTaskListContext 保证目标行被渲染，滚动结束后
 * 回调 `finishReveal` 释放意图。
 */
export interface ProjectSidebarTaskRevealOptions {
  revealRequest: TaskRevealRequest | null;
  finishReveal: ((request: TaskRevealRequest) => void) | undefined;
  view: ProjectSidebarView;
  workspacePath: string;
  workspaceIdentity?: string;
  /** 权威树：用来定位目标所属项目（展开与在线判定）。 */
  tree: ProjectTree;
  /** 事实树：只用于取目标行的显示归属字段，不受置顶/排序影响。 */
  factTree: ProjectTree;
  availability: ReadonlyMap<string, ProjectAvailability>;
  preferences: ReturnType<typeof useProjectSidebarPreferences>;
  groups: ReturnType<typeof useTaskGroups> | undefined;
}

export interface ProjectSidebarTaskRevealResult {
  sidebarRef: RefObject<HTMLElement | null>;
  scrollRef: RefObject<HTMLDivElement | null>;
  /** 已确认可定位的目标；非 null 时虚拟列表会保留该行渲染资格。 */
  reveal: TaskRevealTarget | null;
}

export function useProjectSidebarTaskReveal({
  revealRequest,
  finishReveal,
  view,
  workspacePath,
  workspaceIdentity,
  tree,
  factTree,
  availability,
  preferences,
  groups,
}: ProjectSidebarTaskRevealOptions): ProjectSidebarTaskRevealResult {
  const sidebarRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sessionActiveTask = useQuinSessionStore((state) =>
    revealRequest ? state.getWorkspaceState(workspacePath, workspaceIdentity).activeTaskId : null,
  );
  const revealRow =
    revealRequest &&
    revealRequest.view === view &&
    view !== "unread" &&
    sessionActiveTask &&
    matchesRevealTask({ taskId: sessionActiveTask, workspacePath, workspaceIdentity }, revealRequest.target)
      ? (factTree.tasks.find(
          (task) => !task.archived && matchesRevealTask(task, revealRequest.target),
        ) ?? null)
      : null;
  const targetAddress = revealRow ? revealRequest?.target : undefined;
  const targetHost = revealRow?.hostId;
  const targetProject = revealRow?.projectId;
  const targetPinned = revealRow?.pinned;
  // 首发期间活动与标题会刷新行对象；只广播本次定位实际需要的稳定字段。
  const revealTarget = useMemo<TaskRevealTarget | null>(
    () =>
      targetAddress &&
      targetHost !== undefined &&
      targetProject !== undefined &&
      targetPinned !== undefined
        ? { ...targetAddress, hostId: targetHost, projectId: targetProject, pinned: targetPinned }
        : null,
    [targetAddress, targetHost, targetProject, targetPinned],
  );
  const revealProject: VirtualProject | undefined =
    view === "projects" && revealTarget && !revealTarget.pinned && revealTarget.projectId
      ? tree.projects.find(
          (project) =>
            !project.deleted &&
            project.id === revealTarget.projectId &&
            project.hostId === revealTarget.hostId,
        )
      : undefined;
  const completeReveal = useCallback(() => {
    if (revealRequest && finishReveal) finishReveal(revealRequest);
  }, [revealRequest, finishReveal]);
  useLayoutEffect(() => {
    if (!revealRequest) return;
    if (
      !revealTarget ||
      (view === "projects" &&
        revealTarget.projectId &&
        !revealTarget.pinned &&
        (!revealProject || availability.get(projectKey(revealProject))?.online === false))
    ) {
      completeReveal();
      return;
    }
    if (revealProject && !preferences.isExpanded(revealProject))
      preferences.setExpanded(revealProject, true);
  }, [revealRequest, revealTarget, revealProject, availability, preferences, view, completeReveal]);
  // 分组接纳独立于首发屏障；等真实分组投影出现，不先滚到临时顶层行。
  const groupReady =
    view !== "grouped" ||
    !revealTarget ||
    revealTarget.pinned ||
    !revealRequest?.expectedGroupId ||
    groups?.parents.get(taskGroupKey(revealTarget)) === revealRequest.expectedGroupId;
  const reveal = groupReady ? revealTarget : null;
  useRevealTaskInViewport(sidebarRef, scrollRef, reveal, Boolean(revealRequest), completeReveal);
  return { sidebarRef, scrollRef, reveal };
}
