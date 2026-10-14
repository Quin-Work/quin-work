import { toast } from "@/components/ui/toast.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { renderBoardRegionToCanvas } from "@/board/engine/editor/exportRender.js";
import {
  deleteSelectionRecords,
  duplicateSelectionRecords,
} from "@/board/engine/editor/selection.js";
import { viewportPageBounds } from "@/board/engine/editor/camera.js";
import type { BoardEditor } from "@/board/engine/editor/Editor.js";
import type { BoardStore } from "@/board/engine/store.js";

/**
 * dock ⋮ 菜单与左侧竖排栏共用的**快速动作**：清空画布、副本、删除选中、复制为图片、
 * 透明背景导出（对齐 Quickdraw 官方 Clear board / Duplicate / Copy as image / Export — transparent）。
 * 状态的所有权仍在宿主（selection 与 version 由宿主持有），这里只封装动作。
 */
export function useBoardQuickActions(input: {
  readonly bumpVersion: () => void;
  readonly canvasName?: string | undefined;
  readonly editor: BoardEditor | null;
  readonly selection: readonly string[];
  readonly store: BoardStore;
}): {
  readonly clearBoard: () => void;
  readonly copyImageToClipboard: () => void;
  readonly deleteSelection: () => void;
  readonly duplicateSelection: () => void;
  readonly exportTransparentPng: () => void;
} {
  const { bumpVersion, canvasName, editor, selection, store } = input;
  const { intl } = useQuinIntl();

  // 清空画布（⇧⌘⌫）：一个事务 = 一条可撤销记录（对齐官方 Clear board）。
  const clearBoard = (): void => {
    const ids = store
      .all()
      .filter((record) => record.typeName !== "asset")
      .map((record) => record.id);
    if (ids.length === 0) return;
    store.transact(() => {
      store.remove(ids);
    });
    editor?.setSelection([]);
    bumpVersion();
  };

  const duplicateSelection = (): void => {
    if (selection.length === 0) return;
    const ids = duplicateSelectionRecords(store, selection);
    editor?.setSelection(ids);
    bumpVersion();
  };

  const deleteSelection = (): void => {
    if (selection.length === 0) return;
    deleteSelectionRecords(store, selection);
    editor?.setSelection([]);
    bumpVersion();
  };

  // 复制为图片：当前视口原样进剪贴板（对齐官方 Copy as image）。
  const copyImageToClipboard = (): void => {
    if (editor === null) return;
    editor.canvas.toBlob((blob) => {
      if (blob === null) return;
      navigator.clipboard
        .write([new ClipboardItem({ "image/png": blob })])
        .then(() => {
          toast(intl.formatMessage({ id: "canvas.exportImage.saved" }));
        })
        .catch(() => {
          toast(intl.formatMessage({ id: "canvas.board.action.copyFailed" }), {
            variant: "warning",
          });
        });
    }, "image/png");
  };

  // 透明背景导出 PNG：内容按 2x 渲染在透明底上，直接下载（对齐官方 Export — transparent）。
  const exportTransparentPng = (): void => {
    if (editor === null) return;
    const canvas = renderBoardRegionToCanvas(editor, {
      bounds: viewportPageBounds(editor.camera, editor.viewSize()),
      scale: 2,
      transparent: true,
    });
    if (canvas === null) return;
    const link = document.createElement("a");
    link.download = `${canvasName ?? "canvas"}-transparent.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  return {
    clearBoard,
    copyImageToClipboard,
    deleteSelection,
    duplicateSelection,
    exportTransparentPng,
  };
}
