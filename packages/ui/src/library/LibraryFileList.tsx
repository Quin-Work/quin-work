import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon } from "lucide-react";
import type {
  LibrarySort,
  LibrarySortField,
  LibraryFileGroup,
} from "@/library/libraryViewModel.js";
import type { LibraryEntry, LibraryFolder, LibraryItem } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import {
  LibraryEntryContextMenu,
  type LibraryEntryMenuAction,
} from "@/library/LibraryEntryContextMenu.js";
import {
  LibraryFileRow,
  LibraryFolderRow,
  type LibraryFileRowAction,
} from "@/library/LibraryFileRow.js";
import { CreateMenu, EntryActionsMenu } from "@/library/LibraryNavParts.js";

/** 列表顶部文件夹行所需的渲染数据。 */
export interface LibraryFolderListEntry {
  readonly folder: LibraryFolder;
  readonly count: number;
}

export interface LibraryFileListProps {
  groups: readonly LibraryFileGroup[];
  /** 搜索命中片段：key 为条目 id，普通列表可不传。 */
  snippets?: ReadonlyMap<string, string>;
  selectedIds: ReadonlySet<string>;
  sort: LibrarySort;
  onSortChange(field: LibrarySortField): void;
  onOpenItem(item: LibraryItem): void;
  onToggleSelect(itemId: string): void;
  onOpenFolder(folderId: string): void;
  onAction(item: LibraryItem, action: LibraryFileRowAction, targetFolderId?: string): void;
  /** 文件夹行右键菜单动作；由主视图统一编排（重命名 / 新建子文件夹 / 移动 / 删除等）。 */
  onEntryAction?(
    entry: LibraryEntry,
    action: LibraryEntryMenuAction,
    targetFolderId?: string,
  ): void;
  folderOptions: ReadonlyArray<{ id: string; label: string; depth: number }>;
  /** 文件夹行右侧 + 菜单（与左栏一致）。 */
  onCreateDoc?(parentId?: string): void;
  onCreateCsv?(parentId?: string): void;
  onCreateFolder?(parentId: string): void;
  onUploadFiles?(parentId?: string): void;
  onUploadFolder?(parentId?: string): void;
  onAddLink?(parentId?: string): void;
  /** 列表顶部的文件夹行；Task 8 按当前视图传入。 */
  folders?: readonly LibraryFolderListEntry[];
  /** 已折叠的文件夹 id，用于文件夹行箭头状态。 */
  collapsedFolderIds?: ReadonlySet<string>;
  onToggleFolder?(folderId: string): void;
  /** 空列表文案；默认搜索空态，Task 8 可传 recent / items 文案。 */
  emptyTextId?: string;
  renamingId: string | null;
  renameValue: string;
  onRenameChange(value: string): void;
  onRenameCommit(): void;
  onRenameCancel(): void;
}

const EMPTY_FOLDER_IDS: ReadonlySet<string> = new Set();

/** 当前排序字段的 `aria-sort` 值，其余列固定为 `none`。 */
function ariaSortValue(sort: LibrarySort, field: LibrarySortField): "ascending" | "descending" | "none" {
  if (sort.field !== field) return "none";
  return sort.order === "asc" ? "ascending" : "descending";
}

/** 可排序列头：点击切换排序字段，当前字段显示升降序箭头。 */
function SortHeader({
  label,
  field,
  sort,
  onSortChange,
}: {
  label: string;
  field: LibrarySortField;
  sort: LibrarySort;
  onSortChange(field: LibrarySortField): void;
}) {
  const active = sort.field === field;
  const Arrow = sort.order === "asc" ? ArrowUpIcon : ArrowDownIcon;
  return (
    <button
      type="button"
      className="flex items-center gap-1 text-ui-sm font-medium text-foreground-subtle hover:text-foreground"
      onClick={() => onSortChange(field)}
    >
      {label}
      {active ? <Arrow className="size-3 shrink-0" aria-hidden="true" /> : null}
    </button>
  );
}

/**
 * 文件列表：固定表头 + 按文件夹分组 + 文件行。
 * 分组标题可点击进入对应文件夹；分组为空时展示搜索空态。
 */
export function LibraryFileList({
  groups,
  snippets,
  selectedIds,
  sort,
  onSortChange,
  onOpenItem,
  onToggleSelect,
  onOpenFolder,
  onAction,
  onEntryAction,
  folderOptions,
  onCreateDoc,
  onCreateCsv,
  onCreateFolder,
  onUploadFiles,
  onUploadFolder,
  onAddLink,
  folders = [],
  collapsedFolderIds = EMPTY_FOLDER_IDS,
  onToggleFolder,
  emptyTextId = "library.empty.search",
  renamingId,
  renameValue,
  onRenameChange,
  onRenameCommit,
  onRenameCancel,
}: LibraryFileListProps) {
  const { intl } = useQuinIntl();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div role="row" className="sticky top-0 z-10 flex h-9 items-center gap-2 border-b border-border bg-background px-4">
        <span className="size-4 shrink-0" />
        {/* 与文件行的彩色图标同宽，保证类型 / 更新人 / 更新时间列左右对齐。 */}
        <span className="size-4 shrink-0" aria-hidden="true" />
        <span role="columnheader" aria-sort={ariaSortValue(sort, "name")} className="min-w-0 flex-1">
          <SortHeader label={intl.formatMessage({ id: "library.col.name" })} field="name" sort={sort} onSortChange={onSortChange} />
        </span>
        <span role="columnheader" aria-sort={ariaSortValue(sort, "type")} className="w-20 shrink-0">
          <SortHeader label={intl.formatMessage({ id: "library.col.type" })} field="type" sort={sort} onSortChange={onSortChange} />
        </span>
        <span role="columnheader" className="w-16 shrink-0 text-ui-sm text-foreground-subtlest">
          {intl.formatMessage({ id: "library.col.author" })}
        </span>
        <span role="columnheader" aria-sort={ariaSortValue(sort, "updatedAt")} className="w-24 shrink-0">
          <SortHeader label={intl.formatMessage({ id: "library.col.updated" })} field="updatedAt" sort={sort} onSortChange={onSortChange} />
        </span>
        <span role="columnheader" aria-sort={ariaSortValue(sort, "size")} className="w-16 shrink-0">
          <SortHeader label={intl.formatMessage({ id: "library.col.size" })} field="size" sort={sort} onSortChange={onSortChange} />
        </span>
        {/* 文件行尾部有两个 28px 图标按钮；预留同等宽度，固定列才能与行对齐。 */}
        <span className="w-16 shrink-0" aria-hidden="true" />
      </div>
      {folders.map(({ folder, count }) => (
        <LibraryEntryContextMenu
          key={folder.id}
          entryKind="folder"
          folderOptions={folderOptions}
          onAction={(action, targetFolderId) =>
            onEntryAction?.({ kind: "folder", ...folder }, action, targetFolderId)
          }
        >
          {/* ContextMenuTrigger asChild 需要能接收 onContextMenu 的原生元素，
              自定义组件不会自动透传 Radix 注入的 props，因此用 div 包一层。 */}
          <div>
            <LibraryFolderRow
              folder={folder}
              count={count}
              collapsed={collapsedFolderIds.has(folder.id)}
              onOpen={() => onOpenFolder(folder.id)}
              onToggleCollapse={() => onToggleFolder?.(folder.id)}
              isRenaming={renamingId === folder.id}
              renameValue={renameValue}
              onRenameChange={onRenameChange}
              onRenameCommit={onRenameCommit}
              onRenameCancel={onRenameCancel}
              actions={
                <>
                  <EntryActionsMenu
                    entryKind="folder"
                    folderOptions={folderOptions}
                    onAction={(action, targetFolderId) =>
                      onEntryAction?.({ kind: "folder", ...folder }, action, targetFolderId)
                    }
                  />
                  <CreateMenu
                    ariaLabel={intl.formatMessage({ id: "library.createMenu" })}
                    revealOnHover
                    rootAvailable
                    rootFolderId={folder.id}
                    onCreateDoc={() => onCreateDoc?.(folder.id)}
                    onCreateCsv={() => onCreateCsv?.(folder.id)}
                    onCreateFolder={onCreateFolder}
                    onUploadFiles={() => onUploadFiles?.(folder.id)}
                    onUploadFolder={() => onUploadFolder?.(folder.id)}
                    onAddLink={() => onAddLink?.(folder.id)}
                  />
                </>
              }
            />
          </div>
        </LibraryEntryContextMenu>
      ))}
      {groups.map((group) => (
        <section key={group.key}>
          <div className="flex h-9 items-center gap-2 bg-surface/60 px-4 text-ui-sm font-medium text-foreground-subtle">
            <ChevronDownIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onOpenFolder(group.key)}>
              {group.label}
            </button>
            <span className="rounded-full bg-surface-hover px-1.5 py-0.5 text-ui-xs text-foreground-subtle">
              {intl.formatMessage(
                { id: "library.group.count" },
                { count: String(group.items.length) },
              )}
            </span>
          </div>
          {group.items.map((item) => {
            const snippet = snippets?.get(item.id);
            return (
              <LibraryFileRow
                key={item.id}
                item={item}
                {...(snippet ? { snippet } : {})}
                selected={selectedIds.has(item.id)}
                isRenaming={renamingId === item.id}
                renameValue={renameValue}
                onRenameChange={onRenameChange}
                onRenameCommit={onRenameCommit}
                onRenameCancel={onRenameCancel}
                onToggleSelect={() => onToggleSelect(item.id)}
                onOpen={() => onOpenItem(item)}
                onAction={(action, targetFolderId) => onAction(item, action, targetFolderId)}
              />
            );
          })}
        </section>
      ))}
      {groups.length === 0 ? (
        <p className="px-4 py-8 text-center text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: emptyTextId })}
        </p>
      ) : null}
    </div>
  );
}
