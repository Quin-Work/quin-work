import { useState } from "react";
import { MinusIcon, PlusIcon, RotateCcwIcon } from "lucide-react";
import { Button } from "@/components/ui/button.js";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.js";
import { useQuinIntl } from "@/i18n/IntlProvider.js";
import type { CanvasArtifactItem } from "@/app-shell/canvas/canvasArtifactItem.js";
import { COMPARE_ZOOM_DEFAULT, clampCompareZoom } from "./boardSideBySide.js";

/**
 * 对比视图（FR-20.23 的「凑近看」半边，旧画布的 `CanvasCompareDialog`）。
 *
 * 画布上的「并排对比」解决"摆到一起"，这里解决"凑近看"：2–4 个产物铺满一屏、**同步缩放**
 * （一个倍率管所有面板，否则"对比"就成了两把尺子）。
 *
 * 三条刻意的取舍：
 * 1. **不自己做渲染**：面板里仍然是画布那份 `render()`——图片、HTML、视频各走既有的预览链路，
 *    对比视图不复制一套取数逻辑，也就不会出现"画布上看得到、对比里打不开"；
 * 2. **缩放改盒子尺寸而不是 CSS transform**：transform 不参与布局，放大后既没有滚动条也没法平移，
 *    用户会以为"内容被裁掉了"；改盒子尺寸后滚动与平移都是浏览器原生行为；
 * 3. **滑块对比与像素差异暂不在这一版**：它们要读 `<img>` 像素并逐像素比对
 *    （旧画布为此养了 `canvasCompare.ts` + `imageDiff.ts` 两个模块）。这一版先把"并排 + 同步缩放"
 *    做扎实——它是绝大多数对比场景。
 */
export interface BoardCompareDialogProps {
  readonly items: readonly CanvasArtifactItem[];
  readonly onOpenChange: (open: boolean) => void;
  readonly open: boolean;
}

export function BoardCompareDialog(props: BoardCompareDialogProps) {
  const { intl } = useQuinIntl();
  const [zoom, setZoom] = useState(COMPARE_ZOOM_DEFAULT);

  return (
    <Dialog onOpenChange={props.onOpenChange} open={props.open}>
      <DialogContent className="max-w-6xl" data-board-compare-dialog="true">
        <DialogHeader>
          <DialogTitle>{intl.formatMessage({ id: "canvas.compareView" })}</DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-1">
          <Button
            aria-label={intl.formatMessage({ id: "canvas.zoomOut" })}
            className="size-7 shrink-0 rounded-md p-0"
            data-board-compare-zoom="out"
            onClick={() => setZoom((current) => clampCompareZoom(current / 1.25))}
            size="sm"
            title={intl.formatMessage({ id: "canvas.zoomOut" })}
            type="button"
            variant="ghost"
          >
            <MinusIcon className="size-3.5" />
          </Button>
          <span className="min-w-14 text-center text-ui-sm tabular-nums text-foreground-subtle">
            {`${Math.round(zoom * 100)}%`}
          </span>
          <Button
            aria-label={intl.formatMessage({ id: "canvas.zoomIn" })}
            className="size-7 shrink-0 rounded-md p-0"
            data-board-compare-zoom="in"
            onClick={() => setZoom((current) => clampCompareZoom(current * 1.25))}
            size="sm"
            title={intl.formatMessage({ id: "canvas.zoomIn" })}
            type="button"
            variant="ghost"
          >
            <PlusIcon className="size-3.5" />
          </Button>
          <Button
            aria-label={intl.formatMessage({ id: "canvas.zoomReset" })}
            className="size-7 shrink-0 rounded-md p-0"
            data-board-compare-zoom="reset"
            onClick={() => setZoom(COMPARE_ZOOM_DEFAULT)}
            size="sm"
            title={intl.formatMessage({ id: "canvas.zoomReset" })}
            type="button"
            variant="ghost"
          >
            <RotateCcwIcon className="size-3.5" />
          </Button>
        </div>

        <div
          className="grid max-h-[70vh] gap-3 overflow-auto"
          style={{ gridTemplateColumns: `repeat(${props.items.length}, minmax(0, 1fr))` }}
        >
          {props.items.map((item) => (
            <section
              className="flex min-w-0 flex-col gap-1"
              data-board-compare-item={item.id}
              key={item.id}
            >
              <div className="truncate text-ui-sm text-foreground-subtle" title={item.title}>
                {item.title}
              </div>
              {/* 缩放改盒子尺寸：滚动与平移都交给浏览器（与旧画布同一个理由）。 */}
              <div className="overflow-auto rounded-lg border border-border bg-surface">
                <div
                  style={{
                    height: Math.round(item.height * zoom),
                    width: Math.round(item.width * zoom),
                  }}
                >
                  {item.render({ selected: false })}
                </div>
              </div>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
