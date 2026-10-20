import { useState, type ReactNode } from "react";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  Clock3Icon,
  FolderOpenIcon,
  PlusIcon,
  SearchIcon,
  UsersIcon,
} from "lucide-react";
import type { LibraryEntry, LibraryFolder, LibraryItem, LibraryTree } from "@quin/services";
import { Input } from "@/components/ui/input.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { countLibraryTreeItems } from "@/library/libraryViewModel.js";
import type {
  LibraryEntryMenuAction,
  LibraryFolderOption,
} from "@/library/LibraryEntryContextMenu.js";
import { CreateMenu, EntryActionsMenu, NavRow } from "@/library/LibraryNavParts.js";
import { LibraryFileIcon } from "@/library/preview/libraryFileIcon.js";
import { cn } from "@/components/lib/utils.js";

/**
 * 资料库内部左栏（WorkBuddy 布局）：搜索 / 最近 / 本地产物三个导航行 +
 * 「我的资料」目录树 + 底部「团队空间」占位。
 * 只做渲染与命令转发，事实仍归 LibraryService。
 */

/** 左栏顶部导航视图：最近使用与本地产物（搜索走独立弹窗）。 */
export type LibraryNavView = "recent" | "items";

export interface LibraryNavColumnProps {
  tree: LibraryTree | null;
  activeView: LibraryNavView;
  activeFolderId: string | null;
  collapsedFolderIds: ReadonlySet<string>;
  onSearch(): void;
  onSelectRecent(): void;
  onSelectItems(): void;
  onSelectFolder(folderId: string): void;
  onToggleFolder(folderId: string): void;
  onCreateFolder(parentId: string): void;
  /** 左栏「+」菜单：新建文档 / 表格 / 文件夹、上传与添加链接。可带目标文件夹。 */
  onCreateDoc?(parentId?: string): void;
  onCreateCsv?(parentId?: string): void;
  onUploadFiles?(parentId?: string): void;
  onUploadFolder?(parentId?: string): void;
  onAddLink?(parentId?: string): void;
  /** 团队空间占位：点击右侧加号提示功能未开放。 */
  onTeamSpacePlus?(): void;
  /** 「移动到…」子菜单的候选文件夹；未提供时不展示任何文件夹选项。 */
  folderOptions?: readonly LibraryFolderOption[];
  /** 点击文件节点时打开预览。 */
  onOpenItem?(item: LibraryItem): void;
  /** 文件/文件夹行「…」菜单动作，由主视图统一编排服务调用。 */
  onEntryAction?(
    entry: LibraryEntry,
    action: LibraryEntryMenuAction,
    targetFolderId?: string,
  ): void;
  /**
   * 左栏内联重命名：与文件列表共用主视图的同一份 renaming 状态。
   * 菜单「重命名」后无需切换视图，当前节点立即进入输入态。
   */
  renamingId?: string | null;
  renameValue?: string;
  onRenameChange?(value: string): void;
  onRenameCommit?(): void;
  onRenameCancel?(): void;
}

export function LibraryNavColumn({
  tree,
  activeView,
  activeFolderId,
  collapsedFolderIds,
  onSearch,
  onSelectRecent,
  onSelectItems,
  onSelectFolder,
  onToggleFolder,
  onCreateFolder,
  onCreateDoc,
  onCreateCsv,
  onUploadFiles,
  onUploadFolder,
  onAddLink,
  onTeamSpacePlus,
  folderOptions = [],
  onOpenItem,
  onEntryAction,
  renamingId = null,
  renameValue = "",
  onRenameChange,
  onRenameCommit,
  onRenameCancel,
}: LibraryNavColumnProps) {
  const { intl } = useQuinIntl();
  const rootFolderId = tree?.rootFolderId ?? null;
  const renameLabel = intl.formatMessage({ id: "library.menu.rename" });
  // 两个 section 的折叠属于纯 UI 状态，与目录树自身的折叠互不影响。
  const [myFilesExpanded, setMyFilesExpanded] = useState(true);
  const [teamSpaceExpanded, setTeamSpaceExpanded] = useState(true);

  /** Enter 提交、Escape 取消；与文件列表行保持一致的键盘语义。 */
  const handleRenameKeyDown = (event: {
    key: string;
    preventDefault(): void;
    stopPropagation(): void;
  }) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onRenameCommit?.();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onRenameCancel?.();
    }
  };

  const renderRenameInput = () => (
    <Input
      autoFocus
      aria-label={renameLabel}
      value={renameValue}
      onChange={(event) => onRenameChange?.(event.target.value)}
      onBlur={() => onRenameCommit?.()}
      onKeyDown={handleRenameKeyDown}
      className="h-6 min-w-0 flex-1"
    />
  );

  /** 文件节点：主点击区域打开预览，行尾「…」承载全部操作；重命名时原位替换为输入框。 */
  const renderItem = (item: LibraryItem, paddingLeft: number): ReactNode => (
    <div
      key={item.id}
      className="group my-0.5 flex h-8 items-center gap-1 rounded-lg pe-1 hover:bg-surface-hover"
      style={{ paddingLeft }}
    >
      {renamingId === item.id ? (
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <LibraryFileIcon fileName={item.name} size={14} />
          {renderRenameInput()}
        </div>
      ) : (
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-ui-base text-foreground-subtle transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          onClick={() => onOpenItem?.(item)}
        >
          <LibraryFileIcon fileName={item.name} size={14} />
          <span className="min-w-0 truncate">{item.name}</span>
        </button>
      )}
      <EntryActionsMenu
        entryKind="item"
        folderOptions={folderOptions}
        onAction={(action, targetFolderId) =>
          onEntryAction?.({ kind: "item", ...item }, action, targetFolderId)
        }
      />
    </div>
  );

  const renderFolder = (folder: LibraryFolder, depth: number): ReactNode => {
    const collapsed = collapsedFolderIds.has(folder.id);
    const children = tree?.folders.filter((candidate) => candidate.parentId === folder.id) ?? [];
    const folderItems = tree?.items.filter((item) => item.parentId === folder.id) ?? [];
    // 只要文件夹里有子文件夹或文件，就应显示展开/折叠箭头。
    const hasChildren = children.length > 0 || folderItems.length > 0;
    // 与 Task 5 helper 保持一致：统计整棵子树（含所有子文件夹）的条目总数。
    const itemCount = tree ? countLibraryTreeItems(tree, folder.id) : 0;
    return (
      <div key={folder.id}>
        <div
          className="group my-0.5 flex h-8 items-center gap-1 rounded-lg pe-1 hover:bg-surface-hover"
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
        >
          {hasChildren ? (
            <button
              type="button"
              aria-label={intl.formatMessage({
                id: collapsed ? "library.folder.expand" : "library.folder.collapse",
              })}
              aria-expanded={!collapsed}
              className="grid size-5 shrink-0 place-items-center text-foreground-subtle"
              onClick={() => onToggleFolder(folder.id)}
            >
              {collapsed ? (
                <ChevronRightIcon className="size-3.5" />
              ) : (
                <ChevronDownIcon className="size-3.5" />
              )}
            </button>
          ) : (
            <span className="size-5 shrink-0" />
          )}
          {renamingId === folder.id ? (
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <LibraryFileIcon fileName={folder.name} isFolder size={14} />
              {renderRenameInput()}
            </div>
          ) : (
            <button
              type="button"
              aria-current={activeFolderId === folder.id ? "page" : undefined}
              className={cn(
                "flex min-w-0 flex-1 items-center gap-2 text-left text-ui-base",
                activeFolderId === folder.id
                  ? "text-foreground"
                  : "text-foreground-subtle hover:text-foreground",
              )}
              onClick={() => onSelectFolder(folder.id)}
            >
              <LibraryFileIcon fileName={folder.name} isFolder size={14} />
              <span className="min-w-0 truncate">{folder.name}</span>
              <span className="ms-auto text-ui-xs text-foreground-subtlest">{itemCount || ""}</span>
            </button>
          )}
          <EntryActionsMenu
            entryKind="folder"
            folderOptions={folderOptions}
            onAction={(action, targetFolderId) =>
              onEntryAction?.({ kind: "folder", ...folder }, action, targetFolderId)
            }
          />
          <CreateMenu
            ariaLabel={`${intl.formatMessage({ id: "library.createMenu" })} ${folder.name}`}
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
        </div>
        {!collapsed ? (
          <>
            {children.map((child) => renderFolder(child, depth + 1))}
            {/* 条目与子文件夹文字左缘对齐，视觉上明确归属在当前文件夹内。 */}
            {folderItems.map((item) => renderItem(item, depth * 14 + 42))}
          </>
        ) : null}
      </div>
    );
  };

  const rootFolders = tree?.folders.filter((folder) => folder.parentId === rootFolderId) ?? [];
  const rootItems = tree?.items.filter((item) => item.parentId === rootFolderId) ?? [];
  const rootItemCount = rootItems.length;

  return (
    <nav
      aria-label={intl.formatMessage({ id: "library.title" })}
      className="flex h-full min-h-0 w-[264px] shrink-0 flex-col border-r border-border bg-workspace-surface"
    >
      <div className="shrink-0 px-4 pt-4 pb-3">
        <h1 className="text-ui-lg font-semibold text-foreground">
          {intl.formatMessage({ id: "library.title" })}
        </h1>
      </div>

      <div className="flex shrink-0 flex-col gap-0.5 px-3">
        <NavRow
          active={false}
          icon={<SearchIcon className="size-4 shrink-0" />}
          label={intl.formatMessage({ id: "library.nav.search" })}
          onClick={onSearch}
        />
        <NavRow
          active={activeView === "recent" && activeFolderId === null}
          icon={<Clock3Icon className="size-4 shrink-0" />}
          label={intl.formatMessage({ id: "library.nav.recent" })}
          onClick={onSelectRecent}
        />
        <NavRow
          active={activeView === "items" && activeFolderId === null}
          icon={<FolderOpenIcon className="size-4 shrink-0" />}
          label={intl.formatMessage({ id: "library.nav.localArtifacts" })}
          onClick={onSelectItems}
        />
      </div>

      <div className="mt-4 flex shrink-0 items-center justify-between px-4 pb-1">
        <button
          type="button"
          aria-expanded={myFilesExpanded}
          className="flex min-w-0 items-center gap-1 rounded text-ui-sm font-semibold text-foreground-subtle hover:text-foreground"
          onClick={() => setMyFilesExpanded((current) => !current)}
        >
          {myFilesExpanded ? (
            <ChevronDownIcon className="size-3.5 shrink-0" />
          ) : (
            <ChevronRightIcon className="size-3.5 shrink-0" />
          )}
          <span className="truncate">{intl.formatMessage({ id: "library.section.myFiles" })}</span>
        </button>
        <CreateMenu
          ariaLabel={intl.formatMessage({ id: "library.createMenu" })}
          rootAvailable={Boolean(rootFolderId)}
          rootFolderId={rootFolderId}
          onCreateDoc={onCreateDoc}
          onCreateCsv={onCreateCsv}
          onCreateFolder={onCreateFolder}
          onUploadFiles={onUploadFiles}
          onUploadFolder={onUploadFolder}
          onAddLink={onAddLink}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {myFilesExpanded ? (
          <>
            {rootFolders.map((folder) => renderFolder(folder, 0))}
            {rootItems.map((item) => renderItem(item, 12))}
            {tree !== null && rootFolders.length === 0 && rootItemCount === 0 ? (
              <p className="px-3 py-2 text-ui-sm text-foreground-subtlest">
                {intl.formatMessage({ id: "library.empty.folders" })}
              </p>
            ) : null}
          </>
        ) : null}

        {/* 团队空间与「我的资料」同级、紧邻其下展示；当前仅为占位。 */}
        <div className="mt-3 border-t border-border px-2 pt-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-expanded={teamSpaceExpanded}
              className="flex min-w-0 items-center gap-2 rounded text-ui-sm font-semibold text-foreground-subtle hover:text-foreground"
              onClick={() => setTeamSpaceExpanded((current) => !current)}
            >
              {teamSpaceExpanded ? (
                <ChevronDownIcon className="size-3.5 shrink-0" />
              ) : (
                <ChevronRightIcon className="size-3.5 shrink-0" />
              )}
              <UsersIcon className="size-4 shrink-0" />
              <span className="truncate">
                {intl.formatMessage({ id: "library.section.teamSpace" })}
              </span>
            </button>
            <button
              type="button"
              aria-label={intl.formatMessage({ id: "library.teamSpace.newMenu" })}
              title={intl.formatMessage({ id: "library.teamSpace.comingSoon" })}
              className="grid size-5 place-items-center rounded text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
              onClick={() => onTeamSpacePlus?.()}
            >
              <PlusIcon className="size-3.5" />
            </button>
          </div>
          {teamSpaceExpanded ? (
            <p className="mt-1 ps-6 text-ui-xs text-foreground-subtlest">
              {intl.formatMessage({ id: "library.teamSpace.unavailable" })}
            </p>
          ) : null}
        </div>
      </div>
    </nav>
  );
}
