/**
 * project-sidebar 公开入口（自上游同名模块移植，裁剪远端架构）。
 *
 * 默认关闭：只有 `projectSidebarEnabled`（或 VITE_QUIN_PROJECT_SIDEBAR=1）为真时，
 * 现有侧栏面板里才会多挂一份项目侧栏；`WorkspaceSidebar` 始终保留。
 */
export { QuinProjectSidebar } from "@/project-sidebar/QuinProjectSidebar.js";
export { ProjectSidebarMount, useProjectSidebarTree } from "@/project-sidebar/ProjectSidebarMount.js";
export { useProjectTree, useProjectTreeFromServices } from "@/project-sidebar/useProjectTree.js";
export { useProjectPinIntent } from "@/project-sidebar/useProjectPinIntent.js";
export { useProjectRemoteSync } from "@/project-sidebar/useProjectRemoteSync.js";
export { useProjectConnectionDiagnostics } from "@/project-sidebar/useProjectConnectionDiagnostics.js";
export { useProjectTaskNavigation } from "@/project-sidebar/useProjectTaskNavigation.js";
export { useProjectFileTree } from "@/project-sidebar/useProjectFileTree.js";
export { useRemoteWorkspaceConnectionGate } from "@/project-sidebar/useRemoteWorkspaceConnectionGate.js";
export { attachRemoteProjectWorkspace } from "@/project-sidebar/remote-navigation.js";
export { resolveProjectFileTarget } from "@/project-sidebar/project-file-navigation.js";
export { OfflineRemoteProjectRows } from "@/project-sidebar/OfflineRemoteProjectRows.js";
export { ProjectSidebarNavigation } from "@/project-sidebar/ProjectSidebarNavigation.js";
export { RemoteConnectionProgressSection } from "@/project-sidebar/RemoteConnectionProgressSection.js";
export { RemoteProjectMenu } from "@/project-sidebar/RemoteProjectMenu.js";
export { RemoteProjectPicker } from "@/project-sidebar/RemoteProjectPicker.js";
export { remoteHostLabel } from "@/project-sidebar/remoteHostLabel.js";
export {
  isProjectSidebarEnabled,
  readProjectSidebarEnvFlag,
  PROJECT_SIDEBAR_ENV_FLAG,
} from "@/project-sidebar/flag.js";
export { SidebarTooltipProvider, SidebarNativeTooltip } from "@/project-sidebar/SidebarTooltip.js";
export { ProjectTaskRows } from "@/project-sidebar/ProjectTaskRows.js";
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
  ProjectAvailability,
  ProjectRowAction,
  ProjectSidebarHostProps,
  ProjectSidebarProps,
  ProjectSidebarView,
  ProjectTask,
  ProjectTaskNavigation,
  ProjectTaskNavigationResult,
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
