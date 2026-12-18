/* eslint-disable max-lines -- 主视图集中编排左栏 / 工具栏 / 列表 / 选择栏 / 预览的 wiring；继续拆分会切成互相传 10+ 个回调的中间层。 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LibraryEntry, LibraryItem, LibrarySearchHit, LibraryTree } from "@quin/services";
import { toast } from "@/components/ui/toast.js";
import { useLibraryService } from "@/hooks/useLibraryService.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { LibraryAddLinkDialog } from "@/library/LibraryAddLinkDialog.js";
import type { LibraryEntryMenuAction } from "@/library/LibraryEntryContextMenu.js";
import { writeLibraryClipboardText } from "@/library/libraryClipboard.js";
import {
  dispatchLibraryAiEdit,
  dispatchLibraryBatchAddToTask,
  dispatchLibraryVisualize,
} from "@/library/libraryTaskBridge.js";
import { LibraryFileList } from "@/library/LibraryFileList.js";
import type { LibraryFileRowAction } from "@/library/LibraryFileRow.js";
import { LibraryHeader, type LibraryBreadcrumbItem } from "@/library/LibraryHeader.js";
import { LibraryNavColumn, type LibraryNavView } from "@/library/LibraryNavColumn.js";
import { LibraryPreviewPane } from "@/library/LibraryPreviewPane.js";
import { LibraryRecentView } from "@/library/LibraryRecentView.js";
import { LibrarySearchDialog } from "@/library/LibrarySearchDialog.js";
import { LibrarySelectionBar } from "@/library/LibrarySelectionBar.js";
import { LibraryToolbar } from "@/library/LibraryToolbar.js";
import type { LibraryFileTypeFilter } from "@/library/libraryFileCategory.js";
import {
  countLibraryTreeItems,
  filterLibraryItems,
  groupLibraryItems,
  sortLibraryItems,
  sortLibraryItemsByRecent,
  type LibrarySort,
  type LibrarySortField,
} from "@/library/libraryViewModel.js";
import { useLibraryCommands } from "@/library/useLibraryCommands.js";
import { useLibraryWorkspaceAutoImport } from "@/library/useLibraryWorkspaceAutoImport.js";

/**
 * 资料库主视图（对齐 WorkBuddy 布局）：点击侧栏入口后占据左栏右侧整个内容区。
 *
 * 左列导航 + 右侧工具栏 / 文件列表 / 预览。所有事实来自 `ILibraryService`：
 * 组件只维护「当前视图、选中、搜索、预览」这类纯 UI 状态，数据变更完成后
 * 重新 getTree，不在本地维护第二份目录树。
 */

export interface LibraryMainViewProps {
  enabled: boolean;
  /** 当前工作区：用于自动收录 Quin Work 生成的任务产物（本地可读路径时生效）。 */
  workspacePath?: string;
  workspaceIdentity?: string;
  onOpenCodeViewer?: (target: {
    readonly kind: "pdf" | "pptx" | "file";
    readonly path: string;
  }) => void;
}

/** 「最近」根视图最多展示的条目数（设计规格 §3.3）。 */
const LIBRARY_RECENT_LIMIT = 50;

/** 文件夹面包屑节点；id 用于中间层级点击跳转。 */
interface LibraryFolderCrumb {
  readonly id: string;
  readonly name: string;
}

/**
 * 解析文件夹的祖先链（从根到当前目录），用于列表/预览面包屑。
 * 数据里顶层文件夹的 parentId 是虚拟 rootFolderId，因此遍历到 parentId 为空即停。
 */
function resolveFolderChain(
  tree: LibraryTree,
  folderId: string | null,
): LibraryFolderCrumb[] {
  if (!folderId) return [];
  const byId = new Map(tree.folders.map((folder) => [folder.id, folder]));
  const chain: LibraryFolderCrumb[] = [];
  const visited = new Set<string>();
  let current = byId.get(folderId);
  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    chain.push({ id: current.id, name: current.name });
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return chain.reverse();
}

/** 行内「用预览器打开」的目标类型映射（PDF / PPTX 走专属查看器，其余按文件处理）。 */
function resolveCodeViewerKind(ext: string): "pdf" | "pptx" | "file" {
  if (ext === "pdf") return "pdf";
  if (ext === "pptx") return "pptx";
  return "file";
}

/**
 * 把本地路径转换为可分享的 file:// URI。
 *
 * Windows 盘符路径（`C:\a\b.md`）必须变成 `file:///C:/a/b.md`；
 * 反斜杠统一为 `/`，空格 / `#` / `?` 做百分号编码，避免复制出的链接被截断。
 * POSIX 绝对路径保持 `file:///tmp/a.md` 形式（与既有测试约定一致）。
 */
export function toLibraryFileUrl(path: string): string {
  const normalized = path.replace(/\\/gu, "/");
  const encoded = encodeURI(normalized).replace(/#/gu, "%23").replace(/\?/gu, "%3F");
  // UNC 路径（\\server\share）转成 file://server/share。
  if (normalized.startsWith("//")) return `file:${encoded}`;
  if (/^[A-Za-z]:\//u.test(normalized)) return `file:///${encoded}`;
  if (normalized.startsWith("/")) return `file://${encoded}`;
  return `file:///${encoded}`;
}

/**
 * 摊平目录树供「移动到…」菜单使用。
 * 根目录是虚拟的 `rootFolderId`（不在 folders 里），因此必须从它开始遍历；
 * 这里不复用 `flattenLibraryFolders`，因为它按 `parentId === null` 起遍历，
 * 与真实数据里「顶层文件夹 parentId = rootFolderId」的约定不一致。
 */
function collectFolderOptions(
  tree: LibraryTree,
  parentId: string,
  depth: number,
): Array<{ id: string; label: string; depth: number }> {
  return tree.folders
    .filter((folder) => folder.parentId === parentId)
    .slice()
    .sort((left, right) => left.name.localeCompare(right.name, "zh-Hans-CN"))
    .flatMap((folder) => [
      { id: folder.id, label: folder.name, depth },
      ...collectFolderOptions(tree, folder.id, depth + 1),
    ]);
}

export function LibraryMainView({
  enabled,
  workspacePath,
  workspaceIdentity,
  onOpenCodeViewer,
}: LibraryMainViewProps) {
  const { intl } = useQuinIntl();
  const platform = usePlatform();
  const library = useLibraryService();

  const [tree, setTree] = useState<LibraryTree | null>(null);
  const [view, setView] = useState<LibraryNavView>("recent");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [collapsedFolderIds, setCollapsedFolderIds] = useState<ReadonlySet<string>>(new Set());
  const [filter, setFilter] = useState<LibraryFileTypeFilter>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [sort, setSort] = useState<LibrarySort>({ field: "updatedAt", order: "desc" });
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
  const [previewItem, setPreviewItem] = useState<LibraryItem | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  // 同一目录树会同时出现在左栏与列表：记录重命名发起点，避免两边同时
  // 渲染输入框（第二个 autoFocus 会把第一个挤到 blur 并立即提交）。
  const [renameSource, setRenameSource] = useState<"nav" | "list" | null>(null);
  const [addLinkOpen, setAddLinkOpen] = useState(false);
  const [addLinkParentId, setAddLinkParentId] = useState<string | null>(null);
  const mountedRef = useRef(true);

  /**
   * 进入内联重命名。
   *
   * 菜单入口（左栏「…」/ 右键菜单）已在菜单卸载后的 onCloseAutoFocus 里调用这里，
   * 此时 Radix FocusScope 已销毁且已阻止焦点归还触发按钮，直接挂载输入框即可稳定持焦。
   */
  const startRename = useCallback((id: string, name: string, source: "nav" | "list") => {
    setRenamingId(id);
    setRenameValue(name);
    setRenameSource(source);
  }, []);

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

  useLibraryWorkspaceAutoImport({
    enabled,
    library,
    workspacePath,
    workspaceIdentity,
    onSynced: refresh,
  });

  /** 搜索弹窗的数据入口：目录树刷新后再次打开会取到最新结果。 */
  const searchLibrary = useCallback(
    async (query: string): Promise<readonly LibrarySearchHit[]> => {
      if (!library) return [];
      return library.searchLibrary({ query });
    },
    [library],
  );

  const openPreview = useCallback(
    (item: LibraryItem) => {
      setPreviewItem(item);
      if (!library) return;
      void library
        .recordOpened({ itemId: item.id })
        // 刷新目录树，让「最近」视图按最新 lastOpenedAt 重排。
        // refresh 内部会检查 mounted 状态，卸载后的写回会被丢弃。
        .then(() => refresh())
        .catch((error) => {
          logger.warn("[LibraryMainView] 记录打开时间失败", error);
        });
    },
    [library, refresh],
  );

  const closePreview = useCallback(() => {
    setPreviewItem(null);
  }, []);

  const commands = useLibraryCommands({
    library,
    tree,
    refresh,
    openPreview,
    closePreview,
  });

  /** 切换视图/目录时清掉选择、预览与重命名，避免跨目录残留状态。 */
  const resetListState = useCallback(() => {
    setSelectedIds(new Set());
    setPreviewItem(null);
    setRenamingId(null);
    setRenameValue("");
    setRenameSource(null);
  }, []);

  /** 从选择集里移除指定条目（删除/移动成功后调用，避免向已失效 id 继续发命令）。 */
  const removeFromSelection = useCallback((ids: readonly string[]) => {
    setSelectedIds((current) => {
      let changed = false;
      const next = new Set(current);
      for (const id of ids) {
        if (next.delete(id)) changed = true;
      }
      return changed ? next : current;
    });
  }, []);

  // Ctrl/Cmd+K：与左栏「搜索」一致，打开 WorkBuddy 式搜索弹窗。
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || (!event.metaKey && !event.ctrlKey)) return;
      event.preventDefault();
      setSearchOpen(true);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const toggleFolder = useCallback((id: string) => {
    setCollapsedFolderIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  /** 新建 / 上传的落点：当前所在文件夹，根视图落「我的资料」。 */
  const currentParentId = useMemo(
    () => (tree ? (folderId ?? tree.rootFolderId) : null),
    [folderId, tree],
  );

  /**
   * 「最近」页：按最近访问排序后取前 50 条，只受类型筛选影响。
   * 收藏开关属于「本地产物」工具栏，不作用于最近页。
   */
  const recentItems = useMemo(() => {
    if (!tree) return [];
    return filterLibraryItems(sortLibraryItemsByRecent(tree.items), {
      category: filter,
      favoritesOnly: false,
      query: "",
    }).slice(0, LIBRARY_RECENT_LIMIT);
  }, [filter, tree]);

  const visibleItems = useMemo(() => {
    if (!tree) return [];
    const scoped = folderId
      ? tree.items.filter((item) => item.parentId === folderId)
      : tree.items;
    const filtered = filterLibraryItems(scoped, {
      category: filter,
      favoritesOnly,
      query: "",
    });
    return sortLibraryItems(filtered, sort);
  }, [favoritesOnly, filter, folderId, sort, tree]);

  const groups = useMemo(
    () =>
      tree
        ? groupLibraryItems(tree, visibleItems, folderId, {
            rootLabel:
              view === "items"
                ? intl.formatMessage({ id: "library.ungrouped" })
                : intl.formatMessage({ id: "library.rootName" }),
          })
        : [],
    [folderId, intl, tree, view, visibleItems],
  );

  /** 列表顶部的文件夹行：当前目录的直接子文件夹 + 包含子树在内的条目数。 */
  const listFolders = useMemo(() => {
    if (!tree) return [];
    const parentId = folderId ?? tree.rootFolderId;
    return tree.folders
      .filter((folder) => folder.parentId === parentId)
      .slice()
      .sort((left, right) => left.name.localeCompare(right.name, "zh-Hans-CN"))
      .map((folder) => ({ folder, count: countLibraryTreeItems(tree, folder.id) }));
  }, [folderId, tree]);

  const folderOptions = useMemo(
    () =>
      tree
        ? [
            {
              id: tree.rootFolderId,
              label: intl.formatMessage({ id: "library.rootName" }),
              depth: 0,
            },
            ...collectFolderOptions(tree, tree.rootFolderId, 1),
          ]
        : [],
    [intl, tree],
  );

  /** 跳转到指定文件夹（null 为根），同时关闭预览并清空跨目录状态。 */
  const navigateToFolder = useCallback(
    (nextFolderId: string | null) => {
      setView("items");
      setFolderId(nextFolderId);
      resetListState();
    },
    [resetListState],
  );

  const folderChain = useMemo(
    () => (tree ? resolveFolderChain(tree, folderId) : []),
    [folderId, tree],
  );

  const artifactsLabel = intl.formatMessage({ id: "library.nav.localArtifacts" });

  /** 列表态面包屑：本地产物 / 中间目录（可点击） / 当前目录（粗体）。 */
  const listCrumbs = useMemo<LibraryBreadcrumbItem[]>(() => {
    if (view !== "items") return [];
    const crumbs: LibraryBreadcrumbItem[] = [];
    if (folderChain.length === 0) {
      crumbs.push({ label: artifactsLabel });
    } else {
      crumbs.push({
        label: artifactsLabel,
        onClick: () => navigateToFolder(null),
      });
      folderChain.forEach((folder, index) => {
        const isLast = index === folderChain.length - 1;
        crumbs.push(
          isLast
            ? { label: folder.name }
            : { label: folder.name, onClick: () => navigateToFolder(folder.id) },
        );
      });
    }
    return crumbs;
  }, [artifactsLabel, folderChain, navigateToFolder, view]);

  const emptyTextId = "library.empty.items";

  const handleOpenExternal = useCallback(
    (item: LibraryItem) => {
      onOpenCodeViewer?.({
        kind: resolveCodeViewerKind(item.ext),
        path: item.originalPath,
      });
    },
    [onOpenCodeViewer],
  );

  const handleCopyLink = useCallback(
    async (item: LibraryItem) => {
      // 优先 navigator.clipboard 并回退 execCommand；失败时不能误报「已复制」。
      const ok = await writeLibraryClipboardText(toLibraryFileUrl(item.originalPath));
      toast(intl.formatMessage({ id: ok ? "library.copiedLink" : "library.code.copyFailed" }));
    },
    [intl],
  );

  /** 分享与复制链接共用同一份本地能力，只替换提示文案。 */
  const handleShare = useCallback(
    async (item: LibraryItem) => {
      const ok = await writeLibraryClipboardText(toLibraryFileUrl(item.originalPath));
      toast(
        intl.formatMessage({ id: ok ? "library.menu.shareCopied" : "library.code.copyFailed" }),
      );
    },
    [intl],
  );

  const handleAction = useCallback(
    (item: LibraryItem, action: LibraryFileRowAction, targetFolderId?: string) => {
      switch (action) {
        case "preview":
          openPreview(item);
          break;
        case "addToTask":
          commands.handleAddToTask({ kind: "item", ...item });
          break;
        case "copyLink":
          handleCopyLink(item);
          break;
        case "share":
          handleShare(item);
          break;
        case "openExternal":
          handleOpenExternal(item);
          break;
        case "rename":
          startRename(item.id, item.name, "list");
          break;
        case "move":
          if (!targetFolderId) break;
          removeFromSelection([item.id]);
          void commands.handleMove(item.id, targetFolderId);
          break;
        case "delete":
          void commands.handleDelete({ kind: "item", ...item }).then((deleted) => {
            // 删除成功后从选择集移除，避免多选操作栏继续向已删除 id 发命令。
            if (deleted) removeFromSelection([item.id]);
          });
          break;
        case "toggleFavorite":
          void commands.handleToggleFavorite(item);
          break;
        case "uploadToCloud":
          toast(intl.formatMessage({ id: "library.cloudUnavailable" }));
          break;
        case "reveal": {
          const folderPath = item.originalPath.replace(/[\\/][^\\/]*$/u, "");
          if (platform.openExternalFile) {
            void platform.openExternalFile(folderPath);
          } else {
            toast(intl.formatMessage({ id: "library.cloudUnavailable" }));
          }
          break;
        }
        case "newSubfolder":
          // 行内菜单当前不产生该动作；保留分支以覆盖联合类型。
          break;
      }
    },
    [
      commands,
      handleCopyLink,
      handleOpenExternal,
      handleShare,
      intl,
      openPreview,
      platform,
      removeFromSelection,
      startRename,
    ],
  );

  /**
   * 左栏文件右键菜单动作：与列表行共用命令集。
   * 文件夹/条目统一走 `LibraryEntry`，分享/复制链接仅对条目可用。
   */
  const handleEntryAction = useCallback(
    (
      entry: LibraryEntry,
      action: LibraryEntryMenuAction,
      targetFolderId?: string,
      source: "nav" | "list" = "nav",
    ) => {
      switch (action) {
        case "addToTask":
          commands.handleAddToTask(entry);
          break;
        case "rename":
          startRename(entry.id, entry.name, source);
          break;
        case "newSubfolder":
          // 只对文件夹有意义；条目行不会产生该动作。
          void commands.handleCreateFolder(entry.id);
          break;
        case "share":
          if (entry.kind === "item") handleShare(entry);
          break;
        case "copyLink":
          if (entry.kind === "item") handleCopyLink(entry);
          break;
        case "move":
          if (!targetFolderId) break;
          removeFromSelection([entry.id]);
          void commands.handleMove(entry.id, targetFolderId);
          break;
        case "delete":
          void commands.handleDelete(entry).then((deleted) => {
            if (deleted) removeFromSelection([entry.id]);
          });
          break;
      }
    },
    [commands, handleCopyLink, handleShare, removeFromSelection, startRename],
  );

  const handleUploadFiles = useCallback(async (parentId?: string) => {
    const targetParentId = parentId ?? currentParentId;
    if (!library || !targetParentId) return;
    try {
      const paths = (await platform.selectFiles?.()) ?? [];
      if (paths.length === 0) return;
      const result = await library.importFromPaths({ parentId: targetParentId, paths });
      if (result.failures.length > 0) {
        logger.warn("[LibraryMainView] 部分文件导入失败", result.failures);
      }
      await refresh();
    } catch (error) {
      logger.warn("[LibraryMainView] 导入文件失败", error);
    }
  }, [currentParentId, library, platform, refresh]);

  const handleUploadFolder = useCallback(async (parentId?: string) => {
    const targetParentId = parentId ?? currentParentId;
    if (!library || !targetParentId) return;
    try {
      const dir = await platform.selectDirectory();
      if (!dir) return;
      await library.importFromPaths({ parentId: targetParentId, paths: [dir] });
      await refresh();
    } catch (error) {
      logger.warn("[LibraryMainView] 上传文件夹失败", error);
    }
  }, [currentParentId, library, platform, refresh]);

  /** 预览态保存：写回条目文本并刷新目录树（大小 / 更新时间）。 */
  const savePreviewText = useCallback(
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

  /** 读取预览条目的稳定文本：复制 / 导出 Markdown 共用。 */
  const readPreviewText = useCallback(
    async (itemId: string): Promise<string> => {
      if (!library) throw new Error("资料库服务不可用");
      const result = await library.readItemText({ itemId });
      return result.text;
    },
    [library],
  );

  /** 导出 Markdown 包：md + assets 由服务端打包成 zip，UI 只负责另存为。 */
  const exportPreviewBundle = useCallback(
    async (itemId: string): Promise<{ dataBase64: string; fileName: string }> => {
      if (!library) throw new Error("资料库服务不可用");
      return library.exportItemBundle({ itemId });
    },
    [library],
  );

  /** 一键可视化：固化为新任务，由 Agent 生成图表/信息图。 */
  const handleVisualize = useCallback(
    (item: LibraryItem) => {
      const started = dispatchLibraryVisualize({ entryId: item.id, name: item.name });
      toast(
        intl.formatMessage({
          id: started ? "library.visualize.started" : "library.visualize.unavailable",
        }),
      );
    },
    [intl],
  );

  /** Markdown AI 编辑：把选区和指令送入新任务。 */
  const handleAiEdit = useCallback(
    (item: LibraryItem, text: string, instruction: string) => {
      const started = dispatchLibraryAiEdit({
        entryId: item.id,
        name: item.name,
        selection: text,
        instruction,
      });
      toast(
        intl.formatMessage({
          id: started ? "library.editor.aiTaskStarted" : "library.editor.aiTaskUnavailable",
        }),
      );
    },
    [intl],
  );

  /** 预览态粘贴图片：写入条目附件，返回 Markdown 使用的 `assets/<name>`。 */
  const writePreviewAsset = useCallback(
    async (itemId: string, base64: string, name: string) => {
      if (!library) throw new Error("资料库服务不可用");
      const result = await library.writeItemAsset({ itemId, name, base64 });
      return result.relativePath;
    },
    [library],
  );

  /** 预览态面包屑：本地产物 / 所在文件夹链 / 文件名（最后一级粗体）。 */
  const previewCrumbs = useMemo<LibraryBreadcrumbItem[]>(() => {
    if (!previewItem) return [];
    const chain = tree ? resolveFolderChain(tree, previewItem.parentId) : [];
    return [
      { label: artifactsLabel, onClick: () => navigateToFolder(null) },
      ...chain.map((folder) => ({
        label: folder.name,
        onClick: () => navigateToFolder(folder.id),
      })),
      { label: previewItem.name },
    ];
  }, [artifactsLabel, navigateToFolder, previewItem, tree]);

  if (!library) {
    return (
      <div className="flex h-full items-center justify-center px-6">
        <p className="text-ui-sm text-foreground-subtle">
          {intl.formatMessage({ id: "library.unavailable" })}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 bg-background text-foreground">
      {navCollapsed ? null : (
      <LibraryNavColumn
        tree={tree}
        activeView={view}
        activeFolderId={folderId}
        collapsedFolderIds={collapsedFolderIds}
        onSearch={() => setSearchOpen(true)}
        onSelectRecent={() => {
          setView("recent");
          setFolderId(null);
          resetListState();
        }}
        onSelectItems={() => {
          setView("items");
          setFolderId(null);
          resetListState();
        }}
        onSelectFolder={(nextFolderId) => {
          setView("items");
          setFolderId(nextFolderId);
          resetListState();
        }}
        onToggleFolder={toggleFolder}
        onCreateFolder={(parentId) => void commands.handleCreateFolder(parentId)}
        onCreateDoc={(parentId) => {
          const target = parentId ?? currentParentId;
          if (target) void commands.handleCreateDoc(target);
        }}
        onCreateCsv={(parentId) => {
          const target = parentId ?? currentParentId;
          if (target) void commands.handleCreateCsv(target);
        }}
        onUploadFiles={(parentId) => void handleUploadFiles(parentId)}
        onUploadFolder={(parentId) => void handleUploadFolder(parentId)}
        onAddLink={(parentId) => {
          setAddLinkParentId(parentId ?? currentParentId);
          setAddLinkOpen(true);
        }}
        onTeamSpacePlus={() =>
          toast(intl.formatMessage({ id: "library.teamSpace.comingSoon" }))
        }
        folderOptions={folderOptions}
        onOpenItem={openPreview}
        onEntryAction={(entry, action, targetFolderId) =>
          handleEntryAction(entry, action, targetFolderId, "nav")
        }
        renamingId={renameSource === "nav" ? renamingId : null}
        renameValue={renameValue}
        onRenameChange={setRenameValue}
        onRenameCommit={() => {
          if (renamingId) void commands.handleRename(renamingId, renameValue);
          setRenamingId(null);
          setRenameSource(null);
        }}
        onRenameCancel={() => {
          setRenamingId(null);
          setRenameSource(null);
        }}
      />
      )}

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {previewItem ? null : (
          <LibraryHeader
            crumbs={view === "items" ? listCrumbs : []}
            navCollapsed={navCollapsed}
            onToggleNav={() => setNavCollapsed((current) => !current)}
          />
        )}
        {previewItem ? (
          <LibraryPreviewPane
            // 切换条目时整棵预览子树重新挂载，避免 savedAt / pinned / 图片缩放等状态串档。
            key={previewItem.id}
            item={previewItem}
            breadcrumbs={previewCrumbs}
            navCollapsed={navCollapsed}
            onToggleNav={() => setNavCollapsed((current) => !current)}
            onOpenExternal={handleOpenExternal}
            onCopyLink={handleCopyLink}
            onShare={handleShare}
            onAddToTask={(item) => commands.handleAddToTask({ kind: "item", ...item })}
            onVisualize={handleVisualize}
            onAiEdit={handleAiEdit}
            onSaveText={savePreviewText}
            onReadText={readPreviewText}
            onExportBundle={exportPreviewBundle}
            onWriteAsset={writePreviewAsset}
          />
        ) : view === "recent" ? (
          <LibraryRecentView
            tree={tree}
            items={recentItems}
            filter={filter}
            onFilterChange={setFilter}
            onOpenItem={openPreview}
          />
        ) : (
          <>
            <LibraryToolbar
              filter={filter}
              onFilterChange={setFilter}
              favoritesOnly={favoritesOnly}
              onFavoritesOnlyChange={setFavoritesOnly}
            />
            <LibraryFileList
              groups={groups}
              selectedIds={selectedIds}
              sort={sort}
              onSortChange={(field: LibrarySortField) =>
                setSort((current) => ({
                  field,
                  order: current.field === field && current.order === "desc" ? "asc" : "desc",
                }))
              }
              onOpenItem={openPreview}
              onToggleSelect={(itemId) =>
                setSelectedIds((current) => {
                  const next = new Set(current);
                  if (next.has(itemId)) next.delete(itemId);
                  else next.add(itemId);
                  return next;
                })
              }
              onOpenFolder={(nextFolderId) =>
                navigateToFolder(
                  nextFolderId === "root" || nextFolderId === tree?.rootFolderId
                    ? null
                    : nextFolderId,
                )
              }
              onAction={handleAction}
              onEntryAction={(entry, action, targetFolderId) =>
                handleEntryAction(entry, action, targetFolderId, "list")
              }
              folderOptions={folderOptions}
              onCreateDoc={(parentId) => {
                const target = parentId ?? currentParentId;
                if (target) void commands.handleCreateDoc(target);
              }}
              onCreateCsv={(parentId) => {
                const target = parentId ?? currentParentId;
                if (target) void commands.handleCreateCsv(target);
              }}
              onCreateFolder={(parentId) => void commands.handleCreateFolder(parentId)}
              onUploadFiles={(parentId) => void handleUploadFiles(parentId)}
              onUploadFolder={(parentId) => void handleUploadFolder(parentId)}
              onAddLink={(parentId) => {
                setAddLinkParentId(parentId ?? currentParentId);
                setAddLinkOpen(true);
              }}
              folders={listFolders}
              collapsedFolderIds={collapsedFolderIds}
              onToggleFolder={toggleFolder}
              emptyTextId={emptyTextId}
              renamingId={renameSource === "list" ? renamingId : null}
              renameValue={renameValue}
              onRenameChange={setRenameValue}
              onRenameCommit={() => {
                if (renamingId) void commands.handleRename(renamingId, renameValue);
                setRenamingId(null);
                setRenameSource(null);
              }}
              onRenameCancel={() => {
                setRenamingId(null);
                setRenameSource(null);
              }}
            />
            <LibrarySelectionBar
              count={selectedIds.size}
              folderOptions={folderOptions}
              onMove={(targetFolderId) => {
                if (!tree) return;
                void Promise.all(
                  [...selectedIds].map((id) => commands.handleMove(id, targetFolderId)),
                );
                setSelectedIds(new Set());
              }}
              onDelete={() => {
                if (!tree) return;
                const entries = [...selectedIds]
                  .map((id) => tree.items.find((item) => item.id === id))
                  .filter((item): item is LibraryItem => Boolean(item));
                // 串行执行：handleDelete 内部每次都会弹确认框，并发会让多个弹窗互相覆盖。
                // 每成功删除一条才从选择集移除，用户取消确认时不会丢失选择。
                void (async () => {
                  for (const item of entries) {
                    const deleted = await commands.handleDelete({ kind: "item", ...item });
                    if (deleted) removeFromSelection([item.id]);
                  }
                })();
              }}
              onAddToTask={() => {
                if (!tree) return;
                const items = [...selectedIds]
                  .map((id) => tree.items.find((candidate) => candidate.id === id))
                  .filter((item): item is LibraryItem => Boolean(item));
                if (items.length === 1) {
                  // 单选保持原行为：逐条固化修订并创建任务。
                  commands.handleAddToTask({ kind: "item", ...items[0]! });
                } else if (items.length > 1) {
                  // 多选只创建一个任务：App 侧收集全部修订后合成一份 prompt。
                  if (
                    dispatchLibraryBatchAddToTask({
                      entries: items.map((item) => ({ entryId: item.id, name: item.name })),
                    })
                  ) {
                    toast(intl.formatMessage({ id: "library.addToTask.started" }));
                  }
                }
                setSelectedIds(new Set());
              }}
              onClear={() => setSelectedIds(new Set())}
            />
          </>
        )}
      </section>

      <LibrarySearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        tree={tree}
        search={searchLibrary}
        onOpenItem={openPreview}
      />

      <LibraryAddLinkDialog
        open={addLinkOpen}
        onClose={() => setAddLinkOpen(false)}
        onConfirm={(input) => {
          const target = addLinkParentId ?? currentParentId;
          if (target) void commands.handleConfirmAddLink(target, input);
          setAddLinkOpen(false);
          setAddLinkParentId(null);
        }}
      />
    </div>
  );
}
