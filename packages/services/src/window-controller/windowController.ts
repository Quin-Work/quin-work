import type { Event } from "@quin/rpc";
import { isProxyMethodNotFoundError } from "@quin/rpc";
import { ServiceChannels } from "@quin/shared";
import type { QuinTaskMeta } from "@quin/shared";
import type {
  ControllerResyncParams,
  ControllerResyncResult,
  ControllerSubscribeParams,
  ControllerSubscribeResult,
  ControllerUnsubscribeParams,
  WindowHostControllerTaskFrame,
  WindowHostControllerTaskRow,
  WindowHostControllerWorkspaceFrame,
  WindowHostTaskAddress,
} from "@quin/shared/quin-protocol-v4";
import { createServiceDescriptor } from "../descriptors.js";
import type { QuinArchivedTaskDeletionResult } from "#src/session/quinTaskService.js";
import type {
  QuinTaskListItem,
  QuinTaskListQuery,
  QuinTaskListResult,
} from "../session/quinTaskListTypes.js";

export type WindowHostControllerMutation =
  | { kind: "rename"; title: string }
  | { kind: "pin"; pinned: boolean }
  | { kind: "archive"; archived: boolean }
  | { kind: "delete" }
  | { kind: "delete-archived" }
  | { kind: "mark-read"; expectedUnreadAt?: number }
  | { kind: "mark-unread" }
  | { kind: "open" }
  | { kind: "resume" };

export type WindowHostControllerTaskListItem = QuinTaskListItem & {
  sourceServerId?: string;
  serverDisplayName?: string;
  remoteSessionId?: string;
  sourceAvailability: "online" | "offline";
  liveStatus: WindowHostControllerTaskRow["liveStatus"];
  activity?: WindowHostControllerTaskRow["activity"];
};

export interface WindowHostControllerTaskListResult extends Omit<QuinTaskListResult, "items"> {
  items: WindowHostControllerTaskListItem[];
}

export type WindowHostControllerFrame =
  | WindowHostControllerTaskFrame
  | WindowHostControllerWorkspaceFrame;

/** 仅实时发送；列表快照与重同步不能重放一次完成提醒。 */
export interface WindowHostTaskUnreadSignal {
  address: WindowHostTaskAddress;
  updatedAt: number;
  status: "completed" | "error";
}

/** 归档仅实时发送；永久删除可由持久凭据补发，渲染层幂等清理离线缓存与 side pane。 */
export interface WindowHostTasksRemovedSignal {
  workspacePath: string;
  workspaceIdentity?: string;
  remoteSessionId?: string;
  taskIds: string[];
  permanentlyDeleted?: boolean;
}

/**
 * 窗口级 Controller 服务只承载列表投影与跨 source 路由。
 * conversation/file/git/terminal 仍由 attachment 对应的 scoped facade 提供。
 */
export interface IWindowControllerService {
  deleteArchivedTask(params: { address: WindowHostTaskAddress }): Promise<boolean>;
  /** 归档任务永久删除预检：三段明细 + revision（只读）。 */
  previewArchivedTaskDeletion(
    params: { address: WindowHostTaskAddress },
  ): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionPreview>;
  /** 一批地址的预检，结果按顺序；按原 source 分组，每组一次批量 RPC，单项失败只记在该项。 */
  previewArchivedTaskDeletions(params: {
    addresses: WindowHostTaskAddress[];
  }): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionPreviewBatchResult>;
  /** 执行永久删除：按 operationId 幂等；只有 deleted 才刷新投影。 */
  permanentlyDeleteArchivedTask(params: {
    address: WindowHostTaskAddress;
    revision: string;
    operationId: string;
  }): Promise<import("@quin/shared/quin-protocol-v4").V4SessionDeletionResult>;
  deleteArchivedTasks(params: {
    address: WindowHostTaskAddress;
    taskIds: string[];
  }): Promise<QuinArchivedTaskDeletionResult>;
  listTaskList(params: QuinTaskListQuery): Promise<WindowHostControllerTaskListResult>;
  /** 直接读取所属 owner 的轻量 meta；未读 CAS 不得使用可能降级为旧快照的列表投影。 */
  getTaskMeta(params: { address: WindowHostTaskAddress }): Promise<QuinTaskMeta | null>;
  mutateTask(params: {
    address: WindowHostTaskAddress;
    mutation: WindowHostControllerMutation;
  }): Promise<QuinTaskMeta | null>;
  subscribeControllerV4(params: ControllerSubscribeParams): Promise<ControllerSubscribeResult>;
  resyncControllerV4(params: ControllerResyncParams): Promise<ControllerResyncResult>;
  unsubscribeControllerV4(params: ControllerUnsubscribeParams): Promise<void>;
  onDynamicControllerFrame(): Event<WindowHostControllerFrame>;
  onDynamicTaskUnreadSignal(): Event<WindowHostTaskUnreadSignal>;
  onDynamicTasksRemovedSignal(): Event<WindowHostTasksRemovedSignal>;
  /**
   * 桌面 renderer 上报侧栏实际显示的项目顺序（置顶区在前），只供手机项目树投影使用。
   * 只有桌面 attachment 生效，手机 attachment 调用为空操作；不写 Host 的 projects.position。
   */
  setProjectDisplayOrder(params: { order: ProjectDisplayOrderKey[] }): Promise<void>;
}

export const IWindowControllerService = createServiceDescriptor<IWindowControllerService>(
  ServiceChannels.WindowController,
);

/**
 * 批量预检的版本偏差判定：旧 Host / Source 的 RPC 代理不认识批量方法时抛固定消息。
 * 调用方据此改为逐项调用单项预检。
 */
export function isArchivedTaskDeletionBatchUnsupported(error: unknown): boolean {
  return isProxyMethodNotFoundError(error, "previewArchivedTaskDeletions");
}

/** 桌面侧栏项目的显示顺序键，与侧栏偏好的 (hostId, projectId) 相同。 */
export interface ProjectDisplayOrderKey {
  hostId: string;
  projectId: string;
}
