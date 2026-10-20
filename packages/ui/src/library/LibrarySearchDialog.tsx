import { useEffect, useMemo, useState } from "react";
import { XIcon } from "lucide-react";
import type { LibraryItem, LibrarySearchHit, LibraryTree } from "@quin/services";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command.js";
import { cn } from "@/components/lib/utils.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import {
  quickPickCommandClassName,
  quickPickDialogClassName,
  quickPickInputClassName,
  quickPickItemClassName,
  quickPickListClassName,
} from "@/quickpick/quickPickStyles.js";
import {
  resolveLibraryItemLocation,
  sortLibraryItemsByRecent,
} from "@/library/libraryViewModel.js";
import { LibraryFileIcon } from "@/library/preview/libraryFileIcon.js";

/** 搜索防抖：避免每次按键都打一次服务端检索。 */
const LIBRARY_SEARCH_DEBOUNCE_MS = 200;

/** 空查询时展示的最近浏览条数。 */
const LIBRARY_SEARCH_RECENT_LIMIT = 20;

export interface LibrarySearchDialogProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  tree: LibraryTree | null;
  search(query: string): Promise<readonly LibrarySearchHit[]>;
  onOpenItem(item: LibraryItem): void;
}

/**
 * 左栏「搜索」对应的 WorkBuddy 式搜索弹窗：
 * 空查询展示最近浏览，输入后防抖检索资料库；点击结果直接打开预览。
 */
export function LibrarySearchDialog({
  open,
  onOpenChange,
  tree,
  search,
  onOpenItem,
}: LibrarySearchDialogProps) {
  const { intl } = useQuinIntl();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<readonly LibrarySearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const trimmedQuery = query.trim();

  // 关闭后立即清空，下一次打开从「最近浏览」重新开始。
  useEffect(() => {
    if (open) return;
    setQuery("");
    setHits([]);
    setLoading(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (!trimmedQuery) {
      setHits([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      void search(trimmedQuery)
        .then((next) => {
          if (cancelled) return;
          setHits(next);
          setLoading(false);
        })
        .catch((error) => {
          logger.warn("[LibrarySearchDialog] 搜索失败", error);
          if (cancelled) return;
          setHits([]);
          setLoading(false);
        });
    }, LIBRARY_SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, search, trimmedQuery]);

  const recentItems = useMemo(
    () =>
      sortLibraryItemsByRecent(tree?.items ?? []).slice(0, LIBRARY_SEARCH_RECENT_LIMIT),
    [tree],
  );
  const rootLabel = intl.formatMessage({ id: "library.section.myFiles" });
  const results = trimmedQuery ? hits : null;
  const items = results ? results.map((hit) => hit.item) : recentItems;
  const showEmpty = !loading && items.length === 0;

  const heading = results
    ? intl.formatMessage({ id: "library.searchResultsTitle" })
    : intl.formatMessage({ id: "library.searchDialogRecent" });

  /** 子标题优先展示正文命中片段；普通最近浏览展示所在位置。 */
  const subtitleFor = (item: LibraryItem, index: number): string => {
    const snippet = results?.[index]?.snippet?.trim();
    return snippet || resolveLibraryItemLocation(tree, item, rootLabel);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title={intl.formatMessage({ id: "library.searchDocsTitle" })}
      description={intl.formatMessage({ id: "library.searchDocsPlaceholder" })}
      className={quickPickDialogClassName}
      showCloseButton={false}
    >
      <Command shouldFilter={false} className={cn(quickPickCommandClassName, "gap-0")}>
        <div className="relative">
          <CommandInput
            autoFocus
            value={query}
            onValueChange={setQuery}
            placeholder={intl.formatMessage({ id: "library.searchDocsPlaceholder" })}
            className={quickPickInputClassName}
            inputGroupClassName="pe-9"
          />
          <button
            type="button"
            aria-label={intl.formatMessage({ id: "library.searchDialogClose" })}
            className="absolute end-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
            onClick={() => onOpenChange(false)}
          >
            <XIcon className="size-3.5" />
          </button>
        </div>

        <CommandList className={quickPickListClassName}>
          <CommandGroup heading={heading}>
            {loading ? (
              <p className="px-3 py-4 text-center text-ui-sm text-foreground-subtle" role="status">
                {intl.formatMessage({ id: "library.preview.loading" })}
              </p>
            ) : null}
            {showEmpty ? (
              <CommandEmpty className="px-4 py-6 text-ui-sm text-foreground-subtle">
                {intl.formatMessage({
                  id: results ? "library.searchDialogNoResults" : "library.empty.recent",
                })}
              </CommandEmpty>
            ) : null}
            {items.map((item, index) => (
              <CommandItem
                key={item.id}
                value={`${item.name} ${item.id}`}
                className={cn(quickPickItemClassName, "min-h-11 gap-2.5")}
                onSelect={() => {
                  onOpenItem(item);
                  onOpenChange(false);
                }}
              >
                <LibraryFileIcon fileName={item.name} size={14} />
                <span className="flex min-w-0 flex-1 flex-col justify-center py-0.5">
                  <span className="truncate text-ui-base text-foreground">{item.name}</span>
                  <span className="truncate text-ui-xs text-foreground-subtlest">
                    {subtitleFor(item, index)}
                  </span>
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>

        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-border px-3 py-2 text-ui-xs text-foreground-subtlest">
          <ShortcutHint keys="↑ ↓" label={intl.formatMessage({ id: "library.searchDialogNavigate" })} />
          <ShortcutHint keys="↵" label={intl.formatMessage({ id: "library.searchDialogOpen" })} />
          <ShortcutHint keys="ESC" label={intl.formatMessage({ id: "library.searchDialogClose" })} />
        </div>
      </Command>
    </CommandDialog>
  );
}

/** 底部快捷键提示：键帽与说明用同一套弱化配色，避免抢过结果列表。 */
function ShortcutHint({ keys, label }: { keys: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <kbd className="rounded-sm bg-surface px-1.5 py-0.5 font-sans text-ui-xs text-foreground-subtle">
        {keys}
      </kbd>
      <span>{label}</span>
    </span>
  );
}
