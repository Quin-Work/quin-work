import { useEffect, useMemo, useRef, useState } from "react";
import { SearchIcon } from "lucide-react";
import type { LibraryItem } from "@luan/services";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.js";
import { Input } from "@/components/ui/input.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { LibraryEmptyHint } from "@/library/LibraryItemLists.js";
import {
  resolveLibraryEntryIcon,
  resolveLibraryEntryIconColor,
  sortLibraryItemsByRecent,
} from "@/library/libraryPresentation.js";

/**
 * 资料库搜索弹窗（对齐 WorkBuddy「搜索文档」与左侧栏命令中心交互）：
 * 居中 Dialog + 输入实时过滤（名称与稳定文本全文）+「最近浏览」缺省列表 +
 * ↑↓ 选择 / Enter 打开 / Esc 关闭。选中条目交给主视图打开预览。
 */

export interface LibrarySearchDialogProps {
  open: boolean;
  items: readonly LibraryItem[];
  /** 全文检索（名称 + 稳定文本），由主视图转发 LibraryService.searchLibrary。 */
  search: (query: string) => Promise<LibraryItem[]>;
  onClose: () => void;
  onSelect: (item: LibraryItem) => void;
}

export function LibrarySearchDialog({
  open,
  items,
  search,
  onClose,
  onSelect,
}: LibrarySearchDialogProps) {
  const { intl } = useLuanIntl();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  const recentItems = useMemo(() => sortLibraryItemsByRecent(items).slice(0, 8), [items]);
  const [searchedItems, setSearchedItems] = useState<readonly LibraryItem[]>([]);
  const searching = query.trim() !== "";

  // 全文检索走服务（名称 + 稳定文本），250ms 防抖；空 query 时回到「最近浏览」。
  useEffect(() => {
    if (!open || !searching) {
      setSearchedItems([]);
      return;
    }
    let cancelled = false;
    const handle = setTimeout(() => {
      void search(query)
        .then((found) => {
          if (!cancelled) setSearchedItems(found);
        })
        .catch(() => {
          if (!cancelled) setSearchedItems([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [open, search, query, searching]);

  const results = searching ? searchedItems : recentItems;

  useEffect(() => {
    setActiveIndex((current) => Math.min(current, Math.max(0, results.length - 1)));
  }, [results.length]);

  const commitSelect = (item: LibraryItem): void => {
    onSelect(item);
    onClose();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => (results.length === 0 ? 0 : (current + 1) % results.length));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) =>
        results.length === 0 ? 0 : (current - 1 + results.length) % results.length,
      );
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const item = results[activeIndex];
      if (item) commitSelect(item);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <DialogContent showCloseButton={false} className="flex max-h-[70vh] min-h-[420px] w-[min(34rem,90vw)] max-w-none flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>{intl.formatMessage({ id: "library.searchDocsTitle" })}</DialogTitle>
          <DialogDescription>
            {intl.formatMessage({ id: "library.searchDocsTitle" })}
          </DialogDescription>
        </DialogHeader>
        {/* 对齐左侧栏命令中心：圆角矩形边框输入框，无独立关闭按钮（Esc 关闭）。 */}
        <div className="shrink-0 px-4 pt-3">
          <div className="flex h-10 items-center gap-2.5 rounded-lg border border-input-border bg-input px-3 transition-colors hover:border-input-border-hover focus-within:border-input-border-focused focus-within:bg-input-focused">
            <SearchIcon className="size-4 shrink-0 text-foreground-subtlest" aria-hidden="true" />
            <Input
              ref={inputRef}
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={intl.formatMessage({ id: "library.searchDocsPlaceholder" })}
              className="h-auto min-w-0 flex-1 border-none bg-transparent p-0 text-ui-base leading-5 text-foreground shadow-none focus-visible:ring-0"
            />
          </div>
        </div>

        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
          {query.trim() === "" ? (
            <p className="px-2 pb-1.5 text-ui-sm font-medium text-foreground-subtle">
              {intl.formatMessage({ id: "library.searchDialogRecent" })}
            </p>
          ) : null}
          {results.length === 0 ? (
            searching ? (
              <LibraryEmptyHint textId="library.empty.search" />
            ) : (
              <LibraryEmptyHint textId="library.empty.folders" />
            )
          ) : (
            results.map((item, index) => {
              const Icon = resolveLibraryEntryIcon({ kind: "item", ext: item.ext });
              const iconColor = resolveLibraryEntryIconColor({ kind: "item", ext: item.ext });
              const active = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-active={active || undefined}
                  className={`flex w-full min-w-0 items-center gap-3 rounded-lg px-2.5 py-2 text-left ${
                    active ? "bg-selected" : "hover:bg-surface-hover"
                  }`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => commitSelect(item)}
                >
                  <Icon className={`size-4 shrink-0 ${iconColor}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-ui-base text-foreground">
                    {item.name}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex shrink-0 items-center gap-4 border-t border-border px-4 py-2 text-ui-sm text-foreground-subtle">
          <span>↑↓ {intl.formatMessage({ id: "library.searchDialogNavigate" })}</span>
          <span>↵ {intl.formatMessage({ id: "library.searchDialogOpen" })}</span>
          <span>Esc {intl.formatMessage({ id: "library.searchDialogClose" })}</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
