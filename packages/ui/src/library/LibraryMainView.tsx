import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import type { LibraryEntry, LibraryItem, LibrarySearchHit, LibraryTree } from "@quin/services";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { useLibraryService } from "@/hooks/useLibraryService.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { toast } from "@/components/ui/toast.js";
import { LibraryAddLinkDialog } from "@/library/LibraryAddLinkDialog.js";
import { LibraryLocalAssetsPage } from "@/library/LibraryLocalAssetsPage.js";
import { LibraryNavColumn } from "@/library/LibraryNavColumn.js";
import { LibrarySearchDialog } from "@/library/LibrarySearchDialog.js";
import {
  LibraryEmptyHint,
  LibraryRecentList,
  LibrarySearchResults,
} from "@/library/LibraryItemLists.js";
import { LibraryPreviewPane } from "@/library/LibraryPreviewPane.js";
import { useLibraryActions } from "@/library/useLibraryActions.js";
import {
  buildLibraryTreeRows,
  countLibraryTreeItems,
  flattenLibraryFolders,
  resolveLibraryEntryIcon,
  sortLibraryItemsByRecent,
} from "@/library/libraryPresentation.js";

/**
 * 资料库主视图（对齐 WorkBuddy 布局：点击侧栏后占据侧栏右侧整个内容区，
 * 左列导航 + 右侧内容区；不是右侧副面板）。
 *
 * 面板是渲染投影：树、搜索命中全部来自 LibraryService 的同步调用结果，
 * 组件不缓存第二份事实；每次变更后重新 getTree（个人量级，代价可忽略）。
 */

export interface LibraryMainViewProps {
  enabled: boolean;
  onOpenCodeViewer?: (target: {
    readonly kind: "pdf" | "pptx" | "file";
    readonly path: string;
  }) => void;
}

export function LibraryMainView({ enabled, onOpenCodeViewer }: LibraryMainViewProps) {
  const { intl } = useQuinIntl();
  const platform = usePlatform();
  const library = useLibraryService();
  const confirm = useConfirmDialog();
  const [tree, setTree] = useState<LibraryTree | null>(null);
  const [view, setView] = useState<"recent" | "items">("recent");
  const [localAssetsPage, setLocalAssetsPage] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [addLinkOpen, setAddLinkOpen] = useState(false);
  const [collapsedFolderIds, setCollapsedFolderIds] = useState<ReadonlySet<string>>(new Set());
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [previewItem, setPreviewItem] = useState<LibraryItem | null>(null);
  const mountedRef = useRef(true);

  const refresh = useCallback(async () => {
    if (!library) return;
    try {
      const next = await library.getTree();
      if (mountedRef.current) setTree(next);
    } catch (error) {
      logger.warn("[LibraryMainView] 读取目录树失败", error);
    }
  }, [library]);

  useEffect(() => {
    mountedRef.current = true;
    if (enabled) void refresh();
    return () => {
      mountedRef.current = false;
    };
  }, [enabled, refresh]);

  const handleImportFiles = useCallback(async () => {
    if (!library || !tree) return;
    try {
      const paths = (await platform.selectFiles?.()) ?? [];
      if (paths.length === 0) return;
      const result = await library.importFromPaths({ parentId: tree.rootFolderId, paths });
      if (result.failures.length > 0) {
        logger.warn("[LibraryMainView] 部分文件导入失败", result.failures);
      }
      await refresh();
    } catch (error) {
      logger.warn("[LibraryMainView] 导入文件失败", error);
    }
  }, [library, platform, refresh, tree]);

  const openPreview = useCallback((item: LibraryItem) => {
    setPreviewItem(item);
  }, []);

  const handleUploadFiles = useCallback(() => {
    void handleImportFiles();
  }, [handleImportFiles]);

  const handleUploadFolder = useCallback(async () => {
    if (!library || !tree) return;
    try {
      const dir = await platform.selectDirectory?.();
      if (!dir) return;
      await library.importFromPaths({ parentId: tree.rootFolderId, paths: [dir] });
      await refresh();
    } catch (error) {
      logger.warn("[LibraryMainView] 上传文件夹失败", error);
    }
  }, [library, platform, refresh, tree]);

  const handleCreateFolder = useCallback(
    async (parentId: string) => {
      if (!library) return;
      try {
        await library.createFolder({
          parentId,
          name: intl.formatMessage({ id: "library.newFolderDefault" }),
        });
        await refresh();
      } catch (error) {
        logger.warn("[LibraryMainView] 新建文件夹失败", error);
      }
    },
    [intl, library, refresh],
  );

  const beginRename = useCallback((entry: LibraryEntry) => {
    setRenamingId(entry.id);
    setRenameValue(entry.name);
  }, []);

  const toggleFolder = useCallback((folderId: string) => {
    setCollapsedFolderIds((current) => {
      const next = new Set(current);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  }, []);

  const handleMove = useCallback(
    async (entryId: string, newParentId: string) => {
      if (!library) return;
      try {
        await library.updateEntry({ entryId, newParentId });
        await refresh();
      } catch (error) {
        logger.warn("[LibraryMainView] 移动失败", error);
      }
    },
    [library, refresh],
  );

  const handleOpenExternal = useCallback(
    (item: LibraryItem) => {
      onOpenCodeViewer?.({
        kind: item.ext === "pdf" ? "pdf" : item.ext === "pptx" ? "pptx" : "file",
        path: item.originalPath,
      });
    },
    [onOpenCodeViewer],
  );

  const loadPreviewText = useCallback(
    async (itemId: string) => {
      if (!library) return "";
      const result = await library.readItemText({ itemId });
      return result.text;
    },
    [library],
  );

  const assetBridge = useMemo(
    () =>
      library
        ? {
            writeAsset: async (base64: string, name: string) => {
              const result = await library.writeItemAsset({
                itemId: previewItem?.id ?? "",
                name,
                base64,
              });
              return result.relativePath;
            },
            readAsset: async (name: string) => {
              const result = await library.readItemAsset({
                itemId: previewItem?.id ?? "",
                name,
              });
              return `data:${result.mimeType};base64,${result.base64}`;
            },
          }
        : undefined,
    [library, previewItem?.id],
  );

  const handleSaveText = useCallback(
    async (itemId: string, content: string) => {
      if (!library) return;
      try {
        await library.writeItemText({ itemId, content });
        await refresh();
      } catch (error) {
        logger.warn("[LibraryMainView] 保存失败", error);
        throw error;
      }
    },
    [library, refresh],
  );

  const folderOptions = useMemo(
    () =>
      tree
        ? [
            {
              id: tree.rootFolderId,
              label: intl.formatMessage({ id: "library.rootName" }),
              depth: 0,
            },
            ...flattenLibraryFolders(tree),
          ]
        : [],
    [intl, tree],
  );

  const visibleTreeRows = useMemo(() => {
    if (!tree) return [];
    const rows = buildLibraryTreeRows(tree);
    if (collapsedFolderIds.size === 0) return rows;
    const hiddenFolders = new Set<string>();
    const collectDescendants = (folderId: string): void => {
      hiddenFolders.add(folderId);
      for (const folder of tree.folders) {
        if (folder.parentId === folderId) collectDescendants(folder.id);
      }
    };
    collapsedFolderIds.forEach(collectDescendants);
    const hasHiddenAncestor = (folderId: string | null): boolean => {
      if (!folderId) return false;
      let cursor: string | null = folderId;
      while (cursor) {
        if (hiddenFolders.has(cursor)) return true;
        cursor = tree.folders.find((folder) => folder.id === cursor)?.parentId ?? null;
      }
      return false;
    };
    return rows.filter((row) => !hasHiddenAncestor(row.entry.parentId));
  }, [collapsedFolderIds, tree]);

  const recentItems = useMemo(
    () => (tree ? sortLibraryItemsByRecent(tree.items).slice(0, 50) : []),
    [tree],
  );
  const allItems = useMemo(() => (tree ? sortLibraryItemsByRecent(tree.items) : []), [tree]);
  const rowLabels = useMemo(
    () => ({
      entryMenu: intl.formatMessage({ id: "library.entryMenu" }),
      addToTask: intl.formatMessage({ id: "library.addToTask" }),
      preview: intl.formatMessage({ id: "library.menu.preview" }),
      rename: intl.formatMessage({ id: "library.menu.rename" }),
      newSubfolder: intl.formatMessage({ id: "library.menu.newSubfolder" }),
      moveTo: intl.formatMessage({ id: "library.menu.moveTo" }),
      delete: intl.formatMessage({ id: "library.menu.delete" }),
    }),
    [intl],
  );

  const [navCollapsed, setNavCollapsed] = useState(false);
  const toggleNavButton: ReactNode = (
    <button
      type="button"
      aria-label={intl.formatMessage({
        id: navCollapsed ? "library.sidebar.expand" : "library.sidebar.collapse",
      })}
      title={intl.formatMessage({
        id: navCollapsed ? "library.sidebar.expand" : "library.sidebar.collapse",
      })}
      className="mr-2 inline-grid size-7 shrink-0 place-items-center rounded-md text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
      onClick={() => setNavCollapsed((current) => !current)}
    >
      {navCollapsed ? (
        <PanelLeftOpenIcon className="size-4" aria-hidden="true" />
      ) : (
        <PanelLeftCloseIcon className="size-4" aria-hidden="true" />
      )}
    </button>
  );

  if (!library) {
    return (
      <div className="flex h-full items-center justify-center px-6">
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "library.unavailable" })}
        </p>
      </div>
    );
  }

  const actions = useLibraryActions({
    library,
    tree,
    confirm,
    openPreview,
    refresh,
    onPreviewInvalidated: (deleted) => {
      setPreviewItem((current) =>
        current && (current.id === deleted.id || deleted.kind === "folder") ? null : current,
      );
    },
  });
  const commitRename = useCallback(
    () => void actions.commitRename(renamingId, renameValue),
    [actions, renamingId, renameValue],
  );

  return (
    <div className="flex h-full min-h-0 border-t border-border bg-background text-foreground">
      {navCollapsed ? null : (
        <LibraryNavColumn
        tree={tree}
        activeNav={localAssetsPage ? "localAssets" : "recent"}
        renamingId={renamingId}
        renameValue={renameValue}
        folderOptions={folderOptions}
        visibleTreeRows={visibleTreeRows}
        rowLabels={rowLabels}
        onViewRecent={() => {
          setPreviewItem(null);
          setLocalAssetsPage(false);
          setView("recent");
        }}
        onOpenSearch={() => setSearchDialogOpen(true)}
        onOpenLocalAssets={() => {
          setPreviewItem(null);
          setLocalAssetsPage(true);
        }}
        onUploadFiles={handleUploadFiles}
        onUploadFolder={() => void handleUploadFolder()}
        onCreateDoc={() => { if (tree) void actions.handleCreateDoc(tree.rootFolderId); }}
        onCreateCsv={() => { if (tree) void actions.handleCreateCsv(tree.rootFolderId); }}
        onAddLink={() => setAddLinkOpen(true)}
        onCreateFolder={(parentId) => void handleCreateFolder(parentId)}
        onRenameChange={setRenameValue}
        onRenameCommit={() => void commitRename()}
        onRenameCancel={() => setRenamingId(null)}
        onToggleFolder={toggleFolder}
        onOpenItem={openPreview}
        onBeginRename={beginRename}
        onAddToTask={(entry) => actions.handleAddToTask(entry)}
        onDelete={(entry) => void actions.handleDelete(entry)}
        onMove={(entryId, targetId) => void handleMove(entryId, targetId)}
        onPreview={(entry) => {
          if (entry.kind === "item") openPreview(entry);
        }}
        />
      )}

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {previewItem ? (
          <LibraryPreviewPane
            item={previewItem}
            leadingSlot={toggleNavButton}
            loadText={loadPreviewText}
            onOpenExternal={handleOpenExternal}
            onSaveText={handleSaveText}
            onCopyLink={(item) => {
              void platform.writeClipboardText?.(`file://${item.originalPath}`);
              toast(intl.formatMessage({ id: "library.copiedLink" }));
            }}
            onOpenInBrowser={(url) => platform.openExternal(url)}
            {...(assetBridge ? { assetBridge } : {})}
          />
        ) : localAssetsPage ? (
          <LibraryLocalAssetsPage
            items={allItems}
            onBack={() => setLocalAssetsPage(false)}
            onOpenItem={openPreview}
          />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
            <div className="flex items-center gap-1 pb-3">
              {toggleNavButton}
              <h2 className="text-ui-lg font-semibold">
                {intl.formatMessage({ id: "library.recentTitle" })}
              </h2>
            </div>
            {recentItems.length === 0 ? (
              <LibraryEmptyHint textId="library.empty.recent" />
            ) : (
              <LibraryRecentList items={recentItems} onSelect={openPreview} />
            )}
          </div>
        )}
      </section>

      <LibraryAddLinkDialog
        open={addLinkOpen}
        onClose={() => setAddLinkOpen(false)}
        onConfirm={(input) => {
          if (tree) void actions.handleConfirmAddLink(tree.rootFolderId, input);
          setAddLinkOpen(false);
        }}
      />
      <LibrarySearchDialog
        open={searchDialogOpen}
        items={tree?.items ?? []}
        search={(q) =>
          library
            .searchLibrary({ query: q })
            .then((found) => found.map((hit) => hit.item))
        }
        onClose={() => setSearchDialogOpen(false)}
        onSelect={openPreview}
      />
    </div>
  );
}
