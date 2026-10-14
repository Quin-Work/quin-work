import { useEffect, useRef, useState } from "react";
import type { BoardEditor } from "@/board/engine/editor/Editor.js";
import {
  lineBaseline,
  noteLayout,
  textLayout,
} from "@/board/engine/shapes/textLayout.js";
import { themeOf } from "@/board/engine/palette.js";

/**
 * 文字 / 便签的**就地编辑覆盖层**（对齐官方：虚线框精确贴合文本，便签在便签内部居中编辑）。
 *
 * 三条纪律：
 * - **批次归覆盖层管**：挂载时 `beginBatch()`，收尾时 `endBatch()`——建形（引擎）与
 *   逐字输入（这里）合成**一个撤销条目**；空文本收尾 = 误触，删形。
 * - **几何逐像素贴合渲染器**：位置/字号/行高/字体全部由 `textLayout` / `noteLayout`
 *   （与 canvas 渲染同一来源）按相机换算到屏幕——编辑时看到的就是收笔后的样子。
 * - **样式跟渲染器走**：文字用主题描边色、便签用便签墨色，背景透明只留虚线框（官方形态）。
 */
export function BoardTextEditor({
  editor,
  onClose,
  shapeId,
}: {
  readonly editor: BoardEditor;
  readonly onClose: () => void;
  readonly shapeId: string;
}) {
  const areaRef = useRef<HTMLTextAreaElement | null>(null);
  const [box, setBox] = useState<{
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
    readonly fontSize: number;
    readonly lineHeight: number;
    readonly font: string;
    readonly color: string;
    readonly center: boolean;
  } | null>(null);
  const [value, setValue] = useState("");

  useEffect(() => {
    const shape = editor.store.get(shapeId);
    if (shape === undefined || shape.typeName !== "shape") {
      onClose();
      return;
    }
    setValue(String((shape.props as { text?: string }).text ?? ""));
    editor.store.beginBatch();

    const reposition = (): void => {
      const record = editor.store.get(shapeId);
      if (record === undefined || record.typeName !== "shape") return;
      const props = record.props as {
        text?: string;
        size?: "s" | "m" | "l" | "xl";
        scale?: number;
        font?: "draw" | "sans" | "serif" | "mono";
        w?: number;
        color?: string;
      };
      const origin = editor.pageToScreen(record.x as number, record.y as number);
      const z = editor.camera.z;
      const ps = props.scale ?? 1;
      const roles = themeOf(editor.theme.id).colors;
      const strokeColor =
        roles[(props.color ?? "blue") as keyof typeof roles]?.stroke ?? editor.theme.noteText;
      if (record.type === "text") {
        const layout = textLayout(record as never);
        setBox({
          left: origin.x,
          top: origin.y,
          width: Math.max(40, layout.w) * z,
          height: Math.max(layout.h, layout.lineHeight) * z,
          fontSize: layout.fontSize * z,
          lineHeight: layout.lineHeight * z,
          font: layout.font,
          color: strokeColor,
          center: false,
        });
        return;
      }
      if (record.type === "note") {
        const layout = noteLayout(record as never);
        // 便签页面尺寸 = 200 × boxH，再乘 props.scale；文本区左右各留 20 内边距、垂直居中。
        setBox({
          left: origin.x + 20 * ps * z,
          top: origin.y + Math.max(20, layout.boxH / 2 - layout.textH / 2) * ps * z,
          width: 160 * ps * z,
          height: Math.max(layout.textH, layout.lineHeight) * ps * z,
          fontSize: layout.fontSize * ps * z,
          lineHeight: layout.lineHeight * ps * z,
          font: layout.font,
          color: editor.theme.noteText,
          center: true,
        });
      }
    };
    reposition();
    const offCamera = editor.on("camera", reposition);
    const offChange = editor.on("change", reposition);
    const area = areaRef.current;
    if (area !== null) {
      area.focus();
      area.selectionStart = area.value.length;
    }
    return () => {
      offCamera();
      offChange();
      // 收尾：空文本 = 误触，删形；无论哪种都结束这一次手势批次。
      const current = editor.store.get(shapeId);
      if (current !== undefined) {
        const text = String((current.props as { text?: string }).text ?? "").trim();
        if (text === "") editor.store.remove([shapeId]);
      }
      editor.store.endBatch();
      editor.requestRender();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- shapeId/editor/onClose 由调用方保证稳定
  }, [editor, shapeId]);

  return (
    <textarea
      autoFocus
      className="absolute z-30 resize-none overflow-hidden border border-dashed border-brand bg-transparent p-0 text-foreground outline-none"
      data-board-text-editor="true"
      ref={areaRef}
      style={
        box === null
          ? { visibility: "hidden" }
          : {
              left: box.left,
              top: box.top,
              width: box.width,
              height: box.height,
              lineHeight: `${box.lineHeight}px`,
              fontSize: `${box.fontSize}px`,
              fontFamily: box.font,
              color: box.color,
              textAlign: box.center ? "center" : "start",
              fontWeight: 500,
            }
      }
      value={value}
      onBlur={onClose}
      onChange={(event) => {
        const next = event.target.value;
        setValue(next);
        const shape = editor.store.get(shapeId);
        if (shape !== undefined) {
          editor.store.update(shapeId, { props: { text: next } });
        }
      }}
      onKeyDown={(event) => {
        // Esc = 收笔（对齐官方 Enter/Esc 语义）；其余按键不再向外传播，避免触发画布快捷键。
        event.stopPropagation();
        if (event.key === "Escape" || (event.key === "Enter" && !event.shiftKey)) {
          event.preventDefault();
          onClose();
        }
      }}
    />
  );
}
