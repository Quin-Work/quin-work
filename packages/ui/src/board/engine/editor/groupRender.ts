import type { BoardEditor } from "./Editor.js";
import { groupFrames } from "./groups.js";

/**
 * 组框（FR-20.22）：每个组按其**可见成员**的并集画一个虚线圆角框。
 *
 * 两条刻意的取舍：
 * - **画在内容下面**：组框是"这几件是一组"的提示，不是内容本身；压在笔迹上会把内容切碎
 *   （与选择框、辅助线同一套观感：细、虚、低对比）；
 * - **线宽按缩放折算成一个设备像素**：任何缩放级别下它都该是一根细线——组框不该因为放大而变粗。
 */
export function drawGroupFrames(
  editor: BoardEditor,
  ctx: CanvasRenderingContext2D,
  dpr: number,
): void {
  const frames = groupFrames(editor.store);
  if (frames.length === 0) return;
  const zoom = editor.camera.z;
  const padding = 8 / zoom;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = editor.theme.selection;
  ctx.lineWidth = 1 / zoom / dpr;
  ctx.setLineDash([6 / zoom, 4 / zoom]);
  for (const frame of frames) {
    const x = frame.bounds.x - padding;
    const y = frame.bounds.y - padding;
    const w = frame.bounds.w + padding * 2;
    const h = frame.bounds.h + padding * 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12 / zoom);
    if (frame.collapsed) {
      // 折叠的组：填一层淡底，让它读起来像"一个格子"而不是一圈空框。
      ctx.fillStyle = editor.theme.selection;
      ctx.globalAlpha = 0.12;
      ctx.fill();
      ctx.globalAlpha = 0.45;
    }
    ctx.stroke();
    if (frame.collapsed) {
      // 框角上写成员数：引擎没有 i18n，"这一格里收着几件"用数字在任何语言里都读得通；
      // 折叠/展开的文案在顶栏菜单里（那里有 intl）。
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = editor.theme.selection;
      ctx.font = `${12 / zoom}px system-ui, sans-serif`;
      ctx.fillText(String(frame.memberCount), x + 6 / zoom, y + 6 / zoom);
      ctx.globalAlpha = 0.45;
    }
  }
  ctx.restore();
}
