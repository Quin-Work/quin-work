import {
  FolderPlusIcon,
  ListPlusIcon,
  MoreVerticalIcon,
  PencilIcon,
  FolderOutputIcon,
  Trash2Icon,
} from "lucide-react";
import type { LibraryEntry } from "@luan/services";
import { Button } from "@/components/ui/button.js";
import { Input } from "@/components/ui/input.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { formatLibraryBytes, resolveLibraryEntryIcon } from "@/library/libraryPresentation.js";

/** 目录树行：图标 + 名称/重命名输入 + 大小 + ⋯ 操作菜单（添加到任务/预览/重命名/移动/删除）。 */

export interface LibraryEntryRowProps {
  entry: LibraryEntry;
  depth: number;
  isRenaming: boolean;
  renameValue: string;
  folderOptions: ReadonlyArray<{ id: string; label: string; depth: number }>;
  labels: {
    entryMenu: string;
    addToTask: string;
    preview: string;
    rename: string;
    newSubfolder: string;
    moveTo: string;
    delete: string;
  };
  onRenameChange(value: string): void;
  onRenameCommit(): void;
  onRenameCancel(): void;
  onActivate(): void;
  onPreview(): void;
  onBeginRename(): void;
  onCreateSubfolder(): void;
  onAddToTask(): void;
  onDelete(): void;
  onMove(targetId: string): void;
}

export function LibraryEntryRow({
  entry,
  depth,
  isRenaming,
  renameValue,
  folderOptions,
  labels,
  onRenameChange,
  onRenameCommit,
  onRenameCancel,
  onActivate,
  onPreview,
  onBeginRename,
  onCreateSubfolder,
  onAddToTask,
  onDelete,
  onMove,
}: LibraryEntryRowProps) {
  const Icon = resolveLibraryEntryIcon(entry);
  return (
    <div
      className="group flex h-8 min-w-0 items-center gap-1 rounded-lg pr-1 hover:bg-surface-hover"
      style={{ paddingLeft: `${depth * 14 + 8}px` }}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
        onClick={onActivate}
      >
        <Icon className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
        {isRenaming ? (
          <Input
            autoFocus
            value={renameValue}
            onChange={(event) => onRenameChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") onRenameCommit();
              if (event.key === "Escape") onRenameCancel();
            }}
            onBlur={onRenameCommit}
            className="h-6"
          />
        ) : (
          <span className="min-w-0 truncate text-ui-sm text-foreground">{entry.name}</span>
        )}
      </button>
      {entry.kind === "item" ? (
        <span className="shrink-0 text-ui-xs text-foreground-subtle">
          {formatLibraryBytes(entry.size)}
        </span>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={labels.entryMenu}
            className="shrink-0 opacity-0 group-hover:opacity-100"
          >
            <MoreVerticalIcon className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onSelect={onAddToTask}>
            <ListPlusIcon className="size-3.5" />
            {labels.addToTask}
          </DropdownMenuItem>
          {entry.kind === "item" ? (
            <DropdownMenuItem onSelect={onPreview}>{labels.preview}</DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={onBeginRename}>
            <PencilIcon className="size-3.5" />
            {labels.rename}
          </DropdownMenuItem>
          {entry.kind === "folder" ? (
            <DropdownMenuItem onSelect={onCreateSubfolder}>
              <FolderPlusIcon className="size-3.5" />
              {labels.newSubfolder}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="gap-2">
              <FolderOutputIcon className="size-3.5" />
              {labels.moveTo}
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="max-h-64 overflow-y-auto">
              {folderOptions
                .filter((option) => option.id !== entry.id)
                .map((option) => (
                  <DropdownMenuItem key={option.id} onSelect={() => onMove(option.id)}>
                    <span style={{ paddingLeft: `${option.depth * 12}px` }} className="truncate">
                      {option.label}
                    </span>
                  </DropdownMenuItem>
                ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive" onSelect={onDelete}>
            <Trash2Icon className="size-3.5" />
            {labels.delete}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
