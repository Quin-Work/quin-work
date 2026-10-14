import { GRID_MAJOR, GRID_STEP, type BoardGridId, type BoardTheme } from "../palette.js";
import { clamp } from "../geometry.js";
import type { BoardCamera } from "./camera.js";

/**
 * 画板背景格点（**纯计划**）。出处：移植自 Quickdraw v0.2.0 `editor.js` 的 `_drawGrid`。
 *
 * 为什么把"要画什么"算成数据、把"怎么画"留在渲染器：格点的数学（步长自适应、淡入、
 * 主次刻度、等距织网）全是纯函数，能在无 DOM 的测试里逐条钉住；渲染器只消费计划。
 *
 * 原版注释的三条设计（照抄）：
 * - 格线在**设备像素**域绘制，任何缩放下规则线都保持发丝级锐利；
 * - 间距按缩放加倍/减半，始终落在舒适区间；新一级在缩放中**淡入**而非跳变；
 * - 点状记号（dots/crosses）墨量少，用更深的色阶才达到同等视觉安静度。
 */

/** 步长的舒适区间（设备像素）：小于 18 加倍、大于 72 减半。 */
export const GRID_STEP_MIN_DEVICE_PX = 18;
export const GRID_STEP_MAX_DEVICE_PX = 72;
/** 淡入窗口：步长×缩放落在 [16, 30] 时从 0 淡到 1。 */
export const GRID_FADE_RANGE = { lo: 16, hi: 30 } as const;

export interface BoardGridRamp {
  readonly minor: string;
  readonly major: string;
}

export interface BoardGridLine {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly major: boolean;
}

export interface BoardGridDot {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly major: boolean;
}

export interface BoardGridCross {
  readonly x: number;
  readonly y: number;
  readonly arm: number;
  readonly major: boolean;
}

export interface BoardGridPlan {
  readonly kind: Exclude<BoardGridId, "none">;
  readonly alpha: number;
  readonly ramp: BoardGridRamp;
  readonly lines?: readonly BoardGridLine[];
  readonly dots?: readonly BoardGridDot[];
  readonly crosses?: readonly BoardGridCross[];
  /** 等距织网：设备坐标下的整段线（单一墨色，不分主次）。 */
  readonly isoSegments?: readonly (readonly [number, number, number, number])[];
}

/** 步长自适应：按"步长 × 缩放"落在 [18, 72] 设备像素的带内加倍/减半。 */
export function resolveGridStep(zoom: number, base = GRID_STEP): number {
  let step = base > 0 ? base : GRID_STEP;
  while (step * zoom < GRID_STEP_MIN_DEVICE_PX) step *= 2;
  while (step * zoom > GRID_STEP_MAX_DEVICE_PX) step /= 2;
  return step;
}

/** 淡入系数：新一级格点在缩放中淡入而不是跳变。 */
export function gridFadeAlpha(zoom: number, step: number): number {
  return clamp((step * zoom - GRID_FADE_RANGE.lo) / (GRID_FADE_RANGE.hi - GRID_FADE_RANGE.lo), 0, 1);
}

/** 点状记号（dots/crosses）墨量少，用更深的色阶；线状用浅的。 */
export function gridRampFor(grid: Exclude<BoardGridId, "none">, theme: BoardTheme): BoardGridRamp {
  const ramp = theme.grid?.[["dots", "crosses"].includes(grid) ? "dot" : "line"];
  return ramp ?? theme.grid.line;
}

/**
 * 计算格点要画的图元（设备像素坐标；`ctx` 不带变换）。
 * `grid === "none"` 或 alpha 为 0 时返回 `null`（什么都不画）。
 */
export function computeGridPlan(options: {
  readonly camera: BoardCamera;
  /** CSS 像素视口宽高。 */
  readonly width: number;
  readonly height: number;
  readonly grid: BoardGridId;
  readonly theme: BoardTheme;
  /** 设备像素比（渲染器会把 CSS 坐标乘回 dpr）。 */
  readonly dpr: number;
  readonly baseStep?: number | undefined;
}): BoardGridPlan | null {
  const { camera, width, height, grid, theme, dpr } = options;
  if (grid === "none" || !(camera.z > 0)) return null;

  const ramp = gridRampFor(grid, theme);
  const step = resolveGridStep(camera.z, options.baseStep);
  const alpha = gridFadeAlpha(camera.z, step);
  if (alpha <= 0) return null;

  const z = camera.z * dpr;
  const isMajor = (index: number): boolean => index % GRID_MAJOR === 0;

  // 每条轴上第一条落进画框的线/点。
  const firstCol = Math.ceil(-camera.x / step);
  const firstRow = Math.ceil(-camera.y / step);
  const cols: { position: number; major: boolean }[] = [];
  const rows: { position: number; major: boolean }[] = [];
  for (let n = firstCol, x = (n * step + camera.x) * z; x <= width * dpr; n += 1, x += step * z) {
    cols.push({ position: x, major: isMajor(n) });
  }
  for (let m = firstRow, y = (m * step + camera.y) * z; y <= height * dpr; m += 1, y += step * z) {
    rows.push({ position: y, major: isMajor(m) });
  }

  if (grid === "lines" || grid === "ruled") {
    const lines: BoardGridLine[] = [];
    for (const major of [false, true]) {
      if (grid === "lines") {
        for (const column of cols) {
          if (column.major === major) {
            const halfPixel = Math.round(column.position) + 0.5;
            lines.push({ x1: halfPixel, y1: 0, x2: halfPixel, y2: height * dpr, major });
          }
        }
      }
      for (const row of rows) {
        if (row.major === major) {
          const halfPixel = Math.round(row.position) + 0.5;
          lines.push({ x1: 0, y1: halfPixel, x2: width * dpr, y2: halfPixel, major });
        }
      }
    }
    return { kind: grid, alpha, ramp, lines };
  }

  if (grid === "crosses") {
    // 每个交点一个小十字——制图员的配准记号。
    const crosses: BoardGridCross[] = [];
    for (const major of [false, true]) {
      const arm = (major ? 4.5 : 3) * dpr;
      for (const row of rows) {
        const py = Math.round(row.position) + 0.5;
        for (const column of cols) {
          if ((column.major && row.major) !== major) continue;
          crosses.push({ x: Math.round(column.position) + 0.5, y: py, arm, major });
        }
      }
    }
    return { kind: "crosses", alpha, ramp, crosses };
  }

  if (grid === "iso") {
    // 等距织网：两族 30° 斜线构成菱形网格，任何缩放下自对齐；单一墨色，
    // 主刻度强调会把编织场变成噪声（照抄上游）。
    const slope = Math.tan(Math.PI / 6);
    const isoSegments: (readonly [number, number, number, number])[] = [];
    for (const sign of [1, -1] as const) {
      const lineSlope = sign * slope;
      // 页面空间截距 k*step，映射到设备空间。
      const baseIntercept = -lineSlope * camera.x + camera.y;
      const lo = Math.min(0, -lineSlope * (width / z));
      const hi = Math.max(height / z, height / z - lineSlope * (width / z));
      const firstK = Math.ceil((lo - baseIntercept) / step);
      const lastK = Math.floor((hi - baseIntercept) / step);
      for (let k = firstK; k <= lastK; k += 1) {
        const intercept = (baseIntercept + k * step) * z;
        isoSegments.push([0, intercept, width * dpr, intercept + lineSlope * width * dpr] as const);
      }
    }
    return { kind: "iso", alpha, ramp, isoSegments };
  }

  // dots：单墨色单权重——被强调的圆点读起来像纸面上的杂点。
  const radius = 1.6 * dpr;
  const dots: BoardGridDot[] = [];
  for (const row of rows) {
    for (const column of cols) {
      dots.push({ x: column.position, y: row.position, radius, major: false });
    }
  }
  return { kind: "dots", alpha, ramp, dots };
}
