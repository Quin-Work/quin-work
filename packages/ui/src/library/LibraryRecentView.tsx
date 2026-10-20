import { useMemo, useState } from "react";
import { CheckIcon, ChevronDownIcon, FilterIcon } from "lucide-react";
import type { LibraryItem, LibraryTree } from "@quin/services";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  LIBRARY_FILE_TYPE_FILTERS,
  type LibraryFileTypeFilter,
} from "@/library/libraryFileCategory.js";
import {
  formatLibraryUpdatedAt,
  resolveLibraryItemLocation,
} from "@/library/libraryViewModel.js";
import { LibraryFileIcon } from "@/library/preview/libraryFileIcon.js";

/** 「最近」页的三个标签；后两个依赖云端分享，本地实现只提供空态。 */
export type LibraryRecentTab = "recentAccess" | "sharedByMe" | "sharedWithMe";

export interface LibraryRecentViewProps {
  tree: LibraryTree | null;
  /** 已按最近访问排序并截断的条目；类型筛选在组件外统一应用。 */
  items: readonly LibraryItem[];
  filter: LibraryFileTypeFilter;
  onFilterChange(value: LibraryFileTypeFilter): void;
  onOpenItem(item: LibraryItem): void;
}

const RECENT_TABS: ReadonlyArray<{ value: LibraryRecentTab; labelId: string }> = [
  { value: "recentAccess", labelId: "library.recent.tab.recentAccess" },
  { value: "sharedByMe", labelId: "library.recent.tab.sharedByMe" },
  { value: "sharedWithMe", labelId: "library.recent.tab.sharedWithMe" },
];

/**
 * 右侧「最近」页（WorkBuddy 对齐）：标题 + 最近访问/分享标签 + 类型筛选 +
 * 名称/所有者/位置/最近访问四列表格。行点击直接打开预览。
 */
export function LibraryRecentView({
  tree,
  items,
  filter,
  onFilterChange,
  onOpenItem,
}: LibraryRecentViewProps) {
  const { intl, locale } = useQuinIntl();
  const [tab, setTab] = useState<LibraryRecentTab>("recentAccess");
  const title = intl.formatMessage({ id: "library.recentTitle" });
  const rootLabel = intl.formatMessage({ id: "library.section.myFiles" });
  const activeFilter =
    LIBRARY_FILE_TYPE_FILTERS.find((item) => item.value === filter) ??
    LIBRARY_FILE_TYPE_FILTERS[0]!;

  const locations = useMemo(
    () =>
      new Map(
        items.map((item) => [item.id, resolveLibraryItemLocation(tree, item, rootLabel)]),
      ),
    [items, rootLabel, tree],
  );

  const isSharedTab = tab !== "recentAccess";

  return (
    <section aria-label={title} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-2 px-6 pt-5 pb-2">
        <h2 className="text-ui-lg font-semibold text-foreground">{title}</h2>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="gap-1.5">
              <FilterIcon className="size-3.5" />
              {intl.formatMessage({ id: activeFilter.labelId })}
              <ChevronDownIcon className="size-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {LIBRARY_FILE_TYPE_FILTERS.map((item) => (
              <DropdownMenuItem key={item.value} onSelect={() => onFilterChange(item.value)}>
                <span className="flex-1">{intl.formatMessage({ id: item.labelId })}</span>
                {filter === item.value ? <CheckIcon className="size-3.5" /> : null}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div role="tablist" className="flex shrink-0 items-center gap-5 border-b border-border px-6">
        {RECENT_TABS.map((item) => {
          const active = tab === item.value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={active}
              className={
                active
                  ? "-mb-px border-b-2 border-foreground px-0.5 pb-2 text-ui-base font-medium text-foreground"
                  : "-mb-px border-b-2 border-transparent px-0.5 pb-2 text-ui-base text-foreground-subtle hover:text-foreground"
              }
              onClick={() => setTab(item.value)}
            >
              {intl.formatMessage({ id: item.labelId })}
            </button>
          );
        })}
      </div>

      <div
        role="row"
        className="flex h-9 shrink-0 items-center gap-2 border-b border-border px-6 text-ui-sm font-medium text-foreground-subtle"
      >
        <span className="size-4 shrink-0" />
        <span role="columnheader" className="min-w-0 flex-1">
          {intl.formatMessage({ id: "library.col.name" })}
        </span>
        <span role="columnheader" className="w-24 shrink-0">
          {intl.formatMessage({ id: "library.recent.col.owner" })}
        </span>
        <span role="columnheader" className="w-48 shrink-0">
          {intl.formatMessage({ id: "library.recent.col.location" })}
        </span>
        <span role="columnheader" className="w-28 shrink-0 text-end">
          {intl.formatMessage({ id: "library.recent.col.lastAccessed" })}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isSharedTab ? (
          <p className="px-6 py-10 text-center text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "library.recent.empty.shared" })}
          </p>
        ) : items.length === 0 ? (
          <p className="px-6 py-10 text-center text-ui-sm text-foreground-subtle">
            {intl.formatMessage({ id: "library.empty.recent" })}
          </p>
        ) : (
          items.map((item) => (
            <button
              key={item.id}
              type="button"
              className="flex h-10 w-full items-center gap-2 border-b border-border/60 px-6 text-left text-ui-base text-foreground hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              onClick={() => onOpenItem(item)}
            >
              <LibraryFileIcon fileName={item.name} size={14} />
              <span className="min-w-0 flex-1 truncate">{item.name}</span>
              <span className="w-24 shrink-0 truncate text-ui-sm text-foreground-subtle">
                {intl.formatMessage({ id: "library.author.local" })}
              </span>
              <span className="w-48 shrink-0 truncate text-ui-sm text-foreground-subtle">
                {locations.get(item.id) ?? rootLabel}
              </span>
              <span className="w-28 shrink-0 text-end text-ui-sm text-foreground-subtle">
                {formatLibraryUpdatedAt(item.lastOpenedAt ?? item.updatedAt, locale)}
              </span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}
