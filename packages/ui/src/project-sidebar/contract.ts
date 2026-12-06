import type { Locale, RemoteTarget, RemoteTargetSnapshot, UserInfo } from "@quin/shared";
import type { LucideIcon } from "lucide-react";
import type {
  AppProps,
  CreateTaskRequest,
  RemoteWorkspaceRecoveryStatus,
} from "@/app-shell/types.js";
import type { CodeViewerSource } from "@/lib/codeViewer.js";
import type { Theme } from "@/useTheme.js";
import type {
  IManagedWorktreeService,
  ManagedWorktreeGroup,
  ProjectDataDeleteResult,
  ProjectDataMeasure,
  ProjectDirectories,
  ProjectRoot,
  ProjectTask,
  ProjectTaskRef,
  ProjectTree,
  SaveProjectInput,
  VirtualProject,
} from "@quin/services";
import type { ManagedWorktreeEntry, ManagedWorktreeTaskRef } from "@quin/shared";

export { LEGACY_SINGLE_ROOT_PROJECT_PREFIX } from "@quin/services";
export type {
  IManagedWorktreeService,
  ManagedWorktreeGroup,
  ProjectDirectories,
  ProjectRoot,
  ProjectTask,
  ProjectTaskRef,
  ProjectTree,
  SaveProjectInput,
  VirtualProject,
};
/** worktree 管理弹窗的数据形状：git 事实 + 使用它的任务，与 Host `listWorktrees` 逐字段一致。 */
export type { ManagedWorktreeEntry, ManagedWorktreeTaskRef as ManagedWorktreeTask };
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
  /** 与上一组操作之间画分隔线；首项忽略。 */
  separatorBefore?: boolean;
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
  /** 恢复软删除的项目（本机项目批量管理）。 */
  restoreProject(id: string, hostId?: string): Promise<VirtualProject>;
  /** 只读测量：项目数据量（会话/检查点/记忆），用于「同时删除数据」的确认对话框。 */
  measureProjectData(ids: string[], hostId?: string): Promise<{ projects: ProjectDataMeasure[] }>;
  /** 彻底删除项目数据；返回释放字节数与各类失败计数，调用方据此决定保留还是重试。 */
  deleteProjectData(id: string, hostId?: string): Promise<ProjectDataDeleteResult>;
}

export interface RemoteProjectHost {
  id: string;
  membershipId: string;
  kind: RemoteTargetSnapshot["kind"];
  /** 已登记的远端目标投影；未登记（例如只保存了 label 的旧档案）时为 null。 */
  target: RemoteTargetSnapshot | null;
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
  legacyWorkspace?: { workspacePath: string; workspaceIdentity?: string } | null;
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
  /**
   * 移除本机入口与缓存（不删除 host、不动远端数据）。项目批量管理用它移除远程项目入口。
   * 单机版恒为空目录，正常不会调用；接口保留以便组件与上游共用同一路径。
   */
  removeEntry(id: string): Promise<void>;
  /** 重新登记入口；撤销「移除远程入口」时按原 projectId / roots / membership 恢复。 */
  addEntry(input: {
    hostId: string;
    expectedMembershipId?: string;
    project: { projectId: string; name: string; roots: ProjectRoot[] };
  }): Promise<RemoteProjectEntry>;
  /** 显式保存连接入口（聊天切远程目录时按连接档案登记）；单机不需要。 */
  saveHost(input: { id: string; target: import("@quin/shared").RemoteTargetSnapshot }): Promise<RemoteProjectHost>;
  /** 只重连仍保留的成员，复用既有连接器；不恢复项目入口。 */
  connectHost(id: string): Promise<RemoteProjectHost>;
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
  /** 归档任务永久删除预检：三段明细 + revision（只读）。 */
  previewArchivedTaskDeletion(input: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
  }): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionPreview>;
  /** 执行永久删除：按 operationId 幂等；失败保留凭据供重试。 */
  permanentlyDeleteArchivedTask(input: {
    workspacePath: string;
    workspaceIdentity?: string;
    taskId: string;
    revision: string;
    operationId: string;
  }): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionResult>;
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
export type ProjectSidebarView = "projects" | "grouped" | "timeline" | "unread";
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

/** 任务导航的可判定结果：投递事件不等于真的打开，调用方据此决定是否重试/提示。 */
export type ProjectTaskNavigationResult =
  | { status: "opened" }
  | { status: "unavailable"; reason: string };
export type ProjectTaskNavigation = (
  targetWorkspacePath: string,
  taskId: string,
  targetWorkspaceIdentity?: string,
  targetRemoteSessionId?: string,
  expectedUnreadAt?: number,
  options?: { signal?: AbortSignal },
) => Promise<ProjectTaskNavigationResult>;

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
  ) => void | Promise<void>;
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
  /**
   * 远端项目导航三件套：侧栏直接连/绑/取消一台设备上的项目目录。
   * 与 `onConnectRemote` 一样按需注入——未注入时侧栏只做本地导航，远端项目行不提供连接入口。
   */
  onSelectRemoteProject?: (
    sessionId: string,
    path: string,
    localWorkspacePath?: string,
    preparedWorkspaceIdentity?: string,
    isCurrent?: () => boolean | Promise<boolean>,
  ) => Promise<void>;
  onCancelRemoteProject?: (sessionId: string) => Promise<void>;
  onReconnectRemoteWorkspace?: (workspaceKey: string) => Promise<void>;
  /** Root 侧在途重连集合：导航要先等它结束，避免与重连争写 tab。 */
  reconnectingRemoteWorkspaceKeys?: readonly string[];
  remoteWorkspaceRecoveryByWorkspaceKey?: Record<string, RemoteWorkspaceRecoveryStatus>;
  remoteWorkspaceErrorByWorkspaceKey?: Record<string, string>;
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
  /** 「插件市场」之后的扩展导航条目；未提供时不渲染这一行。 */
  navPrimarySlot?: import("@/extension-slots/contract.js").NavPrimarySlotHost;
  onWebRemoteTaskOpen?: (options: { crossWorkspace: boolean }) => void;
  onWebRemoteTaskSwitchingChange?: (switching: boolean) => void;
  onFileTreeOpenChange?: (open: boolean) => void;
}

/**
 * 项目侧栏的 Host 能力包（`ProjectSidebarProps` 的子集）。
 *
 * 远端任务导航（`useProjectTaskNavigation`）、文件树目标解析（`useProjectFileTree`）与
 * 连接诊断（`useProjectConnectionDiagnostics`）只读这些字段：能力包是唯一入口，
 * 未注入的字段一律退化成「本地行为」，不伪造远端上下文（不自造 session，也不改写 tab）。
 * 拆出子集而不是直接传整个 `ProjectSidebarProps`：侧栏不需要命令中心、主题等外壳属性，
 * 否则这些无关变化会穿透到项目行的 memo。
 */
export type ProjectSidebarHostProps = Pick<
  ProjectSidebarProps,
  | "workspacePath"
  | "workspaceIdentity"
  | "workspaceRemoteSessionId"
  | "onSelectTask"
  | "onOpenFileManager"
  | "fileTreeOpenRequest"
  | "webRemoteControlWorkspaceSwitcher"
  | "onConnectRemote"
  | "onSelectRemoteProject"
  | "onCancelRemoteProject"
  | "onReconnectRemoteWorkspace"
  | "reconnectingRemoteWorkspaceKeys"
  | "remoteWorkspaceRecoveryByWorkspaceKey"
  | "remoteWorkspaceErrorByWorkspaceKey"
  | "onWebRemoteTaskOpen"
  | "onWebRemoteTaskSwitchingChange"
>;
