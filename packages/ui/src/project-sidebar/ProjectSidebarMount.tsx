import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  IProjectService,
  IRemoteProjectService,
  ProjectSidebarHostProps,
  ProjectSidebarProps,
  ProjectTree,
  RemoteProjectDirectory,
} from "@/project-sidebar/contract.js";
import { QuinProjectSidebar } from "@/project-sidebar/QuinProjectSidebar.js";
import { useOptionalProjectDirectory } from "@/project-sidebar/projectDirectoryContext.js";
import { isProjectSidebarEnabled } from "@/project-sidebar/flag.js";
import { useAppControlNavigation } from "@/project-sidebar/useAppControlNavigation.js";
import { useSyncExternalStore } from "react";
import { useOptionalServices } from "@/hooks/useServices.js";
import {
  getSettingsStore,
  refreshSettingsStore,
} from "@/hooks/useSettingService.js";
import { logger } from "@/logger.js";

const EMPTY_TREE: ProjectTree = { projects: [], tasks: [] };
const EMPTY_DIRECTORY: RemoteProjectDirectory = { hosts: [], entries: [] };

/** 组织态服务是 Host 侧能力：还没有注册时返回 undefined，由上层决定是否显示空态。 */
interface OptionalProjectServices {
  projectService?: IProjectService;
  remoteProjectService?: IRemoteProjectService;
}

function useOptionalProjectServices(): OptionalProjectServices {
  const services =
    useOptionalServices() as unknown as OptionalProjectServices | null;
  return {
    projectService: services?.projectService,
    remoteProjectService: services?.remoteProjectService,
  };
}

/**
 * 侧栏开关不需要 ServiceProvider 也能读：没有注入服务时拿到的是「不可用快照」，
 * 于是挂载点在裸渲染（例如布局单测）里也只会安静返回 null。
 */
export function useOptionalProjectSidebarSettings(): {
  projectSidebarEnabled?: boolean;
} | null {
  const services = useOptionalServices();
  const settingService = services?.settingService;
  const store = getSettingsStore(settingService);
  const snapshot = useSyncExternalStore(
    useCallback(
      (listener: () => void) => {
        store.listeners.add(listener);
        return () => {
          store.listeners.delete(listener);
        };
      },
      [store],
    ),
    () => store.snapshot,
    () => store.snapshot,
  );
  useEffect(() => {
    if (settingService) void refreshSettingsStore(settingService);
  }, [settingService]);
  return snapshot.settings;
}

/**
 * 读取项目组织态。
 *
 * 上游这一层由 window controller 订阅驱动；Quin 目前只有 Host 侧的 project-storage 仓储，
 * 还没有对应的 RPC 端口，因此这里按「端口已注册则读取，未注册则明确不可用」处理，
 * 不伪造空项目列表。
 */
export function useProjectSidebarTree(
  service?: IProjectService,
  enabled = true,
): {
  tree: ProjectTree;
  directory: RemoteProjectDirectory;
  loading: boolean;
  error: string | null;
  available: boolean;
  refresh: () => Promise<void>;
} {
  const [tree, setTree] = useState<ProjectTree>(EMPTY_TREE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const available = Boolean(service);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    if (!service) {
      setTree(EMPTY_TREE);
      return;
    }
    setLoading(true);
    try {
      const next = await service.readTree();
      setTree(next);
      setError(null);
    } catch (cause) {
      logger.warn("[project-sidebar] 读取项目组织态失败", cause);
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, [enabled, service]);

  useEffect(() => {
    // 关闭时不发起任何读取：现有侧栏的请求与状态零变化。
    if (!enabled) return;
    void refresh();
  }, [enabled, refresh]);

  return {
    tree,
    directory: EMPTY_DIRECTORY,
    loading,
    error,
    available,
    refresh,
  };
}

/**
 * 侧栏挂载点：开关关闭时返回 null（调用方布局零变化）。
 * 开启时把项目侧栏放在现有侧栏面板内，`WorkspaceSidebar` 继续保留 board/library/pet 入口。
 */
export function ProjectSidebarMount({
  onSelectTask,
  onCreateTask,
  onOpenCommandCenter,
  onOpenCodeViewer,
  host,
  isWebRemoteControl = false,
}: {
  onSelectTask: ProjectSidebarProps["onSelectTask"];
  /** 项目行新建任务会带 projectId 交付草稿归属；缺省 request 表示未指定归属。 */
  onCreateTask: ProjectSidebarProps["onCreateTask"];
  onOpenCommandCenter: () => void;
  /** 项目菜单的 Git 入口经它打开当前项目的仓库 Review（D1=A：不改顶栏）。 */
  onOpenCodeViewer?: ProjectSidebarProps["onOpenCodeViewer"];
  /**
   * 远端能力包（除 `onSelectTask` 外的全部字段）：侧栏的远端任务导航、文件树目标解析、
   * 连接诊断与行内详情都从这里取事实。`onSelectTask` 由挂载点统一注入，
   * 避免挂载点与能力包各带一份导航入口。未注入时侧栏保持纯本地行为。
   */
  host?: Omit<ProjectSidebarHostProps, "onSelectTask">;
  /** 手机远控壳同样渲染项目侧栏；那里不登记桌面 app 控制导航的 renderer owner。 */
  isWebRemoteControl?: boolean;
}) {
  const settings = useOptionalProjectSidebarSettings();
  const enabled = isProjectSidebarEnabled(settings);
  const { projectService, remoteProjectService } = useOptionalProjectServices();
  // Root 有窗口级目录 owner 时直接消费它：composer 菜单、项目管理页与侧栏必须看到同一份树，
  // 两个 owner 各自 readTree 会得到互不同步的两份状态。没有 owner（裸渲染/单测）时退回本地读取。
  const shared = useOptionalProjectDirectory();
  const local = useProjectSidebarTree(
    projectService,
    enabled && shared === null,
  );
  const tree = shared?.tree ?? local.tree;
  const directory = shared?.directory ?? local.directory;
  const loading = shared?.loading ?? local.loading;
  const error = shared?.error ?? local.error;
  const available = shared ? shared.service !== undefined : local.available;
  const refresh = shared?.refresh ?? local.refresh;
  // 目录 owner 的按 Host 读取错误只参与连接诊断；没有 owner（裸渲染/单测）时保持空。
  const readErrors = shared?.hostReadErrors;
  const hostProps = useMemo<ProjectSidebarHostProps | undefined>(
    () => (host ? { ...host, onSelectTask } : undefined),
    [host, onSelectTask],
  );
  // app-control 导航的 renderer owner：扩展 sessions.open 与启动器「提交任务后打开」都经
  // 主进程 requestAppNavigation 发到这里。此前只有旧版回退侧栏的 SortableWorkspaceSidebarItem
  // 挂了 useAppControlNavigation；默认项目侧栏没有登记 → renderer 从不 register，主窗只能拿到
  // renderer-unavailable，启动器新建的任务就不会被自动选中展示。
  const onAppControlNavigation = useCallback(
    (targetWorkspacePath: string, taskId: string, targetWorkspaceIdentity?: string) => {
      void onSelectTask(targetWorkspacePath, taskId, targetWorkspaceIdentity);
    },
    [onSelectTask],
  );
  useAppControlNavigation(
    { enabled: enabled && !isWebRemoteControl },
    tree.tasks,
    onAppControlNavigation,
  );

  if (!enabled) return null;

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      data-testid="project-sidebar-mount"
    >
      <QuinProjectSidebar
        tree={tree}
        directory={directory}
        loading={loading}
        error={error}
        available={available}
        service={projectService}
        remoteService={remoteProjectService}
        host={hostProps}
        readErrors={readErrors}
        onSelectTask={onSelectTask}
        onCreateTask={onCreateTask}
        onAddProject={onCreateTask}
        onRefresh={refresh}
        onOpenCommandCenter={onOpenCommandCenter}
        onOpenCodeViewer={onOpenCodeViewer}
      />
    </div>
  );
}
