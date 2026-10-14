import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { BoardEditor } from "@/board/engine/editor/Editor.js";

/**
 * 图片插入管线（对齐官方 pick / paste / drop 三条入口）：
 * - `openImagePicker()` 由 dock 的图片按钮调用（文件选择）；
 * - 粘贴与拖放监听挂在画布容器上，走同一条插入管线；
 * - `insertImageFile` 供其它入口（未来聊天产物落画布等）复用。
 *
 * 插入语义：一个手势一个撤销批次——资产记录（dataURL）与形状放进同一个事务；
 * 尺寸按视口 60% 封顶等比缩放，插在当前视口中心。
 */
export function useBoardImageInsert(input: {
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly editor: BoardEditor | null;
  readonly onInserted: () => void;
}): {
  readonly imageInputRef: RefObject<HTMLInputElement | null>;
  readonly insertImageFile: (file: File) => void;
  readonly openImagePicker: () => void;
} {
  const { containerRef, editor, onInserted } = input;
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const insertImageFile = useCallback(
    (file: File): void => {
      if (editor === null) return;
      const reader = new FileReader();
      reader.onload = () => {
        const src = String(reader.result ?? "");
        const image = new Image();
        image.onload = () => {
          const view = editor.viewSize();
          const camera = editor.camera;
          // 视口中心（页面坐标）。
          const center = {
            x: (view.w / 2 - camera.x) / camera.z,
            y: (view.h / 2 - camera.y) / camera.z,
          };
          const maxW = Math.max(120, (view.w * 0.6) / camera.z);
          const maxH = Math.max(120, (view.h * 0.6) / camera.z);
          const fit = Math.min(1, maxW / image.naturalWidth, maxH / image.naturalHeight);
          const w = Math.max(24, Math.round(image.naturalWidth * fit));
          const h = Math.max(24, Math.round(image.naturalHeight * fit));
          const assetId = `asset-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          const shapeId = `image-${assetId}`;
          // 一个手势一个撤销批次：资产记录与形状放进同一个事务。
          editor.store.transact(() => {
            editor.store.put({
              id: assetId,
              typeName: "asset",
              src,
              w: image.naturalWidth,
              h: image.naturalHeight,
            } as never);
            editor.store.put({
              id: shapeId,
              typeName: "shape",
              type: "image",
              x: center.x - w / 2,
              y: center.y - h / 2,
              rot: 0,
              z: editor.store.maxZ() + 1,
              props: { assetId, w, h },
            } as never);
          });
          onInserted();
        };
        image.src = src;
      };
      reader.readAsDataURL(file);
    },
    [editor, onInserted],
  );

  useEffect(() => {
    if (editor === null) return undefined;
    const container = containerRef.current;
    if (container === null) return undefined;
    const readImage = (files: FileList | null | undefined): void => {
      const file = [...(files ?? [])].find((entry) => entry.type.startsWith("image/"));
      if (file !== undefined) insertImageFile(file);
    };
    const onPaste = (event: ClipboardEvent): void => {
      readImage(event.clipboardData?.files);
    };
    const onDrop = (event: DragEvent): void => {
      event.preventDefault();
      readImage(event.dataTransfer?.files);
    };
    const onDragOver = (event: DragEvent): void => {
      event.preventDefault();
    };
    container.addEventListener("paste", onPaste);
    container.addEventListener("dragover", onDragOver);
    container.addEventListener("drop", onDrop);
    return () => {
      container.removeEventListener("paste", onPaste);
      container.removeEventListener("dragover", onDragOver);
      container.removeEventListener("drop", onDrop);
    };
  }, [containerRef, editor, insertImageFile]);

  return {
    imageInputRef,
    insertImageFile,
    openImagePicker: () => imageInputRef.current?.click(),
  };
}
