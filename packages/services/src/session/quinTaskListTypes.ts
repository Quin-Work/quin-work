import type { WorkspacePurpose, QuinTaskMeta } from "@quin/shared";

export type QuinTaskListKind = "pinned" | "archived" | "timeline" | "active";
export type QuinTaskListSortBy = "created" | "updated";

export interface QuinTaskListWorkspaceScope {
  workspacePath: string;
  workspaceIdentity?: string;
  workspacePurpose?: WorkspacePurpose;
}

export interface QuinTaskListQuery {
  kind: QuinTaskListKind;
  workspaceScopes: QuinTaskListWorkspaceScope[];
  sortBy: QuinTaskListSortBy;
  search?: string;
  limit?: number;
}

export type QuinTaskListItem = QuinTaskMeta & {
  searchSnippet?: string;
  searchSnippets?: string[];
};

export interface QuinTaskListResult {
  items: QuinTaskListItem[];
  total: number;
  hasMore: boolean;
}

export type QuinTaskGroupColor = "gray" | "red" | "orange" | "yellow" | "green" | "blue" | "purple";

export interface QuinTaskGroup {
  id: string;
  title: string;
  color: QuinTaskGroupColor;
  createdAt: number;
  updatedAt: number;
}

export interface QuinGroupedTaskRef {
  workspacePath: string;
  workspaceIdentity?: string;
  taskId: string;
}

export type QuinGroupedTaskViewTopLevelNodeRef =
  | { type: "group"; groupId: string }
  | { type: "task"; task: QuinGroupedTaskRef };

export type QuinGroupedTaskViewNode =
  | {
      type: "group";
      group: QuinTaskGroup;
      tasks: QuinTaskListItem[];
      sortOrder?: number;
    }
  | {
      type: "task";
      task: QuinTaskListItem;
      sortOrder?: number;
    };

export interface QuinGroupedTaskView {
  nodes: QuinGroupedTaskViewNode[];
}

export interface QuinGroupedTaskViewQuery {
  workspaceScopes: QuinTaskListWorkspaceScope[];
  includeAllWorkspaces?: boolean;
}

// ── grouped 原始结构（不 join tasks 表）──
// grouped 视图的任务数据源迁到 sessions-index 后，服务端只提供分组结构
// （task_groups / task_group_members / task_group_view_node_orders），
// 由客户端与 sessions-index 会话做 join。

/** 组成员引用（不含任务 meta；task 内容由 sessions-index 提供）。 */
export interface QuinGroupedTaskViewStructureMember {
  groupId: string;
  /** 服务端口径 workspaceKey（resolveWorkspaceKey：identity ?? path），join 匹配键。 */
  workspaceKey: string;
  workspacePath: string;
  workspaceIdentity?: string;
  taskId: string;
  /** null = 尚未落 sort_order（新加入组）；客户端按 addedAt 降序补内存序。 */
  sortOrder: number | null;
  addedAt: number;
}

/** 顶层节点排序（task_group_view_node_orders，node_key 已解析为结构化引用）。 */
export type QuinGroupedTaskViewStructureTopOrder =
  | { type: "group"; groupId: string; sortOrder: number }
  | { type: "task"; workspaceKey: string; taskId: string; sortOrder: number };

export interface QuinGroupedTaskViewStructure {
  /** 已按 workspaceScopes 可见性过滤的 group（bootstrap workspace group 只在其 workspace 可见）。 */
  groups: QuinTaskGroup[];
  /** 全量组成员（含不可见 group 的成员——顶层排除规则需要全量判断）。 */
  members: QuinGroupedTaskViewStructureMember[];
  topLevelOrders: QuinGroupedTaskViewStructureTopOrder[];
}

export interface QuinGroupedTaskViewOrderInput {
  workspaceScopes: QuinTaskListWorkspaceScope[];
  topLevelNodes: QuinGroupedTaskViewTopLevelNodeRef[];
  groups: Array<{
    groupId: string;
    taskRefs: QuinGroupedTaskRef[];
  }>;
  /**
   * 草稿提升的创建回包：只落这里列出的 task 的首次位置，忽略整份视图快照。
   * 迟到回包不得回放用户整理前的旧视图；同一 task 只接受第一次生效的创建回包。
   * creationId 使用 renderer 的草稿 id（创建事件的唯一凭据）。
   */
  promotedPlacements?: Array<{
    task: QuinGroupedTaskRef;
    groupId: string | null;
    creationId: string;
  }>;
}

export interface QuinWorkspaceEventSubscriptionParams {
  workspacePath: string;
  workspaceIdentity?: string;
}
