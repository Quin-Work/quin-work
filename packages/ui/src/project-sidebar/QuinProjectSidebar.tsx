/* eslint-disable max-lines -- 项目侧栏承载项目/任务分区、分组视图、创建项目弹窗与 reveal 定位；与上游同形保持单文件。 */
import { useCallback, useMemo, useState } from "react";
import type {
  IProjectService,
  IRemoteProjectService,
  ProjectAvailability,
  ProjectSidebarHostProps,
  ProjectSidebarProps,
  ProjectSidebarView,
  ProjectTask,
  ProjectTree,
  RemoteProjectDirectory,
  VirtualProject,
} from "@/project-sidebar/contract.js";
import { ProjectSections } from "@/project-sidebar/ProjectSections.js";
import { ProjectCreation } from "@/project-sidebar/ProjectCreation.js";
import { ProjectTaskRows } from "@/project-sidebar/ProjectTaskRows.js";
import { SortableProjects } from "@/project-sidebar/SortableProjects.js";
import { TaskGroupedView } from "@/project-sidebar/TaskGroupedView.js";
import { ProjectSidebarListHeader } from "@/project-sidebar/ProjectSidebarListHeader.js";
import {
  ProjectSidebarNode,
  runProjectAction,
} from "@/project-sidebar/ProjectSidebarNode.js";
import { SidebarTooltipProvider } from "@/project-sidebar/SidebarTooltip.js";
import { ScrollFadeViewport } from "@/components/ui/scroll-fade-viewport.js";
import { ProjectTaskListContext } from "@/project-sidebar/ProjectTaskListContext.js";
import { useOptionalProjectDirectory } from "@/project-sidebar/projectDirectoryContext.js";
import { useProjectPinIntent } from "@/project-sidebar/useProjectPinIntent.js";
import { useProjectSidebarPreferences } from "@/project-sidebar/useProjectSidebarPreferences.js";
import {
  selectProjectRows,
  selectSortedProjects,
  projectHasUnread,
  projectKey,
} from "@/project-sidebar/view.js";
import { readProjectSidebarView } from "@/project-sidebar/view-preference.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useProjectSidebarTaskReveal } from "@/project-sidebar/useProjectSidebarTaskReveal.js";
import { useProjectRemoteSync } from "@/project-sidebar/useProjectRemoteSync.js";
import { useProjectTaskNavigation } from "@/project-sidebar/useProjectTaskNavigation.js";
import { useProjectFileTree } from "@/project-sidebar/useProjectFileTree.js";
import { useProjectConnectionDiagnostics } from "@/project-sidebar/useProjectConnectionDiagnostics.js";
import { remoteHostLabel } from "@/project-sidebar/remoteHostLabel.js";

const EMPTY_DIRECTORY: RemoteProjectDirectory = { hosts: [], entries: [] };
// memo 行的回调必须是稳定引用：本地版没有对应能力的一处（编辑）用模块常量占位。
const NO_EDIT_PROJECT = () => {};
const NO_READ_ERRORS: ReadonlyMap<string, string> = new Map();

/**
 * 项目侧栏（上游 `ProjectSidebar` 的数据适配层）。
 *
 * 组件树与上游 `project-sidebar/index.tsx` 的任务列表区逐段一致：
 * 「列表头（标题/搜索/过滤）→ 置顶任务 → 置顶项目 → 项目/任务分区 | 分组视图 | 时间线 | 未读 → 显示更多」。
 * 与上游的差别全部是数据入口（不涉及展示口径）：
 *  1. 数据来自 `ProjectDirectoryProvider` 的 tree/directory/preferences/groups（上游读 window controller 快照）；
 *  2. 顶部入口（新建任务/搜索/定时任务/插件市场/资料库）与底部 footer 由宿主 `WorkspaceSidebar` 承载，
 *     这里只渲染任务列表区，避免同一栏出现两份入口。
 */
export function QuinProjectSidebar({
  tree,
  directory = EMPTY_DIRECTORY,
  loading = false,
  error = null,
  available = true,
  service,
  remoteService,
  onSelectTask,
  onCreateTask,
  onAddProject,
  onReorderProjects,
  onRefresh,
  onOpenCommandCenter,
  onOpenCodeViewer,
  view: controlledView,
  onViewChange,
  host,
  readErrors = NO_READ_ERRORS,
  isWebRemoteControl = false,
}: {
  tree: ProjectTree;
  directory?: RemoteProjectDirectory;
  loading?: boolean;
  error?: string | null;
  /** 数据面是否接通；false 时只渲染状态说明，不冒充空项目列表。 */
  available?: boolean;
  service?: IProjectService;
  remoteService?: IRemoteProjectService;
  onSelectTask: ProjectSidebarProps["onSelectTask"];
  /** 项目行新建任务会带 projectId；任务分区的「新建」不带 request（未指定归属）。 */
  onCreateTask: ProjectSidebarProps["onCreateTask"];
  onAddProject: () => void;
  onReorderProjects?: (ids: string[]) => void;
  onRefresh?: () => Promise<void>;
  onOpenCommandCenter: () => void;
  /** 项目菜单的 Git 入口：打开该项目的仓库 Review。 */
  onOpenCodeViewer?: ProjectSidebarProps["onOpenCodeViewer"];
  view?: ProjectSidebarView;
  onViewChange?: (view: ProjectSidebarView) => void;
  /**
   * Host 能力包：远端任务导航、文件树目标解析、连接诊断与行内详情都从这里取事实。
   * 未注入时（裸渲染、单测、单机版）三个 hook 退化成纯本地行为——不连接、不绑定、不诊断。
   */
  host?: ProjectSidebarHostProps;
  /** 目录 owner 按 Host 的项目读取错误；只参与连接诊断，不改变行可用性。 */
  readErrors?: ReadonlyMap<string, string>;
  /** 远控壳：关闭行的 hover 动作，动作与元信息常驻（与上游同一 presentation 口径）。 */
  isWebRemoteControl?: boolean;
}) {
  const { intl } = useQuinIntl();
  // 目录 owner 存在时它才是排序/展开偏好的唯一 owner（与上游同形）；
  // 没有 owner（裸渲染/单测）时退回本地偏好，保证同一份 tree 也能独立渲染。
  const directoryState = useOptionalProjectDirectory();
  const localPreferences = useProjectSidebarPreferences(tree.projects, loading);
  const preferences = directoryState?.preferences ?? localPreferences;
  const [localView, setLocalView] = useState<ProjectSidebarView>(() =>
    readProjectSidebarView(),
  );
  const view = controlledView ?? directoryState?.preferences.view ?? localView;
  // 分组视图的「展开/收起 + 新建分组」按钮渲染在列表头预留的插槽里（上游同口径）。
  const [groupedToolbar, setGroupedToolbar] = useState<HTMLElement | null>(
    null,
  );
  // 「新项目」入口（项目分区 + 按钮）打开与 composer 项目菜单同一个「创建项目」弹窗。
  const [creatingProject, setCreatingProject] = useState(false);
  const projects = useMemo(() => selectSortedProjects(tree), [tree]);
  const availability = useMemo(() => {
    const owner = directoryState?.availability;
    if (owner) return owner;
    const map = new Map<string, ProjectAvailability>();
    for (const project of projects) {
      map.set(projectKey(project), {
        online: project.primaryRootStatus !== "unavailable",
        unresolved: project.primaryRootStatus === "missing",
      });
    }
    return map;
  }, [directoryState?.availability, projects]);

  const refresh = useCallback(async () => {
    await onRefresh?.();
  }, [onRefresh]);

  // 远端项目的「同步到本机」菜单：只在设备在线且平台能申请 source-settings attachment 时出现。
  const remoteSync = useProjectRemoteSync(directory);
  // 置顶意图与项目行的 pin 命令共用同一个 owner（上游同口径）。
  const { tree: pinnedTree, pin } = useProjectPinIntent(tree);

  // 未注入能力包时用一份稳定事实占位：导航退回 onSelectTask，文件树/诊断保持空动作。
  const hostProps = useMemo<ProjectSidebarHostProps>(
    () => host ?? { workspacePath: "", onSelectTask },
    [host, onSelectTask],
  );
  // 远端任务导航：先过连接门（等 Root 的在途重连、按需连设备并绑定目录），再提交选择。
  const navigateTask = useProjectTaskNavigation(
    hostProps,
    pinnedTree,
    remoteService,
  );
  // 文件树目标解析：项目行「查看文件」按 root 解析身份/会话，必要时先连设备。
  const fileTree = useProjectFileTree(hostProps, directory, remoteService);
  // 连接诊断：按 Host 合并投影错误与在途重连；设备在线时改用本次项目读取错误。
  const diagnostics = useProjectConnectionDiagnostics(
    directory,
    hostProps,
    readErrors,
  );
  // 任务行「查看文件」：远端任务没有可信 attachment 时能力层会抛错，统一走行的失败提示。
  const openTaskFiles = useCallback(
    async (task: ProjectTask) => {
      await runProjectAction(() => fileTree.openTaskFiles(task));
    },
    [fileTree.openTaskFiles],
  );
  // 行回调只保留 Promise<void> 形状：导航结果由导航自身提示，行不消费返回码。
  const selectTask = useCallback<ProjectSidebarProps["onSelectTask"]>(
    async (path, taskId, identity, remoteSessionId, unreadAt) => {
      await navigateTask(path, taskId, identity, remoteSessionId, unreadAt);
    },
    [navigateTask],
  );

  // 目录 owner 在会话真正激活后发出一次性意图；这里只负责把目标行滚进视口，
  // 虚拟列表通过 rangeExtractor 保证目标行被渲染，滚动结束后回调 finishReveal。
  const { sidebarRef, scrollRef, reveal } = useProjectSidebarTaskReveal({
    revealRequest: directoryState?.revealRequest ?? null,
    finishReveal: directoryState?.finishReveal,
    view,
    workspacePath: hostProps.workspacePath,
    workspaceIdentity: hostProps.workspaceIdentity,
    tree,
    factTree: directoryState?.factTree ?? tree,
    availability,
    preferences,
    groups: directoryState?.groups,
  });

  const changeView = useCallback(
    (next: ProjectSidebarView) => {
      setLocalView(next);
      directoryState?.preferences.setView(next);
      onViewChange?.(next);
    },
    [directoryState?.preferences, onViewChange],
  );

  // ref 回调必须是稳定引用：内联箭头函数每次 render 都是新身份，React 会先卸载再重挂，
  // 于是 setState 抖动自激成无限重渲染。
  const captureGroupedToolbar = useCallback(
    (element: HTMLDivElement | null) => {
      setGroupedToolbar(element);
    },
    [],
  );

  // 置顶项目与普通项目共用一个顺序：两处 SortableProjects 提交的都是整表重排。
  const reorderProjects = useCallback(
    (active: string, over: string) => {
      const source = projects.find((project) => projectKey(project) === active);
      const target = projects.find((project) => projectKey(project) === over);
      if (!source || !target || source.pinned !== target.pinned) return;
      if (directoryState?.preferences) {
        directoryState.preferences.reorder(
          projects.filter((project) => project.pinned === source.pinned),
          active,
          over,
        );
        return;
      }
      onReorderProjects?.(moveProjectIds(projects, active, over));
    },
    [directoryState?.preferences, onReorderProjects, projects],
  );

  const renderProject = useCallback(
    (project: VirtualProject) => {
      const tasks = selectProjectRows(pinnedTree, {
        kind: "project",
        projectId: project.id,
        hostId: project.hostId,
      });
      // 远端项目才带设备投影：行尾设备名、连接诊断与详情浮层都只在有 Host 时出现。
      const remoteHost = directory.hosts.find(
        (item) => item.id === project.hostId,
      );
      return (
        <ProjectSidebarNode
          key={projectKey(project)}
          project={project}
          remoteHost={remoteHost}
          deviceLabel={remoteHost ? remoteHostLabel(remoteHost) : undefined}
          diagnostics={remoteHost ? diagnostics.get(remoteHost.id) : undefined}
          reconnectingRemoteWorkspaceKeys={
            hostProps.reconnectingRemoteWorkspaceKeys
          }
          onReconnectRemoteWorkspace={hostProps.onReconnectRemoteWorkspace}
          expanded={preferences.isExpanded(project)}
          tasks={tasks}
          hasUnread={projectHasUnread(pinnedTree, project)}
          availability={availability.get(projectKey(project))}
          onExpandedChange={preferences.setExpanded}
          onSelect={selectTask}
          refresh={refresh}
          onEdit={NO_EDIT_PROJECT}
          onViewFiles={fileTree.openFiles}
          onOpenTaskFiles={openTaskFiles}
          remoteActions={remoteSync.actions}
          service={service}
          remoteService={remoteService}
          isDesktop
          isWebRemoteControl={isWebRemoteControl}
          onCreateTask={onCreateTask}
          onOpenCodeViewer={onOpenCodeViewer}
        />
      );
    },
    [
      availability,
      diagnostics,
      directory.hosts,
      directoryState?.deviceNames,
      fileTree.openFiles,
      hostProps.onReconnectRemoteWorkspace,
      hostProps.reconnectingRemoteWorkspaceKeys,
      isWebRemoteControl,
      onCreateTask,
      onOpenCodeViewer,
      openTaskFiles,
      pinnedTree,
      preferences,
      refresh,
      remoteService,
      remoteSync.actions,
      selectTask,
      service,
    ],
  );

  const expandableProjects = projects.filter(
    (project) => availability.get(projectKey(project))?.online !== false,
  );
  const hasExpandedProjects = expandableProjects.some(preferences.isExpanded);

  // 列表展示配置只来自侧栏 owner；不承载 Host 行集合或会话运行态（上游同形）。
  const taskPresentation = useMemo(
    () => ({
      revealTask: reveal,
      isWebRemoteControl,
      activeWorkspaceKey:
        hostProps.workspaceIdentity?.trim() || hostProps.workspacePath,
      mobileActiveTaskKey: null,
      onPin: pin,
      onOpenTaskFiles: openTaskFiles,
    }),
    [
      reveal,
      hostProps.workspaceIdentity,
      hostProps.workspacePath,
      isWebRemoteControl,
      openTaskFiles,
      pin,
    ],
  );

  if (!available)
    return (
      <div
        className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center"
        data-testid="project-sidebar-unavailable"
      >
        <span className="text-ui-base text-foreground-subtle">
          {intl.formatMessage({ id: "project.sidebarDataSourceMissing" })}
        </span>
      </div>
    );

  return (
    <ProjectTaskListContext.Provider value={taskPresentation}>
      <SidebarTooltipProvider>
        <aside
          ref={sidebarRef}
          className="flex h-full min-h-0 flex-col"
          data-testid="project-sidebar"
        >
          <ProjectSidebarListHeader
            onOpenCommandCenter={onOpenCommandCenter}
            view={view}
            onViewChange={changeView}
            groupedActionsRef={captureGroupedToolbar}
          />
          <div className="relative flex min-h-0 flex-1 flex-col">
            {/* 原因：项目侧栏迁移后普通滚动容器遗漏边缘渐隐；复用统一 mask，随实际滚动边界更新。 */}
            <ScrollFadeViewport ref={scrollRef} className="overflow-x-hidden">
              <div className="flex flex-col gap-3 pb-3">
                {view === "timeline" || view === "unread" ? (
                  <ProjectTaskRows
                    key={view}
                    kind={view}
                    tasks={selectProjectRows(pinnedTree, { kind: view })}
                    onSelect={selectTask}
                    refresh={refresh}
                  />
                ) : view === "grouped" ? (
                  <>
                    <ProjectTaskRows
                      kind="pinned"
                      tasks={selectProjectRows(pinnedTree, { kind: "pinned" })}
                      onSelect={selectTask}
                      refresh={refresh}
                    />
                    <TaskGroupedView
                      tree={pinnedTree}
                      onSelect={selectTask}
                      onOpenTaskFiles={openTaskFiles}
                      onCreate={() => onCreateTask()}
                      workspacePath={hostProps.workspacePath}
                      workspaceIdentity={hostProps.workspaceIdentity}
                      toolbarTarget={groupedToolbar}
                    />
                  </>
                ) : (
                  <>
                    <ProjectTaskRows
                      kind="pinned"
                      tasks={selectProjectRows(pinnedTree, { kind: "pinned" })}
                      onSelect={selectTask}
                      refresh={refresh}
                    />
                    <SortableProjects
                      projects={projects.filter((project) => project.pinned)}
                      renderProject={renderProject}
                      onReorder={reorderProjects}
                    />
                    <ProjectSections
                      tree={pinnedTree}
                      projects={projects}
                      directory={directory}
                      renderProject={renderProject}
                      onSelect={selectTask}
                      refresh={refresh}
                      // 任务分区的「新建」没有单一项目语境：显式不传 request，
                      // 由调用方沿用当前草稿归属；不能把 DOM 事件当 request 透传。
                      onCreate={() => onCreateTask()}
                      onAddProject={() =>
                        service && remoteService
                          ? setCreatingProject(true)
                          : onAddProject()
                      }
                      hasExpandedProjects={hasExpandedProjects}
                      canToggleProjects={expandableProjects.length > 0}
                      onToggleProjects={() =>
                        preferences.setAllExpanded(
                          expandableProjects,
                          !hasExpandedProjects,
                        )
                      }
                      onReorder={reorderProjects}
                      loading={loading}
                    />
                  </>
                )}
                {loading ? (
                  <p className="px-4 text-ui-sm text-foreground-subtle">
                    {intl.formatMessage({ id: "common.loading" })}
                  </p>
                ) : null}
                {error ? (
                  <p role="alert" className="px-4 text-ui-sm text-destructive">
                    {error}
                  </p>
                ) : null}
              </div>
            </ScrollFadeViewport>
          </div>
          {/* 数据同步弹窗：没有窗口级 owner 时由这里内联托管，随侧栏卸载一起释放。 */}
          {remoteSync.dialog}
        </aside>
        {creatingProject && service && remoteService ? (
          <ProjectCreation
            workspacePath={hostProps.workspacePath}
            workspaceIdentity={hostProps.workspaceIdentity}
            onCreateTask={onCreateTask}
            projects={tree.projects}
            directory={directory}
            service={service}
            remoteService={remoteService}
            onClose={() => setCreatingProject(false)}
            onSaved={refresh}
          />
        ) : null}
      </SidebarTooltipProvider>
    </ProjectTaskListContext.Provider>
  );
}

/** 无目录 owner 时的整表重排：保持上游「同组内移动」语义。 */
function moveProjectIds(
  projects: VirtualProject[],
  active: string,
  over: string,
): string[] {
  const ids = projects.map((project) => projectKey(project));
  const from = ids.indexOf(active);
  const to = ids.indexOf(over);
  if (from < 0 || to < 0 || from === to) return ids;
  const next = [...ids];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
