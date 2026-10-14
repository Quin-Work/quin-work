import type { BoardBounds } from "./engine/geometry.js";
import { otherBounds, recordBounds, unionOfBounds } from "./engine/editor/snap.js";
import { isHidden } from "./engine/editor/visibility.js";
import type { BoardStore } from "./engine/store.js";

/**
 * 画板导出图片的**纯决策**（PRD-Quin-Work.md FR-20.26）：导出哪块区域、拍成多大、卡片怎么摆。
 *
 * 与旧画布同一条纪律：**不截屏幕、不引 html2canvas**。手绘与背景由引擎在同一套渲染里画出来
 * （见 `engine/editor/exportRender.ts`），产物卡片则由这里给出"画在哪、写什么"——
 * 它们是 React 组件（视频流 / HTML 沙箱），像素级重放需要一整套 DOM→位图引擎，
 * 所以在导出图里它们是**带标题与种类的替身卡**。
 */

/** 导出区域的外扩边距（页面单位）：贴边导出会让内容看起来像被切掉。 */
export const BOARD_EXPORT_MARGIN = 24;
/** 导出图片的最长边（像素）：再大既没人看，也会把内存吃光。 */
export const BOARD_EXPORT_MAX_EDGE = 4096;
/** 默认按 2× 拍：高分屏上放大看仍清楚，而文件不会失控。 */
export const BOARD_EXPORT_DEFAULT_SCALE = 2;

export interface BoardExportPlan {
  /** 实际使用的比例（可能被最长边压下来）。 */
  readonly scale: number;
  readonly pixelHeight: number;
  readonly pixelWidth: number;
}

const NO_IDS: ReadonlySet<string> = new Set();

function selectedBounds(store: BoardStore, ids: ReadonlySet<string>): BoardBounds[] {
  const bounds: BoardBounds[] = [];
  for (const id of ids) {
    const record = store.get(id);
    // 隐藏的记录（FR-20.33）不进导出区域：选区里可能还留着"刚被收起来"的那几个 id。
    if (record === undefined || isHidden(record)) continue;
    const box = recordBounds(record);
    if (box !== null) bounds.push(box);
  }
  return bounds;
}

/**
 * 导出区域：**有选中用选中的并集，否则整块内容**；画布空着（没有可导出的东西）返回 `null`。
 * 这个判定放在这里而不是调用方：否则每个调用点都要写一遍同样的三目，还容易只写一半。
 */
export function boardExportRegion(
  store: BoardStore,
  selection: readonly string[],
): BoardBounds | null {
  const boxes =
    selection.length > 0 ? selectedBounds(store, new Set(selection)) : otherBounds(store, NO_IDS);
  const union = unionOfBounds(boxes);
  // 空画布、或只剩零尺寸内容：不导出零像素的图。
  if (union === null || union.w <= 0 || union.h <= 0) return null;
  return {
    h: union.h + BOARD_EXPORT_MARGIN * 2,
    w: union.w + BOARD_EXPORT_MARGIN * 2,
    x: union.x - BOARD_EXPORT_MARGIN,
    y: union.y - BOARD_EXPORT_MARGIN,
  };
}

/**
 * 光栅计划：区域 + 期望比例 → 实际像素尺寸与比例（最长边封顶，且至少 1 像素）。
 * 期望比例先被最长边压一次，再被"最小 0.05"兜底——超大画布导出时宁可小一点，也不要分配不出来。
 */
export function boardExportPlan(
  region: BoardBounds,
  options: { readonly maxEdge?: number | undefined; readonly scale?: number | undefined } = {},
): BoardExportPlan {
  const maxEdge = Math.max(64, options.maxEdge ?? BOARD_EXPORT_MAX_EDGE);
  const wanted = options.scale ?? BOARD_EXPORT_DEFAULT_SCALE;
  const longest = Math.max(region.w, region.h, 1);
  const scale = Math.max(0.05, Math.min(wanted, maxEdge / longest));
  return {
    pixelHeight: Math.max(1, Math.round(region.h * scale)),
    pixelWidth: Math.max(1, Math.round(region.w * scale)),
    scale,
  };
}
