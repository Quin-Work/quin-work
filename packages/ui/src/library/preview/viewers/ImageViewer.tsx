import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  FlipHorizontal2Icon,
  FlipVertical2Icon,
  Maximize2Icon,
  RotateCcwIcon,
  RotateCwIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import { Button } from "@/components/ui/button.js";
import { LibraryViewerUnsupported } from "@/library/preview/states/LibraryViewerStates.js";

const MIN_SCALE = 0.1;
const MAX_SCALE = 5;
const SCALE_STEP = 0.1;

interface DragState {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly originX: number;
  readonly originY: number;
}

/**
 * 图片查看器：缩放、旋转、水平/垂直镜像、重置与拖拽平移。
 *
 * 所有变换都在 CSS transform 上完成，不修改原始图片数据；
 * 拖拽偏移独立于缩放，方便放大后查看局部细节。
 */
export function ImageViewer({ url, fileName }: { url: string; fileName: string }) {
  const { intl } = useQuinIntl();
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);

  const zoomIn = () => setScale((value) => Math.min(MAX_SCALE, value + SCALE_STEP));
  const zoomOut = () => setScale((value) => Math.max(MIN_SCALE, value - SCALE_STEP));
  const reset = () => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    setDragging(true);
    event.currentTarget.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setOffset({
      x: drag.originX + (event.clientX - drag.startX),
      y: drag.originY + (event.clientY - drag.startY),
    });
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const transform = [
    `translate(${offset.x}px, ${offset.y}px)`,
    `scale(${scale * (flipX ? -1 : 1)}, ${scale * (flipY ? -1 : 1)})`,
    `rotate(${rotation}deg)`,
  ].join(" ");

  // 正常状态下读取层一定会提供 URL；这里兜底，避免 <img src=""> 触发异常请求。
  if (!url) return <LibraryViewerUnsupported />;

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      <div
        className="flex min-h-0 flex-1 cursor-grab touch-none items-center justify-center overflow-hidden p-4 active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <img
          src={url}
          alt={fileName}
          className={`max-h-full max-w-full select-none object-contain ${
            dragging ? "" : "transition-transform duration-100"
          }`}
          style={{ transform }}
          draggable={false}
        />
      </div>
      <div className="flex shrink-0 items-center justify-center gap-1 border-t border-border px-3 py-1.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "library.preview.zoomOut" })}
          onClick={zoomOut}
        >
          <ZoomOutIcon className="size-3.5" />
        </Button>
        <span className="min-w-12 text-center text-ui-xs text-foreground-subtle">
          {Math.round(scale * 100)}%
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "library.preview.zoomIn" })}
          onClick={zoomIn}
        >
          <ZoomInIcon className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "library.preview.zoomReset" })}
          onClick={reset}
        >
          <Maximize2Icon className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "library.preview.rotateLeft" })}
          onClick={() => setRotation((value) => value - 90)}
        >
          <RotateCcwIcon className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "library.preview.rotateRight" })}
          onClick={() => setRotation((value) => value + 90)}
        >
          <RotateCwIcon className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "library.preview.flipHorizontal" })}
          onClick={() => setFlipX((value) => !value)}
        >
          <FlipHorizontal2Icon className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={intl.formatMessage({ id: "library.preview.flipVertical" })}
          onClick={() => setFlipY((value) => !value)}
        >
          <FlipVertical2Icon className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
