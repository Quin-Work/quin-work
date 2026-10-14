import type { BoardBounds } from "../geometry.js";
import { pageBounds } from "../shapes/bounds.js";
import { asBoardShapeRecord } from "../shapes/types.js";
import type { BoardRecord, BoardStore } from "../store.js";
import { isHidden } from "./visibility.js";

/**
 * 拖动吸附与辅助线（PRD-Quin-Work.md FR-20.20；语义与旧画布 `canvasSnap.ts` 一致）。
 *
 * 手感上最值钱的一条：手动把两张图的边对齐到同一个像素很难，而"差一点点"看起来就是"没对齐"。
 *
 * 三条刻意的取舍：
 * 1. **只吸三对线**（左/中/右 × 上/中/下）：再多需要知道内容排版，画板不知道；三对线覆盖绝大多数"看着该齐"；
 * 2. **阈值是屏幕像素、按缩放换算**：屏幕上"差 6px 以内"的手感与缩放无关，所以调用方传
 *    `SNAP_THRESHOLD_PX / camera.z`——写死页面单位会让放大后完全吸不住；
 * 3. **每轴最多吸一次，取最近的那条**（同时吸两条会让位移互相打架）；**网格是兜底**：
 *    只有该轴没吸到条目时才吸网格，否则"整齐的网格"会把"和旁边那张对齐"这条更重要的意图盖掉。
 */

/** 屏幕像素的吸附阈值：设计工具的常用值，够粘又不会让人误以为拖不动。 */
export const SNAP_THRESHOLD_PX = 6;

/** 记录在页面坐标下的包围盒：形状走 `pageBounds`（含旋转与线宽外扩），产物卡片就是它的 x/y/w/h。 */
export function recordBounds(record: BoardRecord): BoardBounds | null {
  const x = typeof record.x === "number" ? record.x : null;
  const y = typeof record.y === "number" ? record.y : null;
  if (x === null || y === null) return null;
  if (record.typeName === "artifact") {
    const w = typeof record.w === "number" ? record.w : 0;
    const h = typeof record.h === "number" ? record.h : 0;
    return { h, w, x, y };
  }
  const shape = asBoardShapeRecord(record);
  return shape === null ? null : pageBounds(shape);
}

/** 除 `exclude` 外的全部记录包围盒（吸附候选）。拖动开始时算一次，拖动过程中不再变。 */
export function otherBounds(store: BoardStore, exclude: ReadonlySet<string>): BoardBounds[] {
  const bounds: BoardBounds[] = [];
  for (const record of store.all()) {
    // 隐藏的记录（FR-20.33）不是吸附目标：吸到看不见的东西等于"莫名其妙贴过去"。
    if (exclude.has(record.id) || isHidden(record)) continue;
    const box = recordBounds(record);
    if (box !== null) bounds.push(box);
  }
  return bounds;
}

/** 一组包围盒的并集（拖动时"正在移动的东西"的包围盒）。 */
export function unionOfBounds(bounds: readonly BoardBounds[]): BoardBounds | null {
  let union: BoardBounds | null = null;
  for (const box of bounds) {
    union =
      union === null
        ? { ...box }
        : {
            h: Math.max(union.y + union.h, box.y + box.h) - Math.min(union.y, box.y),
            w: Math.max(union.x + union.w, box.x + box.w) - Math.min(union.x, box.x),
            x: Math.min(union.x, box.x),
            y: Math.min(union.y, box.y),
          };
  }
  return union;
}

export interface SnapInput {
  /** 拖动位移（页面单位），未吸附前。 */
  readonly dx: number;
  readonly dy: number;
  /** 网格步长（页面单位）；≤0 或缺省表示网格不作候选。 */
  readonly gridSize?: number | undefined;
  /** 正在移动的内容包围盒（未加位移）。为空（没有可移动的东西）时原样返回。 */
  readonly moving: BoardBounds | null;
  readonly others: readonly BoardBounds[];
  /** 阈值（页面单位）：调用方用 `SNAP_THRESHOLD_PX / camera.z` 算出来。 */
  readonly threshold: number;
}

export interface SnapResult {
  /** 命中吸附时"要对齐到的那条线"的页面坐标（画辅助线用；没吸到就是 undefined）。 */
  readonly guideX: number | undefined;
  readonly guideY: number | undefined;
  /** 吸附后的位移。 */
  readonly x: number;
  readonly y: number;
}

export function snapMove(input: SnapInput): SnapResult {
  const threshold = Math.max(0, input.threshold);
  const moving = input.moving;
  let x = input.dx;
  let y = input.dy;
  if (moving === null || threshold === 0) {
    return { guideX: undefined, guideY: undefined, x, y };
  }

  const xLines = input.others.flatMap((box) => [box.x, box.x + box.w / 2, box.x + box.w]);
  const yLines = input.others.flatMap((box) => [box.y, box.y + box.h / 2, box.y + box.h]);
  const snapX = closest(
    [moving.x + x, moving.x + x + moving.w / 2, moving.x + x + moving.w],
    xLines,
    threshold,
  );
  const snapY = closest(
    [moving.y + y, moving.y + y + moving.h / 2, moving.y + y + moving.h],
    yLines,
    threshold,
  );

  let guideX = snapX?.guide;
  let guideY = snapY?.guide;
  if (snapX !== undefined) x += snapX.shift;
  if (snapY !== undefined) y += snapY.shift;

  const gridSize = input.gridSize ?? 0;
  if (gridSize > 0) {
    if (snapX === undefined) {
      const target = Math.round((moving.x + x) / gridSize) * gridSize;
      if (Math.abs(target - (moving.x + x)) <= threshold) {
        x += target - (moving.x + x);
        guideX = target;
      }
    }
    if (snapY === undefined) {
      const target = Math.round((moving.y + y) / gridSize) * gridSize;
      if (Math.abs(target - (moving.y + y)) <= threshold) {
        y += target - (moving.y + y);
        guideY = target;
      }
    }
  }

  return { guideX, guideY, x, y };
}

/**
 * 三对边里最接近的一条：同时给出"要补多少位移"与"吸到了哪条线"。
 * 平手时取先遇到的（`<` 而不是 `<=`）：完全重合时吸哪条在数值上没差别，取稳定的那个能避免辅助线来回跳。
 */
function closest(
  lines: readonly number[],
  candidates: readonly number[],
  threshold: number,
): { readonly guide: number; readonly shift: number } | undefined {
  let best: { guide: number; shift: number } | undefined;
  for (const candidate of candidates) {
    for (const line of lines) {
      const shift = candidate - line;
      if (Math.abs(shift) > threshold) continue;
      if (best === undefined || Math.abs(shift) < Math.abs(best.shift)) {
        best = { guide: candidate, shift };
      }
    }
  }
  return best;
}
