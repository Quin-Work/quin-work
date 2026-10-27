import type { Locale, RemoteTarget, UserInfo } from "@quin/shared";
import type { LucideIcon } from "lucide-react";
import type { AppProps, CreateTaskRequest } from "@/app-shell/types.js";
import type { CodeViewerSource } from "@/lib/codeViewer.js";
import type { Theme } from "@/useTheme.js";
import type {
  ProjectDirectories,
  ProjectRoot,
  ProjectTask,
  ProjectTaskRef,
  ProjectTree,
  SaveProjectInput,
  VirtualProject,
} from "@quin/services";

export { LEGACY_SINGLE_ROOT_PROJECT_PREFIX } from "@quin/services";
export type {
  ProjectDirectories,
  ProjectRoot,
  ProjectTask,
  ProjectTaskRef,
  ProjectTree,
  SaveProjectInput,
  VirtualProject,
};
export type { WebRemoteControlStatus } from "@quin/shared";
export type { WebRemoteControlMobileTaskView } from "./local-types.js";

/**
 * Quin 是单机版：这里只保留远端架构的**只读投影形状**，供组件按同一口径渲染。
 * 不引入 connection/握手/认证任何一侧；本地目录永远 hosts 为空、entries 为空。
 */
export interface ProjectDevice {
  id: string;
  label: string;
  status: string;
  sourceServerId?: string;
}

export interface ProjectRowAction {
  id: string;
  label: string;
  icon?: LucideIcon;
  run(): void;
  disabled?: boolean;
  destructive?: boolean;
}

export {
  parseRemoteWorkspaceIdentity,
  buildRemoteWorkspaceIdentity,
  buildServerRemoteWorkspaceIdentity,
  remoteHostIdFromWorkspaceIdentity,
} from "@quin/shared";

/** 与上游同义：`<hostId>:<path>`；本机路径直接走 workspacePath，不需要再包一层身份。 */
export function buildRemoteHostWorkspaceIdentity(hostId: string, workspacePath: string): string {
  const identity = `${hostId}:${workspacePath.replace(/\\/g, "/")}`;
  if (remoteHostIdFromWorkspaceIdentity(identity) !== hostId)
    throw new Error("Invalid remote host identity");
  return identity;
}
import { remoteHostIdFromWorkspaceIdentity } from "@quin/shared";

export type { WindowHostTaskAddress, WindowHostControllerTaskActivity } from "./local-types.js";
export { WINDOW_HOST_TASK_CHANNEL } from "./local-types.js";
export type {
  WindowHostControllerFrame,
  WindowHostControllerMutation,
  WindowHostTaskUnreadSignal,
} from "./local-types.js";

// —— 任务分组：本地只保留一份结构投影，不携带 hostId（单机版没有第二个 Host）。 ——
export type TaskGroupColor = "gray" | "red" | "orange" | "yellow" | "green" | "blue" | "purple";
export interface TaskGroup {
  id: string;
  title: string;
  color: TaskGroupColor;
  createdAt: number;
  updatedAt: number;
}
export interface GroupTaskRef {
  hostId: string;
  workspacePath: string;
  workspaceIdentity?: string;
  taskId: string;
}
export type GroupNode = { type: "group"; groupId: string } | { type: "task"; task: GroupTaskRef };
export interface TaskGroupStructure {
  groups: TaskGroup[];
  members: Array<{ groupId: string; workspaceKey: string; taskId: string; sortOrder: number }>;
  order: Array<{ type: "group" | "task"; key: string; sortOrder: number }>;
}
export interface MoveGroupNode {
  node: GroupNode;
  /** 来源不匹配表示另一客户端已整理，不能用旧 UI 覆盖。 */
  sourceGroupId: string | null;
  groupId: string | null;
  anchor?: { node: GroupNode; side: "before" | "after" };
}

// —— 服务端口面：Quin 还没有 project RPC 服务，这里先固化 UI 依赖的契约形状，
//    实现落地时（本地 Host 侧）按同一签名提供，UI 不需要再改。 ——
export interface IProjectService {
  readDirectory(params?: {
    hostId?: string;
    path?: string;
    includeHidden?: boolean;
  }): Promise<{ path: string; entries: Array<{ name: string; path: string; type: string }> }>;
  readProjects(params?: { includeDeleted?: boolean; hostId?: string }): Promise<VirtualProject[]>;
  readTree(params?: {
    includeDeleted?: boolean;
    includeDeletedTasks?: boolean;
    hostId?: string;
  }): Promise<ProjectTree>;
  saveProject(input: SaveProjectInput): Promise<VirtualProject>;
  deleteProject(id: string, hostId?: string): Promise<void>;
  moveTask(input: {
    task: ProjectTaskRef;
    projectId: string;
    hostId?: string;
    addMissingRoot?: boolean;
  }): Promise<void>;
  reorderProjects(ids: string[], hostId?: string): Promise<void>;
  prepareSession(params?: {
    projectId?: string;
    hostId?: string;
    draftId?: string;
    reuseDraft?: boolean;
  }): Promise<ProjectDirectories>;
  resolveSessionDirectories(task: ProjectTaskRef, hostId?: string): Promise<ProjectDirectories>;
}

export interface RemoteProjectHost {
  id: string;
  membershipId: string;
  kind: string;
  target: unknown;
  position: number;
  connectionStatus?: "online" | "connecting" | "offline";
  lastConnectionStatus?: string;
  lastConnectionError?: string;
  label?: string;
}
export interface RemoteProjectEntry {
  id: string;
  hostId: string;
  projectId: string | null;
  name: string;
  roots: ProjectRoot[];
  /** 旧单 root 入口的只读投影；单机版恒为空。 */
  legacyWorkspace?: { workspacePath: string } | null;
  lastSyncedAt: number | null;
  initialPosition?: number;
}
export interface RemoteProjectDirectory {
  hosts: RemoteProjectHost[];
  entries: RemoteProjectEntry[];
}
/** 单机版恒为空目录；保留端口让组件与上游共用同一读取路径。 */
export interface IRemoteProjectService {
  readDirectory(): Promise<RemoteProjectDirectory>;
}

/** 任务写入端口：本地实现直连 tasks-index，不需要 window controller 帧。 */
export interface IQuinTaskService {
  setTaskUnread(input: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    unread: boolean;
    unreadAt?: number | null;
  }): Promise<void>;
  setTaskPinned(input: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    pinned: boolean;
  }): Promise<void>;
  setTaskArchived(input: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    archived: boolean;
  }): Promise<void>;
  renameTask(input: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    title: string;
  }): Promise<void>;
  deleteTask(input: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
  }): Promise<void>;
  getTaskMeta(input: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
  }): Promise<unknown>;
}

/** 窗口控制端口：单机版只用到活动任务与草稿位，读写都落本地 store。 */
export interface IWindowControllerService {
  read(subscription: unknown): unknown;
  admit(input: unknown): Promise<void>;
  mutate(input: unknown): Promise<void>;
  getTaskMeta(input: unknown): Promise<unknown>;
}

import type { WindowHostControllerFrame } from "./local-types.js";
export type WindowHostControllerSubscription = (frame: WindowHostControllerFrame) => void;

export interface ProjectAvailability {
  entryId?: string;
  /** 仅首次升级入口用于替换旧排序键，不改变项目身份。 */
  upgradeEntryId?: string;
  online: boolean;
  unresolved?: boolean;
}
export type { Locale, Theme };
export type ProjectSidebarView = "projects" | "grouped" | "timeline";
export interface SidebarFileTreeTarget {
  workspacePath: string;
  workspaceName: string;
  workspaceIdentity?: string;
  workspaceRemoteSessionId?: string;
  revealPath?: string;
  temporaryExternalDirectory?: boolean;
}
export interface SidebarFileTreeOpenRequest {
  id: number;
  target: SidebarFileTreeTarget;
}
/** 项目、时间线共用同一 Host 行集合；回调只负责现有导航，不维护组织状态。 */
export interface ProjectSidebarProps {
  workspacePath: string;
  workspaceIdentity?: string;
  workspaceRemoteSessionId?: string;
  activePreviewPath?: string | null;
  onOpenFileManager?: (target: SidebarFileTreeTarget) => void;
  onSelectTask: (
    targetWorkspacePath: string,
    taskId: string,
    targetWorkspaceIdentity?: string,
    targetRemoteSessionId?: string,
    expectedUnreadAt?: number,
  ) => void;
  onStartDraftInWorkspace: (targetWorkspacePath: string, targetWorkspaceIdentity?: string) => void;
  onOpenCodeViewer?: (source: CodeViewerSource) => void;
  onOpenBrowserUrl?: (url: string) => void;
  fileTreeOpenRequest?: SidebarFileTreeOpenRequest | null;
  onCreateTask: (request?: CreateTaskRequest) => void;
  onCreateConversationTask: () => void;
  onOpenFolderFromWorkspaceMenu: () => void;
  onOpenRemoteWorkspace?: AppProps["onOpenRemoteWorkspace"];
  webRemoteControlWorkspaceSwitcher?: import("@/root/types.js").WebRemoteControlWorkspaceSwitcherApi;
  theme: Theme;
  /** 单机版没有远端连接入口；保留可选签名只为让上游组件不必逐个改调用点。 */
  onConnectRemote?: (options: RemoteTarget, requestId?: string) => Promise<string>;
  onLogout?: () => void;
  onLogin?: () => void;
  user?: UserInfo | null;
  isDesktop?: boolean;
  isWebRemoteControl?: boolean;
  isMacDesktop?: boolean;
  isWindowsDesktop?: boolean;
  isSidebarVisible?: boolean;
  onToggleSidebar?: () => void;
  toggleSidebarShortcutLabel?: string;
  canGoBack?: boolean;
  canGoForward?: boolean;
  onGoBack?: () => void;
  onGoForward?: () => void;
  goBackShortcutLabel?: string;
  goForwardShortcutLabel?: string;
  onOpenCommandCenter: () => void;
  onOpenRepoWiki?: () => void;
  repoWikiActive?: boolean;
  onOpenAutomations?: () => void;
  onOpenPluginStore?: () => void;
  automationsActive?: boolean;
  pluginStoreActive?: boolean;
  onFileTreeOpenChange?: (open: boolean) => void;
}
