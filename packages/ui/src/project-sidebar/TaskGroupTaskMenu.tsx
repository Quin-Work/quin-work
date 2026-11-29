import {
  ContextMenuSub,
  ContextMenuSubTrigger,
  ContextMenuSubContent,
  ContextMenuItem,
  ContextMenuSeparator,
} from "@/components/ui/context-menu.js";
import {
  groupTaskRef,
  taskGroupKey,
  taskGroupTitleMessageId,
} from "@/project-sidebar/grouped-view.js";
import type { ProjectTask } from "@/project-sidebar/contract.js";
import type { useTaskGroups } from "@/project-sidebar/useTaskGroups.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { toast } from "@/components/ui/toast.js";
import { logger } from "@/logger.js";

/**
 * 任务行的分组归属菜单（「移到分组 / 移出分组」）。
 *
 * 与上游同形：分组结构只读侧栏 owner 的 `useTaskGroups` 那一份，
 * 组件自己不发请求、不订阅，移动失败的 toast 与回读也复用同一 owner。
 * 无 owner（裸渲染、单测、Web 未接服务）时调用方不渲染本菜单。
 */
export function TaskGroupTaskMenu({
  task,
  groups,
}: {
  task: ProjectTask;
  groups: ReturnType<typeof useTaskGroups>;
}) {
  const { intl } = useQuinIntl();
  if (!groups.available || task.archived) return null;
  const parent = groups.parents.get(taskGroupKey(task)) ?? null;
  const move = (groupId: string | null) => {
    void groups
      .move({ node: { type: "task", task: groupTaskRef(task) }, sourceGroupId: parent, groupId })
      .catch((cause) => {
        logger.error("[task-groups] 移动失败", cause);
        toast(intl.formatMessage({ id: "taskGroup.failed" }));
        void groups.refresh();
      });
  };
  return (
    <>
      <ContextMenuSub>
        <ContextMenuSubTrigger data-testid="task-group-move-menu">
          {intl.formatMessage({ id: "taskGroup.move" })}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent>
          {groups.structure.groups.map((group) => {
            const titleMessageId = taskGroupTitleMessageId(group);
            return (
              <ContextMenuItem
                key={group.id}
                disabled={parent === group.id}
                data-task-group-target={group.id}
                onSelect={() => move(group.id)}
              >
                {titleMessageId ? intl.formatMessage({ id: titleMessageId }) : group.title}
              </ContextMenuItem>
            );
          })}
          {!groups.structure.groups.length ? (
            <ContextMenuItem disabled>
              {intl.formatMessage({ id: "taskGroup.noGroups" })}
            </ContextMenuItem>
          ) : null}
        </ContextMenuSubContent>
      </ContextMenuSub>
      {parent ? (
        <ContextMenuItem data-testid="task-group-remove" onSelect={() => move(null)}>
          {intl.formatMessage({ id: "taskGroup.remove" })}
        </ContextMenuItem>
      ) : null}
      <ContextMenuSeparator />
    </>
  );
}
