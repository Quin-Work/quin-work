/**
 * 画板的几何工具箱：包围盒、命中测试、多边形构造，以及给"手绘风"描边用的
 * 种子化抖动。出处：移植自 Quickdraw v0.2.0（MIT）`packages/core/src/geometry.js`，
 * 见本目录 `LICENSE-quickdraw.md`；算法与公开函数名保持一致。
 */

export interface BoardBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const clamp = (value: number, lo: number, hi: number): number =>
  value < lo ? lo : value > hi ? hi : value;

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

// ---- 包围盒 {x, y, w, h} ----------------------------------------------------

export const boundsUnion = (a: BoardBounds | null, b: BoardBounds | null): BoardBounds | null => {
  if (!a) return b;
  if (!b) return a;
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  };
};

export const boundsExpand = (bounds: BoardBounds, margin: number): BoardBounds => ({
  x: bounds.x - margin,
  y: bounds.y - margin,
  w: bounds.w + margin * 2,
  h: bounds.h + margin * 2,
});

export const boundsContain = (bounds: BoardBounds, x: number, y: number): boolean =>
  x >= bounds.x && x <= bounds.x + bounds.w && y >= bounds.y && y <= bounds.y + bounds.h;

export const boundsIntersect = (a: BoardBounds, b: BoardBounds): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** 扁平点表的包围盒（draw 形状存的是 `[x, y, 压力, …]` 三元组，传 stride 3）。 */
export const ptsBounds = (pts: readonly number[], stride = 2): BoardBounds => {
  if (pts.length < 2) return { x: 0, y: 0, w: 0, h: 0 };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let index = 0; index < pts.length - 1; index += stride) {
    const x = pts[index] as number;
    const y = pts[index + 1] as number;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
};

// ---- 点 -----------------------------------------------------------------

export const rotWith = (
  px: number,
  py: number,
  cx: number,
  cy: number,
  angle: number,
): { x: number; y: number } => {
  if (angle === 0) return { x: px, y: py };
  const s = Math.sin(angle);
  const c = Math.cos(angle);
  const dx = px - cx;
  const dy = py - cy;
  return { x: cx + dx * c - dy * s, y: cy + dx * s + dy * c };
};

/** 点到线段 ab 的距离平方。 */
export const distToSegSq = (
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number => {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  let t = lengthSq !== 0 ? ((px - ax) * dx + (py - ay) * dy) / lengthSq : 0;
  t = clamp(t, 0, 1);
  const x = ax + t * dx;
  const y = ay + t * dy;
  return (px - x) * (px - x) + (py - y) * (py - y);
};

/** 点到折线的最近距离（扁平点表，stride 对应 `[x, y, …]` 列表）。 */
export const distToPolyline = (
  px: number,
  py: number,
  pts: readonly number[],
  stride = 2,
  closed = false,
): number => {
  const count = Math.floor(pts.length / stride);
  if (count === 0) return Infinity;
  if (count === 1) return Math.hypot(px - (pts[0] as number), py - (pts[1] as number));
  let best = Infinity;
  const segments = count - 1 + (closed ? 1 : 0);
  for (let index = 0; index < segments; index += 1) {
    const a = (index % count) * stride;
    const b = ((index + 1) % count) * stride;
    const distance = distToSegSq(
      px,
      py,
      pts[a] as number,
      pts[a + 1] as number,
      pts[b] as number,
      pts[b + 1] as number,
    );
    if (distance < best) best = distance;
  }
  return Math.sqrt(best);
};

export const pointInPolygon = (
  px: number,
  py: number,
  pts: readonly number[],
  stride = 2,
): boolean => {
  let inside = false;
  const count = Math.floor(pts.length / stride);
  for (let i = 0, j = count - 1; i < count; j = i++) {
    const xi = pts[i * stride] as number;
    const yi = pts[i * stride + 1] as number;
    const xj = pts[j * stride] as number;
    const yj = pts[j * stride + 1] as number;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

export const pointInEllipse = (
  px: number,
  py: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
): boolean => {
  if (rx <= 0 || ry <= 0) return false;
  const dx = (px - cx) / rx;
  const dy = (py - cy) / ry;
  return dx * dx + dy * dy <= 1;
};

/** 线段 a-b 是否与轴对齐矩形相交（框选折线用）。 */
export const segIntersectsBounds = (
  ax: number,
  ay: number,
  bx: number,
  by: number,
  rect: BoardBounds,
): boolean => {
  if (boundsContain(rect, ax, ay) || boundsContain(rect, bx, by)) return true;
  const edges: readonly (readonly [number, number, number, number])[] = [
    [rect.x, rect.y, rect.x + rect.w, rect.y],
    [rect.x + rect.w, rect.y, rect.x + rect.w, rect.y + rect.h],
    [rect.x + rect.w, rect.y + rect.h, rect.x, rect.y + rect.h],
    [rect.x, rect.y + rect.h, rect.x, rect.y],
  ];
  for (const [cx, cy, dx, dy] of edges) {
    const d1 = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const d2 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
    const d3 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
    const d4 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
    if (d1 * d2 < 0 && d3 * d4 < 0) return true;
  }
  return false;
};

// ---- 种子化抖动 ----------------------------------------------------------

/** mulberry32，以字符串做种子——每个形状抖出自己的样子，且每次重绘、每个端点、每次导出都一致。 */
export const seededRand = (seed: string): (() => number) => {
  let h = 1779033703 ^ seed.length;
  for (let index = 0; index < seed.length; index += 1) {
    h = Math.imul(h ^ seed.charCodeAt(index), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** 把闭合/开放多边形重采样成约 `step` 间距的点，并叠加平滑噪声——"手绘风"的来源。 */
export const wobblePolyline = (
  pts: readonly number[],
  seed: string,
  { step = 24, amp = 1.6, closed = true }: { step?: number; amp?: number; closed?: boolean } = {},
): number[] => {
  const rand = seededRand(seed);
  const out: number[] = [];
  const count = pts.length / 2;
  const segments = closed ? count : count - 1;
  // 每个顶点的噪声相位，让振幅沿路径平滑变化。
  let phase = rand() * Math.PI * 2;
  const freq = 0.35 + rand() * 0.2;
  for (let index = 0; index < segments; index += 1) {
    const ax = pts[(index % count) * 2] as number;
    const ay = pts[(index % count) * 2 + 1] as number;
    const bx = pts[((index + 1) % count) * 2] as number;
    const by = pts[((index + 1) % count) * 2 + 1] as number;
    const length = Math.hypot(bx - ax, by - ay);
    const samples = Math.max(1, Math.round(length / step));
    // 这条边的单位法向量。
    const nx = -(by - ay) / (length || 1);
    const ny = (bx - ax) / (length || 1);
    for (let k = 0; k < samples; k += 1) {
      const t = k / samples;
      // 角点保留原位，轮廓才认得出原形。
      const wobble = (k === 0 ? 0.3 : 1) * Math.sin(phase) * amp;
      phase += freq;
      out.push(ax + (bx - ax) * t + nx * wobble, ay + (by - ay) * t + ny * wobble);
    }
  }
  if (!closed) {
    out.push(pts[(count - 1) * 2] as number, pts[(count - 1) * 2 + 1] as number);
  }
  return out;
};

// ---- 几何图形的多边形构造（局部坐标系，盒 w×h） ---------------------------

export type GeoKind = "rectangle" | "ellipse" | "triangle" | "diamond" | "hexagon" | "star" | "cloud";

export const geoPolygon = (geo: GeoKind, w: number, h: number): number[] => {
  switch (geo) {
    case "triangle":
      return [w / 2, 0, w, h, 0, h];
    case "diamond":
      return [w / 2, 0, w, h / 2, w / 2, h, 0, h / 2];
    case "hexagon": {
      const inset = w * 0.25;
      return [inset, 0, w - inset, 0, w, h / 2, w - inset, h, inset, h, 0, h / 2];
    }
    case "star": {
      const cx = w / 2;
      const cy = h / 2;
      const pts: number[] = [];
      for (let index = 0; index < 10; index += 1) {
        const radius = index % 2 === 0 ? 1 : 0.45;
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        pts.push(cx + Math.cos(angle) * radius * cx, cy + Math.sin(angle) * radius * cy);
      }
      return pts;
    }
    case "cloud":
      return cloudPolygon(w, h);
    case "rectangle":
    default:
      return [0, 0, w, 0, w, h, 0, h];
  }
};

/** 椭圆采样成多边形（命中测试 / 抖动用）；渲染用圆弧。 */
export const ellipsePolygon = (w: number, h: number, n = 32): number[] => {
  const pts: number[] = [];
  for (let index = 0; index < n; index += 1) {
    const angle = (index / n) * Math.PI * 2;
    pts.push(w / 2 + (Math.cos(angle) * w) / 2, h / 2 + (Math.sin(angle) * h) / 2);
  }
  return pts;
};

/** 云朵轮廓：单位空间（w/h 的分数）里的三次贝塞尔段。 */
export const CLOUD_START: readonly [number, number] = [0.15, 0.62];
export const CLOUD_CURVES: readonly (readonly [number, number, number, number, number, number])[] = [
  [0.02, 0.6, 0.02, 0.38, 0.16, 0.35],
  [0.16, 0.15, 0.36, 0.1, 0.46, 0.2],
  [0.54, 0.1, 0.74, 0.1, 0.82, 0.32],
  [0.98, 0.32, 0.98, 0.58, 0.84, 0.6],
  [0.82, 0.74, 0.66, 0.8, 0.55, 0.75],
  [0.44, 0.7, 0.28, 0.78, 0.24, 0.68],
  [0.22, 0.65, 0.18, 0.62, 0.15, 0.62],
];

export const cloudPolygon = (w: number, h: number, steps = 12): number[] => {
  let px = CLOUD_START[0] * w;
  let py = CLOUD_START[1] * h;
  const pts: number[] = [px, py];
  for (const [c1x, c1y, c2x, c2y, ex, ey] of CLOUD_CURVES) {
    const x1 = c1x * w;
    const y1 = c1y * h;
    const x2 = c2x * w;
    const y2 = c2y * h;
    const x3 = ex * w;
    const y3 = ey * h;
    // 从 i=1 开始：t=0 是上一段的终点，已在列表里。
    for (let index = 1; index <= steps; index += 1) {
      const t = index / steps;
      const mt = 1 - t;
      pts.push(
        mt * mt * mt * px + 3 * mt * mt * t * x1 + 3 * mt * t * t * x2 + t * t * t * x3,
        mt * mt * mt * py + 3 * mt * mt * t * y1 + 3 * mt * mt * t * y2 + t * t * t * y3,
      );
    }
    px = x3;
    py = y3;
  }
  // 最后一段落回起点——去掉它，闭合多边形才没有零长度边。
  pts.length -= 2;
  return pts;
};

/** 经过扁平点表的中点二次贝塞尔路径——所有"手绘"线条的描法。 */
/** 可绘制的目标：2D 上下文或 Path2D（两者公开同一组路径方法；上游即如此传 Path2D）。 */
type BoardPathTarget = CanvasRenderingContext2D | Path2D;

export const traceSmooth = (
  ctx: BoardPathTarget,
  pts: readonly number[],
  closed = false,
): void => {
  const count = pts.length / 2;
  if (count < 1) return;
  ctx.moveTo(pts[0] as number, pts[1] as number);
  if (count < 3) {
    for (let index = 1; index < count; index += 1) {
      ctx.lineTo(pts[index * 2] as number, pts[index * 2 + 1] as number);
    }
    return;
  }
  for (let index = 1; index < count - 1; index += 1) {
    const x = pts[index * 2] as number;
    const y = pts[index * 2 + 1] as number;
    const nx = pts[(index + 1) * 2] as number;
    const ny = pts[(index + 1) * 2 + 1] as number;
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  ctx.lineTo(pts[(count - 1) * 2] as number, pts[(count - 1) * 2 + 1] as number);
  if (closed) ctx.closePath();
};
