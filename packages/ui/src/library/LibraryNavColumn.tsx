import { useState } from "react";
import {
  ChevronDown,
  Clock3,
  FileText,
  Folder,
  FolderUp,
  FileUp,
  Link2,
  ListPlus,
  Pencil,
  Plus,
  Search,
  Table,
  Trash2,
} from "lucide-react";
import type { LibraryEntry, LibraryItem, LibraryTree } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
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
import {
  formatLibraryBytes,
  resolveLibraryEntryIcon,
  resolveLibraryEntryIconColor,
} from "@/library/libraryPresentation.js";

/**
 * 资料库主视图的左列导航（WorkBuddy 布局）：搜索 / 最近 / 本地产物 三个导航行 +
 * 「我的资料」目录树。行样式与左侧主导航栏一致（h-9 / text-ui-base / size-4 图标）。
 * 纯渲染 + 命令转发，事实归 LibraryService（SPEC「状态所有者」）。
 */

export type LibraryNavView = "search" | "recent" | "items";

export interface LibraryNavColumnProps {
  tree: LibraryTree | null;
  activeNav: "recent" | "localAssets";
  renamingId: string | null;
  renameValue: string;
  folderOptions: ReadonlyArray<{ id: string; label: string; depth: number }>;
  visibleTreeRows: ReadonlyArray<{ entry: LibraryEntry; depth: number }>;
  rowLabels: {
    entryMenu: string;
    addToTask: string;
    preview: string;
    rename: string;
    newSubfolder: string;
    moveTo: string;
    delete: string;
  };
  onUploadFiles(): void;
  onUploadFolder(): void;
  onCreateDoc(): void;
  onCreateCsv(): void;
  onAddLink(): void;
  onCreateFolder(parentId: string): void;
  onOpenLocalAssets(): void;
  onViewRecent(): void;
  onOpenSearch(): void;
  onRenameChange(value: string): void;
  onRenameCommit(): void;
  onRenameCancel(): void;
  onToggleFolder(folderId: string): void;
  onOpenItem(item: LibraryItem): void;
  onBeginRename(entry: LibraryEntry): void;
  onAddToTask(entry: LibraryEntry): void;
  onDelete(entry: LibraryEntry): void;
  onMove(entryId: string, targetId: string): void;
  onPreview(entry: LibraryEntry): void;
}

export function LibraryNavColumn({
  tree,
  activeNav,
  renamingId,
  renameValue,
  folderOptions,
  visibleTreeRows,
  rowLabels,
  onUploadFiles,
  onUploadFolder,
  onCreateDoc,
  onCreateCsv,
  onAddLink,
  onCreateFolder,
  onOpenLocalAssets,
  onViewRecent,
  onOpenSearch,
  onRenameChange,
  onRenameCommit,
  onRenameCancel,
  onToggleFolder,
  onOpenItem,
  onBeginRename,
  onAddToTask,
  onDelete,
  onMove,
  onPreview,
}: LibraryNavColumnProps) {
  const { intl } = useQuinIntl();
  const [treeCollapsed, setTreeCollapsed] = useState(false);

  const navRows: Array<{
    key: "recent" | "localAssets";
    label: string;
    icon: typeof Clock3;
    action: () => void;
  }> = [
    {
      key: "recent",
      label: intl.formatMessage({ id: "library.tab.recent" }),
      icon: Clock3,
      action: onViewRecent,
    },
    {
      key: "localAssets",
      label: intl.formatMessage({ id: "library.tab.items" }),
      icon: Folder,
      action: onOpenLocalAssets,
    },
  ];

  return (
    <nav className="flex h-full min-h-0 w-72 shrink-0 flex-col border-r border-border bg-workspace-surface">
      <div className="shrink-0 px-4 pt-4 pb-3">
        <h1 className="text-ui-lg font-semibold text-foreground">
          {intl.formatMessage({ id: "library.title" })}
        </h1>
      </div>

      <div className="shrink-0 px-3">
        <button
          type="button"
          className="mb-0.5 flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-ui-base text-foreground-subtle transition-colors hover:bg-surface-hover hover:text-foreground"
          onClick={onOpenSearch}
        >
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 truncate">
            {intl.formatMessage({ id: "library.nav.search" })}
          </span>
        </button>
        {navRows.map((row) => {
          const Icon = row.icon;
          const active = activeNav === row.key;
          return (
            <button
              key={row.key}
              type="button"
              className={`mb-0.5 flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-ui-base transition-colors ${
                active
                  ? "bg-selected font-medium text-foreground"
                  : "text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
              }`}
              onClick={() => row.action()}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{row.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex shrink-0 items-center justify-between px-4 pt-1 pb-1">
        <button
          type="button"
          className="flex min-w-0 items-center gap-1.5 text-ui-base font-medium text-foreground-subtle hover:text-foreground"
          onClick={() => setTreeCollapsed((current) => !current)}
        >
          <ChevronDown
            aria-hidden="true"
            className={`size-4 shrink-0 transition-transform ${treeCollapsed ? "-rotate-90" : ""}`}
          />
          {intl.formatMessage({ id: "library.rootName" })}
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={intl.formatMessage({ id: "library.createMenu" })}
            title={intl.formatMessage({ id: "library.createMenu" })}
            className="rounded-md p-1 text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
          >
            <Plus className="size-4" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem onSelect={onCreateDoc} className="gap-2">
              <FileText className="size-4 text-emerald-500" />
              {intl.formatMessage({ id: "library.create.doc" })}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onCreateCsv} className="gap-2">
              <Table className="size-4 text-emerald-500" />
              {intl.formatMessage({ id: "library.create.csv" })}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                if (tree) onCreateFolder(tree.rootFolderId);
              }}
              className="gap-2"
            >
              <Folder className="size-4 text-[#ffd254]" />
              {intl.formatMessage({ id: "library.newFolder" })}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="gap-2">
                <FolderUp className="size-4" />
                {intl.formatMessage({ id: "library.uploadAndImport" })}
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="w-44">
                <DropdownMenuItem onSelect={onUploadFiles} className="gap-2">
                  <FileUp className="size-4" />
                  {intl.formatMessage({ id: "library.upload.files" })}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onUploadFolder} className="gap-2">
                  <FolderUp className="size-4" />
                  {intl.formatMessage({ id: "library.upload.folder" })}
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem onSelect={onAddLink} className="gap-2">
              <Link2 className="size-4" />
              {intl.formatMessage({ id: "library.addLink" })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        {treeCollapsed
          ? null
          : visibleTreeRows.map((row) => {
              const Icon = resolveLibraryEntryIcon(row.entry);
              const iconColor = resolveLibraryEntryIconColor(row.entry);
              const isRenaming = renamingId === row.entry.id;
              return (
                <div
                  key={`${row.entry.kind}:${row.entry.id}`}
                  className="group flex h-9 min-w-0 items-center gap-2.5 rounded-lg pr-1 hover:bg-surface-hover"
                  style={{ paddingLeft: `${row.depth * 16 + 10}px` }}
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    onClick={() => {
                      if (row.entry.kind === "folder") onToggleFolder(row.entry.id);
                      else onOpenItem(row.entry);
                    }}
                  >
                    <Icon className="size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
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
                        className="h-7"
                      />
                    ) : (
                      <span className="min-w-0 truncate text-ui-base text-foreground">
                        {row.entry.name}
                      </span>
                    )}
                  </button>
                  {row.entry.kind === "item" ? (
                    <span className="shrink-0 text-ui-xs text-foreground-subtle">
                      {formatLibraryBytes(row.entry.size)}
                    </span>
                  ) : null}
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={rowLabels.entryMenu}
                      className="rounded-md p-1 opacity-0 group-hover:opacity-100 hover:bg-surface-hover"
                    >
                      <span
                        aria-hidden="true"
                        className="text-ui-sm leading-none text-foreground-subtle"
                      >
                        ⋯
                      </span>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      {row.entry.kind === "item" ? (
                        <DropdownMenuItem onSelect={() => onAddToTask(row.entry)} className="gap-2">
                          <ListPlus className="size-3.5" />
                          {rowLabels.addToTask}
                        </DropdownMenuItem>
                      ) : null}
                      {row.entry.kind === "item" ? (
                        <DropdownMenuItem onSelect={() => onPreview(row.entry)}>
                          {rowLabels.preview}
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuItem onSelect={() => onBeginRename(row.entry)} className="gap-2">
                        <Pencil className="size-3.5" />
                        {rowLabels.rename}
                      </DropdownMenuItem>
                      {row.entry.kind === "folder" ? (
                        <DropdownMenuItem onSelect={() => onCreateFolder(row.entry.id)}>
                          {rowLabels.newSubfolder}
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger className="gap-2">
                          {rowLabels.moveTo}
                        </DropdownMenuSubTrigger>
                        <DropdownMenuSubContent className="max-h-64 overflow-y-auto">
                          {folderOptions
                            .filter((option) => option.id !== row.entry.id)
                            .map((option) => (
                              <DropdownMenuItem
                                key={option.id}
                                onSelect={() => onMove(row.entry.id, option.id)}
                              >
                                <span
                                  style={{ paddingLeft: `${option.depth * 12}px` }}
                                  className="truncate"
                                >
                                  {option.label}
                                </span>
                              </DropdownMenuItem>
                            ))}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="gap-2 text-destructive"
                        onSelect={() => onDelete(row.entry)}
                      >
                        <Trash2 className="size-3.5" />
                        {rowLabels.delete}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              );
            })}
      </div>
    </nav>
  );
}
