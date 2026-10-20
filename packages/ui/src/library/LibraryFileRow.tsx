import type { ReactNode } from "react";
import {
  CloudUploadIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FolderOpenIcon,
  MoreHorizontalIcon,
  Share2Icon,
  StarIcon,
  UsersIcon,
} from "lucide-react";
import type { LibraryFolder, LibraryItem } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Checkbox } from "@/components/ui/checkbox.js";
import { Input } from "@/components/ui/input.js";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.js";
import { LibraryFileIcon } from "@/library/preview/libraryFileIcon.js";
import { inferLibraryFileCategory } from "@/library/libraryFileCategory.js";
import { formatLibraryBytes, formatLibraryUpdatedAt } from "@/library/libraryViewModel.js";

/** 文件行 ⋯ 菜单可触发的操作。 */
export type LibraryFileRowAction =
  | "preview"
  | "rename"
  | "move"
  | "delete"
  | "addToTask"
  | "share"
  | "openExternal"
  | "copyLink"
  | "toggleFavorite"
  | "newSubfolder"
  | "uploadToCloud"
  | "reveal";

export interface LibraryFileRowProps {
  item: LibraryItem;
  /** 搜索命中片段；有值时显示在文件名下方（单行截断）。 */
  snippet?: string;
  selected: boolean;
  isRenaming: boolean;
  renameValue: string;
  onRenameChange(value: string): void;
  onRenameCommit(): void;
  onRenameCancel(): void;
  onToggleSelect(): void;
  onOpen(): void;
  onAction(action: LibraryFileRowAction, targetFolderId?: string): void;
}

/**
 * 文件行：多选框 + 图标 + 名称/重命名输入 + 类型 + 大小 + 更新时间 + 体积 + ⋯ 菜单。
 * 类型列文案统一走 i18n；archive 可正常显示，筛选归入 other（见 libraryViewModel）。
 */
export function LibraryFileRow({
  item,
  snippet,
  selected,
  isRenaming,
  renameValue,
  onRenameChange,
  onRenameCommit,
  onRenameCancel,
  onToggleSelect,
  onOpen,
  onAction,
}: LibraryFileRowProps) {
  const { intl, locale } = useQuinIntl();
  return (
    <div
      className={
        snippet
          ? "group flex min-h-9 items-center gap-2 border-b border-border/60 px-4 py-1 hover:bg-surface-hover"
          : "group flex h-9 items-center gap-2 border-b border-border/60 px-4 hover:bg-surface-hover"
      }
    >
      <Checkbox checked={selected} onCheckedChange={onToggleSelect} aria-label={item.name} />
      <LibraryFileIcon fileName={item.name} size={14} />
      <div className="min-w-0 flex-1">
        {isRenaming ? (
          <Input
            autoFocus
            aria-label={intl.formatMessage({ id: "library.menu.rename" })}
            value={renameValue}
            onChange={(event) => onRenameChange(event.target.value)}
            onBlur={onRenameCommit}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onRenameCommit();
              }
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                onRenameCancel();
              }
            }}
            className="h-6 max-w-64"
          />
        ) : (
          <button
            type="button"
            className="block w-full truncate rounded-sm text-left text-ui-base text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            onClick={onOpen}
          >
            {item.name}
          </button>
        )}
        {!isRenaming && snippet ? (
          <span className="block truncate text-ui-xs text-foreground-subtle" title={snippet}>
            {snippet}
          </span>
        ) : null}
      </div>
      <span className="w-20 shrink-0 truncate text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: `library.fileType.${inferLibraryFileCategory(item.ext)}` })}
      </span>
      <span className="w-16 shrink-0 text-ui-sm text-foreground-subtle">
        {intl.formatMessage({ id: "library.author.local" })}
      </span>
      <span className="w-24 shrink-0 text-ui-sm text-foreground-subtle">
        {formatLibraryUpdatedAt(item.updatedAt, locale)}
      </span>
      <span className="w-16 shrink-0 text-ui-sm text-foreground-subtle">
        {formatLibraryBytes(item.size)}
      </span>
      <button
        type="button"
        aria-label={intl.formatMessage({ id: "library.menu.uploadToCloud" })}
        title={intl.formatMessage({ id: "library.menu.uploadToCloud" })}
        className="grid size-7 shrink-0 place-items-center rounded text-foreground-subtle opacity-0 hover:bg-surface-hover hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring group-hover:opacity-100"
        onClick={() => onAction("uploadToCloud")}
      >
        <CloudUploadIcon className="size-4" />
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={intl.formatMessage({ id: "library.entryMenu" })}
            className="grid size-7 shrink-0 place-items-center rounded text-foreground-subtle opacity-0 hover:bg-surface-hover focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring group-hover:opacity-100"
          >
            <MoreHorizontalIcon className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled onSelect={() => onAction("uploadToCloud")}>
            <CloudUploadIcon className="size-3.5" />
            {intl.formatMessage({ id: "library.menu.uploadToCloud" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onAction("addToTask")}>
            <UsersIcon className="size-3.5" />
            {intl.formatMessage({ id: "library.addToTask" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onAction("reveal")}>
            <FolderOpenIcon className="size-3.5" />
            {intl.formatMessage({ id: "library.menu.openFolder" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onAction("share")}>
            <Share2Icon className="size-3.5" />
            {intl.formatMessage({ id: "library.menu.shareToFriend" })}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onAction("toggleFavorite")}>
            <StarIcon className="size-3.5" {...(item.favorite ? { fill: "currentColor" } : {})} />
            {intl.formatMessage({
              id: item.favorite ? "library.menu.unfavorite" : "library.menu.favorite",
            })}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** 文件夹分组行：折叠箭头 + 文件夹图标 + 名称 + 条目数。 */
export function LibraryFolderRow({
  folder,
  count,
  onOpen,
  onToggleCollapse,
  collapsed,
  isRenaming = false,
  renameValue = "",
  onRenameChange,
  onRenameCommit,
  onRenameCancel,
  actions,
}: {
  folder: LibraryFolder;
  count: number;
  collapsed: boolean;
  onOpen(): void;
  onToggleCollapse(): void;
  /** 右键「重命名」后原位替换为输入框；与文件行共用主视图的重命名状态。 */
  isRenaming?: boolean;
  renameValue?: string;
  onRenameChange?(value: string): void;
  onRenameCommit?(): void;
  onRenameCancel?(): void;
  /** 右侧 ... 与 + 菜单。 */
  actions?: ReactNode;
}) {
  const { intl } = useQuinIntl();
  return (
    <div className="group flex h-9 items-center gap-2 border-b border-border/60 px-4 text-ui-base text-foreground hover:bg-surface-hover">
      <button
        type="button"
        aria-label={intl.formatMessage({
          id: collapsed ? "library.folder.expand" : "library.folder.collapse",
        })}
        aria-expanded={!collapsed}
        className="grid size-5 place-items-center"
        onClick={onToggleCollapse}
      >
        {collapsed ? (
          <ChevronRightIcon className="size-3.5" />
        ) : (
          <ChevronDownIcon className="size-3.5" />
        )}
      </button>
      <LibraryFileIcon fileName={folder.name} isFolder size={14} />
      {isRenaming ? (
        <Input
          autoFocus
          aria-label={intl.formatMessage({ id: "library.menu.rename" })}
          value={renameValue}
          onChange={(event) => onRenameChange?.(event.target.value)}
          onBlur={() => onRenameCommit?.()}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onRenameCommit?.();
            }
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              onRenameCancel?.();
            }
          }}
          className="h-6 max-w-64 flex-1"
        />
      ) : (
        <button type="button" className="min-w-0 flex-1 truncate text-left" onClick={onOpen}>
          {folder.name}
        </button>
      )}
      <span className="text-ui-sm text-foreground-subtlest">{count}</span>
      {actions ? <div className="flex items-center gap-0.5">{actions}</div> : null}
    </div>
  );
}
