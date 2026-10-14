import type { BoardBounds } from "../geometry.js";
import { selectionBounds } from "./selection.js";
import type { BoardEditor } from "./Editor.js";

/**
 * 拖动辅助线（FR-20.20）：画在**被吸中的那条候选线**上、跨满视口。
 *
 * 为什么单独一个模块：`sceneRender` 已经很长，而这段只依赖"编辑器当前状态 + 视口"，
 * 与场景绘制没有别的耦合。线宽按缩放折算成"一个设备像素"——辅助线是提示不是内容，
 * 任何缩放级别下都该是一根细线；它的颜色取主题的选中色，深浅主题都不必再挑一次。
 *
 * 调用时机：必须在**页面变换仍是当前相机**的那一段里画（坐标是页面坐标），
 * 所以它在 `renderEditorScene` 里紧挨着复位变换之前被调用。
 */
export function drawGuides(
  editor: BoardEditor,
  ctx: CanvasRenderingContext2D,
  viewport: BoardBounds,
  dpr: number,
): void {
  const { x, y } = editor.guides;
  if (x === undefined && y === undefined) return;
  ctx.save();
  ctx.strokeStyle = editor.theme.selection;
  ctx.lineWidth = 1 / editor.camera.z / dpr;
  ctx.setLineDash([6 / editor.camera.z, 4 / editor.camera.z]);
  ctx.beginPath();
  if (x !== undefined) {
    ctx.moveTo(x, viewport.y);
    ctx.lineTo(x, viewport.y + viewport.h);
  }
  if (y !== undefined) {
    ctx.moveTo(viewport.x, y);
    ctx.lineTo(viewport.x + viewport.w, y);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * 选中可视化（对齐官方）：选中包围盒（淡填充 + 选中色描边）、八个缩放手柄、
 * 顶部旋转手柄（圆点 + 短茎），以及框选（marquee）进行中的半透明矩形。
 *
 * 线宽/手柄尺寸全部按缩放折算成**屏幕恒定尺寸**——选中框是界面不是内容，
 * 任何缩放级别下都该一样大。坐标是页面坐标，必须在页面变换段里画。
 */
export function drawSelectionOverlay(
  editor: BoardEditor,
  ctx: CanvasRenderingContext2D,
): void {
  const z = editor.camera.z;
  const session = editor.session;

  // 框选进行中：半透明选中色矩形（对齐官方 marquee 视觉）。
  if (session?.type === "marquee" && session.rect !== null) {
    const rect = session.rect;
    ctx.save();
    ctx.fillStyle = editor.theme.selectionFill;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = editor.theme.selection;
    ctx.lineWidth = 1 / z;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }

  if (editor.selection.size === 0) return;
  const bounds = selectionBounds(editor.store, [...editor.selection]);
  if (bounds === null) return;

  const pad = 6 / z;
  const x = bounds.x - pad;
  const y = bounds.y - pad;
  const w = bounds.w + pad * 2;
  const h = bounds.h + pad * 2;
  const handle = 8 / z;
  const half = handle / 2;

  ctx.save();
  // 淡填充 + 描边
  ctx.fillStyle = editor.theme.selectionFill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = editor.theme.selection;
  ctx.lineWidth = 1 / z;
  ctx.strokeRect(x, y, w, h);

  // 旋转手柄：顶部中心向上伸出一根短茎 + 空心圆点。
  const stem = 18 / z;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y - stem);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y - stem, 4 / z, 0, Math.PI * 2);
  ctx.fillStyle = editor.theme.handleFill;
  ctx.fill();
  ctx.stroke();

  // 八个缩放手柄：四角 + 四边中点（实心方块，选中色描边）。
  const handles: readonly [number, number][] = [
    [x, y],
    [x + w / 2, y],
    [x + w, y],
    [x, y + h / 2],
    [x + w, y + h / 2],
    [x, y + h],
    [x + w / 2, y + h],
    [x + w, y + h],
  ];
  ctx.fillStyle = editor.theme.handleFill;
  for (const [hx, hy] of handles) {
    ctx.fillRect(hx - half, hy - half, handle, handle);
    ctx.strokeRect(hx - half, hy - half, handle, handle);
  }
  ctx.restore();
}
