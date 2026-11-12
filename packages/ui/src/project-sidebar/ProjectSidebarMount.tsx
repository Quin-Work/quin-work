import { useCallback, useEffect, useState } from "react";
import type {
  IProjectService,
  IRemoteProjectService,
  ProjectSidebarProps,
  ProjectTree,
  RemoteProjectDirectory,
} from "@/project-sidebar/contract.js";
import { QuinProjectSidebar } from "@/project-sidebar/QuinProjectSidebar.js";
import { isProjectSidebarEnabled } from "@/project-sidebar/flag.js";
import { useSyncExternalStore } from "react";
import { useOptionalServices } from "@/hooks/useServices.js";
import { getSettingsStore, refreshSettingsStore } from "@/hooks/useSettingService.js";
import { logger } from "@/logger.js";

const EMPTY_TREE: ProjectTree = { projects: [], tasks: [] };
const EMPTY_DIRECTORY: RemoteProjectDirectory = { hosts: [], entries: [] };

/** 组织态服务是 Host 侧能力：还没有注册时返回 undefined，由上层决定是否显示空态。 */
interface OptionalProjectServices {
  projectService?: IProjectService;
  remoteProjectService?: IRemoteProjectService;
}

function useOptionalProjectServices(): OptionalProjectServices {
  const services = useOptionalServices() as unknown as OptionalProjectServices | null;
  return {
    projectService: services?.projectService,
    remoteProjectService: services?.remoteProjectService,
  };
}

/**
 * 侧栏开关不需要 ServiceProvider 也能读：没有注入服务时拿到的是「不可用快照」，
 * 于是挂载点在裸渲染（例如布局单测）里也只会安静返回 null。
 */
function useOptionalProjectSidebarSettings(): { projectSidebarEnabled?: boolean } | null {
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

  return { tree, directory: EMPTY_DIRECTORY, loading, error, available, refresh };
}

/**
 * 侧栏挂载点：开关关闭时返回 null（调用方布局零变化）。
 * 开启时把项目侧栏放在现有侧栏面板内，`WorkspaceSidebar` 继续保留 board/library/pet 入口。
 */
export function ProjectSidebarMount({
  onSelectTask,
  onCreateTask,
  onOpenCommandCenter,
}: {
  onSelectTask: ProjectSidebarProps["onSelectTask"];
  /** 项目行新建任务会带 projectId 交付草稿归属；缺省 request 表示未指定归属。 */
  onCreateTask: ProjectSidebarProps["onCreateTask"];
  onOpenCommandCenter: () => void;
}) {
  const settings = useOptionalProjectSidebarSettings();
  const enabled = isProjectSidebarEnabled(settings);
  const { projectService, remoteProjectService } = useOptionalProjectServices();
  const { tree, directory, loading, error, available, refresh } = useProjectSidebarTree(
    projectService,
    enabled,
  );

  if (!enabled) return null;

  return (
    <div className="flex max-h-[45%] shrink-0 flex-col border-b border-border" data-testid="project-sidebar-mount">
      <QuinProjectSidebar
        tree={tree}
        directory={directory}
        loading={loading}
        error={error}
        available={available}
        service={projectService}
        remoteService={remoteProjectService}
        onSelectTask={onSelectTask}
        onCreateTask={onCreateTask}
        onAddProject={onCreateTask}
        onRefresh={refresh}
        onOpenCommandCenter={onOpenCommandCenter}
      />
    </div>
  );
}
