import { useCallback } from "react";
import type { ILibraryService, LibraryEntry, LibraryItem, LibraryTree } from "@luan/services";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { toast } from "@/components/ui/toast.js";
import { dispatchLibraryAddToTask } from "@/library/libraryTaskBridge.js";
import { countLibraryTreeItems } from "@/library/libraryPresentation.js";

/**
 * 资料库条目变更动作集（从主视图抽出）：删除 / 移动 / 重命名提交 / 添加到任务 /
 * 新建文档·表格 / 添加链接确认。全部命令转发给 LibraryService，刷新由调用方注入。
 */

interface UseLibraryActionsOptions {
  library: ILibraryService;
  tree: LibraryTree | null;
  confirm: ReturnType<typeof import("@/hooks/useConfirmDialog.js").useConfirmDialog>;
  openPreview: (item: LibraryItem) => void;
  refresh: () => Promise<void>;
  /** 删除命中当前预览条目（或其父目录）时通知主视图收起预览。 */
  onPreviewInvalidated: (deleted: LibraryEntry) => void;
}

export function useLibraryActions(options: UseLibraryActionsOptions) {
  const { library, tree, confirm, openPreview, refresh, onPreviewInvalidated } = options;
  const { intl } = useLuanIntl();

  const handleDelete = useCallback(
    async (entry: LibraryEntry) => {
      const confirmed = await confirm({
        title: intl.formatMessage({ id: "library.deleteConfirm.title" }),
        description: intl.formatMessage(
          { id: "library.deleteConfirm.description" },
          { name: entry.name },
        ),
        confirmLabel: intl.formatMessage({ id: "library.deleteConfirm.confirm" }),
        cancelLabel: intl.formatMessage({ id: "library.deleteConfirm.cancel" }),
      });
      if (!confirmed) return;
      try {
        await library.deleteEntry({ entryId: entry.id });
        onPreviewInvalidated(entry);
        await refresh();
      } catch (error) {
        logger.warn("[Library] 删除失败", error);
      }
    },
    [confirm, intl, library, onPreviewInvalidated, refresh],
  );

  const handleMove = useCallback(
    async (entryId: string, newParentId: string) => {
      try {
        await library.updateEntry({ entryId, newParentId });
        await refresh();
      } catch (error) {
        logger.warn("[Library] 移动失败", error);
      }
    },
    [library, refresh],
  );

  const commitRename = useCallback(
    async (entryId: string | null, name: string) => {
      if (!entryId) return;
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

  const handleAddToTask = useCallback(
    (entry: LibraryEntry) => {
      if (!tree) return;
      if (entry.kind === "item" && entry.textBytes === 0) {
        toast(intl.formatMessage({ id: "library.addToTask.emptyHint" }));
        return;
      }
      if (entry.kind === "folder" && countLibraryTreeItems(tree, entry.id) === 0) {
        toast(intl.formatMessage({ id: "library.addToTask.emptyHint" }));
        return;
      }
      const consumed = dispatchLibraryAddToTask({
        entryId: entry.id,
        kind: entry.kind,
        name: entry.name,
      });
      if (consumed) {
        toast(intl.formatMessage({ id: "library.addToTask.started" }));
      }
    },
    [intl, tree],
  );

  const handleCreateDoc = useCallback(
    async (parentId: string) => {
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

  const handleCreateCsv = useCallback(
    async (parentId: string) => {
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

  const handleConfirmAddLink = useCallback(
    async (parentId: string, input: { url: string; title: string | null }) => {
      let host = input.url;
      try {
        host = new URL(input.url).hostname;
      } catch {
        // URL 校验已由弹窗按钮拦截；兜底用原文当标题。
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
    handleMove,
    commitRename,
    handleAddToTask,
    handleCreateDoc,
    handleCreateCsv,
    handleConfirmAddLink,
  };
}
