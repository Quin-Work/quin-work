import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { cn } from "@/components/lib/utils.js";
import { isArtifactSelected } from "./boardArtifactSelection.js";
import { BOARD_CARD_FALLBACK, artifactCardBounds } from "./boardCulling.js";
import type { BoardRecord } from "./engine/store.js";

/**
 * 产物覆盖层（SPEC 第四节）：产物卡片是 React 组件（图片 / 视频流 / HTML 沙箱），画不进 canvas 2D，
 * 所以按相机的 `pageToScreen` 变换**绝对定位**在板上方。
 *
 * 位置不是这里算的：引擎的渲染循环每次都算一遍并写进这个容器的子节点上
 * （`onArtifactLayout` → `containerRef`），因为"卡片跟着相机走"必须和板上那一层同一帧。
 * 这里只负责摆 DOM 与高亮（选中描边、拖动阴影）。
 */
export interface BoardArtifactLayerProps {
  /** 引擎写卡片位置用的容器（`containerRef` 由宿主转交）。 */
  readonly containerRef: RefObject<HTMLDivElement | null>;
  readonly draggingIds: readonly string[];
  readonly items: readonly CanvasArtifactItem[];
  readonly onCardPointerDown: (id: string, event: ReactPointerEvent<HTMLElement>) => void;
  readonly records: readonly BoardRecord[];
  readonly selection: readonly string[];
}

export function BoardArtifactLayer(props: BoardArtifactLayerProps) {
  return (
    <div ref={props.containerRef} className="pointer-events-none absolute inset-0 overflow-hidden">
      {props.records.map((record) => {
        const sourceId = record.sourceId as string;
        const item = props.items.find((candidate) => candidate.id === sourceId);
        if (item === undefined) return null;
        const box = artifactCardBounds(record);
        const width = box?.w ?? BOARD_CARD_FALLBACK.w;
        const height = box?.h ?? BOARD_CARD_FALLBACK.h;
        const selected = isArtifactSelected(record.id, props.selection);
        return (
          <div
            className={cn(
              "pointer-events-auto absolute origin-top-left rounded-lg border bg-surface shadow-lg",
              selected ? "border-brand ring-2 ring-brand/40" : "border-border",
              props.draggingIds.includes(record.id) && "shadow-xl",
            )}
            data-board-artifact={record.id}
            data-board-artifact-selected={selected ? "true" : "false"}
            key={record.id}
            onPointerDown={(event) => props.onCardPointerDown(record.id, event)}
            style={{ height, width }}
          >
            {item.render({ selected })}
          </div>
        );
      })}
    </div>
  );
}
