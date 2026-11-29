/* eslint-disable max-lines -- 分组视图把拖拽/行菜单/工具栏收在同一次装配里；拆开会让与上游的差异面变大。 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import { Hash, Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { toast } from "@/components/ui/toast.js";
import { ControlHintTooltip } from "@/ControlHintTooltip.js";
import { TaskRenameDialog } from "@/TaskRenameDialog.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { buildTaskWorkspaceKey } from "@/lib/taskQueryCache.js";
import { useOptionalBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { getWorkspaceState, useQuinSessionStore } from "@/store/quinSessionStore.js";
import { useOptionalProjectDirectory } from "@/project-sidebar/projectDirectoryContext.js";
import type {
  MoveGroupNode,
  ProjectSidebarProps,
  ProjectTask,
  ProjectTree,
  TaskGroupColor,
  TaskGroupStructure,
} from "@/project-sidebar/contract.js";
import { groupTaskRef } from "@/project-sidebar/grouped-view.js";
import {
  persistGroupedTaskCollapsedGroupIds,
  readGroupedTaskCollapsedGroupIds,
} from "@/project-sidebar/grouped-expansion.js";
import { buildGroupedTaskView, groupedMoveCommand } from "@/project-sidebar/grouped/model.js";
import { GroupItem } from "@/project-sidebar/grouped/group-item.js";
import { GroupedTaskItem } from "@/project-sidebar/grouped/task-item.js";
import { GroupDragOverlay } from "@/project-sidebar/grouped/group-drag-overlay.js";
import { VirtualizedGroupedTopLevelList } from "@/project-sidebar/grouped/virtualized-top-level-list.js";
import { useGroupedDrag } from "@/project-sidebar/grouped/useGroupedDrag.js";
import { GROUPED_TASK_DROP_ANIMATION } from "@/project-sidebar/grouped/drag.js";
import { taskKey } from "@/project-sidebar/grouped/ids.js";
import {
  findTaskInGroupedView,
  moveTaskByMenu,
  moveTaskToTopByMenu,
} from "@/project-sidebar/grouped/view.js";
import { mutateProjectTask, type ProjectTaskMutation } from "@/project-sidebar/task-mutation.js";

const EMPTY_STRUCTURE: TaskGroupStructure = { groups: [], members: [], order: [] };

/**
 * 分组视图（上游 `TaskGroupedView` 的本地投影）。
 *
 * 数据面只有两处：`ProjectDirectoryContext` 的 `groups`（`useTaskGroups` 的完整返回，
 * 与任务行右键的「移到分组」菜单共享同一份已接受结构）和同一 owner 的 `tree`；
 * 不在这里另开订阅。裸渲染（无目录 owner）时退化成只读投影：任务按顶层行显示，
 * 新建/改名/拖拽一律不可用，而不是伪造一份空结构。
 *
 * 与上游的差异（Quin 还没有对应事实层，故不迁）：
 * - 草稿任务行与「新任务归属某个分组」：Quin 的会话 store 没有 `draftTaskGroupId`，
 *   分组内的「+」与顶部草稿行都退回普通新建任务，不伪造草稿归属。
 * - 吸顶分组头：需要侧栏滚动容器的 owner 与 `stickyTarget`，Quin 侧栏未提供该插槽。
 */
export function TaskGroupedView({
  tree: fallbackTree,
  onSelect,
  onCreate,
  onOpenTaskFiles,
  workspacePath,
  workspaceIdentity,
  toolbarTarget,
}: {
  tree: ProjectTree;
  onSelect: ProjectSidebarProps["onSelectTask"];
  onCreate: (groupId: string | null) => void;
  onOpenTaskFiles?: (task: ProjectTask) => void;
  workspacePath: string;
  workspaceIdentity?: string;
  /** 列表头预留的工具栏插槽（`ProjectSidebarListHeader` 的 groupedActionsRef）。 */
  toolbarTarget?: HTMLElement | null;
}) {
  const { intl } = useQuinIntl();
  const directory = useOptionalProjectDirectory();
  const organization = directory?.groups;
  const tree = directory?.tree ?? fallbackTree;
  const structure = organization?.structure ?? EMPTY_STRUCTURE;
  const organizationAvailable = Boolean(organization?.available);
  const services = useOptionalBaseWorkspaceServices();
  const refresh = directory?.refresh;
  const activeTaskId = useQuinSessionStore(
    (state) => getWorkspaceState(state, workspacePath, workspaceIdentity).activeTaskId,
  );
  const [collapsed, setCollapsed] = useState<Set<string>>(() => readGroupedTaskCollapsedGroupIds());
  const [newGroupSetupId, setNewGroupSetupId] = useState<string | null>(null);
  const [renamingTask, setRenamingTask] = useState<ProjectTask | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    persistGroupedTaskCollapsedGroupIds(collapsed);
  }, [collapsed]);
  useEffect(() => {
    if (!renamingTask) return;
    renameInputRef.current?.focus();
    renameInputRef.current?.select();
  }, [renamingTask]);

  const changeCollapsed = useCallback((update: (current: Set<string>) => Set<string>) => {
    setCollapsed((current) => update(current));
  }, []);
  const toggleCollapsed = useCallback(
    (id: string) =>
      changeCollapsed((current) => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      }),
    [changeCollapsed],
  );

  const authoritativeView = useMemo(
    () => buildGroupedTaskView(tree.tasks, structure),
    [tree.tasks, structure],
  );
  const report = (error: unknown, messageId = "taskGroup.updateFailed") => {
    logger.error("[task-groups] 分组操作失败", error);
    toast(intl.formatMessage({ id: messageId }));
  };
  const action = (work: () => Promise<unknown>, messageId?: string) => {
    void work().catch((error) => report(error, messageId));
  };
  const move = async (command: MoveGroupNode) => {
    if (!organization) return;
    try {
      await organization.move(command);
    } catch (error) {
      report(error);
      await organization.refresh();
    }
  };
  const drag = useGroupedDrag({
    authoritativeView,
    collapsedGroupIds: collapsed,
    onCollapsedGroupIdsChange: setCollapsed,
    onMove: move,
  });
  // 分组菜单读「当前预览树里的分组」：拖动中的新建/回收也必须立刻反映在菜单里。
  const groups = useMemo(
    () => drag.view.nodes.flatMap((node) => (node.type === "group" ? [node.group] : [])),
    [drag.view.nodes],
  );
  const allExpanded = groups.every((group) => !collapsed.has(group.id));
  const toggleLabel = intl.formatMessage({
    id: allExpanded ? "taskGroup.collapseAll" : "taskGroup.expandAll",
  });

  const mutate = async (task: ProjectTask, mutation: ProjectTaskMutation) => {
    if (!services) throw new Error("task.mutation-services-unavailable");
    const result = await mutateProjectTask(
      { service: services.quinTaskService, controller: services.windowControllerService },
      task,
      mutation,
    );
    await refresh?.();
    return result;
  };
  const createTask = (groupId: string | null) => {
    // 分组内「+」先展开该组：否则新任务落在折叠的分组里，用户看不到结果。
    if (groupId) changeCollapsed((current) => new Set([...current].filter((id) => id !== groupId)));
    onCreate(groupId);
  };
  const moveTask = (task: ProjectTask, groupId?: string | null) => {
    const next =
      groupId === undefined
        ? moveTaskToTopByMenu(authoritativeView, task)
        : moveTaskByMenu(authoritativeView, task, groupId);
    const command = groupedMoveCommand(authoritativeView, next, {
      type: "task",
      task: groupTaskRef(task),
    });
    if (command) void move(command);
  };
  const updateColor = (id: string, color: TaskGroupColor) =>
    action(() => organization?.save({ id, color }) ?? Promise.resolve());
  const ungroup = (id: string) =>
    action(() => organization?.ungroup(id) ?? Promise.resolve());
  const getWorkspaceLabel = (task: Pick<ProjectTask, "workspacePath">) =>
    task.workspacePath.split(/[\\/]/).filter(Boolean).at(-1) || task.workspacePath;
  // 行事件只转发到最近一次提交的实现，既稳定引用，也不捕获过期的任务与分组。
  const rowActions = {
    onSelectTask: (path: string, id: string, identity?: string) => {
      const task = findTaskInGroupedView(
        authoritativeView,
        taskKey({ workspacePath: path, taskId: id, workspaceIdentity: identity }),
      );
      void onSelect(path, id, identity, undefined, task?.unreadAt);
    },
    onCloseTask: (task: ProjectTask) =>
      action(() => mutate(task, { kind: "archive", archived: true }), "taskList.archiveFailed"),
    onArchiveTask: (task: ProjectTask) =>
      action(() => mutate(task, { kind: "archive", archived: true }), "taskList.archiveFailed"),
    onOpenFileTree: onOpenTaskFiles
      ? (task: ProjectTask) => action(async () => onOpenTaskFiles(task))
      : undefined,
    onMoveTaskToGroup: (task: ProjectTask, id: string | null) => moveTask(task, id),
    onMoveTaskToTop: (task: ProjectTask) => moveTask(task),
    onStartRenameTask: (task: ProjectTask) => {
      setRenamingTask(task);
      setRenameDraft(task.title ?? "");
    },
    onMarkTaskAsUnread: (task: ProjectTask) =>
      action(() => mutate(task, { kind: "mark-unread" }), "taskList.markAsUnreadFailed"),
  };
  const rowActionsRef = useRef(rowActions);
  useLayoutEffect(() => {
    rowActionsRef.current = rowActions;
  });
  const stableRowActions = useMemo(
    () => ({
      onSelectTask: (...args: Parameters<typeof rowActions.onSelectTask>) =>
        rowActionsRef.current.onSelectTask(...args),
      onCloseTask: (task: ProjectTask) => rowActionsRef.current.onCloseTask(task),
      onArchiveTask: (task: ProjectTask) => rowActionsRef.current.onArchiveTask(task),
      onOpenFileTree: (task: ProjectTask) => rowActionsRef.current.onOpenFileTree?.(task),
      onMoveTaskToGroup: (task: ProjectTask, id: string | null) =>
        rowActionsRef.current.onMoveTaskToGroup(task, id),
      onMoveTaskToTop: (task: ProjectTask) => rowActionsRef.current.onMoveTaskToTop(task),
      onStartRenameTask: (task: ProjectTask) => rowActionsRef.current.onStartRenameTask(task),
      onMarkTaskAsUnread: (task: ProjectTask) => rowActionsRef.current.onMarkTaskAsUnread(task),
    }),
    [],
  );
  const rowCallbacks = {
    ...stableRowActions,
    onOpenFileTree: onOpenTaskFiles ? stableRowActions.onOpenFileTree : undefined,
    groups,
    tooltipsDisabled: drag.dragging,
  };
  // 选中态在装配时派生：只让真正选中的行变化，不把全局 activeTaskId 传给每一行。
  const activeWorkspaceKey = buildTaskWorkspaceKey(workspacePath, workspaceIdentity);
  const rowSelection = (task: ProjectTask) => ({
    isActive:
      buildTaskWorkspaceKey(task.workspacePath, task.workspaceIdentity) === activeWorkspaceKey &&
      activeTaskId === task.taskId,
  });
  const activeTask = drag.activeTaskKey
    ? findTaskInGroupedView(drag.view, drag.activeTaskKey)
    : null;
  const activeGroup = drag.view.nodes.find(
    (node) => node.type === "group" && node.group.id === drag.activeGroupId,
  );
  const overlayStyle = drag.width ? { width: `${drag.width}px` } : undefined;

  return (
    <>
      {toolbarTarget &&
        createPortal(
          <>
            <ControlHintTooltip title={toggleLabel}>
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0 text-foreground-subtle hover:text-foreground"
                aria-label={toggleLabel}
                data-testid="task-group-toggle-all"
                disabled={!groups.length}
                onClick={() =>
                  changeCollapsed(() => (allExpanded ? new Set(groups.map((g) => g.id)) : new Set()))
                }
              >
                {allExpanded ? (
                  <Minimize2 className="size-3.5" />
                ) : (
                  <Maximize2 className="size-3.5" />
                )}
              </Button>
            </ControlHintTooltip>
            <ControlHintTooltip title={intl.formatMessage({ id: "taskGroup.newGroup" })}>
              <Button
                variant="ghost"
                size="icon-sm"
                className="shrink-0 text-foreground-subtle hover:text-foreground"
                data-testid="task-group-add"
                aria-label={intl.formatMessage({ id: "taskGroup.newGroup" })}
                disabled={!organizationAvailable}
                onClick={() =>
                  action(async () => {
                    if (!organization) return;
                    const group = await organization.save({
                      title: intl.formatMessage({ id: "taskGroup.defaultTitle" }),
                    });
                    setNewGroupSetupId(group.id);
                  }, "taskGroup.createFailed")
                }
              >
                <Hash className="size-3.5" />
              </Button>
            </ControlHintTooltip>
          </>,
          toolbarTarget,
        )}
      <TaskRenameDialog
        open={renamingTask !== null}
        value={renameDraft}
        inputRef={renameInputRef}
        intl={intl}
        onOpenChange={(open) => {
          if (!open) setRenamingTask(null);
        }}
        onChange={setRenameDraft}
        onCancel={() => setRenamingTask(null)}
        onConfirm={() => {
          const task = renamingTask;
          action(async () => {
            if (!task) return;
            await mutate(task, { kind: "rename", title: renameDraft.trim() });
            setRenamingTask(null);
          }, "taskList.renameFailed");
        }}
      />
      <DndContext {...drag.dnd}>
        <div ref={drag.root} className="px-2 pb-4" data-testid="task-grouped-view">
          <VirtualizedGroupedTopLevelList
            nodes={drag.view.nodes}
            isGroupCollapsed={(id) => collapsed.has(id)}
            renderNode={(node) =>
              node.type === "group" ? (
                <div key={node.group.id} data-grouped-layout-key={`group:${node.group.id}`}>
                  <GroupItem
                    {...rowCallbacks}
                    activeWorkspacePath={workspacePath}
                    activeWorkspaceIdentity={workspaceIdentity}
                    activeTaskId={activeTaskId}
                    node={node}
                    getTaskRemoteSessionId={() => undefined}
                    getTaskWorkspaceLabel={getWorkspaceLabel}
                    onCreateTask={() => createTask(node.group.id)}
                    onRenameGroup={(id, title) =>
                      action(() => organization?.save({ id, title }) ?? Promise.resolve(), "taskGroup.renameFailed")
                    }
                    onUpdateGroupColor={updateColor}
                    onUngroupGroup={ungroup}
                    newGroupSetup={newGroupSetupId === node.group.id}
                    onNewGroupSetupStarted={(id) =>
                      setNewGroupSetupId((current) => (current === id ? null : current))
                    }
                    collapsed={collapsed.has(node.group.id)}
                    onToggleCollapsed={toggleCollapsed}
                    activeDragTaskKey={drag.activeTaskKey}
                    activeDragGroupId={drag.activeGroupId}
                  />
                </div>
              ) : (
                <GroupedTaskItem
                  {...rowCallbacks}
                  key={taskKey(node.task)}
                  {...rowSelection(node.task)}
                  task={node.task}
                  activeWorkspacePath={workspacePath}
                  activeWorkspaceIdentity={workspaceIdentity}
                  activeTaskId={activeTaskId}
                  workspaceLabel={getWorkspaceLabel(node.task)}
                  dragId={taskKey(node.task)}
                  dragging={drag.activeTaskKey === taskKey(node.task)}
                />
              )
            }
          />
          {drag.view.nodes.length === 0 && !directory?.loading && (
            <div className="px-3 py-2 text-ui-base text-foreground-subtle">
              {intl.formatMessage({ id: "taskList.noTasks" })}
            </div>
          )}
          {organization?.error && (
            <p role="alert" className="px-3 text-ui-sm text-destructive">
              {organization.error}
            </p>
          )}
        </div>
        {createPortal(
          <DragOverlay dropAnimation={GROUPED_TASK_DROP_ANIMATION}>
            {activeTask ? (
              <div
                className="transition-[width,max-width] duration-150 ease-out motion-reduce:transition-none"
                style={overlayStyle}
              >
                <GroupedTaskItem
                  {...rowCallbacks}
                  {...rowSelection(activeTask)}
                  task={activeTask}
                  activeWorkspacePath={workspacePath}
                  activeWorkspaceIdentity={workspaceIdentity}
                  activeTaskId={activeTaskId}
                  workspaceLabel={getWorkspaceLabel(activeTask)}
                  dragId={drag.activeTaskKey ?? undefined}
                  dragOverlay
                />
              </div>
            ) : activeGroup?.type === "group" ? (
              <GroupDragOverlay
                node={activeGroup}
                style={overlayStyle}
                className="transition-[width,max-width] duration-150 ease-out motion-reduce:transition-none"
              />
            ) : null}
          </DragOverlay>,
          document.body,
        )}
      </DndContext>
    </>
  );
}
