import { useCallback, useEffect, useMemo, useState } from "react";
import { ArchiveRestore, Search, Trash2 } from "lucide-react";
import type { QuinTaskMeta } from "@quin/shared";
import { Button } from "@/components/ui/button.js";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.js";
import { useBaseWorkspaceServices } from "@/hooks/useWorkspaceServices.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useLocaleFormatters } from "@/i18n/formatters.js";
import { logger } from "@/logger.js";
import { SettingsSegmentedTabs } from "@/settings/SettingsSegmentedTabs.js";

/**
 * 设置页「归档管理」分节。
 *
 * 归档事实在 quinTaskService（listArchivedTasks / unarchiveTask / deleteArchivedTask(s)），
 * 这里只做跨入口的管理面：搜索、单个恢复/删除、以及"全部删除"。当前作用域是
 * 当前打开的 workspace——归档列表本来就按 workspace 隔离，跨项目聚合属于服务面
 * 缺失的能力，不在 UI 层伪造。
 *
 * 三种降级要分开：服务缺席 = 当前连接不提供；读取失败 = 读取失败；空数组才是"没有归档"。
 */
function useOptionalTaskService() {
  try {
    return useBaseWorkspaceServices().quinTaskService ?? null;
  } catch {
    return null;
  }
}

type LoadState =
  | { status: "loading" }
  | { status: "unavailable" }
  | { status: "failed" }
  | { status: "ready"; tasks: QuinTaskMeta[] };

export function ArchivedTasksSettingsSection({
  workspacePath,
  workspaceIdentity,
}: {
  workspacePath?: string;
  workspaceIdentity?: string;
}) {
  const { intl } = useQuinIntl();
  const formatters = useLocaleFormatters();
  const confirm = useConfirmDialog();
  const taskService = useOptionalTaskService();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [query, setQuery] = useState("");
  const [busyTaskIds, setBusyTaskIds] = useState<ReadonlySet<string>>(new Set());
  const [deletingAll, setDeletingAll] = useState(false);

  const scopeAvailable = Boolean(taskService && workspacePath);

  const refresh = useCallback(async () => {
    if (!taskService || !workspacePath) {
      setState({ status: "unavailable" });
      return;
    }
    try {
      const tasks = await taskService.listArchivedTasks({
        workspacePath,
        workspaceIdentity,
      });
      setState({ status: "ready", tasks });
    } catch (error) {
      logger.warn("[ArchivedTasksSettings] 读取归档列表失败", error);
      setState({ status: "failed" });
    }
  }, [taskService, workspacePath, workspaceIdentity]);

  useEffect(() => {
    setState({ status: "loading" });
    void refresh();
  }, [refresh]);

  const setTaskBusy = useCallback((taskId: string, busy: boolean) => {
    setBusyTaskIds((previous) => {
      const next = new Set(previous);
      if (busy) next.add(taskId);
      else next.delete(taskId);
      return next;
    });
  }, []);

  const handleRestore = useCallback(
    async (taskId: string) => {
      if (!taskService || !workspacePath) return;
      setTaskBusy(taskId, true);
      try {
        await taskService.unarchiveTask({ taskId, workspacePath, workspaceIdentity });
        await refresh();
      } catch (error) {
        logger.warn("[ArchivedTasksSettings] 取消归档失败", error);
      } finally {
        setTaskBusy(taskId, false);
      }
    },
    [refresh, setTaskBusy, taskService, workspaceIdentity, workspacePath],
  );

  const handleDelete = useCallback(
    async (task: QuinTaskMeta) => {
      if (!taskService || !workspacePath) return;
      const confirmed = await confirm({
        title: intl.formatMessage({ id: "settings.archived.confirmDelete.title" }),
        description: intl.formatMessage(
          { id: "settings.archived.confirmDelete.description" },
          { title: task.title },
        ),
        confirmLabel: intl.formatMessage({ id: "settings.archived.delete" }),
        confirmVariant: "destructive",
      });
      if (!confirmed) return;
      setTaskBusy(task.taskId, true);
      try {
        await taskService.deleteArchivedTask({
          taskId: task.taskId,
          workspacePath,
          workspaceIdentity,
        });
        await refresh();
      } catch (error) {
        logger.warn("[ArchivedTasksSettings] 删除归档任务失败", error);
      } finally {
        setTaskBusy(task.taskId, false);
      }
    },
    [confirm, intl, refresh, setTaskBusy, taskService, workspaceIdentity, workspacePath],
  );

  const handleDeleteAll = useCallback(async () => {
    if (
      !taskService ||
      !workspacePath ||
      state.status !== "ready" ||
      state.tasks.length === 0
    ) {
      return;
    }
    const confirmed = await confirm({
      title: intl.formatMessage({ id: "settings.archived.confirmDeleteAll.title" }),
      description: intl.formatMessage(
        { id: "settings.archived.confirmDeleteAll.description" },
        { count: state.tasks.length },
      ),
      confirmLabel: intl.formatMessage({ id: "settings.archived.deleteAll" }),
      confirmVariant: "destructive",
    });
    if (!confirmed) return;
    setDeletingAll(true);
    try {
      await taskService.deleteArchivedTasks({
        workspacePath,
        workspaceIdentity,
        taskIds: state.tasks.map((task) => task.taskId),
      });
      await refresh();
    } catch (error) {
      logger.warn("[ArchivedTasksSettings] 全部删除失败", error);
    } finally {
      setDeletingAll(false);
    }
  }, [confirm, intl, refresh, state, taskService, workspaceIdentity, workspacePath]);

  const filteredTasks = useMemo(() => {
    if (state.status !== "ready") return [];
    const keyword = query.trim().toLowerCase();
    if (!keyword) return state.tasks;
    return state.tasks.filter((task) => task.title.toLowerCase().includes(keyword));
  }, [query, state]);

  const workspaceLabel = workspacePath
    ? (workspacePath.split(/[\\/]/u).filter(Boolean).at(-1) ?? workspacePath)
    : "";

  return (
    <Card data-archived-settings-section="true">
      <CardHeader>
        <CardTitle>{intl.formatMessage({ id: "settings.archived.title" })}</CardTitle>
        <CardDescription>
          {intl.formatMessage({ id: "settings.archived.description" })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <SettingsSegmentedTabs
            items={[
              {
                value: "tasks",
                label: intl.formatMessage({ id: "settings.archived.tab.tasks" }),
              },
            ]}
            value="tasks"
            onValueChange={() => undefined}
          />
          {state.status === "ready" && state.tasks.length > 0 ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deletingAll}
              onClick={() => void handleDeleteAll()}
            >
              <Trash2 className="size-3.5" />
              {intl.formatMessage({ id: "settings.archived.deleteAll" })}
            </Button>
          ) : null}
        </div>

        {state.status === "ready" ? (
          <>
            <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2">
              <Search className="size-4 shrink-0 text-foreground-subtle" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={intl.formatMessage({
                  id: "settings.archived.search.placeholder",
                })}
                className="min-w-0 flex-1 bg-transparent text-ui-base text-foreground outline-none placeholder:text-foreground-subtlest"
              />
              <span className="shrink-0 text-ui-xs text-foreground-subtle">
                {workspaceLabel}
              </span>
            </div>

            {filteredTasks.length === 0 ? (
              <p className="py-6 text-center text-ui-base text-foreground-subtlest">
                {state.tasks.length === 0
                  ? intl.formatMessage({ id: "settings.archived.empty" })
                  : intl.formatMessage({ id: "settings.archived.search.empty" })}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-ui-sm text-foreground-subtle">
                  <span className="flex items-center gap-1.5 font-medium text-foreground">
                    {workspaceLabel}
                  </span>
                  <span>
                    {intl.formatMessage(
                      { id: "settings.archived.count" },
                      { count: filteredTasks.length },
                    )}
                  </span>
                </div>
                <div className="overflow-hidden rounded-xl border border-border">
                  {filteredTasks.map((task) => (
                    <div
                      key={task.taskId}
                      data-archived-task-row={task.taskId}
                      className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 last:border-b-0"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-ui-base font-medium text-foreground">
                          {task.title}
                        </div>
                        <div className="text-ui-sm text-foreground-subtle">
                          {formatters.time(task.updatedAt)}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={busyTaskIds.has(task.taskId)}
                          onClick={() => void handleRestore(task.taskId)}
                        >
                          <ArchiveRestore className="size-3.5" />
                          {intl.formatMessage({ id: "settings.archived.restore" })}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          disabled={busyTaskIds.has(task.taskId)}
                          onClick={() => void handleDelete(task)}
                        >
                          <Trash2 className="size-3.5" />
                          {intl.formatMessage({ id: "settings.archived.delete" })}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : null}

        {state.status === "unavailable" ? (
          <p className="text-ui-base text-foreground-subtle">
            {scopeAvailable
              ? null
              : intl.formatMessage({ id: "settings.archived.unavailable" })}
          </p>
        ) : null}
        {state.status === "failed" ? (
          <p className="text-ui-base text-destructive">
            {intl.formatMessage({ id: "settings.archived.failed" })}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
