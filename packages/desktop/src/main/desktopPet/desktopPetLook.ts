import { resolveLookCell } from "@quin/shared";

/** 视线格：row 为图集行（9/10），col 为该行内 16 分档中的列。 */
export interface LookCell {
  row: number;
  col: number;
}

/** 一次视线换算结果。 */
export interface LookUpdate {
  /** 换算后的视线格；null 表示死区或窗口外，回落到正面。 */
  cell: LookCell | null;
  /** 去重键：同一档位不重复下发，避免 50ms 轮询刷 IPC。 */
  key: string;
  /** 与上一次下发的键不同才为 true。 */
  changed: boolean;
}

/** 无视线方向时的去重键。 */
export const LOOK_KEY_NONE = "none";

/**
 * 把光标偏移换算为视线格，并与上一次结果做去重。
 *
 * 纯函数：不读写任何外部状态，便于单测。
 * - offset 为屏幕像素（调用方按屏幕坐标直接相减得到），内部除以 petScale
 *   换算回源像素后再判死区与最大跟随距离，让 30/800 的语义固定为「源像素」；
 * - offset 为 null（光标在窗口外）→ cell 为 null；
 * - 距离在死区内 → resolveLookCell 返回 null → cell 为 null；
 * - 只有 key 变化时才需要下发 IPC。
 * - petScale 非法（非有限或 ≤0）时按 1 处理，避免除零产生 Infinity。
 */
export function resolveLookUpdate(
  prevKey: string | null,
  offset: { dx: number; dy: number } | null,
  petScale = 1,
): LookUpdate {
  const scale = Number.isFinite(petScale) && petScale > 0 ? petScale : 1;
  const cell = offset
    ? resolveLookCell(offset.dx / scale, offset.dy / scale)
    : null;
  const key = cell ? `${cell.row}-${cell.col}` : LOOK_KEY_NONE;
  return { cell, key, changed: key !== prevKey };
}
