// worktree 被删后任务只剩历史（docs/git/worktree.md §3.12）：
// 只读判定只由"确实属于 worktree 且判定为不可用"触发，普通任务与查询失败都不算。
import type { TaskWorktreePlacement } from "./useTaskWorktreePlacement.js";

export function resolveTaskWorktreeReadOnly(
  placement: Pick<TaskWorktreePlacement, "worktreeRoot" | "worktreeAvailable">,
): boolean {
  return Boolean(placement.worktreeRoot) && !placement.worktreeAvailable;
}
