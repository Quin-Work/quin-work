import type { WorkspacePurpose, LuanTaskMeta } from "@luan/shared";

export type LuanTaskListKind = "pinned" | "archived" | "timeline" | "active";
export type LuanTaskListSortBy = "created" | "updated";

export interface LuanTaskListWorkspaceScope {
  workspacePath: string;
  workspaceIdentity?: string;
  workspacePurpose?: WorkspacePurpose;
}

export interface LuanTaskListQuery {
  kind: LuanTaskListKind;
  workspaceScopes: LuanTaskListWorkspaceScope[];
  sortBy: LuanTaskListSortBy;
  search?: string;
  limit?: number;
}

export type LuanTaskListItem = LuanTaskMeta & {
  searchSnippet?: string;
  searchSnippets?: string[];
};

export interface LuanTaskListResult {
  items: LuanTaskListItem[];
  total: number;
  hasMore: boolean;
}

export type LuanTaskGroupColor = "gray" | "red" | "orange" | "yellow" | "green" | "blue" | "purple";

export interface LuanTaskGroup {
  id: string;
  title: string;
  color: LuanTaskGroupColor;
  createdAt: number;
  updatedAt: number;
}

export interface LuanGroupedTaskRef {
  workspacePath: string;
  workspaceIdentity?: string;
  taskId: string;
}

export type LuanGroupedTaskViewTopLevelNodeRef =
  | { type: "group"; groupId: string }
  | { type: "task"; task: LuanGroupedTaskRef };

export type LuanGroupedTaskViewNode =
  | {
      type: "group";
      group: LuanTaskGroup;
      tasks: LuanTaskListItem[];
      sortOrder?: number;
    }
  | {
      type: "task";
      task: LuanTaskListItem;
      sortOrder?: number;
    };

export interface LuanGroupedTaskView {
  nodes: LuanGroupedTaskViewNode[];
}

export interface LuanGroupedTaskViewQuery {
  workspaceScopes: LuanTaskListWorkspaceScope[];
  includeAllWorkspaces?: boolean;
}

// ── grouped 原始结构（不 join tasks 表）──
// grouped 视图的任务数据源迁到 sessions-index 后，服务端只提供分组结构
// （task_groups / task_group_members / task_group_view_node_orders），
// 由客户端与 sessions-index 会话做 join。

/** 组成员引用（不含任务 meta；task 内容由 sessions-index 提供）。 */
export interface LuanGroupedTaskViewStructureMember {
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
export type LuanGroupedTaskViewStructureTopOrder =
  | { type: "group"; groupId: string; sortOrder: number }
  | { type: "task"; workspaceKey: string; taskId: string; sortOrder: number };

export interface LuanGroupedTaskViewStructure {
  /** 已按 workspaceScopes 可见性过滤的 group（bootstrap workspace group 只在其 workspace 可见）。 */
  groups: LuanTaskGroup[];
  /** 全量组成员（含不可见 group 的成员——顶层排除规则需要全量判断）。 */
  members: LuanGroupedTaskViewStructureMember[];
  topLevelOrders: LuanGroupedTaskViewStructureTopOrder[];
}

export interface LuanGroupedTaskViewOrderInput {
  workspaceScopes: LuanTaskListWorkspaceScope[];
  topLevelNodes: LuanGroupedTaskViewTopLevelNodeRef[];
  groups: Array<{
    groupId: string;
    taskRefs: LuanGroupedTaskRef[];
  }>;
}

export interface LuanWorkspaceEventSubscriptionParams {
  workspacePath: string;
  workspaceIdentity?: string;
}
