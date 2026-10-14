import { boundsUnion, type BoardBounds } from "./engine/index.js";

/**
 * 画板的排布（PRD-Quin-Work.md FR-20.19 / 20.21）：对齐、分布、整理。
 *
 * 与旧画布（2026-09 已删除，见 board/SPEC.md 与备份包）的 `alignItems` / `distributeItems` /
 * `tidyCanvasItems` **同一套语义**：基准取选区包围盒、外侧两项不动、
 * 按间隙平分、整理按当前位置的阅读顺序——用户换引擎时手感不该变。
 *
 * 差别只在输出：这里返回"每项该移多少"（`{ dx, dy }`）。画板的记录是扁平表，移动就是
 * `store.update(id, { x: x + dx, y: y + dy })`，于是形状与产物卡片走同一条写路径，
 * 不必按记录类型分别改几何。
 */

export type BoardAlignMode = "left" | "center-x" | "right" | "top" | "center-y" | "bottom";
export type BoardDistributeAxis = "x" | "y";

/** 各动作最少要几个选中项：对齐与整理 2 个，分布 3 个（两个之间的"等距"是恒等式）。 */
export const ALIGN_MIN_ITEMS = 2;
export const DISTRIBUTE_MIN_ITEMS = 3;
export const TIDY_MIN_ITEMS = 2;

/** 整理时的条目间距（页面单位）：与旧画布同一个值，换引擎不该换手感。 */
export const TIDY_GAP = 24;

export interface BoardArrangeItem {
  /** 页面坐标下的包围盒。 */
  readonly bounds: BoardBounds;
  readonly id: string;
  /** 记录当前的页面原点（整理用它算位移）。 */
  readonly x: number;
  readonly y: number;
}

export interface BoardMove {
  readonly dx: number;
  readonly dy: number;
  readonly id: string;
}

export interface BoardTidyOptions {
  /** 条目间距；缺省用 `TIDY_GAP`。 */
  readonly gap?: number | undefined;
  /** 一行最多铺多宽（页面单位）：超出就换行。 */
  readonly rowWidth: number;
}

/** 对齐：少于两项原样不动（空数组 = 什么都没发生）。 */
export function alignMoves(items: readonly BoardArrangeItem[], mode: BoardAlignMode): BoardMove[] {
  if (items.length < ALIGN_MIN_ITEMS) return [];
  const outer = unionBounds(items);
  if (outer === null) return [];
  return items.map((item) => ({
    dx: alignDelta(mode, "x", outer, item.bounds),
    dy: alignDelta(mode, "y", outer, item.bounds),
    id: item.id,
  }));
}

/** 一个轴上的对齐位移；不属于该轴的模式返回 0（于是横竖两组模式共用一个函数）。 */
function alignDelta(
  mode: BoardAlignMode,
  axis: "x" | "y",
  outer: BoardBounds,
  inner: BoardBounds,
): number {
  const isX = axis === "x";
  const start = isX ? outer.x : outer.y;
  const size = isX ? outer.w : outer.h;
  const innerStart = isX ? inner.x : inner.y;
  const innerSize = isX ? inner.w : inner.h;
  if (mode === (isX ? "left" : "top")) return start - innerStart;
  if (mode === (isX ? "center-x" : "center-y")) return start + (size - innerSize) / 2 - innerStart;
  if (mode === (isX ? "right" : "bottom")) return start + size - innerSize - innerStart;
  return 0;
}

/**
 * 分布：让选中项沿某条轴的**间隙相等**（对齐管边对齐，分布管间距相等）。
 *
 * 两个与旧画布一致的取舍：**外侧两项不动**（它们本来就在包围盒边界上，动它们等于整排漂移）；
 * **按间隙平分而不是按中心平分**（宽度不一的条目按中心平分看起来仍然忽宽忽窄）。
 */
export function distributeMoves(
  items: readonly BoardArrangeItem[],
  axis: BoardDistributeAxis,
): BoardMove[] {
  if (items.length < DISTRIBUTE_MIN_ITEMS) return [];
  const outer = unionBounds(items);
  if (outer === null) return [];
  const isX = axis === "x";
  const sizeOf = (item: BoardArrangeItem): number => (isX ? item.bounds.w : item.bounds.h);
  const positionOf = (item: BoardArrangeItem): number => (isX ? item.bounds.x : item.bounds.y);
  // 顺序按当前坐标定：用户已经摆好的左右/上下关系就是他要的分布顺序。
  const sorted = [...items].sort(
    (left, right) => positionOf(left) - positionOf(right) || left.id.localeCompare(right.id),
  );
  const span = isX ? outer.w : outer.h;
  const occupied = sorted.reduce((sum, item) => sum + sizeOf(item), 0);
  // 间距可以是负的（条目本来就重叠）：如实按公式算，而不是夹成 0 后假装排开。
  const gap = (span - occupied) / (sorted.length - 1);
  const moves: BoardMove[] = [];
  let cursor = isX ? outer.x : outer.y;
  for (const item of sorted) {
    const delta = cursor - positionOf(item);
    moves.push(isX ? { dx: delta, dy: 0, id: item.id } : { dx: 0, dy: delta, id: item.id });
    cursor += sizeOf(item) + gap;
  }
  return moves;
}

/**
 * 整理（FR-20.21）：按"左→右、上→下"的**当前排布**重排成网格。
 *
 * 三条与旧画布一致的取舍：顺序看当前位置（用户摆过的相对关系就是他要的顺序）、
 * 锚点取包围盒左上角（重排不该把整张画布搬到别处）、尺寸一概不动（整理是摆位置，不是缩放）。
 */
export function tidyMoves(
  items: readonly BoardArrangeItem[],
  options: BoardTidyOptions,
): BoardMove[] {
  if (items.length < TIDY_MIN_ITEMS) return [];
  const outer = unionBounds(items);
  if (outer === null) return [];
  const gap = Math.max(0, options.gap ?? TIDY_GAP);
  const rowWidth = Math.max(1, options.rowWidth);
  const ordered = [...items].sort(
    (left, right) =>
      left.bounds.x - right.bounds.x ||
      left.bounds.y - right.bounds.y ||
      left.id.localeCompare(right.id),
  );
  const moves: BoardMove[] = [];
  let cursorX = outer.x;
  let cursorY = outer.y;
  let rowHeight = 0;
  for (const item of ordered) {
    // 换行判定用"当前行已放内容"而不是绝对坐标，避免第一项就被判换行。
    if (cursorX > outer.x && cursorX + item.bounds.w > outer.x + rowWidth) {
      cursorX = outer.x;
      cursorY += rowHeight + gap;
      rowHeight = 0;
    } else if (cursorX > outer.x) {
      cursorX += gap;
    }
    moves.push({ dx: cursorX - item.bounds.x, dy: cursorY - item.bounds.y, id: item.id });
    cursorX += item.bounds.w;
    rowHeight = Math.max(rowHeight, item.bounds.h);
  }
  return moves;
}

function unionBounds(items: readonly BoardArrangeItem[]): BoardBounds | null {
  let bounds: BoardBounds | null = null;
  for (const item of items) bounds = boundsUnion(bounds, item.bounds);
  return bounds;
}
