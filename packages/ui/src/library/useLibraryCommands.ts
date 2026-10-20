import { useCallback } from "react";
import type { ILibraryService, LibraryEntry, LibraryItem, LibraryTree } from "@quin/services";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { useConfirmDialog } from "@/hooks/useConfirmDialog.js";
import { toast } from "@/components/ui/toast.js";
import { logger } from "@/logger.js";
import { dispatchLibraryAddToTask } from "@/library/libraryTaskBridge.js";
import { countLibraryTreeItems } from "@/library/libraryViewModel.js";

/**
 * 资料库命令集（Task 8）：删除 / 重命名 / 移动 / 收藏 / 添加到任务 /
 * 新建文档·表格·文件夹 / 添加链接。
 *
 * 所有命令都只在主视图层做编排：事实变更全部走 `ILibraryService`，
 * 成功后由调用方注入的 `refresh` 重新拉取目录树（不在组件里维护第二份事实）。
 * `library` 允许为 null（远端连接或纯渲染测试），此时每个命令都必须安全早退。
 */
export interface LibraryCommandsOptions {
  library: ILibraryService | null;
  tree: LibraryTree | null;
  refresh: () => Promise<void>;
  openPreview: (item: LibraryItem) => void;
  closePreview: () => void;
}

export function useLibraryCommands({
  library,
  tree,
  refresh,
  openPreview,
  closePreview,
}: LibraryCommandsOptions) {
  const { intl } = useQuinIntl();
  const confirm = useConfirmDialog();

  /**
   * 删除条目或文件夹（递归删除由服务端负责）；成功后收起预览并刷新。
   * 返回是否真正删除，供调用方在批量删除时精确维护选择集。
   */
  const handleDelete = useCallback(
    async (entry: LibraryEntry): Promise<boolean> => {
      if (!library) return false;
      const confirmed = await confirm({
        title: intl.formatMessage({ id: "library.deleteConfirm.title" }),
        description: intl.formatMessage(
          { id: "library.deleteConfirm.description" },
          { name: entry.name },
        ),
        confirmLabel: intl.formatMessage({ id: "library.deleteConfirm.confirm" }),
        cancelLabel: intl.formatMessage({ id: "library.deleteConfirm.cancel" }),
        // 对齐 WorkBuddy 删除弹窗：紧凑尺寸、无键盘提示、危险确认色。
        compact: true,
        showKeyboardHints: false,
        confirmVariant: "destructive",
      });
      if (!confirmed) return false;
      try {
        await library.deleteEntry({ entryId: entry.id });
        closePreview();
        await refresh();
        return true;
      } catch (error) {
        logger.warn("[Library] 删除失败", error);
        return false;
      }
    },
    [closePreview, confirm, intl, library, refresh],
  );

  /** 重命名：空名字直接忽略，避免把条目改成不可见名称。 */
  const handleRename = useCallback(
    async (entryId: string, name: string) => {
      if (!library) return;
      const trimmed = name.trim();
      if (!trimmed) return;
      try {
        await library.updateEntry({ entryId, name: trimmed });
        await refresh();
      } catch (error) {
        logger.warn("[Library] 重命名失败", error);
      }
    },
    [library, refresh],
  );

  /** 移动到目标文件夹。 */
  const handleMove = useCallback(
    async (entryId: string, newParentId: string) => {
      if (!library) return;
      try {
        await library.updateEntry({ entryId, newParentId });
        await refresh();
      } catch (error) {
        logger.warn("[Library] 移动失败", error);
      }
    },
    [library, refresh],
  );

  /** 切换收藏（行内菜单与预览态共用同一入口）。 */
  const handleToggleFavorite = useCallback(
    async (item: LibraryItem) => {
      if (!library) return;
      try {
        await library.updateEntry({ entryId: item.id, favorite: !item.favorite });
        await refresh();
      } catch (error) {
        logger.warn("[Library] 收藏失败", error);
      }
    },
    [library, refresh],
  );

  /**
   * 添加到任务：通过事件总线交给 App 层固化修订并建任务。
   * 空文本条目 / 空文件夹先给明确提示，避免创建只有壳子的任务。
   */
  const handleAddToTask = useCallback(
    (entry: LibraryEntry) => {
      if (!library || !tree) return;
      if (entry.kind === "item" && entry.textBytes === 0) {
        toast(intl.formatMessage({ id: "library.addToTask.emptyHint" }));
        return;
      }
      if (entry.kind === "folder" && countLibraryTreeItems(tree, entry.id) === 0) {
        toast(intl.formatMessage({ id: "library.addToTask.emptyHint" }));
        return;
      }
      if (dispatchLibraryAddToTask({ entryId: entry.id, kind: entry.kind, name: entry.name })) {
        toast(intl.formatMessage({ id: "library.addToTask.started" }));
      }
    },
    [intl, library, tree],
  );

  /** 新建 Markdown 文档并立即打开预览。 */
  const handleCreateDoc = useCallback(
    async (parentId: string) => {
      if (!library) return;
      try {
        const item = await library.createTextItem({
          parentId,
          name: intl.formatMessage({ id: "library.create.docDefault" }),
          ext: "md",
          content: "",
        });
        await refresh();
        openPreview(item);
      } catch (error) {
        logger.warn("[Library] 新建文档失败", error);
      }
    },
    [intl, library, openPreview, refresh],
  );

  /** 新建 CSV 表格并立即打开预览。 */
  const handleCreateCsv = useCallback(
    async (parentId: string) => {
      if (!library) return;
      try {
        const item = await library.createTextItem({
          parentId,
          name: intl.formatMessage({ id: "library.create.csvDefault" }),
          ext: "csv",
          content: "",
        });
        await refresh();
        openPreview(item);
      } catch (error) {
        logger.warn("[Library] 新建表格失败", error);
      }
    },
    [intl, library, openPreview, refresh],
  );

  /** 新建文件夹。 */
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
        logger.warn("[Library] 新建文件夹失败", error);
      }
    },
    [intl, library, refresh],
  );

  /** 添加链接：落成一条 Markdown 条目（标题即文件名，正文含 URL）。 */
  const handleConfirmAddLink = useCallback(
    async (parentId: string, input: { url: string; title: string | null }) => {
      if (!library) return;
      let host = input.url;
      try {
        host = new URL(input.url).hostname;
      } catch {
        // URL 校验由弹窗负责；兜底用原文当标题。
      }
      const name = input.title ?? host;
      try {
        await library.createTextItem({
          parentId,
          name: `${name}.md`,
          ext: "md",
          content: [`# ${name}`, "", input.url].join("\n"),
        });
        await refresh();
      } catch (error) {
        logger.warn("[Library] 添加链接失败", error);
      }
    },
    [library, refresh],
  );

  return {
    handleDelete,
    handleRename,
    handleMove,
    handleToggleFavorite,
    handleAddToTask,
    handleCreateDoc,
    handleCreateCsv,
    handleCreateFolder,
    handleConfirmAddLink,
  };
}
