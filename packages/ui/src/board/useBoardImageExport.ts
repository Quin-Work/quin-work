import { useCallback } from "react";
import { boardImageFileName } from "./exportFileNames.js";
import { toast } from "@/components/ui/toast.js";
import { usePlatform } from "@/hooks/usePlatform.js";
import { useLuanIntl } from "@/i18n/IntlProvider.js";
import { logger } from "@/logger.js";
import { boardExportPlan, boardExportRegion } from "./boardExport.js";
import type { BoardListNode } from "./boardNodeList.js";
import { buildBoardSvg } from "./boardSvgExport.js";
import type { BoardEditor } from "./engine/editor/Editor.js";
import { renderBoardRegionToCanvas } from "./engine/editor/exportRender.js";
import { shapesSortedForRender } from "./engine/editor/selection.js";
import type { BoardBounds } from "./engine/geometry.js";
import type { BoardStore } from "./engine/store.js";

/**
 * 「导出图片」（画板版，FR-20.26）：**PNG** 与 **SVG** 两种格式。
 *
 * 两条路线共用同一套纪律：不截屏幕；"选中导出"= 区域按选中项算、替身卡也只画选中的，
 * 画板上的手绘内容按**当前可见**范围一起导出（两套格式行为一致，免得同一个按钮有两种含义）。
 *
 * - **PNG**：手绘与背景由引擎在同一套渲染里画进离屏画布（`exportRender.ts`），卡片画成替身卡；
 * - **SVG**：内容按模型**重新描述成矢量**（`boardSvgExport.ts`，手绘用同一个压感轮廓函数），
 *   于是在别的工具里还能继续编辑、放大不糊。
 *
 * 三件事与清单导出共用同一套纪律：宿主没有保存能力就如实说、用户取消不是失败、
 * 成功要说清导了什么。
 */

export interface BoardImageExport {
  readonly exportImage: (format: "png" | "svg") => void;
}

export function useBoardImageExport(input: {
  readonly canvasName?: string | undefined;
  /** 产物替身卡的数据：复用清单导出的那套归一（标题 / 种类 / 包围盒）。 */
  readonly cards: readonly BoardListNode[];
  readonly editor: BoardEditor | null;
  readonly selection: readonly string[];
  readonly store: BoardStore;
}): BoardImageExport {
  const { intl } = useLuanIntl();
  const platform = usePlatform();
  const { canvasName, cards, editor, selection, store } = input;

  const exportImage = useCallback(
    (format: "png" | "svg") => {
      if (editor === null) return;
      const saveFile = platform?.saveFile;
      if (!saveFile) {
        logger.warn("[board-export] 当前宿主不支持保存文件，导出未完成");
        toast(intl.formatMessage({ id: "canvas.export.unsupported" }), { variant: "warning" });
        return;
      }
      const region = boardExportRegion(store, selection);
      if (region === null) {
        toast(intl.formatMessage({ id: "canvas.exportImage.empty" }), { variant: "warning" });
        return;
      }
      const plan = boardExportPlan(region);
      const now = new Date();
      const suggestedName = boardImageFileName(canvasName?.trim() || "canvas", format, now);
      const allowed = selection.length > 0 ? new Set(selection) : undefined;
      const pickedCards =
        allowed === undefined ? cards : cards.filter((card) => allowed.has(card.id));

      void (async () => {
        try {
          const blob = await buildBlob({
            cards: pickedCards,
            editor,
            format,
            plan,
            region,
            store,
          });
          if (blob === null) throw new Error("export produced no image");
          const saved = await saveFile({ data: await blob.arrayBuffer(), suggestedName });
          if (saved.canceled === true) return;
          toast(
            intl.formatMessage(
              { id: "canvas.exportImage.saved" },
              { height: plan.pixelHeight, name: suggestedName, width: plan.pixelWidth },
            ),
          );
          logger.info("[board-export] 导出画板图片", {
            format,
            height: plan.pixelHeight,
            width: plan.pixelWidth,
          });
        } catch (error) {
          logger.warn("[board-export] 导出图片失败", error);
          toast(
            intl.formatMessage(
              { id: "canvas.export.failed" },
              { message: error instanceof Error ? error.message : String(error) },
            ),
            { variant: "warning" },
          );
        }
      })();
    },
    [canvasName, cards, editor, intl, platform, selection, store],
  );

  return { exportImage };
}

/** 两种格式的产物：PNG 走离屏画布 + 合成，SVG 走矢量重描述。 */
async function buildBlob(options: {
  readonly cards: readonly BoardListNode[];
  readonly editor: BoardEditor;
  readonly format: "png" | "svg";
  readonly plan: {
    readonly pixelHeight: number;
    readonly pixelWidth: number;
    readonly scale: number;
  };
  readonly region: BoardBounds;
  readonly store: BoardStore;
}): Promise<Blob | null> {
  const { cards, editor, format, plan, region, store } = options;
  if (format === "svg") {
    const markup = buildBoardSvg({
      bounds: region,
      cards,
      scale: plan.scale,
      shapes: shapesSortedForRender(store),
      theme: editor.theme,
    });
    return new Blob([markup], { type: "image/svg+xml" });
  }

  const boardCanvas = renderBoardRegionToCanvas(editor, { bounds: region, scale: plan.scale });
  const composer = document.createElement("canvas");
  composer.width = plan.pixelWidth;
  composer.height = plan.pixelHeight;
  const ctx = composer.getContext("2d");
  if (boardCanvas === null || ctx === null) return null;
  ctx.drawImage(boardCanvas, 0, 0);
  drawExportCards(ctx, cards, {
    accent: editor.theme.selection,
    origin: region,
    scale: plan.scale,
  });
  // toBlob 而不是 toDataURL：同一张图，前者不会把 base64 撑成 1.33 倍的字符串。
  return new Promise<Blob | null>((resolve) =>
    composer.toBlob((value) => resolve(value), "image/png"),
  );
}

/** 替身卡：圆角矩形 + 标题 + 种类，按导出比例缩放（`origin` 是导出区域左上角）。 */
function drawExportCards(
  ctx: CanvasRenderingContext2D,
  cards: readonly BoardListNode[],
  options: { readonly accent: string; readonly origin: BoardBounds; readonly scale: number },
): void {
  const { accent, origin, scale } = options;
  ctx.save();
  ctx.textBaseline = "top";
  for (const card of cards) {
    const x = (card.bounds.x - origin.x) * scale;
    const y = (card.bounds.y - origin.y) * scale;
    const width = Math.max(4, card.bounds.w * scale);
    const height = Math.max(4, card.bounds.h * scale);
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, Math.min(12 * scale, width / 6, height / 6));
    ctx.fillStyle = "rgba(128, 140, 160, 0.16)";
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1, scale);
    ctx.stroke();

    const padding = 10 * scale;
    const maxWidth = Math.max(8, width - padding * 2);
    ctx.fillStyle = accent;
    ctx.font = `${Math.round(14 * scale)}px system-ui, -apple-system, Segoe UI, sans-serif`;
    ctx.fillText(truncate(card.title, 60), x + padding, y + padding, maxWidth);
    ctx.font = `${Math.round(11 * scale)}px system-ui, -apple-system, Segoe UI, sans-serif`;
    ctx.fillText(card.kindLabel, x + padding, y + padding + 20 * scale, maxWidth);
  }
  ctx.restore();
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
