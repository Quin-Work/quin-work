import { newId, type BoardStore } from "../store.js";
import { pageBounds } from "../shapes/bounds.js";
import { hitShape } from "../shapes/hit.js";
import { asBoardShapeRecord, type BoardShapeRecord } from "../shapes/types.js";
import { hitToleranceForZoom } from "./tools.js";
import { isVisible } from "./visibility.js";
import { movableIds } from "./locks.js";
import type { BoardBounds } from "../geometry.js";

/**
 * 选择与层级操作（**纯决策**，store 只被这层调用）。出处：移植自 Quickdraw v0.2.0
 * `editor.js` 的 deleteSelection / selectAll / duplicateSelection / bringToFront /
 * sendToBack / shapesSorted / hitTest 段。
 */

/** 清空选中项（一个 store 事务；上游在事务里逐个 remove）。 */
export function deleteSelectionRecords(store: BoardStore, selectionIds: readonly string[]): void {
  if (selectionIds.length === 0) return;
  store.remove([...selectionIds]);
}

/** 全选的 id 列表（画板上的形状，不含图片资产）。 */
export function allSelectableIds(store: BoardStore): string[] {
  return store.shapes().map((shape) => shape.id);
}

/**
 * 复制选中项：新 id、平移 `offset`、z 递增到当前最上层之上。
 * 返回新 id 列表（复制后的选择集），一个事务内完成。
 */
export function duplicateSelectionRecords(
  store: BoardStore,
  selectionIds: readonly string[],
  offset = 16,
): string[] {
  if (selectionIds.length === 0) return [];
  const ids: string[] = [];
  let z = store.maxZ();
  store.transact(() => {
    for (const id of selectionIds) {
      const shape = store.get(id);
      if (!shape || shape.typeName === "asset") continue;
      z += 1;
      const copy = { ...shape, id: newId(), x: (shape.x as number) + offset, y: (shape.y as number) + offset, z };
      store.put(copy);
      ids.push(copy.id);
    }
  });
  return ids;
}

/** 置顶：选中项按当前 z 从低到高依次抬到 maxZ 之上（相对顺序保持）。 */
export function bringSelectionToFront(store: BoardStore, selectionIds: readonly string[]): void {
  let z = store.maxZ();
  const selected = store
    .shapes()
    .filter((shape) => selectionIds.includes(shape.id))
    .map(asBoardShapeRecord)
    .filter((shape): shape is BoardShapeRecord => shape !== null)
    .sort((a, b) => a.z - b.z);
  store.transact(() => {
    for (const shape of selected) {
      z += 1;
      store.update(shape.id, { z });
    }
  });
}

/** 置底：选中项按当前 z 从高到低依次压到 minZ 之下（相对顺序保持）。 */
export function sendSelectionToBack(store: BoardStore, selectionIds: readonly string[]): void {
  let z = store.minZ();
  const selected = store
    .shapes()
    .filter((shape) => selectionIds.includes(shape.id))
    .map(asBoardShapeRecord)
    .filter((shape): shape is BoardShapeRecord => shape !== null)
    .sort((a, b) => b.z - a.z);
  store.transact(() => {
    for (const shape of selected) {
      z -= 1;
      store.update(shape.id, { z });
    }
  });
}

/**
 * 渲染顺序：荧光笔压在墨迹**下面**（像真纸），其余按 z；z 相同比 id 保证稳定。
 */
export function shapesSortedForRender(store: BoardStore): BoardShapeRecord[] {
  // store.shapes() 返回宽记录（BoardRecord）；渲染顺序需要形状字段，这里在排序后收窄。
  // 隐藏的记录（FR-20.33）从这里就出局：渲染、命中测试、框选都走这个函数，
  // "看不见的东西不该被点到"因此只需要在一处成立。
  const shapes = store
    .shapes()
    .filter(isVisible)
    .map(asBoardShapeRecord)
    .filter((shape): shape is BoardShapeRecord => shape !== null);
  return shapes.sort((a, b) => {
    const layerA = a.type === "highlight" ? 0 : 1;
    const layerB = b.type === "highlight" ? 0 : 1;
    if (layerA !== layerB) return layerA - layerB;
    if (a.z !== b.z) return a.z - b.z;
    return a.id < b.id ? -1 : 1;
  });
}

/** 命中测试：从最上层往下找第一个触到的形状；容差按相机缩放折算。 */
export function hitTestAt(
  store: BoardStore,
  camera: { readonly z: number },
  px: number,
  py: number,
): BoardShapeRecord | null {
  const tolerance = hitToleranceForZoom(camera);
  const list = shapesSortedForRender(store);
  for (let index = list.length - 1; index >= 0; index -= 1) {
    const shape = list[index] as BoardShapeRecord;
    if (hitShape(shape, px, py, tolerance, store)) return shape;
  }
  return null;
}

/** 选中项的并集包围盒（页面坐标）。 */
export function selectionBounds(store: BoardStore, selectionIds: readonly string[]): BoardBounds | null {
  let bounds: BoardBounds | null = null;
  for (const id of selectionIds) {
    const shape = store.get(id);
    const shapeRecord = shape === undefined ? null : asBoardShapeRecord(shape);
    if (shapeRecord !== null) {
      const page = pageBounds(shapeRecord);
      bounds =
        bounds === null
          ? page
          : {
              x: Math.min(bounds.x, page.x),
              y: Math.min(bounds.y, page.y),
              w: Math.max(bounds.x + bounds.w, page.x + page.w) - Math.min(bounds.x, page.x),
              h: Math.max(bounds.y + bounds.h, page.y + page.h) - Math.min(bounds.y, page.y),
            };
    }
  }
  return bounds;
}

/**
 * 方向键微调（FR-20.32）：一次一步、一个事务（撤销是一步不是十步）。
 *
 * 走 `movableIds`，因此**自动尊重锁定**（FR-20.14）：锁住的是位置，方向键也不该挪动它。
 * 不返回新的选区：位置变化不改"选中了谁"。
 */
export function nudgeSelection(
  store: BoardStore,
  ids: readonly string[],
  dx: number,
  dy: number,
): void {
  const movable = movableIds(store, ids);
  if (movable.length === 0) return;
  store.transact(() => {
    for (const id of movable) {
      const record = store.get(id);
      if (record === undefined) continue;
      store.update(id, { x: (record.x as number) + dx, y: (record.y as number) + dy });
    }
  });
}
