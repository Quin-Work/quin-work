// 归档管理（批量取消归档 / 永久删除）。
//
// 数据源是纯函数 `buildArchiveGroups`：本组件只负责渲染与选择，所有写入走
// `useArchiveManagement`（冻结身份集合、逐项预检、AbortController、operationId 幂等）。
import { useMemo, useState } from "react";
import { Archive, ChevronDown, Search } from "lucide-react";
import type { ProjectTask, ProjectTree } from "@/project-sidebar/contract.js";
import {
  buildArchiveGroups,
  buildArchiveProjectOptions,
  type ArchiveSort,
} from "@/project-sidebar/archive-view.js";
import { useArchiveManagement } from "@/project-sidebar/useArchiveManagement.js";
import { Badge } from "@/components/ui/badge.js";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { Input } from "@/components/ui/input.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { cn } from "@/components/lib/utils.js";

export function ArchiveManagement({
  tree,
  onSelectTask,
}: {
  tree: ProjectTree;
  onSelectTask?: (task: ProjectTask) => void;
}) {
  const { intl } = useQuinIntl();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ArchiveSort>("updated");
  const [project, setProject] = useState("all");
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const { busy, result, run, resetResult } = useArchiveManagement(tree);

  const msg = (id: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id: `archives.${id}` }, values);

  const groups = useMemo(
    () => buildArchiveGroups(tree, { query, sort, project }),
    [tree, query, sort, project],
  );
  const projectOptions = useMemo(() => buildArchiveProjectOptions(tree), [tree]);
  const tasks = useMemo(() => groups.flatMap((group) => group.tasks), [groups]);
  const selectedTasks = useMemo(
    () => tasks.filter((task) => selected.has(`${task.hostId}:${task.taskId}`)),
    [tasks, selected],
  );

  const toggle = (task: ProjectTask, checked: boolean) => {
    const key = `${task.hostId}:${task.taskId}`;
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(key);
      else next.delete(key);
      return next;
    });
  };

  const runOperation = async (operation: "unarchive" | "delete") => {
    resetResult();
    await run(selectedTasks, operation);
    // 删除成功后这些任务已不在树上；取消归档同理。清空选择避免对已消失的任务再操作。
    setSelected(new Set());
  };

  if (tree.tasks.every((task) => !task.archived))
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
        <Archive className="size-6 text-foreground-subtle" />
        <p className="text-ui-base text-foreground-subtle">{msg("empty")}</p>
      </div>
    );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-2 px-2 py-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtle" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={msg("searchPlaceholder")}
            className="h-7 pl-7 text-ui-sm"
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="ghost" size="sm" className="shrink-0">
              {sort === "updated" ? msg("sort.updated") : msg("sort.created")}
              <ChevronDown className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setSort("updated")}>
              {msg("sort.updated")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setSort("created")}>
              {msg("sort.created")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {selectedTasks.length > 0 ? (
        <div className="flex shrink-0 items-center gap-2 border-b border-border px-2 py-1.5">
          <span className="text-ui-sm text-foreground-subtle">
            {msg("selectedCount", { count: selectedTasks.length })}
          </span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={busy}
            onClick={() => void runOperation("unarchive")}
          >
            {msg("unarchive")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="text-destructive"
            disabled={busy}
            onClick={() => void runOperation("delete")}
          >
            {msg("delete")}
          </Button>
        </div>
      ) : null}

      {result ? (
        <div className="shrink-0 border-b border-border px-2 py-1.5 text-ui-sm">
          <span className="text-foreground">
            {msg("resultSummary", { succeeded: result.succeeded, failed: result.failed + result.skipped })}
          </span>
          {result.details.length > 0 ? (
            <ul className="mt-1 max-h-24 overflow-y-auto text-foreground-subtle">
              {result.details.map((detail) => (
                <li key={detail} className="truncate" title={detail}>
                  {detail}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {groups.length === 0 ? (
          <p className="px-2 py-6 text-center text-ui-base text-foreground-subtle">
            {msg("noResults")}
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.key} className="mb-3">
              <header className="flex items-center gap-2 px-1 py-1">
                <span className="min-w-0 truncate text-ui-sm font-medium text-foreground">
                  {group.project?.name ?? msg("unclassified")}
                </span>
                <Badge variant="secondary" className="shrink-0">
                  {String(group.tasks.length)}
                </Badge>
              </header>
              <ul>
                {group.tasks.map((task) => {
                  const key = `${task.hostId}:${task.taskId}`;
                  const checked = selected.has(key);
                  return (
                    <li
                      key={key}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-2 py-1.5 text-ui-base",
                        checked ? "bg-selected" : "hover:bg-surface-hover",
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(value) => toggle(task, value === true)}
                      />
                      <button
                        type="button"
                        className="min-w-0 flex-1 truncate text-left"
                        title={task.workspacePath}
                        onClick={() => onSelectTask?.(task)}
                      >
                        {task.title}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>

      {projectOptions.length > 1 ? (
        <footer className="shrink-0 border-t border-border px-2 py-1.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="sm" className="w-full justify-between">
                <span className="truncate">
                  {project === "all"
                    ? msg("allProjects")
                    : (projectOptions.find((option) => option.key === project)?.project?.name ??
                      msg("unclassified"))}
                </span>
                <ChevronDown className="size-3.5 shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-72 w-64 overflow-y-auto">
              <DropdownMenuItem onSelect={() => setProject("all")}>
                {msg("allProjects")}
              </DropdownMenuItem>
              {projectOptions.map((option) => (
                <DropdownMenuItem key={option.key} onSelect={() => setProject(option.key)}>
                  <span className="min-w-0 truncate">
                    {option.project?.name ?? msg("unclassified")}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </footer>
      ) : null}
    </div>
  );
}
