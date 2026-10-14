import { useMemo, useState } from "react";
import { ArrowLeftIcon, SearchIcon } from "lucide-react";
import type { LibraryItem } from "@quin/services";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  formatLibraryBytes,
  resolveLibraryEntryIcon,
  resolveLibraryEntryIconColor,
  sortLibraryItemsByRecent,
} from "@/library/libraryPresentation.js";

/**
 * 「本地产物」列表页（对齐 WorkBuddy）：顶部「返回资料库」+ 类型过滤 + 搜索 +
 * 表格（名称 / 类型 / 更新时间 / 大小）。从左列「本地产物」进入；点条目打开预览。
 */

export interface LibraryLocalAssetsPageProps {
  items: readonly LibraryItem[];
  onBack: () => void;
  onOpenItem: (item: LibraryItem) => void;
}

export function LibraryTypeLabel({ ext }: { ext: string }) {
  const { intl } = useQuinIntl();
  const known =
    ext === "csv"
      ? intl.formatMessage({ id: "library.type.sheet" })
      : ext === "pdf"
        ? "PDF"
        : ext === "pptx"
          ? intl.formatMessage({ id: "library.type.slides" })
          : ext === "md" ||
              ext === "markdown" ||
              ext === "txt" ||
              ext === "log" ||
              ext === "json" ||
              ext === "html" ||
              ext === "htm" ||
              ext === "docx"
            ? intl.formatMessage({ id: "library.type.doc" })
            : intl.formatMessage({ id: "library.type.file" });
  return <>{known}</>;
}

export function LibraryLocalAssetsPage({
  items,
  onBack,
  onOpenItem,
}: LibraryLocalAssetsPageProps) {
  const { intl } = useQuinIntl();
  const [typeFilter, setTypeFilter] = useState("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortLibraryItemsByRecent(items).filter((item) => {
      if (q !== "" && !item.name.toLowerCase().includes(q)) return false;
      if (typeFilter === "all") return true;
      const docExts = ["md", "markdown", "txt", "log", "json", "html", "htm", "docx"];
      if (typeFilter === "doc") return docExts.includes(item.ext);
      if (typeFilter === "sheet") return item.ext === "csv";
      if (typeFilter === "pdf") return item.ext === "pdf";
      if (typeFilter === "slides") return item.ext === "pptx";
      return true;
    });
  }, [items, query, typeFilter]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto px-6 py-4">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-fit shrink-0"
        onClick={onBack}
        aria-label={intl.formatMessage({ id: "library.backToLibrary" })}
      >
        <ArrowLeftIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.backToLibrary" })}
      </Button>

      <div className="mt-4 flex shrink-0 items-center gap-3">
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="h-9 w-36 text-ui-base" aria-label={intl.formatMessage({ id: "library.filter.allTypes" })}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-ui-base">
              {intl.formatMessage({ id: "library.filter.allTypes" })}
            </SelectItem>
            <SelectItem value="doc" className="text-ui-base">
              {intl.formatMessage({ id: "library.type.doc" })}
            </SelectItem>
            <SelectItem value="sheet" className="text-ui-base">
              {intl.formatMessage({ id: "library.type.sheet" })}
            </SelectItem>
            <SelectItem value="pdf" className="text-ui-base">
              PDF
            </SelectItem>
            <SelectItem value="slides" className="text-ui-base">
              {intl.formatMessage({ id: "library.type.slides" })}
            </SelectItem>
          </SelectContent>
        </Select>
        <div className="relative min-w-0 flex-1 max-w-sm">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-foreground-subtle" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={intl.formatMessage({ id: "library.search.placeholder" })}
            className="h-9 pl-9 text-ui-base"
          />
        </div>
      </div>

      <table className="mt-3 w-full border-collapse text-ui-base">
        <thead>
          <tr className="border-b border-border text-start text-ui-sm text-foreground-subtle">
            <th className="py-2 pe-4 text-start font-medium">
              {intl.formatMessage({ id: "library.col.name" })}
            </th>
            <th className="py-2 pe-4 text-start font-medium">
              {intl.formatMessage({ id: "library.col.type" })}
            </th>
            <th className="py-2 pe-4 text-start font-medium">
              {intl.formatMessage({ id: "library.col.updated" })}
            </th>
            <th className="py-2 text-end font-medium">
              {intl.formatMessage({ id: "library.col.size" })}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => {
            const Icon = resolveLibraryEntryIcon({ kind: "item", ext: item.ext });
            const iconColor = resolveLibraryEntryIconColor({ kind: "item", ext: item.ext });
            return (
              <tr
                key={item.id}
                className="cursor-pointer border-b border-border/60 hover:bg-surface-hover"
                onClick={() => onOpenItem(item)}
              >
                <td className="py-2.5 pe-4">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className={`size-4 shrink-0 ${iconColor}`} aria-hidden="true" />
                    <span className="min-w-0 truncate text-foreground">{item.name}</span>
                  </span>
                </td>
                <td className="py-2.5 pe-4 text-foreground-subtle">
                  <LibraryTypeLabel ext={item.ext} />
                </td>
                <td className="py-2.5 pe-4 text-foreground-subtle">
                  {new Date(item.updatedAt).toLocaleDateString()}
                </td>
                <td className="py-2.5 text-end text-foreground-subtle">
                  {formatLibraryBytes(item.size)}
                </td>
              </tr>
            );
          })}
          {rows.length === 0 ? (
            <tr>
              <td colSpan={4} className="py-8 text-center text-foreground-subtle">
                {intl.formatMessage({ id: "library.empty.folders" })}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
