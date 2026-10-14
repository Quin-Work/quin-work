import type { BoardRecord, BoardStore } from "../store.js";

/**
 * 锁定位置（FR-20.14 的"锁定位置"）。
 *
 * 与旧画布同一个语义：**锁住的是"位置"，不是"存在"**——记录仍然会被框选、被导出、被引用，
 * 只是任何"搬动它"的动作都跳过它（拖动、方向键微调、对齐/分布/整理）。
 *
 * 标记写在记录自己身上（`locked`），与 `hidden` / `groupId` / `groupCollapsed` / 注释同一套纪律：
 * 不另存清单，画板与导出都从这里取答案。
 */

export function isLocked(record: BoardRecord): boolean {
  return record.locked === true;
}

/**
 * 从一组 id 里挑出**可以搬动**的（不存在的、锁定的都排除）。
 *
 * 排布（对齐/分布/整理）用它把锁定项**整个移出运算**：既不算基准也不动——
 * 旧画布的"算基准但不动"会让等距的数学给锁定项留槽位，结果是被移动的条目压在它身上。
 */
export function movableIds(store: BoardStore, ids: readonly string[]): string[] {
  const movable: string[] = [];
  for (const id of ids) {
    const record = store.get(id);
    if (record === undefined || isLocked(record)) continue;
    movable.push(id);
  }
  return movable;
}

/** 选中的记录是不是**全都**锁着（顶栏用它决定显示"锁定位置"还是"解锁"）。 */
export function selectionAllLocked(store: BoardStore, ids: readonly string[]): boolean {
  if (ids.length === 0) return false;
  return ids.every((id) => {
    const record = store.get(id);
    return record !== undefined && isLocked(record);
  });
}
