// 项目菜单 → Worktrees 管理弹窗（docs/git/worktree.md §3.6、§3.10）。
// 列表每次打开都向 Host 重新读取；删除后同样重新读取，不在 UI 侧推算结果。
// 与上游相比这里只保留"看得见 + 删得掉"的核心：外部编辑器、文件管理器、复制路径等便利项未迁移。
import { useMemo, useState } from "react";
import { FolderGit2, LoaderCircle, Trash2, TriangleAlert } from "lucide-react";
import type { ManagedWorktreeEntry, ManagedWorktreeError } from "@quin/shared";
import type { ManagedWorktreeGroup } from "@quin/services";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { toast } from "@/components/ui/toast.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { useManagedWorktreeList, useManagedWorktreeService } from "./useManagedWorktrees.js";

const SHORT_SHA_LENGTH = 7;

/** 只显示目录名：bucket 与仓库名才是用户认得出的部分。 */
function pathLeaf(path: string): string {
  const segments = path.split(/[\\/]+/).filter(Boolean);
  return segments.at(-1) ?? path;
}

function describeRemoveError(intl: ReturnType<typeof useQuinIntl>["intl"], error: ManagedWorktreeError) {
  const msg = (id: string) => intl.formatMessage({ id: `git.managedWorktree.dialog.${id}` });
  if (error.code === "worktree-dirty") return msg("error.dirty");
  if (error.code === "worktree-in-use" && error.detail === "running") return msg("error.running");
  if (error.code === "worktree-in-use" && error.detail === "terminal")
    return msg("error.terminal");
  if (error.code === "worktree-in-use" && error.detail === "creating")
    return msg("error.creating");
  if (error.code === "worktree-in-use" && error.detail === "tasks") return msg("error.tasks");
  if (error.code === "worktree-in-use" && error.detail === "removing")
    return msg("error.removing");
  if (error.code === "session-close-failed") return msg("error.sessionClose");
  return msg("error.generic");
}

export function ManagedWorktreesDialog({
  projectId,
  projectName,
  open,
  onOpenChange,
  onSelectTask,
}: {
  projectId: string;
  projectName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectTask?: (task: { workspacePath: string; taskId: string }) => void;
}) {
  const service = useManagedWorktreeService();
  const { intl } = useQuinIntl();
  if (!service) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{intl.formatMessage({ id: "git.managedWorktree.dialog.title" })}</DialogTitle>
          <DialogDescription>
            {intl.formatMessage(
              { id: "git.managedWorktree.dialog.description" },
              { project: projectName },
            )}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <ManagedWorktreesList
            projectId={projectId}
            service={service}
            onSelectTask={onSelectTask}
            onRequestClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ManagedWorktreesList({
  projectId,
  service,
  onSelectTask,
  onRequestClose,
}: {
  projectId: string;
  service: NonNullable<ReturnType<typeof useManagedWorktreeService>>;
  onSelectTask?: (task: { workspacePath: string; taskId: string }) => void;
  onRequestClose: () => void;
}) {
  const { intl } = useQuinIntl();
  const { groups, loading, error, reload } = useManagedWorktreeList(service, projectId);
  const [pendingRemove, setPendingRemove] = useState<{ entry: ManagedWorktreeEntry } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const total = useMemo(
    () => (groups ?? []).reduce((count, group) => count + group.worktrees.length, 0),
    [groups],
  );

  const remove = async (entry: ManagedWorktreeEntry) => {
    setBusy(true);
    try {
      const result = await service.removeWorktree({ projectId, path: entry.path });
      if (result.ok) {
        setPendingRemove(null);
        await reload();
        return;
      }
      toast(describeRemoveError(intl, result.error));
    } catch (cause) {
      logger.warn("[managed-worktree] 删除 worktree 失败", { path: entry.path, error: cause });
      toast(
        intl.formatMessage({
          id: "git.managedWorktree.dialog.error.generic",
        }),
      );
    } finally {
      setBusy(false);
    }
  };

  const prune = async (group: ManagedWorktreeGroup) => {
    setBusy(true);
    try {
      await service.pruneWorktrees({ projectId, sourceRoot: group.sourceRoot });
      await reload();
    } catch (cause) {
      logger.warn("[managed-worktree] 清理失效登记失败", { error: cause });
      toast(intl.formatMessage({ id: "git.managedWorktree.dialog.error.generic" }));
    } finally {
      setBusy(false);
    }
  };

  if (error && groups === null) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-ui-base text-destructive">
          {intl.formatMessage({ id: "git.managedWorktree.dialog.loadFailed" })}
        </p>
        <Button size="sm" variant="outline" onClick={() => void reload()}>
          {intl.formatMessage({ id: "git.managedWorktree.creation.retry" })}
        </Button>
      </div>
    );
  }
  if (groups === null) {
    return (
      <div className="flex items-center gap-2 text-ui-base text-foreground-subtle">
        <LoaderCircle className="size-4 animate-spin" />
        {intl.formatMessage({ id: "git.managedWorktree.dialog.loading" })}
      </div>
    );
  }
  if (total === 0) {
    return (
      <p className="text-ui-base text-foreground-subtle">
        {intl.formatMessage({ id: "git.managedWorktree.dialog.empty" })}
      </p>
    );
  }

  return (
    <div className="flex max-h-[60vh] flex-col gap-5 overflow-y-auto pr-1">
      {groups.map((group) => {
        const hasMissing = group.worktrees.some((entry) => entry.state === "missing");
        return (
          <section key={group.sourceRoot} className="flex flex-col gap-2">
            <header className="flex items-center gap-2">
              <FolderGit2 className="size-4 shrink-0 text-foreground-subtle" />
              <span className="min-w-0 truncate text-ui-sm font-medium text-foreground">
                {pathLeaf(group.sourceRoot)}
              </span>
              <span className="min-w-0 truncate text-ui-sm text-foreground-subtle">
                {group.sourceRoot}
              </span>
              {hasMissing ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="ml-auto shrink-0"
                  disabled={busy}
                  onClick={() => void prune(group)}
                >
                  {intl.formatMessage({ id: "git.managedWorktree.dialog.prune" })}
                </Button>
              ) : null}
            </header>
            <ul className="flex flex-col gap-1">
              {group.worktrees.map((entry) => (
                <li
                  key={entry.path}
                  data-worktree-state={entry.state}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2 py-2 text-ui-base",
                    "hover:bg-surface-hover",
                  )}
                >
                  <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 font-mono text-ui-sm text-foreground-subtle">
                    {entry.bucket}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-foreground" title={entry.path}>
                    {entry.branchName ??
                      `${intl.formatMessage({ id: "git.head.detached" })}${
                        entry.head ? ` · ${entry.head.slice(0, SHORT_SHA_LENGTH)}` : ""
                      }`}
                  </span>
                  {entry.state === "missing" ? (
                    <Badge variant="destructive" className="shrink-0">
                      {intl.formatMessage({ id: "git.managedWorktree.dialog.missing" })}
                    </Badge>
                  ) : null}
                  {entry.dirty === true ? (
                    <Badge variant="secondary" className="shrink-0">
                      {intl.formatMessage({ id: "git.managedWorktree.dialog.dirty" })}
                    </Badge>
                  ) : null}
                  {entry.tasks.length > 0 ? (
                    <button
                      type="button"
                      className="shrink-0 text-ui-sm text-foreground-subtle hover:text-foreground"
                      onClick={() =>
                        onSelectTask?.({
                          workspacePath: entry.tasks[0]!.workspacePath,
                          taskId: entry.tasks[0]!.taskId,
                        })
                      }
                    >
                      {intl.formatMessage(
                        { id: "git.managedWorktree.dialog.taskCount" },
                        { count: String(entry.tasks.length) },
                      )}
                    </button>
                  ) : null}
                  {entry.creating ? (
                    <span className="flex shrink-0 items-center gap-1 text-ui-sm text-foreground-subtle">
                      <LoaderCircle className="size-3.5 animate-spin" />
                      {intl.formatMessage({ id: "git.managedWorktree.dialog.creating" })}
                    </span>
                  ) : (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="shrink-0"
                      aria-label={intl.formatMessage({ id: "git.managedWorktree.dialog.remove" })}
                      title={intl.formatMessage({ id: "git.managedWorktree.dialog.remove" })}
                      disabled={busy}
                      onClick={() => setPendingRemove({ entry })}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <AlertDialog
        open={pendingRemove !== null}
        onOpenChange={(next) => {
          if (!next) setPendingRemove(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {intl.formatMessage({ id: "git.managedWorktree.dialog.confirm.title" })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {intl.formatMessage(
                { id: "git.managedWorktree.dialog.confirm.directory" },
                { name: pendingRemove ? pathLeaf(pendingRemove.entry.path) : "" },
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>
              {intl.formatMessage({ id: "git.managedWorktree.dialog.cancel" })}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(event) => {
                // 确认后保持弹窗打开直到命令返回：失败要就地显示原因，不能先关再报错。
                event.preventDefault();
                if (pendingRemove) void remove(pendingRemove.entry);
              }}
            >
              {intl.formatMessage({ id: "git.managedWorktree.dialog.remove" })}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {loading ? (
        <span className="flex items-center gap-2 text-ui-sm text-foreground-subtle">
          <TriangleAlert className="size-3.5 animate-pulse" />
          {intl.formatMessage({ id: "git.managedWorktree.dialog.loading" })}
        </span>
      ) : null}
      <div className="flex justify-end">
        <Button size="sm" variant="ghost" onClick={onRequestClose}>
          {intl.formatMessage({ id: "git.managedWorktree.dialog.close" })}
        </Button>
      </div>
    </div>
  );
}
