import { memo } from "react";
import { Check, CircleDot, Pin } from "lucide-react";
import type { ProjectSidebarProps, ProjectTask } from "@/project-sidebar/contract.js";
import { cn } from "@/components/lib/utils.js";

/**
 * 项目行下的本地任务列表。
 *
 * 上游这一层由 window controller 快照驱动（`ProjectTaskRows`）；
 * Quin 还没有该数据面，这里直接消费 `ProjectTree.tasks` 的本地事实：
 * 标题、置顶、未读、活动态都来自同一条 `ProjectTask`，不发额外请求。
 */
export const LocalProjectTaskRows = memo(function LocalProjectTaskRows({
  tasks,
  onSelect,
  activeTaskId,
}: {
  tasks: ProjectTask[];
  onSelect: ProjectSidebarProps["onSelectTask"];
  activeTaskId?: string | null;
}) {
  if (!tasks.length) return null;
  return (
    <ul className="flex flex-col" data-testid="project-task-rows">
      {tasks.map((task) => {
        const unread = typeof task.unreadAt === "number" && task.unreadAt > 0;
        const active = task.taskId === activeTaskId;
        return (
          <li key={`${task.hostId}\0${task.workspacePath}\0${task.taskId}`}>
            <button
              type="button"
              data-testid="project-task-row"
              data-task-unread={unread ? "true" : undefined}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-ui-sm",
                "hover:bg-accent hover:text-accent-foreground",
                active && "bg-accent text-accent-foreground",
                unread && "font-medium",
              )}
              onClick={() =>
                onSelect(
                  task.workspacePath,
                  task.taskId,
                  task.workspaceIdentity,
                  undefined,
                  task.unreadAt,
                )
              }
            >
              <span className="flex size-4 shrink-0 items-center justify-center">
                {active ? (
                  <CircleDot className="size-3.5 text-foreground-subtle" />
                ) : unread ? (
                  <span
                    aria-hidden
                    className="size-1.5 rounded-full bg-primary"
                    data-testid="project-task-unread"
                  />
                ) : (
                  <Check className="size-3.5 text-foreground-subtle" />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate">{task.title}</span>
              {task.pinned ? <Pin className="size-3 shrink-0 text-foreground-subtle" /> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
});
