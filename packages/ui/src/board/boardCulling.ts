import { boundsExpand, type BoardBounds } from "./engine/geometry.js";
import type { BoardRecord } from "./engine/store.js";

/**
 * 产物卡片的视口裁剪（FR-20.36 的画板版）。
 *
 * 形状由引擎在 canvas 2D 上按视口裁剪绘制（那本来就是廉价的），而**卡片是 DOM**：
 * 每张卡片都是一整个 React 子树（图片、视频流、HTML 沙箱），几百张一起挂着会把主线程压住。
 * 所以只挂"看得见的那一批"。
 *
 * 三条刻意的取舍：
 * - **边距留一屏**（默认 1 个视口）：平移时卡片"已经在场"，不会等进了视野才忽然出现；
 * - **超大盘口收窄边距**（`LARGE_BOARD_CARDS` 张以上收到 0.25 屏）：大画布优先保流畅，
 *   代价是平移时卡片"进来才挂载"——与旧画布的媒体懒加载同一个取舍；
 * - **不给提示条**：裁剪是"看不见的实现细节"，卡片随视野出现本来就是正常行为，
 *   弹一条"已优化性能"只会让人以为出事了。
 */

/** 超过这个张数就收窄边距（与旧画布"大画布降级"同一类判断）。 */
export const LARGE_BOARD_CARDS = 80;
export const LARGE_BOARD_MARGIN_RATIO = 0.25;
export const DEFAULT_MARGIN_RATIO = 1;

/** 卡片拿不到记录里的尺寸时的兜底（与覆盖层、自动排布同一个值）。 */
export const BOARD_CARD_FALLBACK = { h: 240, w: 320 } as const;

export function artifactCardMarginRatio(cardCount: number): number {
  return cardCount >= LARGE_BOARD_CARDS ? LARGE_BOARD_MARGIN_RATIO : DEFAULT_MARGIN_RATIO;
}

/**
 * 卡片在页面坐标下的包围盒（拿不到坐标返回 `null`）。
 *
 * 这是**唯一**一处算卡片尺寸的地方：裁剪与覆盖层都从这里取，免得两边各写一份兜底值。
 */
export function artifactCardBounds(record: BoardRecord): BoardBounds | null {
  const x = typeof record.x === "number" ? record.x : null;
  const y = typeof record.y === "number" ? record.y : null;
  if (x === null || y === null) return null;
  const w = typeof record.w === "number" && record.w > 0 ? record.w : BOARD_CARD_FALLBACK.w;
  const h = typeof record.h === "number" && record.h > 0 ? record.h : BOARD_CARD_FALLBACK.h;
  return { h, w, x, y };
}

/**
 * 只留下与"视口 + 边距"相交的卡片。
 * 拿不到坐标的记录**照旧保留**：宁多挂一张，也别凭空少一张（那种"内容不见了"最难排查）。
 */
export function cardsInViewport(
  records: readonly BoardRecord[],
  viewport: BoardBounds,
): BoardRecord[] {
  const margin = Math.max(viewport.w, viewport.h) * artifactCardMarginRatio(records.length);
  const area = boundsExpand(viewport, margin);
  return records.filter((record) => {
    const box = artifactCardBounds(record);
    if (box === null) return true;
    return (
      box.x + box.w >= area.x &&
      box.x <= area.x + area.w &&
      box.y + box.h >= area.y &&
      box.y <= area.y + area.h
    );
  });
}
