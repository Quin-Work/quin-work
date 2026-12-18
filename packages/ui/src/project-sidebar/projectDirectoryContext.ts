import { createContext, useContext } from "react";
import type {
  IProjectService,
  IRemoteProjectService,
  ProjectAvailability,
  ProjectTaskRef,
  ProjectTree,
  RemoteProjectDirectory,
  RemoteProjectHost,
  TaskRevealRequest,
  VirtualProject,
} from "@/project-sidebar/contract.js";
import type { useProjectSidebarPreferences } from "@/project-sidebar/useProjectSidebarPreferences.js";
import type { useTaskGroups } from "@/project-sidebar/useTaskGroups.js";

/**
 * 项目目录的 React 上下文（不含读取实现）。
 *
 * 单独成文件是为了打断 `ProjectDirectoryProvider` ↔ `ProjectSidebarMount` 的循环依赖：
 * Provider 需要 Mount 里的读取 hook 与开关 hook，Mount 又要在有祖先 owner 时改为消费 provider。
 */
export interface ProjectDirectoryState {
  tree: ProjectTree;
  factTree: ProjectTree;
  directory: RemoteProjectDirectory;
  availability: ReadonlyMap<string, ProjectAvailability>;
  onlineHostIds: ReadonlySet<string>;
  hostReadErrors: ReadonlyMap<string, string>;
  service?: IProjectService;
  remoteService?: IRemoteProjectService;
  refresh: () => Promise<void>;
  commitCreatedTask(
    target: ProjectTaskRef,
    commit: () => void,
    signal?: AbortSignal,
    organize?: () => Promise<void>,
  ): Promise<void>;
  error: string | null;
  loading: boolean;
  preferences: ReturnType<typeof useProjectSidebarPreferences>;
  projects: VirtualProject[];
  /**
   * 任务分组：与上游同形，暴露 useTaskGroups 的完整返回（structure/members/order/parents/move/
   * ungroup/available/refresh）。任务行的「移到分组」菜单与分组视图读的都是这一份 owner，
   * 不另开订阅。
   */
  groups: ReturnType<typeof useTaskGroups>;
  deviceNames: ReadonlyMap<string, string>;
  /** 一次性「定位到某条任务」的展示意图；消费方滚到目标行后调用 finishReveal 释放。 */
  revealRequest: TaskRevealRequest | null;
  revealTask(target: ProjectTaskRef, expectedGroupId?: string | null): (() => void) | undefined;
  finishReveal(request: TaskRevealRequest): void;
}

export type DirectoryActions = {
  commitCreatedTask: ProjectDirectoryState["commitCreatedTask"];
  refreshTaskGroups: () => Promise<void>;
  revealTask: ProjectDirectoryState["revealTask"];
};

export type ProjectSelection = Pick<
  ProjectDirectoryState,
  | "projects"
  | "availability"
  | "directory"
  | "deviceNames"
  | "error"
  | "service"
  | "remoteService"
  | "refresh"
> & { allProjects: ProjectTree["projects"] };

export const ProjectDirectoryContext = createContext<ProjectDirectoryState | null>(null);
export const ProjectDirectoryActionsContext = createContext<DirectoryActions | null>(null);
export const ProjectSelectionContext = createContext<ProjectSelection | null>(null);

export function useProjectDirectory() {
  const directory = useContext(ProjectDirectoryContext);
  if (!directory) throw new Error("project.directory-provider-required");
  return directory;
}

/** 嵌入式 pane 可无侧栏；完整 Shell 必须使用同一目录 owner。 */
export function useOptionalProjectDirectory() {
  return useContext(ProjectDirectoryContext);
}

/** 只发送目录命令，不订阅任务活动。嵌入 pane 允许没有目录 owner。 */
export function useOptionalProjectDirectoryActions() {
  return useContext(ProjectDirectoryActionsContext);
}

/** 工作区选择器只读取项目与设备信息，任务状态不属于它的展示输入。 */
export function useProjectSelectionDirectory() {
  const selection = useOptionalProjectSelectionDirectory();
  if (!selection) throw new Error("project.directory-provider-required");
  return selection;
}

export function useOptionalProjectSelectionDirectory() {
  return useContext(ProjectSelectionContext);
}

/** 未使用的类型保持导出，供消费方按上游形状书写 prop。 */
export type { RemoteProjectHost };
