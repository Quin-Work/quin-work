import {
  boundsContain,
  boundsIntersect,
  distToPolyline,
  geoPolygon,
  pointInEllipse,
  pointInPolygon,
  segIntersectsBounds,
  type BoardBounds,
} from "../geometry.js";
import { HIGHLIGHT_SCALE, SIZES } from "../palette.js";
import type { BoardStore } from "../store.js";
import { localBounds, pageBounds, toLocal } from "./bounds.js";
import type { BoardShapeRecord } from "./types.js";

/**
 * 形状命中测试与框选。出处：移植自 Quickdraw v0.2.0 `shapes.js` 的 hitShape / marqueeHits / sampleLinePts。
 */

/** 点命中（页面坐标）：`(px,py)` 触到形状时为 true。 */
export function hitShape(
  shape: BoardShapeRecord,
  px: number,
  py: number,
  tolerance: number,
  // 上游签名带 store（图片形状按 asset 判定）；当前命中逻辑用不到，保留形参以对齐上游并免调用方分支。
  _store: Pick<BoardStore, "asset">,
): boolean {
  const bounds = pageBounds(shape);
  const wide = tolerance + SIZES[shape.props.size ?? "m"] * 2;
  if (
    !boundsContain(
      { x: bounds.x - wide, y: bounds.y - wide, w: bounds.w + wide * 2, h: bounds.h + wide * 2 },
      px,
      py,
    )
  ) {
    return false;
  }
  const local = toLocal(shape, px, py);
  switch (shape.type) {
    case "draw": {
      const p = shape.props;
      return distToPolyline(local.x, local.y, p.pts, 3) <= tolerance + SIZES[p.size] * 0.9;
    }
    case "highlight": {
      const p = shape.props;
      return (
        distToPolyline(local.x, local.y, p.pts, 3) <=
        tolerance + (SIZES[p.size] * HIGHLIGHT_SCALE) / 2
      );
    }
    case "geo": {
      const p = shape.props;
      const edgeTolerance = tolerance + SIZES[p.size];
      if (p.geo === "ellipse") {
        const inside = pointInEllipse(local.x, local.y, p.w / 2, p.h / 2, p.w / 2, p.h / 2);
        if (p.fill !== "none" || p.label) return inside || nearEllipseEdge(local, p, edgeTolerance);
        return nearEllipseEdge(local, p, edgeTolerance);
      }
      const poly = geoPolygon(p.geo, p.w, p.h);
      if (p.fill !== "none" || p.label) {
        if (pointInPolygon(local.x, local.y, poly)) return true;
      }
      return distToPolyline(local.x, local.y, poly, 2, true) <= edgeTolerance;
    }
    case "arrow":
    case "line": {
      const p = shape.props;
      const pts = sampleLinePts(p, p.bend ?? 0);
      return distToPolyline(local.x, local.y, pts, 2) <= tolerance + SIZES[p.size];
    }
    case "text":
    case "note":
    case "image": {
      const lb = localBounds(shape);
      return (
        local.x >= lb.x - tolerance &&
        local.x <= lb.x + lb.w + tolerance &&
        local.y >= lb.y - tolerance &&
        local.y <= lb.y + lb.h + tolerance
      );
    }
  }
  return false;
}

function nearEllipseEdge(
  local: { x: number; y: number },
  p: { w: number; h: number },
  tolerance: number,
): boolean {
  const rx = p.w / 2;
  const ry = p.h / 2;
  if (rx <= 0 || ry <= 0) return false;
  const outer = pointInEllipse(local.x, local.y, rx, ry, rx + tolerance, ry + tolerance);
  const inner = pointInEllipse(
    local.x,
    local.y,
    rx,
    ry,
    Math.max(0.5, rx - tolerance),
    Math.max(0.5, ry - tolerance),
  );
  return outer && !inner;
}

/** 弯曲箭头/连线的采样点（二次贝塞尔）。 */
export function sampleLinePts(
  p: { dx: number; dy: number },
  bend: number,
): number[] {
  if (bend === 0) return [0, 0, p.dx, p.dy];
  const length = Math.hypot(p.dx, p.dy) || 1;
  const nx = -p.dy / length;
  const ny = p.dx / length;
  const cx = p.dx / 2 + nx * bend * 2;
  const cy = p.dy / 2 + ny * bend * 2;
  const pts: number[] = [];
  for (let index = 0; index <= 16; index += 1) {
    const t = index / 16;
    const mt = 1 - t;
    // 二次贝塞尔：起点固定在 (0,0)（形状局部原点）。
    pts.push(2 * mt * t * cx + t * t * p.dx, 2 * mt * t * cy + t * t * p.dy);
  }
  return pts;
}

/** 框选（页面坐标矩形）命中测试。 */
export function marqueeHits(shape: BoardShapeRecord, rect: BoardBounds): boolean {
  const bounds = pageBounds(shape);
  if (!boundsIntersect(bounds, rect)) return false;
  // 实体形状按包围盒重叠即可选中。
  if (shape.type === "text" || shape.type === "note" || shape.type === "image") return true;
  if (shape.type === "geo" && shape.props.fill !== "none") return true;
  // 线条形状要真正擦到——在（未旋转的）点上做便宜测试。
  if (shape.rot) return true;
  const local: BoardBounds = { x: rect.x - shape.x, y: rect.y - shape.y, w: rect.w, h: rect.h };
  if (shape.type === "draw" || shape.type === "highlight") {
    return marqueeHitsPolyline(shape.props.pts, 3, local);
  }
  if (shape.type === "arrow" || shape.type === "line") {
    return marqueeHitsPolyline(sampleLinePts(shape.props, shape.props.bend ?? 0), 2, local);
  }
  if (shape.type === "geo") {
    const poly = geoPolygon(shape.props.geo, shape.props.w, shape.props.h);
    if (pointInPolygon(local.x + local.w / 2, local.y + local.h / 2, poly)) return true;
    return marqueeHitsPolyline(poly, 2, local, true);
  }
  return true;
}

/** 线条形状的框选：逐段与矩形求交（闭合几何还要测闭合边）。 */
function marqueeHitsPolyline(
  pts: readonly number[],
  stride: number,
  local: BoardBounds,
  closed = false,
): boolean {
  const count = Math.floor(pts.length / stride);
  if (count === 1) return boundsContain(local, pts[0] as number, pts[1] as number);
  for (let index = 0; index < count - 1; index += 1) {
    if (
      segIntersectsBounds(
        pts[index * stride] as number,
        pts[index * stride + 1] as number,
        pts[(index + 1) * stride] as number,
        pts[(index + 1) * stride + 1] as number,
        local,
      )
    ) {
      return true;
    }
  }
  // 闭合几何轮廓：还要测最后一条闭合边。
  if (closed && count > 2) {
    if (
      segIntersectsBounds(
        pts[(count - 1) * stride] as number,
        pts[(count - 1) * stride + 1] as number,
        pts[0] as number,
        pts[1] as number,
        local,
      )
    ) {
      return true;
    }
  }
  return false;
}
