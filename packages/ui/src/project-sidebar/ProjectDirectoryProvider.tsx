import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  ProjectTaskRef,
  ProjectTree,
  RemoteProjectDirectory,
  TaskRevealRequest,
} from "@/project-sidebar/contract.js";
import { isProjectSidebarEnabled } from "@/project-sidebar/flag.js";
import { useOptionalProjectSidebarSettings } from "@/project-sidebar/ProjectSidebarMount.js";
import { useProjectTreeFromServices } from "@/project-sidebar/useProjectTree.js";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { useProjectSidebarPreferences } from "@/project-sidebar/useProjectSidebarPreferences.js";
import { useTaskGroups } from "@/project-sidebar/useTaskGroups.js";
import { useProjectDisplayOrderSync } from "@/project-sidebar/useProjectDisplayOrderSync.js";
import { useSourceServerDisplayNames } from "@/hooks/useSourceServerDisplayNames.js";
import { matchesRevealTask } from "@/project-sidebar/task-reveal.js";
import { useTabStoreApi } from "@/store/TabStoreProvider.js";
import { isWorkspaceTab } from "@/store/tabStore.js";
import { useQuinSessionStore } from "@/store/quinSessionStore.js";
import {
  ProjectDirectoryActionsContext,
  ProjectDirectoryContext,
  ProjectSelectionContext,
  useOptionalProjectDirectory,
  type DirectoryActions,
  type ProjectDirectoryState,
  type ProjectSelection,
} from "@/project-sidebar/projectDirectoryContext.js";

const EMPTY_TREE: ProjectTree = { projects: [], tasks: [] };
const EMPTY_DIRECTORY: RemoteProjectDirectory = { hosts: [], entries: [] };

/**
 * 项目目录的唯一 owner。
 *
 * 数据源是上游同源的 `useProjectTree`（window-controller revision + tasks-index 事件 + 广播 + 焦点
 * 驱动重读；带 availability / onlineHostIds / hostReadErrors 与「真实行出现才提交」的确认通道）。
 * Quin 差异只保留了两层胶水：开关闸门（默认关闭的侧栏必须零请求）与服务容器缺席时的空目录降级。
 * 任务分组的数据源已接上 `useTaskGroups`（见 DirectoryOwner）。
 * 未读角标同步不在这里做：Quin 已由 `root/useRootPlatformEffects` 统一负责。
 *
 * 开关：与侧栏同一个 `projectSidebarEnabled` 开关；关闭时不发起任何读取，行为与未挂载时一致。
 */
export function ProjectDirectoryProvider({
  children,
  service,
  isDesktop = false,
}: {
  children: ReactNode;
  service?: ProjectDirectoryState["service"];
  isDesktop?: boolean;
}) {
  const existing = useOptionalProjectDirectory();
  return existing ? (
    children
  ) : (
    <DirectoryOwner service={service} isDesktop={isDesktop}>
      {children}
    </DirectoryOwner>
  );
}

function DirectoryOwner({
  children,
  service,
  isDesktop,
}: {
  children: ReactNode;
  service?: ProjectDirectoryState["service"];
  isDesktop: boolean;
}) {
  // 与侧栏挂载点共用同一个开关：关闭时零请求、零订阅（布局/单测里的裸渲染也走这条）。
  const settings = useOptionalProjectSidebarSettings();
  const enabled = isProjectSidebarEnabled(settings);
  // 数据源：上游同源的 `useProjectTree`（Controller revision / tasks-index 事件 / 广播 / 焦点驱动）。
  // 它自带 availability、onlineHostIds、hostReadErrors 与「真实行出现才提交」的确认通道，
  // 侧栏因此能显示远端设备与连接错误，而不是只有一棵本地树。
  // 服务容器缺席（裸渲染、单测、Web 未注册 base services）时返回空目录，不抛错。
  const baseServices = useOptionalBaseWorkspaceServices();
  const result = useProjectTreeFromServices(baseServices, isDesktop, enabled);
  const effectiveService = service ?? result.service;
  const preferences = useProjectSidebarPreferences(result.tree.projects, result.loading);
  const deviceNames = useSourceServerDisplayNames(isDesktop && enabled);
  const [revealRequest, setRevealRequest] = useState<TaskRevealRequest | null>(null);
  const tabs = useTabStoreApi();
  const viewRef = useRef(preferences.view);
  useLayoutEffect(() => {
    viewRef.current = preferences.view;
  }, [preferences.view]);
  const isActiveRevealTarget = useCallback(
    (target: ProjectTaskRef) => {
      const { activeTabId, tabs: openTabs } = tabs.getState();
      const tab = openTabs.find((item) => item.id === activeTabId);
      if (!tab || !isWorkspaceTab(tab)) return false;
      const activeTaskId = useQuinSessionStore
        .getState()
        .getWorkspaceState(tab.workspacePath, tab.workspaceIdentity).activeTaskId;
      return Boolean(
        activeTaskId &&
        matchesRevealTask(
          {
            taskId: activeTaskId,
            workspacePath: tab.workspacePath,
            workspaceIdentity: tab.workspaceIdentity,
          },
          target,
        ),
      );
    },
    [tabs],
  );
  const finishReveal = useCallback((request: TaskRevealRequest) => {
    setRevealRequest((current) => (current === request ? null : current));
  }, []);
  const revealTask = useCallback(
    (target: ProjectTaskRef, expectedGroupId?: string | null) => {
      // 分屏后台首发或被拒绝的导航不能覆盖当前会话的定位意图。
      if (!isActiveRevealTarget(target) || viewRef.current === "unread") return;
      const request = { target, view: viewRef.current, expectedGroupId };
      setRevealRequest(request);
      // 仅等待分组归属的定位需要组织失败取消；不干扰其他视图已可用的定位。
      if (request.view === "grouped" && expectedGroupId) return () => finishReveal(request);
    },
    [isActiveRevealTarget, finishReveal],
  );
  useLayoutEffect(() => {
    if (!revealRequest) return;
    // 设置页或手机详情可能卸载侧栏；取消资格仍由常驻目录 owner 判断。
    const check = () => {
      if (!isActiveRevealTarget(revealRequest.target) || viewRef.current !== revealRequest.view)
        finishReveal(revealRequest);
    };
    const unsubscribeTabs = tabs.subscribe(check);
    const unsubscribeSessions = useQuinSessionStore.subscribe(check);
    check();
    return () => {
      unsubscribeTabs();
      unsubscribeSessions();
    };
  }, [revealRequest, preferences.view, tabs, isActiveRevealTarget, finishReveal]);
  const projects = useMemo(() => {
    const sorted = preferences.sort(result.tree.projects);
    return [...sorted.filter((p) => p.pinned), ...sorted.filter((p) => !p.pinned)];
  }, [preferences, result.tree.projects]);
  // 首次读取完成前 projects 只是空目录，上报会让手机短暂退回 position 顺序。
  useProjectDisplayOrderSync(projects, isDesktop && !result.loading);
  // 首件任务创建后的提交：`useProjectTree` 在真实行到达时才提交，这里直接沿用它的确认通道，
  // 不再用「刷新一次就提交」近似（快照可能还没包含新行）。
  const commitCreatedTask = result.commitCreatedTask;
  const groupsState = useTaskGroups(result.tree, enabled);
  // 直接透传完整返回：任务行的分组菜单需要 move/ungroup/parents/available，
  // 展开成扁平结构会让这些能力在消费侧消失（上游同形）。
  const groups = groupsState;
  const state = useMemo<ProjectDirectoryState>(
    () => ({
      tree: result.tree,
      factTree: result.factTree,
      directory: result.directory,
      availability: result.availability,
      onlineHostIds: result.onlineHostIds,
      hostReadErrors: result.hostReadErrors,
      ...(effectiveService ? { service: effectiveService } : {}),
      ...(result.remoteService ? { remoteService: result.remoteService } : {}),
      refresh: result.refresh,
      commitCreatedTask,
      error: result.error,
      loading: result.loading,
      preferences,
      projects,
      groups,
      deviceNames,
      revealRequest,
      revealTask,
      finishReveal,
    }),
    [
      result,
      effectiveService,
      commitCreatedTask,
      preferences,
      projects,
      groups,
      deviceNames,
      revealRequest,
      revealTask,
      finishReveal,
    ],
  );
  const actions = useMemo<DirectoryActions>(
    () => ({ commitCreatedTask, refreshTaskGroups: groups.refresh, revealTask }),
    [commitCreatedTask, groups.refresh, revealTask],
  );
  const projectSelection = useMemo<ProjectSelection>(
    () => ({
      projects,
      allProjects: result.tree.projects,
      availability: result.availability,
      directory: result.directory,
      deviceNames,
      error: result.error,
      ...(effectiveService ? { service: effectiveService } : {}),
      ...(result.remoteService ? { remoteService: result.remoteService } : {}),
      refresh: result.refresh,
    }),
    [
      projects,
      result.tree.projects,
      result.availability,
      result.directory,
      deviceNames,
      result.error,
      effectiveService,
      result.refresh,
    ],
  );
  return (
    <ProjectDirectoryContext.Provider value={state}>
      <ProjectDirectoryActionsContext.Provider value={actions}>
        <ProjectSelectionContext.Provider value={projectSelection}>
          {/* 未读信号（按 CAS 落/清 marker 并触发刷新）由 `useProjectTree` 内部挂载：
              它有覆盖远端 identity 的完整 scope 集合，再在这里挂一份会重复写 marker。 */}
          {children}
        </ProjectSelectionContext.Provider>
      </ProjectDirectoryActionsContext.Provider>
    </ProjectDirectoryContext.Provider>
  );
}

// 上下文与 hook 已拆到 projectDirectoryContext.ts（打断与 ProjectSidebarMount 的循环依赖），
// 这里保持原导出面，既有消费方无需改 import。
export {
  useOptionalProjectDirectory,
  useOptionalProjectDirectoryActions,
  useOptionalProjectSelectionDirectory,
  useProjectDirectory,
  useProjectSelectionDirectory,
} from "@/project-sidebar/projectDirectoryContext.js";
export type { DirectoryActions, ProjectDirectoryState, ProjectSelection } from "@/project-sidebar/projectDirectoryContext.js";

/** 未使用的类型保持导出，供消费方按上游形状书写 prop。 */
export type { RemoteProjectHost } from "@/project-sidebar/contract.js";
export { EMPTY_DIRECTORY as EMPTY_PROJECT_DIRECTORY, EMPTY_TREE as EMPTY_PROJECT_TREE };
