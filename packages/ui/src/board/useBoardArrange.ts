import { useCallback } from "react";
import {
  alignMoves,
  distributeMoves,
  tidyMoves,
  type BoardAlignMode,
  type BoardArrangeItem,
  type BoardDistributeAxis,
  type BoardMove,
} from "./boardArrange.js";
import type { BoardEditor } from "./engine/editor/Editor.js";
import { movableIds } from "./engine/editor/locks.js";
import { pageBounds } from "./engine/shapes/bounds.js";
import { sideBySidePlacements } from "./boardSideBySide.js";
import { asBoardShapeRecord } from "./engine/shapes/types.js";
import type { BoardRecord, BoardStore } from "./engine/store.js";

/**
 * 把"选中项"整理成排布输入，并把算出来的位移写回文档。
 *
 * 两类记录在这里归一：形状走 `pageBounds`（含旋转与线宽外扩），产物卡片用记录自带的 `x/y/w/h`
 * （卡片没有局部坐标，它就是个矩形）——于是排布函数只认包围盒，不需要知道记录是什么东西。
 */

/** 默认铺满宽度（页面单位）：拿不到视口尺寸（引擎还没挂上）时用的兜底值。 */
const DEFAULT_ROW_WIDTH = 1280;

export function boardArrangeItems(store: BoardStore, ids: readonly string[]): BoardArrangeItem[] {
  const items: BoardArrangeItem[] = [];
  // 锁定的记录**整个退出**排布运算（FR-20.14）：既不算基准也不动——
  // 只"算基准但不动"会让等距的数学给它留槽位，结果是被移动的条目压在它身上。
  for (const id of movableIds(store, ids)) {
    const record = store.get(id);
    if (record === undefined) continue;
    const item = arrangeItemOf(record);
    if (item !== null) items.push(item);
  }
  return items;
}

function arrangeItemOf(record: BoardRecord): BoardArrangeItem | null {
  const x = typeof record.x === "number" ? record.x : null;
  const y = typeof record.y === "number" ? record.y : null;
  if (x === null || y === null) return null;
  if (record.typeName === "artifact") {
    const w = typeof record.w === "number" ? record.w : 0;
    const h = typeof record.h === "number" ? record.h : 0;
    return { bounds: { h, w, x, y }, id: record.id, x, y };
  }
  if (record.typeName !== "shape") return null;
  // store 层的记录是宽类型：形状记录的唯一收窄出口是 `asBoardShapeRecord`（engine 的约定）。
  const shape = asBoardShapeRecord(record);
  if (shape === null) return null;
  return { bounds: pageBounds(shape), id: record.id, x, y };
}

/**
 * 应用位移：一个事务里改完，撤销时是一步。
 *
 * 位移为 0 的项跳过：`BoardStore.put` 不做相等判断，写同值也会在 diff 里留一条 updated，
 * 而 diff 是要发给协作者与写进撤销栈的——"对齐完什么都没动"不该产生任何流量。
 */
export function applyBoardMoves(store: BoardStore, moves: readonly BoardMove[]): void {
  if (moves.length === 0) return;
  store.transact(() => {
    for (const move of moves) {
      if (move.dx === 0 && move.dy === 0) continue;
      const record = store.get(move.id);
      if (record === undefined) continue;
      const x = typeof record.x === "number" ? record.x : 0;
      const y = typeof record.y === "number" ? record.y : 0;
      store.update(move.id, { x: x + move.dx, y: y + move.dy });
    }
  });
}

export interface BoardArrangeActions {
  readonly align: (mode: BoardAlignMode) => void;
  readonly distribute: (axis: BoardDistributeAxis) => void;
  /** 并排对比（FR-20.23）：统一高度、等距排开；数量不在 2–4 时什么都不做。 */
  readonly sideBySide: () => void;
  readonly tidy: () => void;
}

export function useBoardArrange(options: {
  readonly editor: BoardEditor | null;
  readonly store: BoardStore;
}): BoardArrangeActions {
  const { editor, store } = options;
  const run = useCallback(
    (compute: (items: readonly BoardArrangeItem[]) => BoardMove[]) => {
      if (editor === null) return;
      applyBoardMoves(store, compute(boardArrangeItems(store, [...editor.selection])));
    },
    [editor, store],
  );
  return {
    align: useCallback((mode: BoardAlignMode) => run((items) => alignMoves(items, mode)), [run]),
    distribute: useCallback(
      (axis: BoardDistributeAxis) => run((items) => distributeMoves(items, axis)),
      [run],
    ),
    /**
     * 并排对比（FR-20.23）：这一步同时改**位置与尺寸**（统一高度、等比缩宽），
     * 所以不走 `applyBoardMoves` 那套纯位移——直接在一个事务里写 x/y/w/h。
     */
    sideBySide: useCallback(() => {
      if (editor === null) return;
      const placements = sideBySidePlacements(
        boardArrangeItems(store, movableIds(store, [...editor.selection])),
      );
      if (placements === null) return;
      store.transact(() => {
        for (const placement of placements) {
          store.update(placement.id, {
            h: placement.h,
            w: placement.w,
            x: placement.x,
            y: placement.y,
          });
        }
      });
    }, [editor, store]),
    tidy: useCallback(
      () =>
        run((items) =>
          tidyMoves(items, {
            // 一行铺多宽 = 当前看得见的页面宽度：用户在什么缩放下看，整理出来的网格就有多宽。
            rowWidth: editor === null ? DEFAULT_ROW_WIDTH : editor.viewSize().w / editor.camera.z,
          }),
        ),
      [editor, run],
    ),
  };
}
