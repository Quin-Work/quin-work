import { computeGridPlan } from "./grid.js";
import { drawShape } from "../shapes/render.js";
import { boundsExpand } from "../geometry.js";
import { drawGuides, drawSelectionOverlay } from "./guideRender.js";
import { drawGroupFrames } from "./groupRender.js";
import { shapesSortedForRender } from "./selection.js";
import { SCRIBBLE_FADE_MS, SCRIBBLE_LIFETIME_MS } from "./sessionInk.js";
import type { BoardEditor } from "./Editor.js";

/**
 * 场景绘制（canvas 2D）。出处：移植/重构自 Quickdraw v0.2.0 `editor.js` 的
 * render / renderScene / _drawGrid / publishArtifactLayout 段。
 *
 * 拆成独立模块的原因：Editor 类顶着"单文件非注释行 ≤ 400"的仓库上限，
 * 而渲染是唯一一个以编辑器整体状态为入参、自身几乎无状态的层——
 * 拿 `BoardEditor` 当入参的独立函数最贴合。
 */

/** 场景绘制：纸面 + 网格（计划）+ 可见形状（视口裁剪 + 擦除 ghost）。 */
export function renderEditorScene(
  editor: BoardEditor,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
  options: { readonly transparent?: boolean } = {},
): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (options.transparent === true) {
    // 透明导出：纸面与网格都不画，只留内容（对齐官方 Export — transparent）。
    ctx.clearRect(0, 0, w * dpr, h * dpr);
  } else {
    ctx.fillStyle = editor.theme.background;
    ctx.fillRect(0, 0, w * dpr, h * dpr);
  }
  if (options.transparent !== true) {
    const plan = computeGridPlan({
      camera: editor.camera,
      width: w,
      height: h,
      grid: editor.grid,
      theme: editor.theme,
      dpr,
    });
    if (plan !== null) drawGridPlan(ctx, plan);
  }
  ctx.setTransform(
    editor.camera.z * dpr,
    0,
    0,
    editor.camera.z * dpr,
    editor.camera.x * editor.camera.z * dpr,
    editor.camera.y * editor.camera.z * dpr,
  );
  const viewport = boundsExpand(
    { x: -editor.camera.x, y: -editor.camera.y, w: w / editor.camera.z, h: h / editor.camera.z },
    64 / editor.camera.z,
  );
  drawGroupFrames(editor, ctx, dpr);
  for (const shape of shapesSortedForRender(editor.store)) {
    const page = {
      x: shape.x as number,
      y: shape.y as number,
      w: ((shape.props as { w?: number }).w ?? 0) as number,
      h: ((shape.props as { h?: number }).h ?? 0) as number,
    };
    if (
      page.x + page.w < viewport.x ||
      page.x > viewport.x + viewport.w ||
      page.y + page.h < viewport.y ||
      page.y > viewport.y + viewport.h
    ) {
      continue;
    }
    drawShape(ctx, shape, { theme: editor.theme, store: editor.store });
  }
  drawGuides(editor, ctx, viewport, dpr);
  drawSelectionOverlay(editor, ctx);
  drawScribbles(editor, ctx, Date.now());
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  publishArtifactLayout(editor);
}

/**
 * 激光笔迹：本地、临时、按寿命淡出（从不入库，见 `sessionInk.ts`）。
 * 笔迹在页面坐标系下沿相机变换绘制，线宽按屏幕恒定 3px 折算——
 * 激光笔是屏幕级强调，不随缩放变粗变细。
 */
function drawScribbles(
  editor: BoardEditor,
  ctx: CanvasRenderingContext2D,
  now: number,
): void {
  if (editor.scribbles.length === 0) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = editor.theme.scribble;
  ctx.fillStyle = editor.theme.scribble;
  ctx.lineWidth = 3 / editor.camera.z;
  for (const scribble of editor.scribbles) {
    const remaining = SCRIBBLE_LIFETIME_MS - (now - scribble.at);
    if (remaining <= 0) continue;
    ctx.globalAlpha = Math.min(1, remaining / SCRIBBLE_FADE_MS);
    const first = scribble.points[0];
    if (first === undefined) continue;
    if (scribble.points.length === 1) {
      // 单点也要可见：画一个小圆点而不是空路径。
      const radius = 1.5 / editor.camera.z;
      ctx.beginPath();
      ctx.arc(first.x, first.y, radius, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (let index = 1; index < scribble.points.length; index += 1) {
      const point = scribble.points[index];
      if (point === undefined) continue;
      ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** 产物覆盖层：把 artifact 记录的屏幕位置交给宿主（React 层据此定位卡片）。 */
function publishArtifactLayout(editor: BoardEditor): void {
  if (editor.onArtifactLayout === undefined) return;
  const items: { id: string; x: number; y: number; z: number }[] = [];
  for (const record of editor.store.all()) {
    if (record.typeName !== "artifact") continue;
    const screen = editor.pageToScreen(record.x as number, record.y as number);
    items.push({
      id: record.id,
      x: screen.x,
      y: screen.y,
      z: record.z,
    });
  }
  editor.onArtifactLayout(items);
}

/** 消费格点计划（设备像素坐标；ctx 不带变换）。 */
function drawGridPlan(
  ctx: CanvasRenderingContext2D,
  plan: NonNullable<ReturnType<typeof computeGridPlan>>,
): void {
  ctx.save();
  ctx.globalAlpha = plan.alpha;
  if (plan.lines !== undefined) {
    for (const major of [false, true]) {
      ctx.beginPath();
      for (const line of plan.lines) {
        if (line.major !== major) continue;
        ctx.moveTo(line.x1, line.y1);
        ctx.lineTo(line.x2, line.y2);
      }
      ctx.strokeStyle = major ? plan.ramp.major : plan.ramp.minor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  if (plan.dots !== undefined) {
    ctx.beginPath();
    for (const dot of plan.dots) {
      ctx.moveTo(dot.x + dot.radius, dot.y);
      ctx.arc(dot.x, dot.y, dot.radius, 0, Math.PI * 2);
    }
    ctx.fillStyle = plan.ramp.minor;
    ctx.fill();
  }
  if (plan.crosses !== undefined) {
    for (const major of [false, true]) {
      ctx.beginPath();
      for (const cross of plan.crosses) {
        if (cross.major !== major) continue;
        ctx.moveTo(cross.x - cross.arm, cross.y);
        ctx.lineTo(cross.x + cross.arm, cross.y);
        ctx.moveTo(cross.x, cross.y - cross.arm);
        ctx.lineTo(cross.x, cross.y + cross.arm);
      }
      ctx.strokeStyle = major ? plan.ramp.major : plan.ramp.minor;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  if (plan.isoSegments !== undefined) {
    ctx.beginPath();
    for (const [x1, y1, x2, y2] of plan.isoSegments) {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.strokeStyle = plan.ramp.minor;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}
