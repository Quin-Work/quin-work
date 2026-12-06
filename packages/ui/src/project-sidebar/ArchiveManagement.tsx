// 归档管理（跨项目）：自动归档偏好之外的主体列表（对齐上游 v4）。
//
// 数据源是 `ProjectDirectoryProvider` 的目录树 + 纯函数 `buildArchiveGroups`；写入走
// `useArchiveManagement`（冻结身份集合、逐项预检、AbortController、operationId 幂等）。
// 与基础设置里 Quin 自有的 `archived`（当前工作区、quinTaskService）作用域不同：
// 这里按「设备 × 项目」聚合所有已归档任务，可批量取消归档或永久删除。
import { useCallback, useId, useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { SettingsSearchInput } from "@/settings/SettingsSearchInput.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import {
  buildArchiveGroups,
  buildArchiveProjectOptions,
  type ArchiveGroup,
  type ArchiveSort,
} from "@/project-sidebar/archive-view.js";
import { ArchiveGroupCard } from "@/project-sidebar/ArchiveGroupCard.js";
import { ProjectDirectoryProvider } from "@/project-sidebar/ProjectDirectoryProvider.js";
import { useProjectDirectory } from "@/project-sidebar/projectDirectoryContext.js";
import { remoteHostLabel } from "@/project-sidebar/remoteHostLabel.js";
import type { ProjectTask } from "@/project-sidebar/contract.js";
import {
  useArchiveManagement,
  type ArchiveOperation,
} from "@/project-sidebar/useArchiveManagement.js";

export function ArchiveManagement() {
  return (
    <ProjectDirectoryProvider>
      <ArchiveManagementContent />
    </ProjectDirectoryProvider>
  );
}

function ArchiveManagementContent() {
  const { intl } = useQuinIntl();
  const msg = (id: string) => intl.formatMessage({ id: `archives.${id}` });
  const directory = useProjectDirectory();
  const state = useArchiveManagement(directory.tree);
  const sortId = useId();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<ArchiveSort>("updated");
  const [project, setProject] = useState("all");
  const allGroups = useMemo(() => buildArchiveGroups(directory.tree), [directory.tree]);
  const projectOptions = useMemo(
    () => buildArchiveProjectOptions(directory.tree),
    [directory.tree],
  );
  const groups = useMemo(
    () => buildArchiveGroups(directory.tree, { query, sort, project }),
    [directory.tree, query, sort, project],
  );
  const rows = useMemo(() => groups.flatMap((group) => group.tasks), [groups]);

  // 服务缺席（当前连接不提供任务服务）时 hook 会抛错；这里兜住，避免点击变成未处理的 rejection。
  const run = useCallback(
    async (tasks: ProjectTask[], operation: ArchiveOperation) => {
      try {
        await state.run(tasks, operation);
      } catch (error) {
        logger.warn("[archive] 归档操作不可用", { error });
      }
    },
    [state],
  );

  const name = (group: ArchiveGroup) => {
    const title = group.project?.name ?? msg(group.projectId ? "removedProject" : "unclassified");
    const source = directory.directory.hosts.find((host) => host.id === group.hostId);
    const host = source ? remoteHostLabel(source) : undefined;
    return `${title}${group.project?.deleted ? ` · ${msg("removed")}` : ""}${host ? ` · ${host}` : ""}`;
  };
  return (
    <section data-testid="archive-management" className="min-w-0 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-ui-xl font-medium">{msg("title")}</h2>
        <Button
          data-testid="archive-delete-all"
          variant="ghost"
          disabled={state.busy || directory.loading || Boolean(directory.error) || !rows.length}
          className="bg-destructive-surface text-destructive-surface-foreground hover:bg-destructive-surface"
          onClick={() => void run(rows, "delete")}
        >
          <Trash2 className="size-4" />
          {msg(query.trim() || project !== "all" ? "deleteFiltered" : "deleteAll")}
        </Button>
      </div>
      <div
        data-testid="archive-filters"
        className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,13rem)]"
      >
        <SettingsSearchInput
          data-testid="archive-search"
          placeholder={msg("search")}
          aria-label={msg("search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onClear={() => setQuery("")}
          clearLabel={msg("clearSearch")}
          containerClassName="min-w-0 sm:col-span-2 lg:col-span-1"
          className="text-mobile-input-safe sm:text-ui-base"
        />
        {/* 静态标签放在触发框外，省去装饰图标；框内只保留选中值和公共下拉箭头。 */}
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor={sortId} className="shrink-0 text-ui-base text-foreground-subtle">
            {msg("sortLabel")}
          </label>
          <Select value={sort} onValueChange={(value) => setSort(value as ArchiveSort)}>
            <SelectTrigger
              id={sortId}
              data-testid="archive-sort"
              size="lg"
              className="h-9 min-w-0 flex-1"
              aria-label={msg("sortLabel")}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["updated", "created"] as const).map((value) => (
                <SelectItem key={value} value={value} data-testid={`archive-sort-${value}`}>
                  {msg(`sort.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Select value={project} onValueChange={setProject}>
          <SelectTrigger
            data-testid="archive-project-filter"
            size="lg"
            className="h-9 w-full min-w-0"
            aria-label={msg("projectLabel")}
          >
            <SelectValue placeholder={msg("allProjects")} />
          </SelectTrigger>
          <SelectContent className="max-w-[var(--radix-select-trigger-width)]">
            <SelectItem value="all" data-testid="archive-project-all">
              {msg("allProjects")}
            </SelectItem>
            {projectOptions.map((group) => (
              <SelectItem
                key={group.key}
                value={group.key}
                data-testid={`archive-project-option-${group.projectId ?? "unclassified"}`}
              >
                <span className="truncate">{name(group)}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {directory.error ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-ui-base text-destructive">
          <span>{msg("loadFailed")}</span>
          <Button variant="outline" onClick={() => void directory.refresh()}>
            {msg("retry")}
          </Button>
        </div>
      ) : null}
      {state.busy ? (
        <p role="status" className="text-ui-sm text-foreground-subtle">
          {msg("working")}
        </p>
      ) : null}
      {state.result ? (
        <p
          role={state.result.failed ? "alert" : "status"}
          className="text-ui-sm text-foreground-subtle"
        >
          {intl.formatMessage(
            { id: "archives.result" },
            {
              succeeded: state.result.succeeded,
              failed: state.result.failed,
              skipped: state.result.skipped,
            },
          )}
          {state.result.details.map((detail, index) => (
            <span key={index} className="block break-words">
              {detail}
            </span>
          ))}
        </p>
      ) : null}
      {directory.loading ? (
        <p role="status" className="py-8 text-ui-base text-foreground-subtle">
          {msg("loading")}
        </p>
      ) : !groups.length && !directory.error ? (
        <p className="py-12 text-center text-ui-base text-foreground-subtle">
          {msg(allGroups.length ? "noResults" : "empty")}
        </p>
      ) : (
        groups.map((group) => (
          <ArchiveGroupCard
            key={group.key}
            group={group}
            name={name(group)}
            sort={sort}
            disabled={state.busy || Boolean(directory.error)}
            onAction={run}
          />
        ))
      )}
    </section>
  );
}
