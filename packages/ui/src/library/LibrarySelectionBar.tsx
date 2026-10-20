import { Trash2Icon, MoveIcon, ListPlusIcon, XIcon } from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import type { LibraryFolderOption } from "@/library/LibraryEntryContextMenu.js";

/**
 * 多选操作栏：显示已选数量，并提供移动、添加到任务、删除与清除选择。
 * 未选中任何条目时整体不渲染。
 */
export function LibrarySelectionBar({
  count,
  folderOptions,
  onMove,
  onDelete,
  onAddToTask,
  onClear,
}: {
  count: number;
  /** 「移动到」子菜单的候选文件夹。 */
  folderOptions: readonly LibraryFolderOption[];
  onMove(targetFolderId: string): void;
  onDelete(): void;
  onAddToTask(): void;
  onClear(): void;
}) {
  const { intl } = useQuinIntl();
  if (count === 0) return null;
  return (
    <div className="flex shrink-0 items-center gap-2 border-t border-border bg-surface px-4 py-2">
      <span className="text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "library.selection.count" }, { count: String(count) })}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="sm">
            <MoveIcon className="size-3.5" />
            {intl.formatMessage({ id: "library.menu.moveTo" })}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
          {folderOptions.map((folder) => (
            <DropdownMenuItem
              key={folder.id}
              style={{ paddingInlineStart: `${8 + folder.depth * 12}px` }}
              onSelect={() => onMove(folder.id)}
            >
              {folder.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button type="button" variant="ghost" size="sm" onClick={onAddToTask}>
        <ListPlusIcon className="size-3.5" />
        {intl.formatMessage({ id: "library.addToTask" })}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onDelete}>
        <Trash2Icon className="size-3.5" />
        {intl.formatMessage({ id: "library.menu.delete" })}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="ms-auto"
        aria-label={intl.formatMessage({ id: "library.selection.clear" })}
        onClick={onClear}
      >
        <XIcon className="size-3.5" />
      </Button>
    </div>
  );
}
