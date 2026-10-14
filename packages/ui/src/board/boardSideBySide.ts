import type { BoardBounds } from "./engine/geometry.js";

/**
 * 并排对比（PRD-Quin-Work.md FR-20.23 的「并排」半边）。
 *
 * 对比只有在**同一基准**下才成立，所以选中项统一到同一高度（等比缩放、不裁剪）、对齐同一条顶边、
 * 等距排开。三条取舍与旧画布 `layoutSideBySide` 一致：
 *
 * - **行高取选中项里的最小高度**再夹到上限：只用缩小、不放大——把缩略图拉成马赛克还让人以为
 *   分辨率变了，是比"小一点"更糟的事；
 * - **顺序按当前位置**（左→右，再上→下）：用户已经摆好的左右关系就是他要的对比顺序；
 * - **只收 2–4 件**：1 件无从对比，5 件以上并排会把每件压到看不清。
 *
 * 输出是**完整的位置与尺寸**（不是位移）：并排既要挪位置也要改尺寸，与"对齐/分布"那类纯位移不同。
 */

export const SIDE_BY_SIDE_MIN = 2;
export const SIDE_BY_SIDE_MAX = 4;
export const SIDE_BY_SIDE_GAP = 16;
export const SIDE_BY_SIDE_MAX_HEIGHT = 480;

/** 对比视图的缩放（FR-20.23 的「凑近看」半边）：默认 1×，范围 0.25–4×。 */
export const COMPARE_ZOOM_DEFAULT = 1;
export const COMPARE_ZOOM_MIN = 0.25;
export const COMPARE_ZOOM_MAX = 4;

/**
 * 夹住对比视图的缩放：一个倍率管所有面板（否则"对比"就成了两把尺子）。
 * 非有限值一律回默认——宁可按 1× 展示，也不要让面板算出 NaN 的尺寸。
 */
export function clampCompareZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return COMPARE_ZOOM_DEFAULT;
  return Math.min(COMPARE_ZOOM_MAX, Math.max(COMPARE_ZOOM_MIN, zoom));
}

export interface SideBySideItem {
  readonly bounds: BoardBounds;
  readonly id: string;
}

export interface SideBySidePlacement {
  readonly h: number;
  readonly id: string;
  readonly w: number;
  readonly x: number;
  readonly y: number;
}

export interface SideBySideOptions {
  readonly gap?: number | undefined;
  readonly maxHeight?: number | undefined;
}

/** 算不出一组并排（数量不在 2–4）时返回 `null`：调用方据此保持原样，而不是"排了个空"。 */
export function sideBySidePlacements(
  items: readonly SideBySideItem[],
  options: SideBySideOptions = {},
): SideBySidePlacement[] | null {
  if (items.length < SIDE_BY_SIDE_MIN || items.length > SIDE_BY_SIDE_MAX) return null;
  const gap = options.gap ?? SIDE_BY_SIDE_GAP;
  const maxHeight = options.maxHeight ?? SIDE_BY_SIDE_MAX_HEIGHT;
  const picked = [...items].sort(
    (left, right) =>
      left.bounds.x - right.bounds.x ||
      left.bounds.y - right.bounds.y ||
      left.id.localeCompare(right.id),
  );
  const targetHeight = Math.min(maxHeight, ...picked.map((item) => item.bounds.h));
  if (!(targetHeight > 0)) return null;

  let cursorX = Math.min(...picked.map((item) => item.bounds.x));
  const top = Math.min(...picked.map((item) => item.bounds.y));
  const placements: SideBySidePlacement[] = [];
  for (const item of picked) {
    const ratio = item.bounds.h > 0 ? targetHeight / item.bounds.h : 1;
    const w = Math.max(1, Math.round(item.bounds.w * ratio));
    placements.push({
      h: Math.round(targetHeight),
      id: item.id,
      w,
      x: Math.round(cursorX),
      y: top,
    });
    cursorX += w + gap;
  }
  return placements;
}
