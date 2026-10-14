import { HIGHLIGHT_SCALE, SIZES } from "../palette.js";
import { rotWith, type BoardBounds } from "../geometry.js";
import type { BoardShapeRecord } from "./types.js";
import { noteLayout, textLayout } from "./textLayout.js";

/**
 * 形状的包围盒与变换（局部坐标 / 页面坐标 / 旋转）。
 * 出处：移植自 Quickdraw v0.2.0 `shapes.js` 的 localBounds / pageBounds / toLocal / scaleShape。
 */

/** 局部包围盒（原点 = shape.x/y，不含旋转）。 */
export function localBounds(shape: BoardShapeRecord): BoardBounds {
  switch (shape.type) {
    case "draw":
    case "highlight": {
      const p = shape.props;
      const b = ptsBoundsOf(p.pts);
      const margin =
        SIZES[p.size] * (shape.type === "highlight" ? HIGHLIGHT_SCALE / 2 : 0.75);
      return { x: b.x - margin, y: b.y - margin, w: b.w + margin * 2, h: b.h + margin * 2 };
    }
    case "arrow":
    case "line": {
      const p = shape.props;
      const bend = p.bend ?? 0;
      const x = Math.min(0, p.dx) - Math.abs(bend);
      const y = Math.min(0, p.dy) - Math.abs(bend);
      return {
        x,
        y,
        w: Math.abs(p.dx) + Math.abs(bend) * 2,
        h: Math.abs(p.dy) + Math.abs(bend) * 2,
      };
    }
    case "text": {
      const layout = textLayout(shape);
      return { x: 0, y: 0, w: layout.w, h: layout.h };
    }
    case "note": {
      const p = shape.props;
      const layout = noteLayout(shape);
      const scale = p.scale ?? 1;
      return { x: 0, y: 0, w: 200 * scale, h: layout.boxH * scale };
    }
    case "image":
      return { x: 0, y: 0, w: shape.props.w, h: shape.props.h };
    case "geo":
    default:
      return { x: 0, y: 0, w: shape.props.w || 1, h: shape.props.h || 1 };
  }
}

/** 页面坐标的轴对齐包围盒（含旋转：四角旋转后取包络）。 */
export function pageBounds(shape: BoardShapeRecord): BoardBounds {
  const lb = localBounds(shape);
  if (shape.rot === 0) {
    return { x: shape.x + lb.x, y: shape.y + lb.y, w: lb.w, h: lb.h };
  }
  const cx = shape.x + lb.x + lb.w / 2;
  const cy = shape.y + lb.y + lb.h / 2;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const corners: readonly (readonly [number, number])[] = [
    [shape.x + lb.x, shape.y + lb.y],
    [shape.x + lb.x + lb.w, shape.y + lb.y],
    [shape.x + lb.x + lb.w, shape.y + lb.y + lb.h],
    [shape.x + lb.x, shape.y + lb.y + lb.h],
  ];
  for (const [px, py] of corners) {
    const rotated = rotWith(px, py, cx, cy, shape.rot);
    if (rotated.x < minX) minX = rotated.x;
    if (rotated.x > maxX) maxX = rotated.x;
    if (rotated.y < minY) minY = rotated.y;
    if (rotated.y > maxY) maxY = rotated.y;
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/** 页面点 → 形状局部点（反旋转、反平移）。 */
export function toLocal(
  shape: BoardShapeRecord,
  px: number,
  py: number,
): { x: number; y: number } {
  if (shape.rot) {
    const lb = localBounds(shape);
    const cx = shape.x + lb.x + lb.w / 2;
    const cy = shape.y + lb.y + lb.h / 2;
    const rotated = rotWith(px, py, cx, cy, -shape.rot);
    return { x: rotated.x - shape.x, y: rotated.y - shape.y };
  }
  return { x: px - shape.x, y: py - shape.y };
}

/**
 * 在**局部原点**周围缩放形状的局部几何；x/y 的重定位由调用方负责。返回新记录（不可变）。
 * 文字/便签走 `scale`（字号本身变大），几何/图片缩放盒子，箭头 bend 按几何平均缩放。
 */
export function scaleShape(shape: BoardShapeRecord, sx: number, sy: number): BoardShapeRecord {
  switch (shape.type) {
    case "draw":
    case "highlight": {
      const p = shape.props;
      const pts = p.pts.slice();
      for (let index = 0; index < pts.length; index += 3) {
        pts[index] = (pts[index] as number) * sx;
        pts[index + 1] = (pts[index + 1] as number) * sy;
      }
      return { ...shape, props: { ...p, pts } };
    }
    case "geo": {
      const p = shape.props;
      return { ...shape, props: { ...p, w: Math.max(1, p.w * sx), h: Math.max(1, p.h * sy) } };
    }
    case "arrow":
    case "line": {
      const p = shape.props;
      return {
        ...shape,
        props: {
          ...p,
          dx: p.dx * sx,
          dy: p.dy * sy,
          ...(p.bend ? { bend: p.bend * Math.sqrt(Math.abs(sx * sy)) } : {}),
        },
      };
    }
    case "image": {
      const p = shape.props;
      return { ...shape, props: { ...p, w: Math.max(1, p.w * sx), h: Math.max(1, p.h * sy) } };
    }
    case "text": {
      const p = shape.props;
      // 角点等比缩放会放大字号本身。
      const scale = Math.sqrt(Math.abs(sx * sy));
      return {
        ...shape,
        props: {
          ...p,
          scale: Math.max(0.2, (p.scale ?? 1) * scale),
          ...(p.autosize === false && p.w ? { w: p.w * sx } : {}),
        },
      };
    }
    case "note": {
      const p = shape.props;
      const scale = Math.sqrt(Math.abs(sx * sy));
      return { ...shape, props: { ...p, scale: Math.max(0.3, (p.scale ?? 1) * scale) } };
    }
    default:
      return shape;
  }
}

/** draw/highlight 的点表包围盒（内部小工具，避免在这里暴露 stride 语义）。 */
function ptsBoundsOf(pts: readonly number[]): BoardBounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let index = 0; index < pts.length - 1; index += 3) {
    const x = pts[index] as number;
    const y = pts[index + 1] as number;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (!Number.isFinite(minX)) return { x: 0, y: 0, w: 0, h: 0 };
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}
