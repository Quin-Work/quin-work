import { CheckIcon, ChevronDownIcon, FilterIcon } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import {
  LIBRARY_FILE_TYPE_FILTERS,
  type LibraryFileTypeFilter,
} from "@/library/libraryFileCategory.js";

/**
 * 资料库列表工具栏（WorkBuddy 布局）：左侧类型筛选，右侧收藏开关。
 * 搜索走左栏的独立弹窗；新建 / 上传入口只保留在左栏目录树，不在列表标题区重复展示。
 */
export interface LibraryToolbarProps {
  filter: LibraryFileTypeFilter;
  onFilterChange(value: LibraryFileTypeFilter): void;
  favoritesOnly: boolean;
  onFavoritesOnlyChange(value: boolean): void;
}

export function LibraryToolbar({
  filter,
  onFilterChange,
  favoritesOnly,
  onFavoritesOnlyChange,
}: LibraryToolbarProps) {
  const { intl } = useQuinIntl();
  const activeFilter =
    LIBRARY_FILE_TYPE_FILTERS.find((item) => item.value === filter) ?? LIBRARY_FILE_TYPE_FILTERS[0]!;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-border px-4 py-2.5">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="gap-1.5">
            <FilterIcon className="size-3.5" />
            {intl.formatMessage({ id: activeFilter.labelId })}
            <ChevronDownIcon className="size-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {LIBRARY_FILE_TYPE_FILTERS.map((item) => (
            <DropdownMenuItem key={item.value} onSelect={() => onFilterChange(item.value)}>
              <span className="flex-1">{intl.formatMessage({ id: item.labelId })}</span>
              {filter === item.value ? <CheckIcon className="size-3.5" /> : null}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <label className="flex shrink-0 items-center gap-1.5 text-ui-sm text-foreground-subtle">
        <Checkbox
          checked={favoritesOnly}
          onCheckedChange={(value) => onFavoritesOnlyChange(value === true)}
          aria-label={intl.formatMessage({ id: "library.favorites" })}
        />
        {intl.formatMessage({ id: "library.favorites" })}
      </label>
    </div>
  );
}
