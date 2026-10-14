import {
  HIGHLIGHT_ALPHA,
  HIGHLIGHT_SCALE,
  INK_SIZES,
  SIZES,
  themeOf,
  type BoardColorId,
  type BoardTheme,
} from "../palette.js";
import {
  CLOUD_CURVES,
  CLOUD_START,
  traceSmooth,
  wobblePolyline,
  ellipsePolygon,
  geoPolygon,
  cloudPolygon,
  type GeoKind,
} from "../geometry.js";
import { strokeOutline } from "../freehand.js";
import { assetImage } from "./assets.js";
import { geoLabelLayout, lineBaseline, noteLayout, textLayout } from "./textLayout.js";
import { localBounds } from "./bounds.js";
import type { BoardShapeRecord } from "./types.js";
import type { BoardStore } from "../store.js";

/**
 * 形状绘制（canvas 2D）。出处：移植自 Quickdraw v0.2.0 `shapes.js` 的渲染段。
 *
 * 两条性能纪律（与上游一致）：
 * - 记录不可变 → 每形状的缓存（手绘轮廓、抖动几何路径、文字排版）以 **props 对象**为键放在
 *   WeakMap 里，替换记录即失效；
 * - `ctx` 在调用前已处于**页面坐标**（相机由 Editor 应用），这里只应用形状自身的平移/旋转。
 */

const SEMI: Readonly<Record<"light" | "dark", string>> = {
  light: "rgba(249, 247, 241, 0.85)",
  dark: "rgba(32, 30, 25, 0.85)",
};

const outlineCache = new WeakMap<object, Path2D>();
const geoPathCache = new WeakMap<object, Path2D>();
const patternCache = new Map<string, CanvasPattern>();

function dashFor(dash: string | undefined, width: number): number[] | null {
  if (dash === "dashed") return [width * 3.2, width * 2.6];
  if (dash === "dotted") return [0.01, width * 2.5];
  return null;
}

function strokeStyled(ctx: CanvasRenderingContext2D, dash: string | undefined, width: number): void {
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const pattern = dashFor(dash, width);
  ctx.setLineDash(pattern ?? []);
}

/** 抖动几何路径（`draw` 虚线风格=手绘审美，solid 等其它笔样为锐利矢量），按 props 对象缓存。 */
function geoPath(shape: BoardShapeRecord & { readonly type: "geo" }): Path2D {
  const p = shape.props;
  const cached = geoPathCache.get(p);
  if (cached) return cached;
  const path = new Path2D();
  if (p.geo === "ellipse") {
    if (p.dash === "draw") {
      const pts = wobblePolyline(ellipsePolygon(p.w, p.h, 40), shape.id, {
        step: 18,
        amp: Math.min(2, p.w / 40 + 0.6),
      });
      traceSmooth(path, pts, true);
      path.closePath();
    } else {
      path.ellipse(
        p.w / 2,
        p.h / 2,
        Math.max(0.5, p.w / 2),
        Math.max(0.5, p.h / 2),
        0,
        0,
        Math.PI * 2,
      );
    }
  } else if (p.geo === "cloud") {
    if (p.dash === "draw") {
      // 与椭圆同一套处理：采样曲线、加抖动、平滑重描——默认风格下云朵也是手绘的，
      // 而不是一根突兀的锐利矢量。
      const pts = wobblePolyline(cloudPolygon(p.w, p.h), shape.id, {
        step: 18,
        amp: Math.min(2, (p.w + p.h) / 160 + 0.6),
      });
      traceSmooth(path, pts, true);
      path.closePath();
    } else {
      path.moveTo(CLOUD_START[0] * p.w, CLOUD_START[1] * p.h);
      for (const [c1x, c1y, c2x, c2y, ex, ey] of CLOUD_CURVES) {
        path.bezierCurveTo(c1x * p.w, c1y * p.h, c2x * p.w, c2y * p.h, ex * p.w, ey * p.h);
      }
      path.closePath();
    }
  } else {
    const poly = geoPolygon(p.geo as GeoKind, p.w, p.h);
    if (p.dash === "draw") {
      const pts = wobblePolyline(poly, shape.id, {
        step: 22,
        amp: Math.min(2.2, (p.w + p.h) / 160 + 0.6),
      });
      const count = pts.length / 2;
      path.moveTo(pts[0] as number, pts[1] as number);
      for (let index = 1; index < count; index += 1) {
        path.lineTo(pts[index * 2] as number, pts[index * 2 + 1] as number);
      }
      path.closePath();
    } else {
      const count = poly.length / 2;
      path.moveTo(poly[0] as number, poly[1] as number);
      for (let index = 1; index < count; index += 1) {
        path.lineTo(poly[index * 2] as number, poly[index * 2 + 1] as number);
      }
      path.closePath();
    }
  }
  geoPathCache.set(p, path);
  return path;
}

function hatchPattern(
  ctx: CanvasRenderingContext2D,
  colorHex: string,
  themeId: "light" | "dark",
): CanvasPattern {
  const key = `${colorHex}|${themeId}`;
  const cached = patternCache.get(key);
  if (cached) return cached;
  const tile = document.createElement("canvas");
  tile.width = 8;
  tile.height = 8;
  const tileCtx = tile.getContext("2d");
  if (!tileCtx) throw new Error("无法创建 2D 上下文");
  tileCtx.strokeStyle = colorHex;
  tileCtx.globalAlpha = 0.55;
  tileCtx.lineWidth = 1.4;
  tileCtx.beginPath();
  // 45° 斜线，平铺。
  tileCtx.moveTo(-2, 6);
  tileCtx.lineTo(6, -2);
  tileCtx.moveTo(2, 10);
  tileCtx.lineTo(10, 2);
  tileCtx.stroke();
  const pattern = ctx.createPattern(tile, "repeat");
  if (!pattern) throw new Error("无法创建填充图案");
  patternCache.set(key, pattern);
  return pattern;
}

function fillPath(
  ctx: CanvasRenderingContext2D,
  path: Path2D,
  p: { fill?: string; color: string },
  theme: BoardTheme,
): void {
  if (!p.fill || p.fill === "none") return;
  if (p.fill === "semi") ctx.fillStyle = SEMI[theme.id];
  else if (p.fill === "pattern")
    ctx.fillStyle = hatchPattern(ctx, theme.colors[p.color as keyof typeof theme.colors].stroke, theme.id);
  else ctx.fillStyle = theme.colors[p.color as keyof typeof theme.colors].fill;
  ctx.fill(path);
}

function drawLabel(
  ctx: CanvasRenderingContext2D,
  layout: { lines: readonly { text: string; w: number }[]; fontSize: number; font: string; lineHeight: number; textH: number } | null,
  color: string,
  w: number,
  h: number,
): void {
  if (!layout) return;
  ctx.font = `500 ${layout.fontSize}px ${layout.font}`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  let y = h / 2 - layout.textH / 2 + lineBaseline(layout.font, layout.fontSize, layout.lineHeight);
  for (const line of layout.lines) {
    ctx.fillText(line.text, w / 2, y);
    y += layout.lineHeight;
  }
}

/** 手绘轮廓的 Path2D（缓存）；进行中的笔画（done !== true）每帧重建，墨随手长。 */
function inkPath(shape: BoardShapeRecord & { readonly type: "draw" | "highlight" }): Path2D {
  const p = shape.props;
  if (p.done === true) {
    const cached = outlineCache.get(p);
    if (cached) return cached;
  }
  const path = new Path2D();
  const outline = strokeOutline(p.pts, { size: INK_SIZES[p.size], simulate: !p.isPen });
  traceSmooth(path, outline, true);
  path.closePath();
  if (p.done === true) outlineCache.set(p, path);
  return path;
}

export interface DrawShapeOptions {
  readonly theme?: BoardTheme | undefined;
  readonly store?: Pick<BoardStore, "asset"> | undefined;
  readonly ghost?: boolean | undefined;
  /** 测试/导出时可隐藏文字（值分别是 geo 标签与 text/note 正文）。 */
  readonly hideText?: "label" | "text" | undefined;
  /** 图片解码完成后的重绘回调。 */
  readonly onAssetLoad?: (() => void) | undefined;
}

/** 画一个形状。`ctx` 已在页面坐标（相机由调用方应用）；这里应用形状自身的平移/旋转。 */
export function drawShape(
  ctx: CanvasRenderingContext2D,
  shape: BoardShapeRecord,
  opts: DrawShapeOptions,
): void {
  const theme = opts.theme ?? themeOf("light");
  // 每个形状的 props 都带 color；在收窄前取一次（见各 case 内的 p 绑定）。
  const roles = theme.colors[(shape.props as { color?: BoardColorId }).color ?? "black"];
  ctx.save();
  if (opts.ghost === true) ctx.globalAlpha = 0.3;
  const lb = localBounds(shape);
  if (shape.rot) {
    const cx = shape.x + lb.x + lb.w / 2;
    const cy = shape.y + lb.y + lb.h / 2;
    ctx.translate(cx, cy);
    ctx.rotate(shape.rot);
    ctx.translate(-cx, -cy);
  }
  ctx.translate(shape.x, shape.y);

  switch (shape.type) {
    case "draw": {
      const p = shape.props;
      // `draw` 虚线 = 压感墨；solid/dashed/dotted 用同一条平滑中线按等宽描，
      // 线型观感才成立。
      if (p.dash !== undefined && p.dash !== "draw") {
        ctx.strokeStyle = roles.stroke;
        strokeStyled(ctx, p.dash, SIZES[p.size]);
        ctx.beginPath();
        const flat: number[] = [];
        for (let index = 0; index < p.pts.length; index += 3) {
          flat.push(p.pts[index] as number, p.pts[index + 1] as number);
        }
        traceSmooth(ctx, flat);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.fillStyle = roles.stroke;
        ctx.fill(inkPath(shape));
      }
      break;
    }
    case "highlight": {
      const p = shape.props;
      ctx.globalAlpha = (opts.ghost === true ? 0.3 : 1) * HIGHLIGHT_ALPHA;
      // multiply 渗进亮纸面；暗纸面上会发黑——改用 lighten 发光，像黑板上的荧光笔。
      ctx.globalCompositeOperation = theme.id === "dark" ? "lighten" : "multiply";
      ctx.strokeStyle = roles.stroke;
      ctx.lineWidth = SIZES[p.size] * HIGHLIGHT_SCALE;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      const flat: number[] = [];
      for (let index = 0; index < p.pts.length; index += 3) {
        flat.push(p.pts[index] as number, p.pts[index + 1] as number);
      }
      traceSmooth(ctx, flat);
      ctx.stroke();
      break;
    }
    case "geo": {
      const p = shape.props;
      const path = geoPath(shape);
      fillPath(ctx, path, p, theme);
      ctx.strokeStyle = roles.stroke;
      strokeStyled(ctx, p.dash, SIZES[p.size]);
      ctx.stroke(path);
      ctx.setLineDash([]);
      if (opts.hideText !== "label") {
        drawLabel(ctx, geoLabelLayout(shape), roles.stroke, p.w, p.h);
      }
      break;
    }
    case "arrow":
    case "line": {
      const p = shape.props;
      const width = SIZES[p.size];
      ctx.strokeStyle = roles.stroke;
      strokeStyled(ctx, p.dash, width);
      const bend = p.bend ?? 0;
      const length = Math.hypot(p.dx, p.dy) || 1;
      const nx = -p.dy / length;
      const ny = p.dx / length;
      // 控制点偏移 bend×2 → 曲线本身落在 bend 处。
      const controlX = p.dx / 2 + nx * bend * 2;
      const controlY = p.dy / 2 + ny * bend * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      if (bend !== 0) ctx.quadraticCurveTo(controlX, controlY, p.dx, p.dy);
      else ctx.lineTo(p.dx, p.dy);
      ctx.stroke();
      ctx.setLineDash([]);
      if (shape.type === "arrow") {
        // 箭头与末端切线对齐。
        const tipX = p.dx - controlX;
        const tipY = p.dy - controlY;
        const tipAngle = bend !== 0 ? Math.atan2(tipY, tipX) : Math.atan2(p.dy, p.dx);
        const headLength = Math.min(Math.max(width * 3.2, 12), length * 0.4);
        ctx.beginPath();
        ctx.moveTo(p.dx - Math.cos(tipAngle - 0.5) * headLength, p.dy - Math.sin(tipAngle - 0.5) * headLength);
        ctx.lineTo(p.dx, p.dy);
        ctx.lineTo(p.dx - Math.cos(tipAngle + 0.5) * headLength, p.dy - Math.sin(tipAngle + 0.5) * headLength);
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      break;
    }
    case "text": {
      const p = shape.props;
      const layout = textLayout(shape);
      ctx.font = `500 ${layout.fontSize}px ${layout.font}`;
      ctx.fillStyle = roles.stroke;
      ctx.textBaseline = "alphabetic";
      const align = p.align ?? "start";
      ctx.textAlign = align === "middle" ? "center" : align === "end" ? "right" : "left";
      const anchorX = align === "middle" ? layout.w / 2 : align === "end" ? layout.w : 0;
      let y = lineBaseline(layout.font, layout.fontSize, layout.lineHeight);
      if (opts.hideText !== "text") {
        for (const line of layout.lines) {
          ctx.fillText(line.text, anchorX, y);
          y += layout.lineHeight;
        }
      }
      break;
    }
    case "note": {
      const p = shape.props;
      const layout = noteLayout(shape);
      const scale = p.scale ?? 1;
      ctx.scale(scale, scale);
      ctx.fillStyle = roles.note;
      ctx.beginPath();
      ctx.roundRect(0, 0, 200, layout.boxH, 6);
      ctx.shadowColor = "rgba(20, 16, 8, 0.22)";
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 4;
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.font = `500 ${layout.fontSize}px ${layout.font}`;
      ctx.fillStyle = theme.noteText;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      const baseline = lineBaseline(layout.font, layout.fontSize, layout.lineHeight);
      let y = Math.max(20, layout.boxH / 2 - layout.textH / 2) + baseline;
      if (opts.hideText !== "text") {
        for (const line of layout.lines) {
          ctx.fillText(line.text, 100, y);
          y += layout.lineHeight;
        }
      }
      break;
    }
    case "image": {
      const p = shape.props;
      const img = opts.store === undefined ? null : assetImage(opts.store, p.assetId, opts.onAssetLoad);
      if (img) {
        ctx.beginPath();
        ctx.roundRect(0, 0, p.w, p.h, 4);
        ctx.save();
        ctx.clip();
        ctx.drawImage(img, 0, 0, p.w, p.h);
        ctx.restore();
      } else {
        ctx.fillStyle = SEMI[theme.id];
        ctx.beginPath();
        ctx.roundRect(0, 0, p.w, p.h, 4);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}
