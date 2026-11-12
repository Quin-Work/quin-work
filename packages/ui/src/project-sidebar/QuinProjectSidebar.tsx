import { useCallback, useMemo, useState } from "react";
import type {
  IProjectService,
  IRemoteProjectService,
  ProjectAvailability,
  ProjectSidebarProps,
  ProjectTree,
  RemoteProjectDirectory,
  VirtualProject,
  TaskGroupStructure,
  ProjectSidebarView,
} from "@/project-sidebar/contract.js";
import { ProjectSections } from "@/project-sidebar/ProjectSections.js";
import { ProjectSidebarListHeader } from "@/project-sidebar/ProjectSidebarListHeader.js";
import { ProjectSidebarNode } from "@/project-sidebar/ProjectSidebarNode.js";
import { SidebarTooltipProvider } from "@/project-sidebar/SidebarTooltip.js";
import { selectProjectRows, selectSortedProjects, projectHasUnread } from "@/project-sidebar/view.js";
import { readProjectSidebarView } from "@/project-sidebar/view-preference.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import { Plus } from "lucide-react";

const EMPTY_DIRECTORY: RemoteProjectDirectory = { hosts: [], entries: [] };
// memo 行的回调必须是稳定引用：这四处本地版没有对应能力，统一用模块常量占位。
const NO_EDIT_PROJECT = () => {};
const NO_VIEW_FILES = async () => {};
const NO_REMOTE_ACTIONS = () => [];

/**
 * 项目侧栏（本地投影）。
 *
 * 与上游 `ProjectSidebar` 的差别只在于数据入口：上游从 window controller / Source 服务订阅，
 * 这里由调用方直接给 `tree`。组件树（分区、拖拽排序、分组、未读、右键菜单）保持上游同一批实现。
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
  view: controlledView,
  onViewChange,
}: {
  tree: ProjectTree;
  directory?: RemoteProjectDirectory;
  loading?: boolean;
  error?: string | null;
  /** 数据面是否接通；false 时只渲染状态说明，不冒充空项目列表。 */
  available?: boolean;
  service?: IProjectService;
  remoteService?: IRemoteProjectService;
  /** 分组结构（可选）：接入后由 group 端口读取，未接入时为 undefined。 */
  groups?: TaskGroupStructure;
  onSelectTask: ProjectSidebarProps["onSelectTask"];
  /** 项目行新建任务会带 projectId；任务分区的「新建」不带 request（未指定归属）。 */
  onCreateTask: ProjectSidebarProps["onCreateTask"];
  onAddProject: () => void;
  onReorderProjects?: (ids: string[]) => void;
  onRefresh?: () => Promise<void>;
  onOpenCommandCenter: () => void;
  view?: ProjectSidebarView;
  onViewChange?: (view: ProjectSidebarView) => void;
}) {
  const { intl } = useQuinIntl();
  const [localView, setLocalView] = useState<ProjectSidebarView>(() =>
    readProjectSidebarView(),
  );
  const view = controlledView ?? localView;
  const [expandedKeys, setExpandedKeys] = useState<ReadonlySet<string>>(() => new Set());
  const projects = useMemo(() => selectSortedProjects(tree), [tree]);
  const availability = useMemo(() => {
    const map = new Map<string, ProjectAvailability>();
    for (const project of projects) {
      map.set(project.id, {
        online: project.primaryRootStatus !== "unavailable",
        unresolved: project.primaryRootStatus === "missing",
      });
    }
    return map;
  }, [projects]);

  const refresh = useCallback(async () => {
    await onRefresh?.();
  }, [onRefresh]);

  const changeView = useCallback(
    (next: ProjectSidebarView) => {
      setLocalView(next);
      onViewChange?.(next);
    },
    [onViewChange],
  );

  const toggleExpanded = useCallback((project: VirtualProject, expanded: boolean) => {
    setExpandedKeys((previous) => {
      const next = new Set(previous);
      if (expanded) next.add(project.id);
      else next.delete(project.id);
      return next;
    });
  }, []);

  const renderProject = useCallback(
    (project: VirtualProject) => {
      const tasks = selectProjectRows(tree, { kind: "project", projectId: project.id });
      const expanded = expandedKeys.has(project.id);
      return (
        <ProjectSidebarNode
          key={project.id}
          project={project}
          expanded={expanded}
          tasks={tasks}
          hasUnread={projectHasUnread(tree, project)}
          availability={availability.get(project.id)}
          onExpandedChange={toggleExpanded}
          onSelect={onSelectTask}
          refresh={refresh}
          onEdit={NO_EDIT_PROJECT}
          onViewFiles={NO_VIEW_FILES}
          remoteActions={NO_REMOTE_ACTIONS}
          service={service}
          remoteService={remoteService}
          isDesktop
          isWebRemoteControl={false}
          onCreateTask={onCreateTask}
        />
      );
    },
    [
      availability,
      expandedKeys,
      onCreateTask,
      onSelectTask,
      refresh,
      remoteService,
      service,
      toggleExpanded,
      tree,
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
    <SidebarTooltipProvider>
      <div className="flex h-full min-h-0 flex-col" data-testid="project-sidebar">
        <ProjectSidebarListHeader
          onOpenCommandCenter={onOpenCommandCenter}
          view={view as never}
          onViewChange={(next) => changeView(next as ProjectSidebarView)}
        />
        {error ? (
          <div className="px-4 pb-2 text-ui-sm text-foreground-subtle" data-testid="project-sidebar-error">
            {error}
          </div>
        ) : null}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ProjectSections
            tree={tree}
            projects={projects}
            directory={directory}
            renderProject={renderProject}
            onSelect={onSelectTask}
            refresh={refresh}
              // 任务分区的「新建」没有单一项目语境：显式不传 request，
              // 由调用方沿用当前草稿归属；不能把 DOM 事件当 request 透传。
              onCreate={() => onCreateTask()}
            onAddProject={onAddProject}
            hasExpandedProjects={expandedKeys.size > 0}
            canToggleProjects={projects.length > 0}
            onToggleProjects={() =>
              setExpandedKeys((previous) =>
                previous.size > 0 ? new Set() : new Set(projects.map((project) => project.id)),
              )
            }
            onReorder={(active, over) => {
              if (!onReorderProjects) return;
              const ids = projects.map((project) => project.id);
              const from = ids.indexOf(active);
              const to = ids.indexOf(over);
              if (from < 0 || to < 0 || from === to) return;
              const next = [...ids];
              next.splice(to, 0, ...next.splice(from, 1));
              onReorderProjects(next);
            }}
            loading={loading}
          />
        </div>
        <div className="px-2 pb-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2"
            data-testid="project-sidebar-add"
            onClick={onAddProject}
          >
            <Plus className="size-4" />
            {intl.formatMessage({ id: "project.add" })}
          </Button>
        </div>
      </div>
    </SidebarTooltipProvider>
  );
}
