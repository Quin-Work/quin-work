/**
 * Quin 单机版的项目侧栏协议形状。
 *
 * 上游这些类型来自 R3 远端架构（window controller 帧、source server 会话），
 * Quin 不整合那一层；这里只保留**组件读取事实所需的最小结构**，
 * 让移植过来的组件与上游共用同一份投影口径，而不引入连接/握手/认证。
 */

export const WINDOW_HOST_TASK_CHANNEL = "quin:window-host-task";

/** 任务地址：本地路径 + 可选身份；remoteSessionId/sourceServerId 单机版恒为空。 */
export interface WindowHostTaskAddress {
  workspacePath: string;
  workspaceIdentity?: string;
  taskId: string;
  remoteSessionId?: string;
  sourceServerId?: string;
}

/** 运行态 sidecar：只描述行上叠加的活动提示，不承载任务事实。 */
export interface WindowHostControllerTaskActivity {
  liveStatus: "idle" | "running" | "waiting" | "completed" | "error";
  startedAt?: number;
  updatedAt?: number;
  pendingInteraction?: string;
}

export interface WindowHostControllerTaskRow {
  address: WindowHostTaskAddress;
  activity?: WindowHostControllerTaskActivity;
  liveStatus: WindowHostControllerTaskActivity["liveStatus"];
  sourceAvailability: "online" | "offline";
  membership: { pinned: boolean; archived: boolean; active: boolean };
}

export interface WindowHostControllerFrame {
  subscriptionId: string;
  logEpoch: string;
  seq: number;
  topic?: string;
  rows?: WindowHostControllerTaskRow[];
  reset?: boolean;
}

export type WindowHostControllerMutation =
  | { kind: "rename"; title: string }
  | { kind: "pin"; pinned: boolean }
  | { kind: "archive"; archived: boolean }
  | { kind: "delete" }
  | { kind: "delete-archived" }
  | { kind: "delete-archived-batch"; taskIds: string[] }
  | { kind: "mark-read"; expectedUnreadAt?: number }
  | { kind: "mark-unread" }
  | { kind: "open" }
  | { kind: "resume" };

export interface WindowHostTaskUnreadSignal {
  address: WindowHostTaskAddress;
  unread: boolean;
  unreadAt: number | null;
  /** 触发方窗口；本窗口自己写入的未读不回灌。 */
  originWindowId?: string;
}

/** 移动端任务视图：单机版没有 web 远端控制，保留占位类型供组件签名复用。 */
export interface WebRemoteControlMobileTaskView {
  taskId: string;
  workspacePath: string;
  title?: string;
}
