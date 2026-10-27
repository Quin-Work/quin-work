/**
 * project-sidebar 公开入口（自上游同名模块移植，裁剪远端架构）。
 *
 * 默认关闭：只有 `projectSidebarEnabled`（或 VITE_QUIN_PROJECT_SIDEBAR=1）为真时，
 * 现有侧栏面板里才会多挂一份项目侧栏；`WorkspaceSidebar` 始终保留。
 */
export { QuinProjectSidebar } from "@/project-sidebar/QuinProjectSidebar.js";
export { ProjectSidebarMount, useProjectSidebarTree } from "@/project-sidebar/ProjectSidebarMount.js";
export {
  isProjectSidebarEnabled,
  readProjectSidebarEnvFlag,
  PROJECT_SIDEBAR_ENV_FLAG,
} from "@/project-sidebar/flag.js";
export { SidebarTooltipProvider, SidebarNativeTooltip } from "@/project-sidebar/SidebarTooltip.js";
export { LocalProjectTaskRows } from "@/project-sidebar/LocalProjectTaskRows.js";
export { ProjectSections } from "@/project-sidebar/ProjectSections.js";
export { SortableProjects } from "@/project-sidebar/SortableProjects.js";
export { ProjectSidebarListHeader } from "@/project-sidebar/ProjectSidebarListHeader.js";
export {
  selectProjectRows,
  selectSortedProjects,
  projectKey,
  projectHasUnread,
  resolveEntryProject,
  mergeProjectTrees,
} from "@/project-sidebar/view.js";
export { readProjectSidebarView } from "@/project-sidebar/view-preference.js";
export type {
  IProjectService,
  IRemoteProjectService,
  ProjectSidebarProps,
  ProjectSidebarView,
  ProjectTask,
  ProjectTaskRef,
  ProjectTree,
  VirtualProject,
  RemoteProjectDirectory,
  RemoteProjectEntry,
  RemoteProjectHost,
  TaskGroup,
  TaskGroupColor,
  TaskGroupStructure,
  GroupNode,
  GroupTaskRef,
  MoveGroupNode,
  SaveProjectInput,
  SidebarFileTreeTarget,
  SidebarFileTreeOpenRequest,
} from "@/project-sidebar/contract.js";
